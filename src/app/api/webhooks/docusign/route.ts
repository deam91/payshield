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

    // DocuSign Connect webhook sends events with this structure
    // In production, verify the HMAC signature from DocuSign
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

      // Find the contract by signing envelope ID
      const { data: contract } = await supabase
        .from("contracts")
        .select("id, status, client_signed_at, user_signed_at")
        .eq("signing_envelope_id", envelopeId)
        .single();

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
          .from("contracts")
          .update(updates)
          .eq("id", contract.id);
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
