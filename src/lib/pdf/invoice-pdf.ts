import { jsPDF } from "jspdf";
import type { Invoice, Profile } from "@/types";

function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(dateStr));
}

export function generateInvoicePdf(
  invoice: Invoice,
  profile: Profile
): ArrayBuffer {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const rightEdge = pageWidth - margin;

  let y = margin;

  // --- Header: Business info (left) + INVOICE (right) ---
  const businessName = profile.business_name || "My Business";
  const businessEmail = profile.email || "";

  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text(businessName, margin, y);

  doc.setFontSize(28);
  doc.setFont("courier", "normal");
  doc.text("INVOICE", rightEdge, y, { align: "right" });

  y += 8;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120, 120, 120);
  if (businessEmail) {
    doc.text(businessEmail, margin, y);
  }

  doc.text(`Issued: ${formatDate(invoice.created_at)}`, rightEdge, y, {
    align: "right",
  });
  y += 5;
  doc.text(`Due: ${formatDate(invoice.due_date)}`, rightEdge, y, {
    align: "right",
  });

  y += 5;
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text(invoice.invoice_number, rightEdge, y, { align: "right" });

  doc.setTextColor(0, 0, 0);

  // --- Bill To ---
  y += 15;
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

  // Table header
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

  // Table rows
  for (const item of invoice.line_items) {
    if (y > 260) {
      doc.addPage();
      y = margin;
    }

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(item.description || "Untitled", margin, y);

    doc.setFont("helvetica", "normal");
    doc.text(String(item.quantity), margin + 100, y, { align: "right" });

    doc.setFont("courier", "normal");
    doc.setFontSize(10);
    doc.text(
      formatCurrency(item.rate, invoice.currency),
      margin + 125,
      y,
      { align: "right" }
    );
    doc.text(formatCurrency(item.amount, invoice.currency), rightEdge, y, {
      align: "right",
    });

    y += 4;
    doc.setDrawColor(245, 245, 245);
    doc.line(margin, y, rightEdge, y);
    y += 8;
  }

  // --- Summary ---
  y += 4;
  const summaryX = rightEdge - 60;

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120, 120, 120);
  doc.text("Subtotal", summaryX, y);
  doc.setFont("courier", "normal");
  doc.text(
    formatCurrency(invoice.amount, invoice.currency),
    rightEdge,
    y,
    { align: "right" }
  );

  y += 6;
  doc.text("Tax (0%)", summaryX, y);
  doc.text("$0.00", rightEdge, y, { align: "right" });
  doc.setTextColor(0, 0, 0);

  y += 4;
  doc.setDrawColor(230, 230, 230);
  doc.line(summaryX, y, rightEdge, y);

  y += 7;
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Total", summaryX, y);
  doc.setFont("courier", "bold");
  doc.text(
    formatCurrency(invoice.amount, invoice.currency),
    rightEdge,
    y,
    { align: "right" }
  );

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
