import { env } from "@/lib/env";
import { sendEmail } from "@/lib/resend";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

const ALLOWED_CATEGORIES = ["bug", "feature"] as const;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_TITLE_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 2000;

function feedbackNotificationHtml(fields: {
  email: string;
  category: string;
  title: string;
  description: string;
  pageUrl: string;
  screenshotUrl: string | null;
  createdAt: string;
  appUrl: string;
}): string {
  return `
    <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;color:#1C1B1F">
      <h1 style="font-size:18px;margin-bottom:4px">${fields.category === "bug" ? "Bug Report" : "Feature Request"}</h1>
      <p style="margin:0 0 16px;font-size:13px;color:#79747E">${fields.email} · ${fields.createdAt}</p>
      <p style="font-size:15px;font-weight:600;margin:0 0 4px">${fields.title}</p>
      <p style="font-size:14px;margin:0 0 16px;white-space:pre-wrap">${fields.description}</p>
      <p style="font-size:13px;color:#79747E;margin:0 0 4px">Page: ${fields.pageUrl}</p>
      ${fields.screenshotUrl ? `<p style="font-size:13px;color:#79747E;margin:0">📎 Screenshot attached — view in <a href="${fields.appUrl}/admin/feedback" style="color:#6750A4">admin panel</a></p>` : ""}
    </div>`;
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();

    const category = formData.get("category") as string | null;
    const title = (formData.get("title") as string | null)?.trim() ?? "";
    const description = (formData.get("description") as string | null)?.trim() ?? "";
    const pageUrl = (formData.get("page_url") as string | null)?.trim() ?? "";
    const screenshot = formData.get("screenshot") as File | null;

    if (!category || !(ALLOWED_CATEGORIES as readonly string[]).includes(category)) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }
    if (!title || title.length > MAX_TITLE_LENGTH) {
      return NextResponse.json({ error: "Title is required (max 120 characters)" }, { status: 400 });
    }
    if (!description || description.length > MAX_DESCRIPTION_LENGTH) {
      return NextResponse.json({ error: "Description is required (max 2000 characters)" }, { status: 400 });
    }
    if (!pageUrl) {
      return NextResponse.json({ error: "Page URL is required" }, { status: 400 });
    }
    // Only accept relative paths or URLs from our own app
    const appHost = new URL(env.NEXT_PUBLIC_APP_URL).host;
    const isRelative = pageUrl.startsWith("/");
    const isSameHost = (() => { try { return new URL(pageUrl).host === appHost; } catch { return false; } })();
    if (!isRelative && !isSameHost) {
      return NextResponse.json({ error: "Invalid page URL" }, { status: 400 });
    }

    let screenshotUrl: string | null = null;

    if (screenshot && screenshot.size > 0) {
      if (screenshot.size > MAX_FILE_SIZE) {
        return NextResponse.json({ error: "Screenshot must be under 5 MB" }, { status: 400 });
      }
      if (!ALLOWED_IMAGE_TYPES.includes(screenshot.type)) {
        return NextResponse.json({ error: "Screenshot must be JPG, PNG, or WebP" }, { status: 400 });
      }

      const path = `${user.id}/${Date.now()}-${screenshot.name}`;
      const { error: uploadError } = await supabase.storage
        .from("feedback")
        .upload(path, screenshot);

      if (uploadError) {
        return NextResponse.json({ error: "Failed to upload screenshot" }, { status: 500 });
      }

      screenshotUrl = path;
    }

    const { error: insertError } = await supabase.from("feedback").insert({
      user_id: user.id,
      category,
      title,
      description,
      screenshot_url: screenshotUrl,
      page_url: pageUrl,
    });

    if (insertError) {
      return NextResponse.json({ error: "Failed to save feedback" }, { status: 500 });
    }

    // Fire-and-forget email notification to admin.
    const adminEmails = env.ADMIN_EMAILS?.split(",").map((e) => e.trim()).filter(Boolean) ?? [];
    if (adminEmails.length > 0) {
      const now = new Date().toLocaleString();
      for (const adminEmail of adminEmails) {
        sendEmail({
          to: adminEmail,
          subject: `[PayShield Feedback] ${category}: ${title}`,
          html: feedbackNotificationHtml({
            email: user.email ?? "unknown",
            category,
            title,
            description,
            pageUrl,
            screenshotUrl,
            createdAt: now,
            appUrl: env.NEXT_PUBLIC_APP_URL,
          }),
        }).catch(() => {
          // Swallowed intentionally — feedback insert is the source of truth.
        });
      }
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
