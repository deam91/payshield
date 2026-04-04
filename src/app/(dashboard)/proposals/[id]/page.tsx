import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProposalDetailClient } from "@/components/proposals/proposal-detail-client";

export default async function ProposalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return <ProposalDetailClient id={id} />;
}
