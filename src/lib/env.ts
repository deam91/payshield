import { z } from "zod/v4";

const serverSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  STRIPE_SECRET_KEY: z.string().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),
  NEXT_PUBLIC_APP_URL: z.url(),

  // Optional
  RESEND_FROM_EMAIL: z.string().optional(),
  DOCUSIGN_CLIENT_ID: z.string().optional(),
  DOCUSIGN_CLIENT_SECRET: z.string().optional(),
  DOCUSIGN_WEBHOOK_SECRET: z.string().optional(),
  DOCUSIGN_ACCOUNT_ID: z.string().optional(),
  DOCUSIGN_BASE_URL: z.string().optional(),
  NEXT_PUBLIC_DOCUSIGN_CLIENT_ID: z.string().optional(),
  DROPBOX_SIGN_CLIENT_ID: z.string().optional(),
  DROPBOX_SIGN_CLIENT_SECRET: z.string().optional(),
  DROPBOX_SIGN_API_KEY: z.string().optional(),
  NEXT_PUBLIC_DROPBOX_SIGN_CLIENT_ID: z.string().optional(),
  STRIPE_PRICE_PRO_MONTHLY: z.string().optional(),
  STRIPE_PRICE_PRO_YEARLY: z.string().optional(),
  RESEND_WEBHOOK_SECRET: z.string().optional(),
  CRON_SECRET: z.string().min(1),

  // Comma-separated list of emails granted access to /admin/* pages.
  ADMIN_EMAILS: z.string().optional(),

  // When "true", the app is in pre-launch waitlist mode: only the landing page,
  // marketing routes, and public token-auth routes are reachable. Authed routes
  // (dashboard, login, signup, etc.) redirect to "/" unless the user is signed
  // in with an ADMIN_EMAILS address.
  WAITLIST_MODE: z.enum(["true", "false"]).optional(),
});

function parseEnv() {
  const result = serverSchema.safeParse(process.env);
  if (!result.success) {
    const formatted = z.prettifyError(result.error);
    console.error("❌ Invalid environment variables:\n", formatted);
    throw new Error("Invalid environment variables");
  }
  return result.data;
}

export const env = parseEnv();
