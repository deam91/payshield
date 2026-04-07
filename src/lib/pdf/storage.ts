import type { SupabaseClient } from "@supabase/supabase-js";

const BUCKET = "pdfs";

export async function storePdf(
  supabase: SupabaseClient,
  userId: string,
  type: "invoices" | "contracts" | "proposals",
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

  return path;
}

export async function getSignedPdfUrl(
  supabase: SupabaseClient,
  path: string,
  expiresIn = 3600
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, expiresIn);

  if (error || !data?.signedUrl) {
    throw new Error(`Failed to create signed URL: ${error?.message}`);
  }

  return data.signedUrl;
}
