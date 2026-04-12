import { generateInvoicePdf } from "@/lib/pdf/invoice-pdf";
import { storePdf } from "@/lib/pdf/storage";
import { sendEmail } from "@/lib/resend";
import { createClient } from "@/lib/supabase/server";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Client, Invoice, Profile } from "@/types";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { invoiceId } = await request.json();

    if (!invoiceId) {
      return NextResponse.json({ error: "invoiceId is required" }, { status: 400 });
    }

    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [invoiceRes, profileRes] = await Promise.all([
      supabase
        .from("invoices")
        .select("*, client:clients(*)")
        .eq("id", invoiceId)
        .eq("user_id", user.id)
        .single(),
      supabase.from("profiles").select("*").eq("id", user.id).single(),
    ]);

    if (!invoiceRes.data) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }

    const invoice = invoiceRes.data as Invoice;
    const profile = profileRes.data as Profile;
    const client = invoice.client as Client | undefined;

    if (!client?.email) {
      return NextResponse.json({ error: "No client email" }, { status: 400 });
    }

    // Regenerate PDF with latest data
    const pdfBuffer = await generateInvoicePdf(invoice, profile);
    const pdfUrl = await storePdf(supabase, user.id, "invoices", invoiceId, pdfBuffer);

    await supabase
      .from("invoices")
      .update({ pdf_url: pdfUrl })
      .eq("id", invoiceId)
      .eq("user_id", user.id);

    // Send email with PDF attached
    const senderName = profile?.business_name || profile?.display_name || "A freelancer";
    const amount = formatCurrency(invoice.amount, invoice.currency);
    const dueDate = formatDate(invoice.due_date);

    await sendEmail({
      to: client.email,
      subject: `Updated: Invoice ${invoice.invoice_number} from ${senderName}`,
      html: `<div style="font-family:sans-serif;max-width:600px;margin:0 auto"><h2>Invoice ${invoice.invoice_number} (Updated)</h2><p>Hi ${client.name},</p><p>${senderName} has sent you an updated invoice for <strong>${amount}</strong>, due on <strong>${dueDate}</strong>.</p><hr style="margin:24px 0;border:none;border-top:1px solid #eee"><p style="color:#999;font-size:12px">Sent via PayShield</p></div>`,
      attachments: [
        {
          filename: `${invoice.invoice_number}.pdf`,
          content: Buffer.from(pdfBuffer),
        },
      ],
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
