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
  const { pathname } = request.nextUrl;

  const isAuthPage = pathname.startsWith("/auth/") || pathname === "/login" || pathname === "/signup";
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
    pathname.startsWith("/api/tools/") ||      // tool APIs (no auth, server-side validated)
    pathname.startsWith("/api/portal/") ||     // portal API (token-auth'd internally)
    pathname.startsWith("/api/proposals/view/") || // proposal view API (token-auth'd internally)
    pathname === "/api/auth/callback";            // OAuth callback (code exchange happens here)

  // Waitlist mode: lock the app to the landing page + public token routes.
  // Admins bypass so they can still reach /admin and the dashboard for testing.
  // The waitlist signup API stays open so the landing form keeps working.
  const waitlistMode = process.env.WAITLIST_MODE === "true";
  if (waitlistMode) {
    const isAdmin = isAdminEmail(user?.email);
    const isWaitlistApi = pathname === "/api/waitlist" || pathname.startsWith("/api/waitlist/");
    const isAdminRoute = pathname.startsWith("/admin");

    // Anyone (signed-out or not-admin) is allowed only on public marketing routes.
    if (!isAdmin && !isPublicPage && !isWaitlistApi) {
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

  if (user && isAuthPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
