import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { uploadToDraft } from "@/lib/esign/docusign";
import { refreshDocuSignToken } from "@/lib/esign/refresh-token";
import { createNotification } from "@/lib/notifications";
import type { Contract, Profile } from "@/types";

export async function PATCH(request: Request) {
  try {
    const { contractId, action } = await request.json();
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (action === "mark_signed") {
      const now = new Date().toISOString();
      const admin = createAdminClient();
      const { error } = await admin
        .from("contract_workflow")
        .update({
          status: "signed_by_both",
          client_signed_at: now,
          user_signed_at: now,
        })
        .eq("contract_id", contractId)
        .eq("user_id", user.id);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await createNotification(supabase, {
        userId: user.id,
        type: "contract_signed",
        title: "Contract marked as signed",
        message: "All parties have signed the contract",
        resourceType: "contract",
        resourceId: contractId,
      });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { contractId } = await request.json();
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Load contract with client
    const { data: contract } = await supabase
      .from("contracts")
      .select("*, client:clients(*)")
      .eq("id", contractId)
      .eq("user_id", user.id)
      .single();

    if (!contract) {
      return NextResponse.json({ error: "Contract not found" }, { status: 404 });
    }

    const typed = contract as Contract;

    if (!typed.pdf_url) {
      return NextResponse.json({ error: "Contract has no PDF. Generate a PDF first." }, { status: 400 });
    }

    if (!typed.client) {
      return NextResponse.json({ error: "Contract has no client attached" }, { status: 400 });
    }

    // Load profile with signing credentials from satellite table
    const [{ data: profile }, { data: signingCreds }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase.from("signing_credentials").select("*").eq("user_id", user.id).single(),
    ]);

    const typedProfile = profile as Profile | null;

    if (!signingCreds?.signing_provider || signingCreds.signing_provider !== "docusign") {
      return NextResponse.json({ error: "DocuSign is not connected. Go to Settings to connect." }, { status: 400 });
    }

    if (!signingCreds.signing_access_token || !signingCreds.signing_refresh_token) {
      return NextResponse.json({ error: "DocuSign tokens missing. Reconnect in Settings." }, { status: 400 });
    }

    const accountId = process.env.DOCUSIGN_ACCOUNT_ID;
    const baseUrl = process.env.DOCUSIGN_BASE_URL ?? "https://demo.docusign.net";

    if (!accountId) {
      return NextResponse.json({ error: "DocuSign account not configured" }, { status: 500 });
    }

    // Try to refresh token proactively
    let accessToken = signingCreds.signing_access_token;
    try {
      const refreshed = await refreshDocuSignToken(
        supabase,
        user.id,
        signingCreds.signing_refresh_token
      );
      accessToken = refreshed.accessToken;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("400") || msg.includes("401") || msg.includes("invalid_grant")) {
        return NextResponse.json(
          { error: "DocuSign session expired. Please reconnect DocuSign in Settings." },
          { status: 401 }
        );
      }
      // Other errors (network etc.) — try with existing token
    }

    // Download PDF from storage (pdf_url is now a storage path)
    const { data: pdfData, error: downloadErr } = await supabase.storage
      .from("pdfs")
      .download(typed.pdf_url);

    if (downloadErr || !pdfData) {
      return NextResponse.json({ error: "Failed to download contract PDF" }, { status: 500 });
    }

    const pdfBuffer = Buffer.from(await pdfData.arrayBuffer());

    // Upload to DocuSign as draft
    let envelopeId: string;
    let docusignUrl: string;
    try {
      ({ envelopeId, docusignUrl } = await uploadToDraft({
        accessToken,
        accountId,
        baseUrl,
        pdfBuffer,
        contractTitle: typed.title,
      }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("401") || msg.includes("expired") || msg.includes("revoked")) {
        return NextResponse.json(
          { error: "DocuSign session expired. Please reconnect DocuSign in Settings." },
          { status: 401 }
        );
      }
      throw err;
    }

    // Update contract status (admin client: status and signing_envelope_id are on contract_workflow)
    const admin = createAdminClient();
    await admin
      .from("contract_workflow")
      .update({
        status: "signing_pending",
        signing_envelope_id: envelopeId,
      })
      .eq("contract_id", contractId)
      .eq("user_id", user.id);

    return NextResponse.json({ success: true, envelopeId, docusignUrl });
  } catch (err) {
    console.error("Send for signing error:", err);
    const message = err instanceof Error ? err.message : "Failed to send for signing";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
