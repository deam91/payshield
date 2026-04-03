import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateInvoicePdf } from "@/lib/pdf/invoice-pdf";
import { generateHtmlPdf } from "@/lib/pdf/html-pdf";
import { storePdf } from "@/lib/pdf/storage";
import type { Invoice, Profile } from "@/types";

export async function POST(request: Request) {
  try {
    const { invoiceId } = await request.json();

    if (!invoiceId) {
      return NextResponse.json(
        { error: "invoiceId is required" },
        { status: 400 }
      );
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
      return NextResponse.json(
        { error: "Invoice not found" },
        { status: 404 }
      );
    }

    const invoice = invoiceRes.data as Invoice;
    const profile = profileRes.data as Profile;

    const pdfBuffer = invoice.content_html
      ? generateHtmlPdf(invoice.content_html)
      : generateInvoicePdf(invoice, profile);

    const pdfUrl = await storePdf(
      supabase,
      user.id,
      "invoices",
      invoiceId,
      pdfBuffer
    );

    await supabase
      .from("invoices")
      .update({ pdf_url: pdfUrl })
      .eq("id", invoiceId)
      .eq("user_id", user.id);

    return NextResponse.json({ success: true, pdf_url: pdfUrl });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
