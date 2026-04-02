import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TaskDetailPageClient } from "@/components/tasks/task-detail-page-client";

export default async function TaskDetailPage({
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

  return <TaskDetailPageClient id={id} userId={user.id} />;
}
