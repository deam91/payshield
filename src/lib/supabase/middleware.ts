import { isAdminEmail } from "@/lib/admin";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll(); },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  const { pathname, searchParams } = request.nextUrl;

  // Defensive: if Supabase confirmation/recovery links land anywhere with a
  // ?code= param (because Site URL is misconfigured to "/" instead of the
  // callback), forward to /api/auth/callback so the code can be exchanged.
  // Preserve a `next` hint so the callback knows where to land after exchange
  // (e.g. /reset-password for password recovery).
  const code = searchParams.get("code");
  if (code && pathname !== "/api/auth/callback") {
    const url = request.nextUrl.clone();
    const next = searchParams.get("next") ?? (pathname !== "/" ? pathname : "");
    url.pathname = "/api/auth/callback";
    url.search = `?code=${encodeURIComponent(code)}${next ? `&next=${encodeURIComponent(next)}` : ""}`;
    return NextResponse.redirect(url);
  }

  const isAuthPage =
    pathname.startsWith("/auth/") ||
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password";

  // Reset-password is reached via a recovery-session cookie set by clicking
  // the email link, so the user is technically signed in when they arrive.
  // Don't bounce them to /dashboard before they can set a new password.
  const isPasswordRecovery = pathname === "/reset-password";
  const isPublicPage =
    pathname === "/" ||
    pathname === "/about" ||                   // public about page
    pathname === "/blog" ||                    // public blog index
    pathname.startsWith("/blog/") ||           // blog posts + /blog/rss.xml
    pathname.startsWith("/portal/") ||
    pathname.startsWith("/proposals/view/") ||
    pathname.startsWith("/p/") ||              // public profiles
    pathname === "/tools" ||                   // free public tools index
    pathname.startsWith("/tools/") ||          // free public tools (demand letter, etc.)
    pathname === "/compare" ||                  // comparison index
    pathname.startsWith("/compare/") ||        // comparison & alternatives pages
    pathname === "/guides/late-payment" ||     // public jurisdiction index
    pathname.startsWith("/guides/late-payment/") || // programmatic jurisdiction pages
    pathname === "/legal" ||                   // legal index
    pathname.startsWith("/legal/") ||          // legal notice, terms, privacy, cookies
    pathname.startsWith("/api/tools/") ||      // tool APIs (no auth, server-side validated)
    pathname.startsWith("/api/portal/") ||     // portal API (token-auth'd internally)
    pathname.startsWith("/api/proposals/view/") || // proposal view API (token-auth'd internally)
    pathname === "/api/leads" ||               // lead capture from free tools + landing (email + source validated, IP rate-limited to 5/hr server-side)
    pathname.startsWith("/api/leads/") ||
    pathname === "/api/auth/callback";            // OAuth callback (code exchange happens here)

  // WAITLIST_MODE: legacy flag from pre-launch. When "true", the app is
  // locked to the landing page + public token routes (used during the
  // closed-beta period). Admins bypass so they can still reach /admin and
  // the dashboard. The lead-capture API stays open so the landing form
  // keeps working. Now that we're live, this should normally be "false".
  const waitlistMode = process.env.WAITLIST_MODE === "true";
  if (waitlistMode) {
    const isAdmin = isAdminEmail(user?.email);
    const isLeadsApi = pathname === "/api/leads" || pathname.startsWith("/api/leads/");
    const isAdminRoute = pathname.startsWith("/admin");

    // Anyone (signed-out or not-admin) is allowed only on public marketing routes.
    if (!isAdmin && !isPublicPage && !isLeadsApi) {
      // Signed-out users on auth pages: let the page render so admins can sign in.
      if (isAuthPage && !user) {
        return supabaseResponse;
      }
      // Signed-out users on /admin/*: send them to /login to authenticate.
      if (isAdminRoute && !user) {
        const url = request.nextUrl.clone();
        url.pathname = "/login";
        return NextResponse.redirect(url);
      }
      // Signed-in non-admin: kill the session so they can't sit on a stale
      // auth cookie while the app is locked. signOut() writes cleared cookies
      // through the setAll() callback we passed to createServerClient, so
      // they land on supabaseResponse - we then carry them onto the redirect.
      if (user) {
        await supabase.auth.signOut();
      }
      const url = request.nextUrl.clone();
      url.pathname = "/";
      url.search = "";
      const redirectResponse = NextResponse.redirect(url);
      supabaseResponse.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
      });
      return redirectResponse;
    }
  }

  if (!user && !isAuthPage && !isPublicPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && isAuthPage && !isPasswordRecovery) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
