import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateContractPdf } from "@/lib/pdf/contract-pdf";
import { generateHtmlPdf } from "@/lib/pdf/html-pdf";
import { storePdf } from "@/lib/pdf/storage";
import type { Contract } from "@/types";

export async function POST(request: Request) {
  try {
    const { contractId } = await request.json();

    if (!contractId) {
      return NextResponse.json(
        { error: "contractId is required" },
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

    const { data: contract } = await supabase
      .from("contracts")
      .select("*")
      .eq("id", contractId)
      .eq("user_id", user.id)
      .single();

    if (!contract) {
      return NextResponse.json(
        { error: "Contract not found" },
        { status: 404 }
      );
    }

    const typed = contract as Contract;
    const pdfBuffer = typed.content_html
      ? generateHtmlPdf(typed.content_html)
      : generateContractPdf(typed);

    const pdfUrl = await storePdf(
      supabase,
      user.id,
      "contracts",
      contractId,
      pdfBuffer
    );

    await supabase
      .from("contracts")
      .update({ pdf_url: pdfUrl })
      .eq("id", contractId)
      .eq("user_id", user.id);

    return NextResponse.json({ success: true, pdf_url: pdfUrl });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
