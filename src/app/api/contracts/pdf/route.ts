import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { jsPDF } from "jspdf";

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Missing contract id" }, { status: 400 });
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: contract, error } = await supabase
    .from("contracts")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !contract) {
    return NextResponse.json({ error: "Contract not found" }, { status: 404 });
  }

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const lines = (contract.content_md as string).split("\n");

  for (const line of lines) {
    // Check for page overflow
    if (y > 270) {
      doc.addPage();
      y = margin;
    }

    const trimmed = line.trim();

    if (trimmed.startsWith("# ")) {
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      const text = trimmed.slice(2);
      doc.text(text, margin, y);
      y += 10;
    } else if (trimmed.startsWith("## ")) {
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      const text = trimmed.slice(3);
      doc.text(text, margin, y);
      y += 8;
    } else if (trimmed.startsWith("---")) {
      doc.setDrawColor(200, 200, 200);
      doc.line(margin, y, pageWidth - margin, y);
      y += 6;
    } else if (trimmed === "") {
      y += 4;
    } else {
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      // Strip basic markdown bold markers for PDF
      const clean = trimmed.replace(/\*\*(.*?)\*\*/g, "$1");
      const wrapped = doc.splitTextToSize(clean, maxWidth);
      for (const wLine of wrapped) {
        if (y > 270) {
          doc.addPage();
          y = margin;
        }
        doc.text(wLine, margin, y);
        y += 5;
      }
    }
  }

  const pdfBuffer = doc.output("arraybuffer");

  const safeName = (contract.title as string)
    .replace(/[^a-zA-Z0-9-_ ]/g, "")
    .replace(/\s+/g, "-")
    .toLowerCase();

  return new NextResponse(pdfBuffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${safeName}.pdf"`,
    },
  });
}
