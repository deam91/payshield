import { generateDemandLetterPdf } from "@/lib/demand-letters/pdf";
import { fillTemplate } from "@/lib/demand-letters/templates";
import { sendEmail } from "@/lib/resend";
import { createClient } from "@/lib/supabase/server";
import { daysOverdue, formatCurrency, formatDate } from "@/lib/utils";
import type { Client, Invoice, Profile } from "@/types";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { invoiceId, templateKey, contentHtml, action } = await request.json();
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (action === "generate") {
      const [invoiceRes, profileRes] = await Promise.all([
        supabase.from("invoices").select("*, client:clients(*)").eq("id", invoiceId).eq("user_id", user.id).single(),
        supabase.from("profiles").select("*").eq("id", user.id).single(),
      ]);

      if (!invoiceRes.data) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });

      const invoice = invoiceRes.data as Invoice;
      const profile = profileRes.data as Profile;
      const client = invoice.client as Client | undefined;
      const overdue = daysOverdue(invoice.due_date);

      const variables = {
        client_name: client?.name ?? "Client",
        client_company: client?.company ?? "",
        amount: formatCurrency(invoice.amount - (invoice.late_fee_amount ?? 0), invoice.currency),
        currency: invoice.currency,
        invoice_number: invoice.invoice_number,
        due_date: formatDate(invoice.due_date),
        days_overdue: String(overdue),
        freelancer_name: profile.display_name ?? "Freelancer",
        freelancer_business: profile.business_name ?? "",
        service_description: invoice.line_items.map((li) => li.description).filter(Boolean).join(", ") || "Professional services",
        late_fee_amount: invoice.late_fee_amount ? formatCurrency(invoice.late_fee_amount, invoice.currency) : "",
        total_with_fees: formatCurrency(invoice.amount, invoice.currency),
        date: formatDate(new Date().toISOString()),
      };

      const html = fillTemplate(templateKey, variables);

      const { data: letter, error: insertError } = await supabase
        .from("demand_letters")
        .insert({ invoice_id: invoiceId, user_id: user.id, template_used: templateKey, content_html: html })
        .select("id")
        .single();

      if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });

      return NextResponse.json({ id: letter.id, content_html: html });
    }

    if (action === "send_email") {
      const [invoiceRes, profileRes] = await Promise.all([
        supabase.from("invoices").select("*, client:clients(*)").eq("id", invoiceId).eq("user_id", user.id).single(),
        supabase.from("profiles").select("display_name").eq("id", user.id).single(),
      ]);

      const invoice = invoiceRes.data as Invoice;
      const client = invoice?.client as Client | undefined;

      if (!client?.email) return NextResponse.json({ error: "No client email" }, { status: 400 });

      const pdfBuffer = Buffer.from(generateDemandLetterPdf(contentHtml));

      await sendEmail({
        to: client.email,
        subject: `Demand for Payment - Invoice ${invoice.invoice_number}`,
        html: contentHtml,
        attachments: [{ filename: `demand-letter-${invoice.invoice_number}.pdf`, content: pdfBuffer }],
      });

      await supabase
        .from("demand_letters")
        .update({ content_html: contentHtml, sent_via: "email", sent_at: new Date().toISOString() })
        .eq("invoice_id", invoiceId)
        .eq("user_id", user.id)
        .is("sent_at", null);

      return NextResponse.json({ success: true });
    }

    if (action === "download_pdf") {
      const pdfBuffer = generateDemandLetterPdf(contentHtml);

      await supabase
        .from("demand_letters")
        .update({ content_html: contentHtml, sent_via: "pdf", sent_at: new Date().toISOString() })
        .eq("invoice_id", invoiceId)
        .eq("user_id", user.id)
        .is("sent_at", null);

      return new Response(pdfBuffer, {
        headers: { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="demand-letter.pdf"' },
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
