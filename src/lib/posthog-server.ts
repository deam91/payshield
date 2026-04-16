/**
 * Minimal server-side PostHog capture. Used from webhook handlers and other
 * server contexts where the client SDK can't run. Fire-and-forget — never
 * blocks the calling handler on PostHog availability.
 */

const POSTHOG_HOST =
  process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";
const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY ?? "";

export async function captureServer(
  event: string,
  distinctId: string,
  properties: Record<string, unknown> = {}
): Promise<void> {
  if (!POSTHOG_KEY) return;
  try {
    await fetch(`${POSTHOG_HOST}/capture/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: POSTHOG_KEY,
        event,
        distinct_id: distinctId,
        properties: { source: "server", ...properties },
        timestamp: new Date().toISOString(),
      }),
    });
  } catch {
    // never let analytics block business logic
  }
}
