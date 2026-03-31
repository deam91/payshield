import type { SupabaseClient } from "@supabase/supabase-js";

interface CreateNotificationParams {
  userId: string;
  type: string;
  title: string;
  message?: string;
  resourceType?: string;
  resourceId?: string;
}

export async function createNotification(
  supabase: SupabaseClient,
  params: CreateNotificationParams
) {
  const { error } = await supabase.from("notifications").insert({
    user_id: params.userId,
    type: params.type,
    title: params.title,
    message: params.message ?? "",
    resource_type: params.resourceType ?? null,
    resource_id: params.resourceId ?? null,
  });
  if (error) {
    console.error("Failed to create notification:", error.message);
  }
}
