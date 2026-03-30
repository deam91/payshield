import { jsPDF } from "jspdf";

export function generateDemandLetterPdf(contentHtml: string): ArrayBuffer {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const margin = 25;
  const maxWidth = doc.internal.pageSize.getWidth() - margin * 2;

  const plainText = contentHtml
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  let y = margin;
  doc.setFontSize(11);
  doc.setFont("times", "normal");

  const lines = doc.splitTextToSize(plainText, maxWidth);
  for (const line of lines) {
    if (y > doc.internal.pageSize.getHeight() - margin) {
      doc.addPage();
      y = margin;
    }
    doc.text(line, margin, y);
    y += 6;
  }

  return doc.output("arraybuffer");
}
