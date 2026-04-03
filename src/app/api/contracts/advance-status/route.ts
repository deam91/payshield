import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ContractStatus } from "@/types";

const validTransitions: Record<ContractStatus, ContractStatus | null> = {
  draft: "sent",
  sent: "signed_by_client",
  signing_pending: "signed_by_client",
  signed_by_client: "signed_by_both",
  signed_by_both: "active",
  active: "completed",
  completed: null,
};

export async function POST(request: Request) {
  try {
    const { contractId } = await request.json();
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Verify ownership and get current status
    const { data: workflow } = await supabase
      .from("contract_workflow")
      .select("status")
      .eq("contract_id", contractId)
      .eq("user_id", user.id)
      .single();

    if (!workflow) return NextResponse.json({ error: "Contract not found" }, { status: 404 });

    const currentStatus = workflow.status as ContractStatus;
    const nextStatus = validTransitions[currentStatus];

    if (!nextStatus) {
      return NextResponse.json({ error: "No further status transitions available" }, { status: 400 });
    }

    const updates: Record<string, unknown> = { status: nextStatus };
    if (nextStatus === "sent") updates.sent_at = new Date().toISOString();
    if (nextStatus === "signed_by_client") updates.client_signed_at = new Date().toISOString();
    if (nextStatus === "signed_by_both") updates.user_signed_at = new Date().toISOString();

    const admin = createAdminClient();
    const { error } = await admin
      .from("contract_workflow")
      .update(updates)
      .eq("contract_id", contractId)
      .eq("user_id", user.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ success: true, status: nextStatus });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
