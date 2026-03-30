import type { SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "pdfs";

export async function storePdf(
  supabase: SupabaseClient,
  userId: string,
  type: "invoices" | "contracts",
  entityId: string,
  pdfBuffer: ArrayBuffer
): Promise<string> {
  const path = `${userId}/${type}/${entityId}.pdf`;

  // Upload (upsert to replace existing)
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, pdfBuffer, {
      contentType: "application/pdf",
      upsert: true,
    });

  if (error) throw new Error(`PDF upload failed: ${error.message}`);

  const {
    data: { publicUrl },
  } = supabase.storage.from(BUCKET).getPublicUrl(path);

  return publicUrl;
}
