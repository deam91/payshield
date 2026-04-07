import { env } from "./env";

/**
 * Returns the lowercase set of admin email addresses configured via the
 * ADMIN_EMAILS env var (comma-separated). Empty set when unset.
 */
function getAdminEmails(): Set<string> {
  if (!env.ADMIN_EMAILS) return new Set();
  return new Set(
    env.ADMIN_EMAILS.split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return getAdminEmails().has(email.trim().toLowerCase());
}
