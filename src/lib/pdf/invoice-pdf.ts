import type { Invoice, Profile } from "@/types";
import { jsPDF } from "jspdf";

function fmtCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

function fmtDate(dateStr: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(dateStr));
}

async function fetchImageAsBase64(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    const contentType = res.headers.get("content-type") || "image/png";
    const base64 = Buffer.from(buffer).toString("base64");
    return `data:${contentType};base64,${base64}`;
  } catch {
    return null;
  }
}

export async function generateInvoicePdf(
  invoice: Invoice,
  profile: Profile
): Promise<ArrayBuffer> {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const rightEdge = pageWidth - margin;

  let y = margin;

  const businessName = profile.business_name || "My Business";
  const photoUrl = profile.business_photo_url ?? profile.logo_url;

  // --- Header: Business photo + name (left) + INVOICE (right) ---
  const imgSize = 18;
  let hasImage = false;
  if (photoUrl) {
    const imgData = await fetchImageAsBase64(photoUrl);
    if (imgData) {
      doc.addImage(imgData, margin, y - 4, imgSize, imgSize);
      hasImage = true;
    }
  }

  doc.setFontSize(28);
  doc.setFont("courier", "normal");
  doc.text("INVOICE", rightEdge, y, { align: "right" });

  // Push everything below the image
  if (hasImage) {
    y = margin - 4 + imgSize + 8;
  }

  // Business name
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text(businessName, margin, y);

  y += 8;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120, 120, 120);

  // Business address + contact
  if (profile.address_line1) {
    doc.text(profile.address_line1, margin, y);
    y += 4;
  }
  if (profile.address_line2) {
    doc.text(profile.address_line2, margin, y);
    y += 4;
  }
  if (profile.country) {
    doc.text(profile.country, margin, y);
    y += 4;
  }
  if (profile.email) {
    doc.text(profile.email, margin, y);
    y += 4;
  }
  if (profile.phone) {
    doc.text(profile.phone, margin, y);
    y += 4;
  }
  if (profile.tax_id) {
    doc.text(`Tax ID: ${profile.tax_id}`, margin, y);
    y += 4;
  }

  // Right side: dates + invoice number
  let ry = margin + 8;
  doc.text(`Issued: ${fmtDate(invoice.created_at)}`, rightEdge, ry, { align: "right" });
  ry += 5;
  doc.text(`Due: ${fmtDate(invoice.due_date)}`, rightEdge, ry, { align: "right" });
  if (invoice.supply_date) {
    ry += 5;
    doc.text(`Service Date: ${fmtDate(invoice.supply_date)}`, rightEdge, ry, { align: "right" });
  }
  ry += 5;
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text(invoice.invoice_number, rightEdge, ry, { align: "right" });

  doc.setTextColor(0, 0, 0);
  y = Math.max(y, ry) + 10;

  // --- Bill To ---
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(160, 160, 160);
  doc.text("BILL TO", margin, y);
  doc.setTextColor(0, 0, 0);

  y += 6;
  if (invoice.client) {
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text(invoice.client.name, margin, y);
    y += 6;

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    if (invoice.client.company) {
      doc.text(invoice.client.company, margin, y);
      y += 5;
    }
    if (invoice.client.address_line1) {
      doc.text(invoice.client.address_line1, margin, y);
      y += 5;
    }
    if (invoice.client.address_line2) {
      doc.text(invoice.client.address_line2, margin, y);
      y += 5;
    }
    if (invoice.client.country) {
      doc.text(invoice.client.country, margin, y);
      y += 5;
    }
    doc.text(invoice.client.email, margin, y);
    doc.setTextColor(0, 0, 0);
  } else {
    doc.setFontSize(10);
    doc.setTextColor(160, 160, 160);
    doc.text("No client", margin, y);
    doc.setTextColor(0, 0, 0);
  }

  // --- Line Items Table ---
  y += 18;

  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(160, 160, 160);
  doc.text("DESCRIPTION", margin, y);
  doc.text("QTY", margin + 100, y, { align: "right" });
  doc.text("RATE", margin + 125, y, { align: "right" });
  doc.text("AMOUNT", rightEdge, y, { align: "right" });
  doc.setTextColor(0, 0, 0);

  y += 2;
  doc.setDrawColor(230, 230, 230);
  doc.setLineWidth(0.5);
  doc.line(margin, y, rightEdge, y);
  y += 6;

  const descColWidth = 88; // mm - leaves room before QTY column at margin+100
  const lineH = 5;

  for (const item of invoice.line_items) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    const descLines: string[] = doc.splitTextToSize(item.description || "Untitled", descColWidth);
    const itemHeight = descLines.length * lineH + 8; // text + separator gap

    if (y + itemHeight > 270) {
      doc.addPage();
      y = margin;
    }

    // Description (may wrap)
    doc.text(descLines, margin, y);

    // QTY / RATE / AMOUNT aligned to first line
    doc.setFont("helvetica", "normal");
    doc.text(String(item.quantity), margin + 100, y, { align: "right" });

    doc.setFont("courier", "normal");
    doc.text(fmtCurrency(item.rate, invoice.currency), margin + 125, y, { align: "right" });
    doc.text(fmtCurrency(item.amount, invoice.currency), rightEdge, y, { align: "right" });

    y += descLines.length * lineH;
    doc.setDrawColor(245, 245, 245);
    doc.line(margin, y, rightEdge, y);
    y += 4;
  }

  // --- Summary ---
  y += 4;
  if (y > 240) {
    doc.addPage();
    y = margin;
  }

  const summaryX = rightEdge - 60;
  const subtotal = invoice.line_items.reduce((sum, item) => sum + item.amount, 0);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120, 120, 120);

  // Subtotal
  doc.text("Subtotal", summaryX, y);
  doc.setFont("courier", "normal");
  doc.text(fmtCurrency(subtotal, invoice.currency), rightEdge, y, { align: "right" });

  // Discount
  if (invoice.discount_amount > 0) {
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.text("Discount", summaryX, y);
    doc.setFont("courier", "normal");
    doc.text(`-${fmtCurrency(invoice.discount_amount, invoice.currency)}`, rightEdge, y, { align: "right" });
  }

  // Tax
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.text(`Tax (${invoice.tax_rate}%)`, summaryX, y);
  doc.setFont("courier", "normal");
  doc.text(fmtCurrency(invoice.tax_amount, invoice.currency), rightEdge, y, { align: "right" });
  doc.setTextColor(0, 0, 0);

  // Total line
  y += 4;
  doc.setDrawColor(230, 230, 230);
  doc.line(summaryX, y, rightEdge, y);

  y += 7;
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Total", summaryX, y);
  doc.setFont("courier", "bold");
  doc.text(fmtCurrency(invoice.amount, invoice.currency), rightEdge, y, { align: "right" });

  // --- Notes ---
  if (invoice.notes) {
    y += 20;
    if (y > 260) {
      doc.addPage();
      y = margin;
    }
    doc.setDrawColor(245, 245, 245);
    doc.line(margin, y, rightEdge, y);
    y += 8;

    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(160, 160, 160);
    doc.text("NOTES", margin, y);
    doc.setTextColor(0, 0, 0);

    y += 6;
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(120, 120, 120);
    const wrapped = doc.splitTextToSize(invoice.notes, rightEdge - margin);
    for (const line of wrapped) {
      if (y > 275) {
        doc.addPage();
        y = margin;
      }
      doc.text(line, margin, y);
      y += 4.5;
    }
  }

  return doc.output("arraybuffer");
}
