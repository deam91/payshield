# Split-Pane PDF Viewer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the HTML invoice mockup and markdown contract view with an
always-visible split-pane layout: PDF on the left (9:16 portrait ratio), all
detail/action content on the right - applied to invoice pages, contract pages,
and the demand letter dialog.

**Architecture:** Two new shared components - `PdfPanel` (renders a PDF via
signed URL or HTML via srcdoc) and `DocumentViewerLayout` (two-column split
wrapper) - are composed into the existing `InvoiceDetailClient` and
`ContractDetailClient`. The demand letter dialog is widened and its edit step
gains an inline HTML preview via PdfPanel's srcdoc mode. No new API routes are
needed.

**Tech Stack:** React 19, Next.js App Router, TanStack Query v5, Tailwind CSS
v4, Heroicons 24/outline, shadcn/ui Dialog (already in codebase at
`src/components/ui/dialog.tsx`)

---

## File Map

| Action | File                                                  | Responsibility                                                                |
| ------ | ----------------------------------------------------- | ----------------------------------------------------------------------------- |
| Create | `src/components/ui/pdf-panel.tsx`                     | PDF viewer panel: header toolbar, iframe, generate trigger, fullscreen dialog |
| Create | `src/components/ui/document-viewer-layout.tsx`        | Two-column split wrapper: sticky left panel, scrollable right panel           |
| Modify | `src/components/invoices/invoice-detail-client.tsx`   | Use DocumentViewerLayout; PdfPanel left, all detail content right             |
| Modify | `src/components/contracts/contract-detail-client.tsx` | Same pattern for contracts                                                    |
| Modify | `src/components/invoices/demand-letter-dialog.tsx`    | Widen dialog; PdfPanel (srcdoc mode) in edit step                             |

---

## Task 1: Create PdfPanel component

**Files:**

- Create: `src/components/ui/pdf-panel.tsx`

**Background:**

- Signed URL endpoint: `GET /api/pdf/signed-url?path={encodedPath}` →
  `{ url: string }`
- Invoice PDF generate: `POST /api/invoice/generate-pdf` with `{ invoiceId }` →
  `{ pdf_url: string }`
- Contract PDF generate: `POST /api/contracts/generate-pdf` with
  `{ contractId }` → `{ pdf_url: string }`
- Topbar is `h-10` (2.5rem = 40px), no CSS variable exists yet
- Fullscreen uses the existing `<Dialog>` from `src/components/ui/dialog.tsx`
- Icons available: `ArrowsPointingOutIcon`, `ArrowDownTrayIcon`,
  `ArrowPathIcon`, `DocumentTextIcon` from `@heroicons/react/24/outline`

- [ ] **Step 1: Create the file with full implementation**

```tsx
"use client";

import { useEffect, useState } from "react";
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ArrowsPointingOutIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface PdfPanelProps {
  /** Shown in the toolbar header */
  title?: string;
  /** Supabase storage path (e.g. "userId/invoices/id.pdf"). null = not yet generated. */
  pdfUrl?: string | null;
  /** POST endpoint to generate the PDF when pdfUrl is null */
  generateEndpoint?: string;
  /** POST body for generation */
  generateBody?: Record<string, unknown>;
  /** Called with the new Supabase storage path after successful generation */
  onGenerated?: (pdfUrl: string) => void;
  /** Renders HTML directly via srcdoc (demand letter mode). Overrides pdfUrl. */
  htmlContent?: string;
  /** Show the title/download/fullscreen toolbar. Default: true */
  showToolbar?: boolean;
  className?: string;
}

export function PdfPanel({
  title,
  pdfUrl,
  generateEndpoint,
  generateBody,
  onGenerated,
  htmlContent,
  showToolbar = true,
  className,
}: PdfPanelProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [urlLoading, setUrlLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  // Fetch a signed URL whenever the stored pdfUrl changes
  useEffect(() => {
    if (!pdfUrl || htmlContent) return;
    setSignedUrl(null);
    setUrlLoading(true);
    fetch(`/api/pdf/signed-url?path=${encodeURIComponent(pdfUrl)}`)
      .then((r) => r.json())
      .then((d) => setSignedUrl(d.url ?? null))
      .catch(() => setSignedUrl(null))
      .finally(() => setUrlLoading(false));
  }, [pdfUrl, htmlContent]);

  async function handleGenerate() {
    if (!generateEndpoint) return;
    setGenerating(true);
    try {
      const res = await fetch(generateEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(generateBody ?? {}),
      });
      if (!res.ok) return;
      const data = await res.json();
      const url: string | undefined = data.pdf_url;
      if (url) onGenerated?.(url);
    } finally {
      setGenerating(false);
    }
  }

  async function handleDownload() {
    const src = signedUrl;
    if (!src) return;
    window.open(src, "_blank");
  }

  const iframeContent = htmlContent
    ? { srcdoc: htmlContent }
    : signedUrl
    ? { src: signedUrl }
    : null;

  const showGenerateButton = !htmlContent && !pdfUrl && !!generateEndpoint;

  const isLoading = urlLoading || generating;

  function IframeOrPlaceholder({ className: cls }: { className?: string }) {
    if (showGenerateButton) {
      return (
        <div
          className={cn(
            "flex flex-col items-center justify-center gap-4 bg-muted/30",
            cls,
          )}
        >
          <DocumentTextIcon className="size-12 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">No PDF generated yet</p>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {generating
              ? <ArrowPathIcon className="size-4 animate-spin" />
              : <DocumentTextIcon className="size-4" />}
            {generating ? "Generating…" : "Generate PDF"}
          </button>
        </div>
      );
    }

    if (isLoading && !iframeContent) {
      return <div className={cn("animate-pulse bg-muted/50", cls)} />;
    }

    if (iframeContent) {
      return (
        <iframe
          {...iframeContent}
          className={cn("w-full h-full border-0", cls)}
          title={title ?? "Document preview"}
        />
      );
    }

    return (
      <div className={cn("flex items-center justify-center bg-muted/30", cls)}>
        <p className="text-sm text-muted-foreground">Unable to load document</p>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col h-full bg-background", className)}>
      {showToolbar && (
        <div className="flex items-center gap-2 border-b border-border px-3 py-2 shrink-0">
          <DocumentTextIcon className="size-4 shrink-0 text-muted-foreground" />
          <span className="flex-1 truncate text-sm font-medium text-foreground">
            {title ?? "Document"}
          </span>
          <button
            onClick={handleDownload}
            disabled={!signedUrl}
            aria-label="Download PDF"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30 transition-colors"
          >
            <ArrowDownTrayIcon className="size-4" />
          </button>
          <button
            onClick={() => setFullscreen(true)}
            aria-label="Open fullscreen"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
          >
            <ArrowsPointingOutIcon className="size-4" />
          </button>
        </div>
      )}

      {/* Viewer area */}
      <div className="flex-1 overflow-hidden relative">
        <IframeOrPlaceholder className="absolute inset-0 w-full h-full" />
      </div>

      {/* Fullscreen dialog */}
      <Dialog open={fullscreen} onOpenChange={setFullscreen}>
        <DialogContent className="max-w-none w-[90vw] h-[90vh] p-0 flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2 shrink-0">
            <DocumentTextIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className="flex-1 truncate text-sm font-medium">
              {title ?? "Document"}
            </span>
            <button
              onClick={handleDownload}
              disabled={!signedUrl}
              aria-label="Download PDF"
              className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30 transition-colors"
            >
              <ArrowDownTrayIcon className="size-4" />
            </button>
          </div>
          <div className="flex-1 overflow-hidden">
            <IframeOrPlaceholder className="w-full h-full" />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
```

- [ ] **Step 2: Verify the file compiles (no TypeScript errors)**

```bash
cd /Users/deam/Documents/Work/personal/projects/AI/apps-ideas-research/payshield
npx tsc --noEmit 2>&1 | grep pdf-panel
```

Expected: no output (no errors).

- [ ] **Step 3: Commit**

```bash
git add src/components/ui/pdf-panel.tsx
git commit -m "feat: add PdfPanel component with signed URL, srcdoc, and fullscreen support"
```

---

## Task 2: Create DocumentViewerLayout component

**Files:**

- Create: `src/components/ui/document-viewer-layout.tsx`

**Background:**

- `main` in the dashboard layout has `p-6` (1.5rem). The layout wrapper uses
  `-mx-6 -mt-6 -mb-6` to cancel it and fill edge-to-edge.
- Topbar is `h-10` (2.5rem). Desktop layout height: `calc(100vh - 2.5rem)`.
- Left panel width (desktop): `calc((100vh - 2.5rem) * 9 / 16)` - derived from
  portrait 9:16 ratio.
- Mobile: left panel stacks on top, `aspect-[9/16] max-h-[50vh]` width=100%.
- CSS custom property `--pdf-w` is set inline on the outer div so the Tailwind
  arbitrary value `lg:w-[var(--pdf-w)]` works.

- [ ] **Step 1: Create the file**

```tsx
import { cn } from "@/lib/utils";

interface DocumentViewerLayoutProps {
  left: React.ReactNode;
  right: React.ReactNode;
  className?: string;
}

export function DocumentViewerLayout({
  left,
  right,
  className,
}: DocumentViewerLayoutProps) {
  return (
    <div
      className={cn(
        // Escape main's p-6, fill available space
        "-mx-6 -mt-6 -mb-6",
        // Mobile: column stack, scrollable
        "flex flex-col overflow-auto",
        // Desktop: row, fixed height, no body scroll
        "lg:flex-row lg:overflow-hidden lg:h-[calc(100vh-2.5rem)]",
        className,
      )}
      style={{
        "--pdf-w": "calc((100vh - 2.5rem) * 9 / 16)",
      } as React.CSSProperties}
    >
      {/* Left: PDF panel - portrait 9:16 */}
      <div
        className={cn(
          // Mobile: full width, aspect ratio capped at 50vh
          "w-full aspect-[9/16] max-h-[50vh] shrink-0 overflow-hidden border-b border-border",
          // Desktop: width from CSS var, full height
          "lg:aspect-auto lg:max-h-none lg:h-full lg:border-b-0 lg:border-r lg:w-[var(--pdf-w)]",
        )}
      >
        {left}
      </div>

      {/* Right: scrollable detail panel */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {right}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify compiles**

```bash
npx tsc --noEmit 2>&1 | grep document-viewer-layout
```

Expected: no output.

- [ ] **Step 3: Commit**

```bash
git add src/components/ui/document-viewer-layout.tsx
git commit -m "feat: add DocumentViewerLayout two-column split wrapper"
```

---

## Task 3: Integrate into InvoiceDetailClient

**Files:**

- Modify: `src/components/invoices/invoice-detail-client.tsx`

**Background:**

- `invoice.pdf_url` is the Supabase storage path
  (`userId/invoices/invoiceId.pdf`) or `null`.
- Generate endpoint: `POST /api/invoice/generate-pdf` with body `{ invoiceId }`
  → `{ pdf_url: string }`.
- On generation, update TanStack Query cache immediately with
  `queryClient.setQueryData`.
- The left column currently renders the paper invoice HTML (lines 102–272). This
  entire block is removed.
- The right sidebar (lines 274–479) moves into the DocumentViewerLayout's right
  slot.
- The page header (lines 69–97) also moves into the right slot (above the
  sidebar sections).
- Add `useQueryClient` import.
- The right panel needs `p-6 space-y-8` to restore the padding removed by
  DocumentViewerLayout.

- [ ] **Step 1: Replace the entire file content**

```tsx
"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import {
  fetchCurrentProfile,
  fetchInvoiceDetail,
  fetchInvoiceReminderStages,
} from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { InvoiceStatusBadge } from "@/components/invoices/invoice-status-badge";
import { InvoiceActions } from "@/components/invoices/invoice-actions";
import { ReminderTimeline } from "@/components/invoices/reminder-timeline";
import { EscalationActions } from "@/components/invoices/escalation-actions";
import { DemandLetterDialog } from "@/components/invoices/demand-letter-dialog";
import { ApplyLateFeeButton } from "@/components/invoices/apply-late-fee-button";
import { DocumentViewerLayout } from "@/components/ui/document-viewer-layout";
import { PdfPanel } from "@/components/ui/pdf-panel";
import { ArrowLeftIcon, EyeIcon } from "@heroicons/react/24/outline";
import { daysOverdue, formatCurrency, formatDate } from "@/lib/utils";

interface InvoiceDetailClientProps {
  id: string;
  userId: string;
}

function getRelativeTime(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffHours / 24);

  if (diffHours < 1) return "just now";
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(dateStr);
}

export function InvoiceDetailClient({ id, userId }: InvoiceDetailClientProps) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  const { data: invoice } = useQuery({
    queryKey: queryKeys.invoices.detail(id),
    queryFn: () => fetchInvoiceDetail(supabase, id),
  });

  const { data: profile } = useQuery({
    queryKey: queryKeys.profiles.current(),
    queryFn: () => fetchCurrentProfile(supabase, userId),
  });

  const { data: reminders = [] } = useQuery({
    queryKey: queryKeys.reminderStages.byInvoice(id),
    queryFn: () => fetchInvoiceReminderStages(supabase, id),
  });

  useRealtimeInvalidation(["invoices", "invoice_metrics", "reminder_stages"]);

  if (!invoice) return null;

  const overdueDays = daysOverdue(invoice.due_date);

  function handlePdfGenerated(pdfUrl: string) {
    queryClient.setQueryData(
      queryKeys.invoices.detail(id),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (old: any) => old ? { ...old, pdf_url: pdfUrl } : old,
    );
  }

  return (
    <DocumentViewerLayout
      left={
        <PdfPanel
          title={`${invoice.invoice_number}.pdf`}
          pdfUrl={invoice.pdf_url}
          generateEndpoint="/api/invoice/generate-pdf"
          generateBody={{ invoiceId: id }}
          onGenerated={handlePdfGenerated}
        />
      }
      right={
        <div className="p-6 space-y-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <nav className="flex items-center gap-2 text-muted-foreground mb-3">
                <Link
                  href="/invoices"
                  className="hover:text-primary transition-colors flex items-center gap-1"
                >
                  <ArrowLeftIcon className="size-4" />
                  <span className="text-sm font-medium">Invoices</span>
                </Link>
              </nav>
              <div className="flex items-center gap-4">
                <h1 className="text-3xl font-mono font-medium tracking-tight">
                  {invoice.invoice_number}
                </h1>
                <InvoiceStatusBadge status={invoice.status} />
              </div>
              {invoice.status === "overdue" && overdueDays > 0 && (
                <p className="text-sm text-destructive mt-1">
                  {overdueDays} day{overdueDays === 1 ? "" : "s"} overdue
                </p>
              )}
            </div>
            <div className="flex items-center gap-3">
              {(invoice.status === "overdue" || invoice.status === "sent" ||
                invoice.status === "viewed") && (
                <DemandLetterDialog invoiceId={id} />
              )}
              <InvoiceActions invoice={invoice} />
            </div>
          </div>

          {/* Activity Timeline */}
          <section className="bg-surface-low rounded-xl p-6">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-6">
              Activity
            </h3>
            <div className="relative space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[2px] before:bg-surface-highest">
              <div className="relative pl-8">
                <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-surface-highest border-4 border-surface-low" />
                <div className="text-sm font-semibold">Created</div>
                <div className="text-xs text-muted-foreground">
                  {formatDate(invoice.created_at)}
                </div>
              </div>

              {invoice.status !== "draft" && (
                <div className="relative pl-8">
                  <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-surface-highest border-4 border-surface-low" />
                  <div className="text-sm font-semibold">
                    Sent to {invoice.client?.email ?? "client"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatDate(invoice.created_at)}
                  </div>
                </div>
              )}

              {invoice.first_viewed_at && (
                <div className="relative pl-8">
                  <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-primary-container border-4 border-surface-low" />
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-primary">
                      Viewed by client
                    </span>
                    {invoice.view_count > 1 && (
                      <span className="px-1.5 py-0.5 rounded bg-primary/20 text-[10px] text-primary font-bold">
                        {invoice.view_count} times
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <EyeIcon className="size-3" />
                    {invoice.last_viewed_at
                      ? `Most recent: ${
                        getRelativeTime(invoice.last_viewed_at)
                      }`
                      : formatDate(invoice.first_viewed_at)}
                  </div>
                </div>
              )}

              {reminders
                .filter((r) => r.sent_at)
                .map((r) => (
                  <div key={r.id} className="relative pl-8">
                    <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-surface-highest border-4 border-surface-low" />
                    <div className="text-sm font-semibold">
                      Reminder Stage {r.stage_number} sent
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {formatDate(r.sent_at!)}
                    </div>
                  </div>
                ))}

              {invoice.status === "paid" && invoice.paid_date && (
                <div className="relative pl-8">
                  <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-tertiary border-4 border-surface-low" />
                  <div className="text-sm font-semibold text-tertiary">
                    Payment received
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatDate(invoice.paid_date)}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Reminders */}
          {reminders.length > 0 && (
            <section className="bg-surface-low rounded-xl p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  Reminders
                </h3>
                {invoice.status !== "paid" && invoice.status !== "cancelled" &&
                  (
                    <span className="px-2 py-0.5 rounded bg-primary text-[10px] font-black uppercase text-primary-foreground">
                      Active
                    </span>
                  )}
              </div>
              <ReminderTimeline stages={reminders} />
            </section>
          )}

          {/* Escalation */}
          {(invoice.status === "overdue" || invoice.status === "sent" ||
            invoice.status === "viewed") && (
            <section className="bg-surface-low rounded-xl p-6">
              <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
                Escalation
              </h3>
              <EscalationActions
                invoice={invoice}
                reminders={reminders}
                isPro={profile?.subscription_tier === "pro"}
              />
            </section>
          )}

          {/* Client */}
          <section className="bg-surface-low rounded-xl p-6">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
              Client
            </h3>
            {invoice.client
              ? (
                <div className="space-y-1">
                  <Link
                    href={`/clients/${invoice.client.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {invoice.client.name}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {invoice.client.email}
                  </p>
                  {invoice.client.company && (
                    <p className="text-sm text-muted-foreground">
                      {invoice.client.company}
                    </p>
                  )}
                </div>
              )
              : (
                <p className="text-sm text-muted-foreground">
                  No client linked
                </p>
              )}
          </section>

          {/* Payment */}
          <section className="bg-surface-low rounded-xl p-6">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
              Payment
            </h3>
            <div className="space-y-1">
              <p className="text-2xl font-bold">
                {formatCurrency(invoice.amount, invoice.currency)}
              </p>
              <p className="text-sm text-muted-foreground">
                Due {formatDate(invoice.due_date)}
              </p>
              {invoice.late_fee_amount > 0 && (
                <p className="text-sm text-amber-400">
                  Includes{" "}
                  {formatCurrency(invoice.late_fee_amount, invoice.currency)}
                  {" "}
                  late fee
                </p>
              )}
              {invoice.paid_date && (
                <p className="text-sm text-tertiary font-medium">
                  Paid on {formatDate(invoice.paid_date)}
                </p>
              )}
            </div>
            {invoice.status === "overdue" &&
              !invoice.late_fee_applied_at &&
              profile &&
              profile.late_fee_value > 0 && (
              <ApplyLateFeeButton
                invoiceId={invoice.id}
                invoiceAmount={invoice.amount}
                lateFeeType={profile.late_fee_type ?? "percentage"}
                lateFeeValue={profile.late_fee_value}
                currency={invoice.currency}
              />
            )}
          </section>

          {/* Tracking */}
          <section className="bg-surface-low rounded-xl p-6">
            <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
              Tracking
            </h3>
            <div className="space-y-1 text-sm">
              <p>
                <span className="text-muted-foreground">Views:</span>{" "}
                <span className="font-medium">{invoice.view_count}</span>
              </p>
              {invoice.first_viewed_at && (
                <p>
                  <span className="text-muted-foreground">First viewed:</span>
                  {" "}
                  {formatDate(invoice.first_viewed_at)}
                </p>
              )}
              {invoice.last_viewed_at && (
                <p>
                  <span className="text-muted-foreground">Last viewed:</span>
                  {" "}
                  {formatDate(invoice.last_viewed_at)}
                </p>
              )}
              {invoice.view_count === 0 && (
                <p className="text-muted-foreground">Not yet viewed</p>
              )}
            </div>
          </section>
        </div>
      }
    />
  );
}
```

- [ ] **Step 2: Verify compiles**

```bash
npx tsc --noEmit 2>&1 | grep invoice-detail-client
```

Expected: no output.

- [ ] **Step 3: Check visually**

Run the dev server (`pnpm dev`) and navigate to any invoice detail page.
Confirm:

- PDF panel visible on the left
- All detail cards visible on the right (Activity, Reminders if any, Client,
  Payment, Tracking)
- No paper invoice HTML visible

- [ ] **Step 4: Commit**

```bash
git add src/components/invoices/invoice-detail-client.tsx
git commit -m "feat: replace invoice paper mockup with split-pane PDF viewer"
```

---

## Task 4: Integrate into ContractDetailClient

**Files:**

- Modify: `src/components/contracts/contract-detail-client.tsx`

**Background:**

- `contract.pdf_url` is the Supabase storage path or `null`.
- Generate endpoint: `POST /api/contracts/generate-pdf` with body
  `{ contractId }` → `{ pdf_url: string }`.
- The current layout is `mx-auto max-w-3xl space-y-6` (single column). This
  entire wrapper is replaced by `DocumentViewerLayout`.
- `ContractDownloadButton` is removed from the header - downloading is now
  handled by `PdfPanel`'s toolbar.
- All other content moves into the right panel.

- [ ] **Step 1: Replace the entire file content**

```tsx
"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { queryKeys } from "@/lib/query";
import {
  fetchContractDetail,
  fetchCurrentProfile,
} from "@/lib/supabase/queries";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ContractStatusBadge } from "@/components/contracts/contract-status-badge";
import { ContractStatusActions } from "@/components/contracts/contract-status-actions";
import { SigningOptions } from "@/components/contracts/signing-options";
import { ContractSendButton } from "@/components/contracts/contract-send-button";
import { DocumentViewerLayout } from "@/components/ui/document-viewer-layout";
import { PdfPanel } from "@/components/ui/pdf-panel";
import { ArrowLeftIcon } from "@heroicons/react/24/outline";
import { formatDate } from "@/lib/utils";

interface ContractDetailClientProps {
  id: string;
  userId: string;
}

export function ContractDetailClient(
  { id, userId }: ContractDetailClientProps,
) {
  const supabase = createClient();
  const queryClient = useQueryClient();

  const { data: contract } = useQuery({
    queryKey: queryKeys.contracts.detail(id),
    queryFn: () => fetchContractDetail(supabase, id),
  });

  const { data: profile } = useQuery({
    queryKey: queryKeys.profiles.current(),
    queryFn: () => fetchCurrentProfile(supabase, userId),
  });

  useRealtimeInvalidation(["contracts", "contract_workflow"]);

  if (!contract) return null;

  const signingProvider = profile?.signing_provider ?? null;

  function handlePdfGenerated(pdfUrl: string) {
    queryClient.setQueryData(
      queryKeys.contracts.detail(id),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (old: any) => old ? { ...old, pdf_url: pdfUrl } : old,
    );
  }

  return (
    <DocumentViewerLayout
      left={
        <PdfPanel
          title={`${contract.title}.pdf`}
          pdfUrl={contract.pdf_url}
          generateEndpoint="/api/contracts/generate-pdf"
          generateBody={{ contractId: id }}
          onGenerated={handlePdfGenerated}
        />
      }
      right={
        <div className="p-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3">
                <Link
                  href="/contracts"
                  className="inline-flex items-center justify-center rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  <ArrowLeftIcon className="size-4" />
                </Link>
                <h1 className="text-2xl font-bold tracking-tight">
                  {contract.title}
                </h1>
                <ContractStatusBadge status={contract.status} />
              </div>
              <p className="text-sm text-muted-foreground mt-1 ml-10">
                Created {formatDate(contract.created_at)}
                {contract.template_used && (
                  <>
                    {" "}
                    &middot; Template:{" "}
                    <span className="capitalize">
                      {contract.template_used.replace(/-/g, " ")}
                    </span>
                  </>
                )}
              </p>
            </div>
            {contract.status === "draft" && contract.client && (
              <ContractSendButton contractId={contract.id} />
            )}
          </div>

          {/* Info cards */}
          <div className="grid gap-6 lg:grid-cols-3">
            <Card size="sm">
              <CardHeader>
                <CardTitle>Client</CardTitle>
              </CardHeader>
              <CardContent>
                {contract.client
                  ? (
                    <div className="space-y-1">
                      <Link
                        href={`/clients/${contract.client.id}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {contract.client.name}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {contract.client.email}
                      </p>
                    </div>
                  )
                  : (
                    <p className="text-sm text-muted-foreground">
                      No client linked
                    </p>
                  )}
              </CardContent>
            </Card>

            <Card size="sm">
              <CardHeader>
                <CardTitle>Timeline</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-1 text-sm">
                  {contract.status === "signing_pending" && (
                    <p>
                      <span className="text-muted-foreground">
                        Sent for signing:
                      </span>{" "}
                      <span className="text-primary">Awaiting signature</span>
                    </p>
                  )}
                  {contract.sent_at && (
                    <p>
                      <span className="text-muted-foreground">Sent:</span>{" "}
                      {formatDate(contract.sent_at)}
                    </p>
                  )}
                  {contract.client_signed_at && (
                    <p>
                      <span className="text-muted-foreground">
                        Client signed:
                      </span>{" "}
                      {formatDate(contract.client_signed_at)}
                    </p>
                  )}
                  {contract.user_signed_at && (
                    <p>
                      <span className="text-muted-foreground">You signed:</span>
                      {" "}
                      {formatDate(contract.user_signed_at)}
                    </p>
                  )}
                  {!contract.sent_at && !contract.client_signed_at &&
                    !contract.user_signed_at && (
                    <p className="text-muted-foreground">No activity yet</p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card size="sm">
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <ContractStatusActions
                  contractId={contract.id}
                  currentStatus={contract.status}
                />
              </CardContent>
            </Card>
          </div>

          {/* Contract Content */}
          <Card>
            <CardHeader>
              <CardTitle>Contract Content</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none whitespace-pre-wrap rounded-lg border bg-muted p-6">
                {contract.content_md}
              </div>
            </CardContent>
          </Card>

          {/* Notes */}
          {contract.notes && (
            <Card size="sm">
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {contract.notes}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Signing Options */}
          <SigningOptions
            signingProvider={signingProvider}
            contractId={contract.id}
            contractStatus={contract.status}
            hasPdf={!!contract.pdf_url}
            clientName={contract.client?.name}
            envelopeId={contract.signing_envelope_id}
          />
        </div>
      }
    />
  );
}
```

- [ ] **Step 2: Verify compiles**

```bash
npx tsc --noEmit 2>&1 | grep contract-detail-client
```

Expected: no output.

- [ ] **Step 3: Check visually**

Navigate to any contract detail page. Confirm:

- PDF panel on the left with "Generate PDF" button if no PDF exists
- Contract title, status, client/timeline/actions cards, content, signing
  options on the right
- No separate Download PDF button in the header (toolbar handles it)

- [ ] **Step 4: Commit**

```bash
git add src/components/contracts/contract-detail-client.tsx
git commit -m "feat: replace contract single-column layout with split-pane PDF viewer"
```

---

## Task 5: Enhance DemandLetterDialog with inline HTML preview

**Files:**

- Modify: `src/components/invoices/demand-letter-dialog.tsx`

**Background:**

- The dialog currently has two steps: `"pick"` and `"edit"`.
- The `"edit"` step renders `contentHtml` in a `contentEditable` div. We replace
  this with `PdfPanel` using `htmlContent` mode (srcdoc), keeping the action
  buttons below.
- The dialog is widened from `max-w-2xl` to `max-w-4xl` to give the preview more
  room.
- `PdfPanel` receives `htmlContent={contentHtml}` and `showToolbar={false}`.
- The preview container is given `h-96` (384px) so it fits comfortably in the
  dialog without overflowing.
- The `contentEditable` div and related `onBlur` handler are removed.
- Step type, `loading`, `copied`, `sent` states, and all action handlers remain
  unchanged.

- [ ] **Step 1: Replace the entire file content**

```tsx
"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PdfPanel } from "@/components/ui/pdf-panel";
import { DEMAND_LETTER_TEMPLATES } from "@/lib/demand-letters/templates";
import {
  ArrowDownTrayIcon,
  CheckIcon,
  DocumentDuplicateIcon,
  DocumentTextIcon,
  EnvelopeIcon,
} from "@heroicons/react/24/outline";

interface DemandLetterDialogProps {
  invoiceId: string;
}

type Step = "pick" | "edit";

export function DemandLetterDialog({ invoiceId }: DemandLetterDialogProps) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("pick");
  const [loading, setLoading] = useState(false);
  const [contentHtml, setContentHtml] = useState("");
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);

  async function handlePickTemplate(key: string) {
    setLoading(true);
    try {
      const res = await fetch("/api/invoice/demand-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId,
          templateKey: key,
          action: "generate",
        }),
      });
      const data = await res.json();
      if (data.content_html) {
        setContentHtml(data.content_html);
        setStep("edit");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleSendEmail() {
    setLoading(true);
    try {
      await fetch("/api/invoice/demand-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId, contentHtml, action: "send_email" }),
      });
      setSent(true);
      setTimeout(() => {
        setOpen(false);
        queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
        queryClient.invalidateQueries({
          queryKey: queryKeys.reminderStages.all,
        });
      }, 1500);
    } finally {
      setLoading(false);
    }
  }

  async function handleDownloadPdf() {
    setLoading(true);
    try {
      const res = await fetch("/api/invoice/demand-letter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId,
          contentHtml,
          action: "download_pdf",
        }),
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "demand-letter.pdf";
      a.click();
      URL.revokeObjectURL(url);
      queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.reminderStages.all });
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    const text = contentHtml
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<[^>]+>/g, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleOpenChange(isOpen: boolean) {
    setOpen(isOpen);
    if (!isOpen) {
      setStep("pick");
      setContentHtml("");
      setSent(false);
      setCopied(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm">
            <DocumentTextIcon className="size-3.5" data-icon="inline-start" />
            Demand Letter
          </Button>
        }
      />
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {step === "pick" ? "Choose a Template" : "Review & Send"}
          </DialogTitle>
        </DialogHeader>

        {step === "pick" && (
          <div className="space-y-3">
            {Object.entries(DEMAND_LETTER_TEMPLATES).map(([key, tmpl]) => (
              <button
                key={key}
                onClick={() => handlePickTemplate(key)}
                disabled={loading}
                className="w-full text-left rounded-lg border p-4 hover:bg-surface-low transition-colors disabled:opacity-50"
              >
                <div className="font-medium">{tmpl.name}</div>
                <div className="text-sm text-muted-foreground">
                  {tmpl.description}
                </div>
              </button>
            ))}
          </div>
        )}

        {step === "edit" && (
          <div className="space-y-4">
            {sent
              ? (
                <div className="flex items-center justify-center gap-2 py-8 text-tertiary">
                  <CheckIcon className="size-5" />
                  <span className="font-medium">Demand letter sent</span>
                </div>
              )
              : (
                <>
                  {/* Inline document preview */}
                  <div className="h-96 rounded-lg border overflow-hidden">
                    <PdfPanel
                      htmlContent={contentHtml}
                      showToolbar={false}
                    />
                  </div>

                  {/* Action buttons */}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={handleSendEmail}
                      disabled={loading}
                      className="bg-primary-container text-on-primary-container hover:bg-primary-container/90"
                    >
                      <EnvelopeIcon
                        className="size-3.5"
                        data-icon="inline-start"
                      />
                      {loading ? "Sending…" : "Send via Email"}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleDownloadPdf}
                      disabled={loading}
                    >
                      <ArrowDownTrayIcon
                        className="size-3.5"
                        data-icon="inline-start"
                      />
                      Download PDF
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleCopy}
                      disabled={loading}
                    >
                      {copied
                        ? (
                          <>
                            <CheckIcon
                              className="size-3.5"
                              data-icon="inline-start"
                            />
                            Copied
                          </>
                        )
                        : (
                          <>
                            <DocumentDuplicateIcon
                              className="size-3.5"
                              data-icon="inline-start"
                            />
                            Copy Text
                          </>
                        )}
                    </Button>
                  </div>
                </>
              )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **Step 2: Verify compiles**

```bash
npx tsc --noEmit 2>&1 | grep demand-letter-dialog
```

Expected: no output.

- [ ] **Step 3: Check visually**

Open the Demand Letter dialog on an overdue invoice:

1. Pick template → loading → advances to edit step
2. Edit step shows a 384px-tall document preview with the HTML rendered
3. "Send via Email", "Download PDF", "Copy Text" buttons appear below
4. Confirm the dialog is wider than before (max-w-4xl)

- [ ] **Step 4: Commit**

```bash
git add src/components/invoices/demand-letter-dialog.tsx
git commit -m "feat: add inline HTML document preview to demand letter dialog"
```

---

## Self-Review

**Spec coverage check:**

| Spec requirement                           | Task                                             |
| ------------------------------------------ | ------------------------------------------------ |
| PDF panel on left, 9:16 aspect ratio       | Tasks 2, 3, 4                                    |
| All invoice detail content in right panel  | Task 3                                           |
| All contract detail content in right panel | Task 4                                           |
| Fullscreen dialog via ⛶ icon               | Task 1 (PdfPanel fullscreen dialog)              |
| Download via toolbar                       | Task 1 (download button in PdfPanel toolbar)     |
| Generate PDF if not yet generated          | Task 1 (showGenerateButton branch)               |
| Signed URL fetch for rendering             | Task 1 (useEffect + /api/pdf/signed-url)         |
| Demand letter inline preview               | Task 5                                           |
| Responsive stacking on mobile              | Task 2 (DocumentViewerLayout responsive classes) |
| No new API routes                          | Confirmed - all endpoints pre-exist              |

**Placeholder scan:** No TBDs, TODOs, or vague steps found.

**Type consistency:**

- `PdfPanel` props: `pdfUrl`, `generateEndpoint`, `generateBody`, `onGenerated`,
  `htmlContent`, `showToolbar`, `className` - consistent across Tasks 1, 3, 4, 5
- `DocumentViewerLayout` props: `left`, `right`, `className` - consistent across
  Tasks 2, 3, 4
- `handlePdfGenerated(pdfUrl: string)` - named and typed consistently in Tasks 3
  and 4
- `queryKeys.invoices.detail(id)` and `queryKeys.contracts.detail(id)` - match
  `query-keys.ts`
