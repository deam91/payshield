import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

async function generateTrackingToken(invoiceId: string): Promise<string> {
  const secret = Deno.env.get("TRACKING_SECRET") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "fallback-secret";
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(invoiceId));
  const hex = Array.from(new Uint8Array(signature)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex.slice(0, 16);
}

serve(async (req) => {
  const { record, old_record } = await req.json();

  // Only process when status changes to 'sent'
  if (record.status !== "sent" || old_record?.status === "sent") {
    return new Response("No action needed", { status: 200 });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // Fetch client and profile
  const { data: invoice } = await supabase
    .from("invoices")
    .select("*, client:clients(*)")
    .eq("id", record.id)
    .single();

  if (!invoice?.client?.email) {
    return new Response("No client email", { status: 200 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("business_name, display_name")
    .eq("id", invoice.user_id)
    .single();

  const senderName =
    profile?.business_name || profile?.display_name || "A freelancer";
  const amount = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: invoice.currency,
  }).format(invoice.amount);
  const dueDate = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(invoice.due_date));

  const payButton = "";

  // Fetch PDF attachment if available (pdf_url is a storage path)
  const attachments: Array<{ filename: string; content: string }> = [];
  if (invoice.pdf_url) {
    try {
      const { data: pdfBlob, error: dlErr } = await supabase.storage
        .from("pdfs")
        .download(invoice.pdf_url);
      if (!dlErr && pdfBlob) {
        const pdfBytes = new Uint8Array(await pdfBlob.arrayBuffer());
        let binary = "";
        for (let i = 0; i < pdfBytes.length; i++) {
          binary += String.fromCharCode(pdfBytes[i]);
        }
        const pdfBase64 = btoa(binary);
        attachments.push({
          filename: `${invoice.invoice_number}.pdf`,
          content: pdfBase64,
        });
      }
    } catch (e) {
      console.error("Failed to download PDF for attachment:", e);
    }
  }

  // Send via Resend
  const emailBody: Record<string, unknown> = {
    from:
      Deno.env.get("RESEND_FROM_EMAIL") ||
      "PayShield <noreply@payshield.app>",
    to: invoice.client.email,
    subject: `Invoice ${invoice.invoice_number} from ${senderName}`,
    html: `<div style="font-family:sans-serif;max-width:600px;margin:0 auto"><h2>Invoice ${invoice.invoice_number}</h2><p>Hi ${invoice.client.name},</p><p>${senderName} has sent you an invoice for <strong>${amount}</strong>, due on <strong>${dueDate}</strong>.</p>${payButton}<hr style="margin:24px 0;border:none;border-top:1px solid #eee"><p style="color:#999;font-size:12px">Sent via PayShield</p><img src="${Deno.env.get("APP_URL") || "https://payshield.app"}/api/invoice/track?id=${record.id}&t=${await generateTrackingToken(record.id)}" width="1" height="1" alt="" style="display:none" /></div>`,
  };

  if (attachments.length > 0) {
    emailBody.attachments = attachments;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(emailBody),
  });

  if (!res.ok) {
    const error = await res.text();
    console.error("Resend error:", error);
    return new Response(`Email failed: ${error}`, { status: 500 });
  }

  return new Response("Email sent", { status: 200 });
});
