import { createClient as createAdminClient } from "@supabase/supabase-js";
import { verifyTrackingToken } from "@/lib/tracking-token";
import { createNotification } from "@/lib/notifications";
import { env } from "@/lib/env";

// 1x1 transparent GIF as a Buffer
const TRANSPARENT_GIF = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64"
);

function getSupabaseAdmin() {
  return createAdminClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const invoiceId = searchParams.get("id");
  const token = searchParams.get("t");

  if (invoiceId && token && verifyTrackingToken(invoiceId, token)) {
    try {
      const supabase = getSupabaseAdmin();
      const now = new Date().toISOString();

      // Fetch metrics and invoice status in parallel
      const [{ data: metrics }, { data: invoice }] = await Promise.all([
        supabase.from("invoice_metrics").select("view_count, first_viewed_at").eq("invoice_id", invoiceId).single(),
        supabase.from("invoices").select("status").eq("id", invoiceId).single(),
      ]);

      if (metrics && invoice) {
        const isFirstView = !metrics.first_viewed_at;
        const metricsUpdates: Record<string, unknown> = {
          view_count: (metrics.view_count ?? 0) + 1,
          last_viewed_at: now,
        };

        if (isFirstView) {
          metricsUpdates.first_viewed_at = now;
        }

        // Write metrics update
        await supabase.from("invoice_metrics").update(metricsUpdates).eq("invoice_id", invoiceId);

        // If invoice was "sent", move to "viewed"
        if (invoice.status === "sent") {
          await supabase.from("invoices").update({ status: "viewed" }).eq("id", invoiceId);
        }

        // Notify on first view
        if (isFirstView) {
          const { data: inv } = await supabase
            .from("invoices")
            .select("user_id, invoice_number")
            .eq("id", invoiceId)
            .single();
          if (inv) {
            await createNotification(supabase, {
              userId: inv.user_id,
              type: "invoice_viewed",
              title: `Client viewed Invoice ${inv.invoice_number}`,
              message: "Your invoice was opened for the first time",
              resourceType: "invoice",
              resourceId: invoiceId,
            });
          }
        }
      }
    } catch {
      // Tracking failure should not break the pixel
    }
  }

  return new Response(TRANSPARENT_GIF, {
    status: 200,
    headers: {
      "Content-Type": "image/gif",
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    },
  });
}
