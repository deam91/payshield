import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/resend";
import type { Contract, Profile } from "@/types";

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

    const [contractRes, profileRes] = await Promise.all([
      supabase
        .from("contracts")
        .select("*, client:clients(*)")
        .eq("id", contractId)
        .eq("user_id", user.id)
        .single(),
      supabase.from("profiles").select("*").eq("id", user.id).single(),
    ]);

    if (!contractRes.data) {
      return NextResponse.json(
        { error: "Contract not found" },
        { status: 404 }
      );
    }

    const contract = contractRes.data as Contract;
    const profile = profileRes.data as Profile | null;

    if (!contract.client) {
      return NextResponse.json(
        { error: "Contract has no client" },
        { status: 400 }
      );
    }

    if (!contract.pdf_url) {
      return NextResponse.json(
        { error: "PDF not generated yet. Please generate the PDF first." },
        { status: 400 }
      );
    }

    const businessName = profile?.business_name || "My Business";
    const clientName = contract.client.name;

    // Download PDF from storage (pdf_url is now a storage path)
    const { data: pdfBlob, error: downloadErr } = await supabase.storage
      .from("pdfs")
      .download(contract.pdf_url);

    if (downloadErr || !pdfBlob) {
      return NextResponse.json({ error: "Failed to download PDF" }, { status: 500 });
    }

    const pdfBuffer = Buffer.from(await pdfBlob.arrayBuffer());

    const safeName = contract.title
      .replace(/[^a-zA-Z0-9-_ ]/g, "")
      .replace(/\s+/g, "-")
      .toLowerCase();

    await sendEmail({
      to: contract.client.email,
      subject: `Contract: ${contract.title} from ${businessName}`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a1a1a;">Contract from ${businessName}</h2>
          <p>Hi ${clientName},</p>
          <p>Please review the attached contract: <strong>${contract.title}</strong></p>
          <p>If you have any questions, feel free to reach out.</p>
          <br/>
          <p>Best regards,<br/>${businessName}</p>
        </div>
      `,
      attachments: [
        {
          filename: `${safeName}.pdf`,
          content: pdfBuffer,
        },
      ],
    });

    const admin = createAdminClient();
    await admin
      .from("contract_workflow")
      .update({
        status: "sent",
        sent_at: new Date().toISOString(),
      })
      .eq("contract_id", contractId)
      .eq("user_id", user.id);

    return NextResponse.json({ success: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
