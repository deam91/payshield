import { getPostBySlug } from "@/lib/blog/loader";
import { ImageResponse } from "next/og";

// Dynamic OG card for each blog post. Follows the same visual language as the
// root `src/app/opengraph-image.tsx` (dark gradient, purple accent, monospace
// footer) but renders the post title, description, and tags.

export const alt = "PayShield Blog";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  // Fallback for unknown slugs — matches root OG so crawlers always get a
  // valid image instead of a 404.
  const title = post?.title ?? "PayShield Blog";
  const description =
    post?.description ?? "Guides, playbooks, and tools for freelancers who actually get paid.";
  const tags = post?.tags?.slice(0, 3) ?? [];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 80px",
          background:
            "linear-gradient(135deg, #0a0a0a 0%, #1a0a2e 50%, #0a0a0a 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top: brand + blog badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              fontSize: "26px",
              fontWeight: 600,
              letterSpacing: "-0.02em",
            }}
          >
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background:
                  "linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)",
                display: "flex",
              }}
            />
            PayShield
          </div>
          <div
            style={{
              fontSize: "16px",
              color: "#a1a1aa",
              fontFamily: "monospace",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
            }}
          >
            // blog
          </div>
        </div>

        {/* Middle: post title + description */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div
            style={{
              fontSize: title.length > 60 ? "48px" : "56px",
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
              maxWidth: "1000px",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {title.length > 80 ? `${title.slice(0, 77)}...` : title}
          </div>
          <div
            style={{
              fontSize: "24px",
              color: "#a1a1aa",
              lineHeight: 1.4,
              maxWidth: "900px",
            }}
          >
            {description.length > 120
              ? `${description.slice(0, 117)}...`
              : description}
          </div>
        </div>

        {/* Bottom: tags + URL */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", gap: "8px" }}>
            {tags.map((tag) => (
              <div
                key={tag}
                style={{
                  fontSize: "14px",
                  color: "#c4b5fd",
                  background: "rgba(139, 92, 246, 0.15)",
                  border: "1px solid rgba(139, 92, 246, 0.3)",
                  borderRadius: "6px",
                  padding: "4px 12px",
                  fontFamily: "monospace",
                }}
              >
                {tag}
              </div>
            ))}
          </div>
          <div
            style={{
              fontSize: "18px",
              color: "#71717a",
              fontFamily: "monospace",
            }}
          >
            payshield.app/blog
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
