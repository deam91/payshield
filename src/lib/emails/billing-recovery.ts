/**
 * Transactional billing emails for involuntary churn prevention:
 * - paymentFailedEmail: fired when Stripe reports invoice.payment_failed
 * - cardExpiringEmail: fired when Stripe reports customer.source.expiring
 *
 * Both link straight to the Stripe-hosted billing portal so the user can fix
 * the issue in one click without logging in to PayShield.
 */

const btn = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;padding:12px 24px;background:#6750A4;color:#fff;border-radius:8px;text-decoration:none;font-weight:600">${label}</a>`;

export function paymentFailedEmail(opts: {
  portalUrl: string;
  amount?: string;
  attemptCount?: number;
  nextAttemptAt?: string | null;
}) {
  const { portalUrl, amount, attemptCount, nextAttemptAt } = opts;
  const isFinal = (attemptCount ?? 0) >= 3;

  return {
    subject: isFinal
      ? "Last attempt — update your card to keep PayShield Pro"
      : "Your PayShield Pro payment didn't go through",
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;color:#1C1B1F">
        <h1 style="font-size:22px;margin-bottom:8px">${
          isFinal ? "Last attempt — your account will pause soon" : "Quick payment fix needed"
        }</h1>
        <p>Your most recent PayShield Pro charge${
          amount ? ` of <strong>${amount}</strong>` : ""
        } didn't go through.</p>
        <p>This usually means the card on file expired, was replaced, or hit a temporary limit. It happens — fixing it takes about 30 seconds.</p>
        ${
          nextAttemptAt
            ? `<p>We'll automatically retry the charge on <strong>${nextAttemptAt}</strong>. Updating your card before then avoids any interruption.</p>`
            : ""
        }
        <p style="margin-top:24px">${btn(portalUrl, "Update payment method")}</p>
        <p style="margin-top:24px;font-size:13px;color:#79747E">
          ${
            isFinal
              ? "If the next attempt fails too, your account will downgrade to the free tier — your data and invoices stay intact, but the 5-stage escalation engine pauses on Pro features."
              : "If you've already updated the card, you can ignore this email."
          }
        </p>
        <p style="margin-top:8px;font-size:13px;color:#79747E">Reply to this email if anything looks wrong — we read every reply.</p>
      </div>`,
  };
}

export function cardExpiringEmail(opts: {
  portalUrl: string;
  last4?: string;
  brand?: string;
  expMonth?: number;
  expYear?: number;
}) {
  const { portalUrl, last4, brand, expMonth, expYear } = opts;
  const cardLabel = brand && last4 ? `${brand} •••• ${last4}` : "your card";
  const expLabel =
    expMonth && expYear
      ? ` on ${String(expMonth).padStart(2, "0")}/${String(expYear).slice(-2)}`
      : "";

  return {
    subject: "Your card on file expires soon",
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;color:#1C1B1F">
        <h1 style="font-size:22px;margin-bottom:8px">Heads up: ${cardLabel} expires${expLabel}</h1>
        <p>To keep PayShield Pro running without interruption, swap in your new card before then.</p>
        <p>Most issuers send the replacement card automatically — it&rsquo;s usually a quick number and CVV update.</p>
        <p style="margin-top:24px">${btn(portalUrl, "Update card on file")}</p>
        <p style="margin-top:24px;font-size:13px;color:#79747E">No rush — this is just a courtesy heads-up so you&rsquo;re not surprised by a failed charge later.</p>
      </div>`,
  };
}
