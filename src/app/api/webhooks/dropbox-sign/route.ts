import { autoCreateProjectFromContract } from "@/lib/contracts/auto-project";
import { createNotification } from "@/lib/notifications";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";

function getSupabaseAdmin() {
  return createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

function verifyDropboxSignEvent(event: Record<string, unknown>): boolean {
  const apiKey = process.env.DROPBOX_SIGN_API_KEY;
  if (!apiKey) return false;
  const eventHash = event?.event_hash as string | undefined;
  if (!eventHash) return false;
  const { event_hash: _, ...eventWithoutHash } = event;
  const computed = createHmac("sha256", apiKey)
    .update(JSON.stringify(eventWithoutHash))
    .digest("hex");
  try {
    return timingSafeEqual(
      Buffer.from(computed),
      Buffer.from(eventHash)
    );
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const event = body?.event;
    const eventType = event?.event_type;
    const signatureRequestId =
      event?.event_metadata?.related_signature_request_id;

    if (!signatureRequestId) {
      // Dropbox Sign sends a callback test event; respond with "Hello API Event Received"
      return new Response("Hello API Event Received", { status: 200 });
    }

    if (process.env.DROPBOX_SIGN_API_KEY && event) {
      if (!verifyDropboxSignEvent(event)) {
        return NextResponse.json({ error: "Invalid event hash" }, { status: 401 });
      }
    }

    const supabase = getSupabaseAdmin();

    if (
      eventType === "signature_request_all_signed" ||
      eventType === "signature_request_signed"
    ) {
      const now = new Date().toISOString();

      const { data: workflow } = await supabase
        .from("contract_workflow")
        .select("contract_id, status, client_signed_at, user_signed_at, user_id")
        .eq("signing_envelope_id", signatureRequestId)
        .single();

      let contractTitle = "Contract";
      if (workflow) {
        const { data: c } = await supabase.from("contracts").select("title").eq("id", workflow.contract_id).single();
        contractTitle = c?.title ?? "Contract";
      }

      const contract = workflow ? { ...workflow, id: workflow.contract_id, title: contractTitle } : null;

      if (contract) {
        const updates: Record<string, unknown> = {};

        if (eventType === "signature_request_signed") {
          // Individual signer completed
          if (!contract.client_signed_at) {
            updates.client_signed_at = now;
            updates.status = "signed_by_client";
          }
        }

        if (eventType === "signature_request_all_signed") {
          // All parties have signed
          if (!contract.client_signed_at) {
            updates.client_signed_at = now;
          }
          if (!contract.user_signed_at) {
            updates.user_signed_at = now;
          }
          updates.status = "signed_by_both";
        }

        if (Object.keys(updates).length > 0) {
          await supabase
            .from("contract_workflow")
            .update(updates)
            .eq("contract_id", contract.id);

          await createNotification(supabase, {
            userId: contract.user_id,
            type: "contract_signed",
            title: "Contract signed via Dropbox Sign",
            message: `"${contract.title}" - ${eventType === "signature_request_all_signed" ? "fully signed" : "client signed"}`,
            resourceType: "contract",
            resourceId: contract.id,
          });

          if (updates.status === "signed_by_both") {
            await autoCreateProjectFromContract(supabase, contract.id, contract.user_id, contract.title);
          }
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Dropbox Sign webhook error:", err);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
