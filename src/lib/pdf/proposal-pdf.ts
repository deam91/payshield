import { jsPDF } from "jspdf";
import type { Proposal, Profile } from "@/types";

function fmtCurrency(amount: number, currency = "EUR"): string {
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

const PAGE_MAX_Y = 270;

export function generateProposalPdf(
  proposal: Proposal,
  profile: Profile,
  currency = "EUR"
): ArrayBuffer {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  const rightEdge = pageWidth - margin;
  const maxWidth = pageWidth - margin * 2;

  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > PAGE_MAX_Y) {
      doc.addPage();
      y = margin;
    }
  };

  const businessName = profile.business_name || profile.display_name || "My Business";

  // --- Header: Business info (left) + PROPOSAL (right) ---
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text(businessName, margin, y);

  doc.setFontSize(28);
  doc.setFont("courier", "normal");
  doc.text("PROPOSAL", rightEdge, y, { align: "right" });

  y += 8;
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120, 120, 120);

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

  // Right side: dates
  let ry = margin + 8;
  doc.text(`Issued: ${fmtDate(proposal.created_at)}`, rightEdge, ry, { align: "right" });
  if (proposal.expires_at) {
    ry += 5;
    doc.text(`Valid until: ${fmtDate(proposal.expires_at)}`, rightEdge, ry, { align: "right" });
  }
  if (proposal.timeline_weeks) {
    ry += 5;
    doc.text(`Timeline: ${proposal.timeline_weeks} weeks`, rightEdge, ry, { align: "right" });
  }

  doc.setTextColor(0, 0, 0);
  y = Math.max(y, ry) + 10;

  // --- Prepared For ---
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(160, 160, 160);
  doc.text("PREPARED FOR", margin, y);
  doc.setTextColor(0, 0, 0);

  y += 6;
  if (proposal.client) {
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text(proposal.client.name, margin, y);
    y += 6;

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    if (proposal.client.company) {
      doc.text(proposal.client.company, margin, y);
      y += 5;
    }
    if (proposal.client.email) {
      doc.text(proposal.client.email, margin, y);
      y += 5;
    }
    doc.setTextColor(0, 0, 0);
  } else {
    doc.setFontSize(10);
    doc.setTextColor(160, 160, 160);
    doc.text("No client", margin, y);
    doc.setTextColor(0, 0, 0);
    y += 5;
  }

  y += 8;

  // --- Title ---
  ensureSpace(14);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  const titleLines: string[] = doc.splitTextToSize(proposal.title || "Untitled Proposal", maxWidth);
  for (const line of titleLines) {
    ensureSpace(8);
    doc.text(line, margin, y);
    y += 7;
  }
  y += 4;

  // --- Helper: section header + body paragraph ---
  const section = (label: string, body: string | null | undefined) => {
    if (!body || !body.trim()) return;
    ensureSpace(14);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(160, 160, 160);
    doc.text(label, margin, y);
    doc.setTextColor(0, 0, 0);
    y += 6;

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    const paragraphs = body.split(/\n{2,}/);
    for (const p of paragraphs) {
      const wrapped: string[] = doc.splitTextToSize(p.replace(/\n/g, " "), maxWidth);
      for (const line of wrapped) {
        ensureSpace(5);
        doc.text(line, margin, y);
        y += 5;
      }
      y += 3;
    }
    doc.setTextColor(0, 0, 0);
    y += 3;
  };

  section("INTRODUCTION", proposal.intro);
  section("SCOPE OF WORK", proposal.scope);

  // --- Milestones ---
  if (proposal.milestones && proposal.milestones.length > 0) {
    ensureSpace(14);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(160, 160, 160);
    doc.text("MILESTONES", margin, y);
    doc.setTextColor(0, 0, 0);
    y += 6;

    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.5);
    doc.line(margin, y, rightEdge, y);
    y += 5;

    for (const ms of proposal.milestones) {
      const titleLines: string[] = doc.splitTextToSize(ms.title || "Untitled milestone", maxWidth - 40);
      const deliverableLines: string[] = ms.deliverable
        ? doc.splitTextToSize(ms.deliverable, maxWidth - 40)
        : [];
      const rowHeight = titleLines.length * 5 + deliverableLines.length * 4.5 + 6;
      ensureSpace(rowHeight);

      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.text(titleLines, margin, y);

      doc.setFont("courier", "normal");
      doc.text(fmtCurrency(ms.amount, currency), rightEdge, y, { align: "right" });

      y += titleLines.length * 5;

      if (deliverableLines.length > 0) {
        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(120, 120, 120);
        doc.text(deliverableLines, margin, y);
        doc.setTextColor(0, 0, 0);
        y += deliverableLines.length * 4.5;
      }

      if (ms.due_date) {
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(150, 150, 150);
        doc.text(`Due ${fmtDate(ms.due_date)}`, margin, y);
        doc.setTextColor(0, 0, 0);
        y += 4;
      }

      doc.setDrawColor(245, 245, 245);
      doc.line(margin, y, rightEdge, y);
      y += 4;
    }
  }

  // --- Pricing breakdown ---
  const milestonesTotal = (proposal.milestones ?? []).reduce((sum, m) => sum + (m.amount || 0), 0);
  const breakdownTotal = (proposal.pricing_breakdown ?? []).reduce((sum, b) => sum + (b.amount || 0), 0);
  const hasBreakdown = (proposal.pricing_breakdown ?? []).length > 0;
  const total = hasBreakdown ? breakdownTotal : milestonesTotal;

  if (hasBreakdown) {
    y += 4;
    ensureSpace(20);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(160, 160, 160);
    doc.text("PRICING", margin, y);
    doc.setTextColor(0, 0, 0);
    y += 6;

    for (const item of proposal.pricing_breakdown) {
      ensureSpace(6);
      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.text(item.label, margin, y);
      doc.setFont("courier", "normal");
      doc.text(fmtCurrency(item.amount, currency), rightEdge, y, { align: "right" });
      y += 5;
      if (item.notes) {
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(150, 150, 150);
        const notes: string[] = doc.splitTextToSize(item.notes, maxWidth - 30);
        for (const nl of notes) {
          ensureSpace(4);
          doc.text(nl, margin, y);
          y += 4;
        }
        doc.setTextColor(0, 0, 0);
      }
    }
  }

  // --- Total ---
  ensureSpace(18);
  y += 4;
  const summaryX = rightEdge - 60;
  doc.setDrawColor(230, 230, 230);
  doc.line(summaryX, y, rightEdge, y);
  y += 7;
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Total", summaryX, y);
  doc.setFont("courier", "bold");
  doc.text(fmtCurrency(total, currency), rightEdge, y, { align: "right" });

  // --- Footer: generated-by line on every page ---
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(180, 180, 180);
    doc.text(
      `Page ${i} of ${pageCount}`,
      rightEdge,
      287,
      { align: "right" }
    );
    doc.setTextColor(0, 0, 0);
  }

  return doc.output("arraybuffer");
}
