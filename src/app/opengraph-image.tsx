import { ImageResponse } from "next/og";

// Default 1200x630 OG card for every page that doesn't define its own
// `opengraph-image.tsx`. Generated at request time by Next's ImageResponse
// (Satori under the hood). This replaces the `/og-image.png` TODO in
// `src/app/layout.tsx` — crawlers now get a real 1200x630 branded card
// instead of a letterboxed logo.
//
// Per-route override: drop an `opengraph-image.tsx` into the route folder
// (e.g. `src/app/tools/demand-letter/opengraph-image.tsx`) and export a
// default function that returns an `ImageResponse`. Next will wire it into
// that route's OG/Twitter metadata automatically.

export const alt = "PayShield — The OS for freelancers";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "80px",
          background:
            "linear-gradient(135deg, #0a0a0a 0%, #1a0a2e 50%, #0a0a0a 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            fontSize: "32px",
            fontWeight: 600,
            letterSpacing: "-0.02em",
          }}
        >
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "12px",
              background:
                "linear-gradient(135deg, #a855f7 0%, #7c3aed 100%)",
              display: "flex",
            }}
          />
          PayShield
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          <div
            style={{
              fontSize: "88px",
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: "-0.04em",
              maxWidth: "900px",
            }}
          >
            The OS for freelancers.
          </div>
          <div
            style={{
              fontSize: "32px",
              color: "#a1a1aa",
              lineHeight: 1.3,
              maxWidth: "900px",
            }}
          >
            Invoicing, contracts, proposals, and client portals.
            One platform. Zero fees.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "22px",
            color: "#71717a",
            fontFamily: "monospace",
          }}
        >
          <span>payshield.app</span>
          <span>// built for the independent</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
