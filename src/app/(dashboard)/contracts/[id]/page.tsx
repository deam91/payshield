import { ContractDetailClient } from "@/components/contracts/contract-detail-client";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function ContractDetailPage({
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

  return (
    <ContractDetailClient id={id} userId={user.id} />
  );
}
