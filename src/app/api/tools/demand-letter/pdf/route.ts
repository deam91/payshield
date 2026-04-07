import { NextResponse } from "next/server";
import { generateDemandLetterPdf } from "@/lib/demand-letters/pdf";

const MAX_HTML_BYTES = 50_000;

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { html?: unknown };
    const html = typeof body.html === "string" ? body.html : "";

    if (!html) {
      return NextResponse.json({ error: "Missing html" }, { status: 400 });
    }
    if (html.length > MAX_HTML_BYTES) {
      return NextResponse.json({ error: "Letter too large" }, { status: 413 });
    }
    // Defense-in-depth: block anyone trying to use this as an arbitrary HTML→PDF service.
    if (/<script/i.test(html)) {
      return NextResponse.json({ error: "Invalid html" }, { status: 400 });
    }

    const pdf = generateDemandLetterPdf(html);
    return new Response(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="demand-letter.pdf"',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal server error" },
      { status: 500 }
    );
  }
}
