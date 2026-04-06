import { jsPDF } from "jspdf";
import type { Contract } from "@/types";

export function generateContractPdf(contract: Contract): ArrayBuffer {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const lines = contract.content_md.split("\n");

  for (const line of lines) {
    if (y > 270) {
      doc.addPage();
      y = margin;
    }

    const trimmed = line.trim();

    if (trimmed.startsWith("# ")) {
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      doc.text(trimmed.slice(2), margin, y);
      y += 10;
    } else if (trimmed.startsWith("## ")) {
      doc.setFontSize(14);
      doc.setFont("helvetica", "bold");
      doc.text(trimmed.slice(3), margin, y);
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
      const clean = trimmed
        .replace(/\*\*(.*?)\*\*/g, "$1")
        .replace(/\*(.*?)\*/g, "$1")
        .replace(/__(.*?)__/g, "$1")
        .replace(/_(.*?)_/g, "$1")
        .replace(/~~(.*?)~~/g, "$1")
        .replace(/`(.*?)`/g, "$1")
        .replace(/^\s*[-*+]\s+/, "\u2022 ")
        .replace(/^\s*\d+\.\s+/, (m) => m.trim() + " ");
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

  return doc.output("arraybuffer");
}
