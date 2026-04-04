import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createNotification } from "@/lib/notifications";
import { autoCreateProjectFromContract } from "@/lib/contracts/auto-project";

function getSupabaseAdmin() {
  return createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

function verifyDocuSignSignature(
  rawBody: string,
  signature: string | null
): boolean {
  const secret = process.env.DOCUSIGN_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const computed = createHmac("sha256", secret).update(rawBody).digest("base64");
  try {
    return timingSafeEqual(
      Buffer.from(computed),
      Buffer.from(signature)
    );
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("X-DocuSign-Signature-1");

    if (process.env.DOCUSIGN_WEBHOOK_SECRET) {
      if (!verifyDocuSignSignature(rawBody, signature)) {
        return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
      }
    }

    const body = JSON.parse(rawBody);

    const event = body?.event;
    const envelopeId = body?.data?.envelopeId ?? body?.envelopeId;

    if (!envelopeId) {
      return NextResponse.json(
        { error: "No envelopeId found" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    if (event === "envelope-completed" || body?.status === "completed") {
      const now = new Date().toISOString();

      // Find the contract by signing envelope ID (now on contract_workflow)
      const { data: workflow } = await supabase
        .from("contract_workflow")
        .select("contract_id, status, client_signed_at, user_signed_at, user_id")
        .eq("signing_envelope_id", envelopeId)
        .single();

      // Also fetch title from contracts for the notification
      let contractTitle = "Contract";
      if (workflow) {
        const { data: c } = await supabase.from("contracts").select("title").eq("id", workflow.contract_id).single();
        contractTitle = c?.title ?? "Contract";
      }

      const contract = workflow ? { ...workflow, id: workflow.contract_id, title: contractTitle } : null;

      if (contract) {
        const updates: Record<string, unknown> = {};

        // Both parties signed when envelope is completed
        if (!contract.client_signed_at) {
          updates.client_signed_at = now;
        }
        if (!contract.user_signed_at) {
          updates.user_signed_at = now;
        }
        updates.status = "signed_by_both";

        await supabase
          .from("contract_workflow")
          .update(updates)
          .eq("contract_id", contract.id);

        await createNotification(supabase, {
          userId: contract.user_id,
          type: "contract_signed",
          title: "Contract signed via DocuSign",
          message: `"${contract.title}" has been fully signed`,
          resourceType: "contract",
          resourceId: contract.id,
        });

        await autoCreateProjectFromContract(supabase, contract.id, contract.user_id, contract.title);
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("DocuSign webhook error:", err);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
