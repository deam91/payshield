import { NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";

function getSupabaseAdmin() {
  return createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Dropbox Sign (HelloSign) webhooks send events with this structure
    // In production, verify the event hash using your API key
    const event = body?.event;
    const eventType = event?.event_type;
    const signatureRequestId =
      event?.event_metadata?.related_signature_request_id;

    if (!signatureRequestId) {
      // Dropbox Sign sends a callback test event; respond with "Hello API Event Received"
      return new Response("Hello API Event Received", { status: 200 });
    }

    const supabase = getSupabaseAdmin();

    if (
      eventType === "signature_request_all_signed" ||
      eventType === "signature_request_signed"
    ) {
      const now = new Date().toISOString();

      const { data: contract } = await supabase
        .from("contracts")
        .select("id, status, client_signed_at, user_signed_at")
        .eq("signing_envelope_id", signatureRequestId)
        .single();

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
            .from("contracts")
            .update(updates)
            .eq("id", contract.id);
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
