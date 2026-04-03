import { jsPDF } from "jspdf";

function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ");
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, ""));
}

function extractTagContent(segment: string): { tag: string; text: string } {
  // segment starts after the leading '<' has been split away
  // format: "tagname ...attrs>rest of text"
  const gtIndex = segment.indexOf(">");
  if (gtIndex === -1) return { tag: "", text: segment };

  const tagPart = segment.slice(0, gtIndex).trim().toLowerCase();
  const text = segment.slice(gtIndex + 1);

  // Extract base tag name (strip attributes)
  const tagName = tagPart.split(/[\s/]/)[0];
  return { tag: tagName, text };
}

interface TableRow {
  cells: string[];
  isHeader: boolean;
}

function parseTableRows(html: string): TableRow[] {
  const rows: TableRow[] = [];
  const rowMatches = html.match(/<tr[^>]*>([\s\S]*?)<\/tr>/gi) ?? [];
  for (const row of rowMatches) {
    const isHeader = /<th/i.test(row);
    const cellMatches = row.match(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi) ?? [];
    const cells = cellMatches.map((cell) => stripTags(cell).trim());
    rows.push({ cells, isHeader });
  }
  return rows;
}

export function generateHtmlPdf(html: string): ArrayBuffer {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  function checkPageBreak(needed = 6) {
    if (y + needed > 270) {
      doc.addPage();
      y = margin;
    }
  }

  function renderText(
    text: string,
    fontSize: number,
    fontStyle: "normal" | "bold" | "italic" | "bolditalic",
    extraSpacing = 0,
    color: [number, number, number] = [0, 0, 0]
  ) {
    const clean = decodeEntities(text.replace(/<[^>]+>/g, "")).trim();
    if (!clean) return;
    doc.setFontSize(fontSize);
    doc.setFont("helvetica", fontStyle);
    doc.setTextColor(color[0], color[1], color[2]);
    const wrapped = doc.splitTextToSize(clean, maxWidth);
    for (const line of wrapped) {
      checkPageBreak(fontSize * 0.4 + extraSpacing);
      doc.text(line, margin, y);
      y += fontSize * 0.4 + extraSpacing;
    }
    doc.setTextColor(0, 0, 0);
  }

  // Normalise: collapse whitespace between tags
  const normalised = html.replace(/\s+/g, " ").trim();

  // Split by '<' to get segments; first segment is plain text before any tag
  const segments = normalised.split("<");

  let inTable = false;
  let tableHtml = "";
  let inList = false;
  let listType: "ul" | "ol" = "ul";
  let listCounter = 0;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];

    if (i === 0) {
      // Plain text before any tag
      const text = decodeEntities(seg).trim();
      if (text) {
        renderText(text, 10, "normal", 1);
      }
      continue;
    }

    const { tag, text } = extractTagContent(seg);
    const isClosing = tag.startsWith("/");
    const baseTag = isClosing ? tag.slice(1) : tag;

    // --- Table accumulation ---
    if (baseTag === "table" && !isClosing) {
      inTable = true;
      tableHtml = "";
      continue;
    }
    if (baseTag === "table" && isClosing) {
      inTable = false;
      // Render accumulated table
      const rows = parseTableRows(tableHtml);
      if (rows.length > 0) {
        const colCount = Math.max(...rows.map((r) => r.cells.length));
        const colWidth = maxWidth / colCount;
        for (const row of rows) {
          checkPageBreak(8);
          doc.setFontSize(9);
          doc.setFont("helvetica", row.isHeader ? "bold" : "normal");
          for (let c = 0; c < row.cells.length; c++) {
            const cx = margin + c * colWidth;
            const cellText = doc.splitTextToSize(row.cells[c], colWidth - 2);
            doc.text(cellText[0] ?? "", cx, y);
          }
          y += 6;
        }
        y += 4;
      }
      tableHtml = "";
      continue;
    }
    if (inTable) {
      tableHtml += "<" + seg;
      continue;
    }

    // --- List tracking ---
    if ((baseTag === "ul" || baseTag === "ol") && !isClosing) {
      inList = true;
      listType = baseTag as "ul" | "ol";
      listCounter = 0;
      continue;
    }
    if ((baseTag === "ul" || baseTag === "ol") && isClosing) {
      inList = false;
      y += 2;
      continue;
    }

    // --- Headings ---
    if (baseTag === "h1" && !isClosing) {
      y += 4;
      renderText(text, 18, "bold", 2);
      continue;
    }
    if (baseTag === "h2" && !isClosing) {
      y += 3;
      renderText(text, 14, "bold", 2);
      continue;
    }
    if (baseTag === "h3" && !isClosing) {
      y += 2;
      renderText(text, 12, "bold", 1);
      continue;
    }

    // --- Paragraph ---
    if (baseTag === "p" && !isClosing) {
      const clean = decodeEntities(stripTags(text)).trim();
      if (clean) {
        checkPageBreak(6);
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        const wrapped = doc.splitTextToSize(clean, maxWidth);
        for (const line of wrapped) {
          checkPageBreak(5);
          doc.text(line, margin, y);
          y += 5;
        }
      }
      y += 2;
      continue;
    }

    // --- List items ---
    if (baseTag === "li" && !isClosing) {
      listCounter++;
      const clean = decodeEntities(stripTags(text)).trim();
      if (clean) {
        checkPageBreak(6);
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        const bullet = listType === "ol" ? `${listCounter}.` : "\u2022";
        const indent = margin + 5;
        const itemWidth = maxWidth - 5;
        doc.text(bullet, margin, y);
        const wrapped = doc.splitTextToSize(clean, itemWidth);
        for (let li = 0; li < wrapped.length; li++) {
          checkPageBreak(5);
          doc.text(wrapped[li], indent, y);
          y += 5;
        }
      }
      continue;
    }

    // --- Horizontal rule ---
    if (baseTag === "hr") {
      checkPageBreak(6);
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.3);
      doc.line(margin, y, pageWidth - margin, y);
      y += 6;
      continue;
    }

    // --- Strong / bold inline (standalone, not inside p) ---
    if ((baseTag === "strong" || baseTag === "b") && !isClosing) {
      const clean = decodeEntities(stripTags(text)).trim();
      if (clean) {
        renderText(clean, 10, "bold", 1);
      }
      continue;
    }

    // --- Em / italic inline ---
    if ((baseTag === "em" || baseTag === "i") && !isClosing) {
      const clean = decodeEntities(stripTags(text)).trim();
      if (clean) {
        renderText(clean, 10, "italic", 1);
      }
      continue;
    }

    // --- Line break ---
    if (baseTag === "br") {
      y += 4;
      continue;
    }

    // --- Closing tags we can skip (headings, p, li already handled on open) ---
    if (isClosing) {
      continue;
    }

    // --- Fallback: render any remaining text content ---
    const fallbackText = decodeEntities(stripTags(text)).trim();
    if (fallbackText && !inTable) {
      checkPageBreak(6);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      const wrapped = doc.splitTextToSize(fallbackText, maxWidth);
      for (const line of wrapped) {
        checkPageBreak(5);
        doc.text(line, margin, y);
        y += 5;
      }
    }
  }

  return doc.output("arraybuffer");
}
