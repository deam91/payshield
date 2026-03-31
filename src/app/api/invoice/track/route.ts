import { createClient as createAdminClient } from "@supabase/supabase-js";
import { verifyTrackingToken } from "@/lib/tracking-token";
import { createNotification } from "@/lib/notifications";

// 1x1 transparent GIF as a Buffer
const TRANSPARENT_GIF = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64"
);

function getSupabaseAdmin() {
  return createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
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

      // Fetch current invoice to check first_viewed_at
      const { data: invoice } = await supabase
        .from("invoices")
        .select("view_count, first_viewed_at, status")
        .eq("id", invoiceId)
        .single();

      if (invoice) {
        const isFirstView = !invoice.first_viewed_at;
        const updates: Record<string, unknown> = {
          view_count: (invoice.view_count ?? 0) + 1,
          last_viewed_at: now,
        };

        // Set first_viewed_at only on first view
        if (isFirstView) {
          updates.first_viewed_at = now;
        }

        // If invoice was "sent", move to "viewed"
        if (invoice.status === "sent") {
          updates.status = "viewed";
        }

        await supabase
          .from("invoices")
          .update(updates)
          .eq("id", invoiceId);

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
