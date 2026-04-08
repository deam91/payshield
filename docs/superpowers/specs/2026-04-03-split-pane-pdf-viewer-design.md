# Split-Pane PDF Viewer - Design Spec

**Date:** 2026-04-03 **Status:** Approved

---

## Context

PayShield's invoice and contract detail pages require users to navigate away or
trigger a download to see the actual PDF document. The current flow creates
friction: invoices show a paper-styled HTML mockup (not the real PDF), and
contracts show raw markdown text. Users can't see what they're sending without
downloading.

This spec defines an always-visible split-pane PDF viewer for invoice detail
pages, contract detail pages, and the demand letter dialog - inspired by Sana
AI's document viewer pattern. The PDF becomes the primary visual on the left;
all actions and metadata move to a right panel.

---

## Layout & Structure

Both detail pages adopt a two-column split layout replacing their current
arrangements:

```
┌─────────────────────────┬──────────────────────────┐
│  PDF Panel (left)        │  Detail Panel (right)    │
│  ─────────────────────  │  ─────────────────────── │
│  [📄] Doc title      ⛶  │  Title  [STATUS BADGE]   │
│  ─────────────────────  │  [Primary actions]        │
│                          │  ─────────────────────── │
│   <iframe>               │  (entity-specific cards) │
│   9:16 aspect ratio      │                          │
└─────────────────────────┴──────────────────────────┘
```

**Left panel sizing:**

- Height: `calc(100vh - var(--topbar-height))`
- Width: derived from `aspect-ratio: 9/16` applied to height - always a true
  portrait document shape
- Sticky/fixed so it doesn't scroll with the right panel

**Right panel:**

- Scrollable, `overflow-y-auto`
- Contains the page header (title, status badge, action buttons) and all
  entity-specific content cards

**Responsive:** Below `lg` (1024px), PDF panel stacks above the detail panel
(full width, fixed height ~50vh).

### Invoice detail right panel content (all existing content preserved):

- Page header: Invoice number, status badge, Send / Mark Paid / ··· buttons
- Activity timeline
- Reminders section
- Escalation actions
- Client info card
- Payment info card (amount, due date, late fees)
- Tracking card (view count, first/last viewed)

### Contract detail right panel content (all existing content preserved):

- Page header: Contract title, status badge, Send / Download buttons
- Client card
- Timeline card (sent, client signed, user signed dates)
- Actions card (`ContractStatusActions`)
- Contract content (markdown rendered)
- Notes card (if present)
- Signing options section

### Demand letter:

- The existing multi-step dialog is kept unchanged for template picker and
  editor steps
- Final step: `<PdfPanel>` (no toolbar, no fullscreen) embedded at the top of
  the dialog content showing the generated demand letter PDF, followed by the
  existing send/download action row below

---

## PDF Panel Component

**File:** `src/components/ui/pdf-panel.tsx`

**Props:**

```ts
interface PdfPanelProps {
  title: string; // e.g. "Invoice #042.pdf"
  pdfUrl: string | null; // null = not yet generated
  generateEndpoint: string; // e.g. "/api/invoice/generate-pdf"
  generateBody: Record<string, unknown>; // POST body for generation
  onGenerated?: (url: string) => void; // called after generation completes
  showToolbar?: boolean; // default true; false for demand letter embed
  className?: string;
}
```

**Header bar** (when `showToolbar` is true):

```
[📄 {title}]                    [↓ download]  [⛶ fullscreen]
```

- Title truncated with `text-ellipsis overflow-hidden`
- Download button: triggers signed URL fetch from
  `/api/pdf/signed-url?path=...`, opens in new tab
- Fullscreen button: opens `<Dialog>` containing the same iframe at
  `90vw × 90vh`

**States:**

1. `pdfUrl === null` - skeleton shimmer + "Generate PDF" button centered in the
   9:16 area; clicking POSTs to `generateEndpoint`, then calls
   `onGenerated(url)` to update parent state
2. `pdfUrl` present, signed URL loading - skeleton shimmer
3. Signed URL ready -
   `<iframe src={signedUrl} className="w-full h-full border-0" />`

**Signed URL fetch:** GET `/api/pdf/signed-url?path={encodedPath}` - already
exists, no new API work.

**Fullscreen modal:**

- Uses existing `<Dialog>` + `<DialogContent>`
- `className="max-w-none w-[90vw] h-[90vh] p-0 flex flex-col"`
- Header row inside modal: title + download icon button + close X
- iframe fills remaining height: `flex-1`

---

## Document Viewer Layout Component

**File:** `src/components/ui/document-viewer-layout.tsx`

A thin two-slot wrapper:

```tsx
<div className="flex h-[calc(100vh-var(--topbar-height))] overflow-hidden">
  <div
    className="shrink-0 sticky top-0 h-full"
    style={{ width: "calc((100vh - var(--topbar-height)) * 9 / 16)" }}
  >
    {left} {/* PdfPanel */}
  </div>
  <div className="flex-1 overflow-y-auto">
    {right} {/* Detail content */}
  </div>
</div>;
```

Responsive: at `< lg`, switches to `flex-col` with PDF panel at fixed `50vh`
height and full width.

---

## Modified Files

| File                                                  | Change                                                                                                                                                                                                                                                                                                       |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/components/invoices/invoice-detail-client.tsx`   | Wrap with `<DocumentViewerLayout>`. Left = `<PdfPanel title="Invoice #{number}.pdf" pdfUrl={invoice.pdf_url} generateEndpoint="/api/invoice/generate-pdf" generateBody={{ id }} onGenerated={...} />`. Right = page header + all existing sidebar cards. Remove the current 8-col paper invoice HTML render. |
| `src/components/contracts/contract-detail-client.tsx` | Same pattern. Left = `<PdfPanel title="{contract.title}.pdf" pdfUrl={contract.pdf_url} generateEndpoint="/api/contracts/generate-pdf" generateBody={{ id }} onGenerated={...} />`. Right = page header + all existing content cards. Remove current single-column centered layout.                           |
| `src/components/invoices/demand-letter-dialog.tsx`    | In the final step, add `<PdfPanel showToolbar={false} ... />` above the send/download action row. The dialog itself may need `max-w-3xl` or wider to accommodate the PDF preview comfortably.                                                                                                                |

---

## New Files

| File                                           | Purpose                                                                              |
| ---------------------------------------------- | ------------------------------------------------------------------------------------ |
| `src/components/ui/pdf-panel.tsx`              | Reusable PDF viewer panel with header, iframe, fullscreen dialog, generation trigger |
| `src/components/ui/document-viewer-layout.tsx` | Two-slot split layout wrapper (left sticky, right scrollable)                        |

---

## What Is Not Changing

- All existing API routes (`/api/pdf/signed-url`, `/api/invoice/generate-pdf`,
  `/api/contracts/generate-pdf`)
- All existing action components (`InvoiceActions`, `EscalationActions`,
  `ContractStatusActions`, `SigningOptions`, etc.)
- The demand letter template picker and editor steps
- Mobile layout below `lg` breakpoint - stacks naturally

---

## Verification

1. **Invoice detail:** Navigate to `/invoices/[id]`. PDF panel shows on the
   left. All sidebar content (activity, reminders, escalation, client, payment,
   tracking) is visible in the right panel.
2. **Invoice PDF not generated:** Left panel shows skeleton + "Generate PDF"
   button. Clicking generates and renders the PDF in the iframe without page
   reload.
3. **Invoice PDF fullscreen:** Click ⛶ icon. Modal opens at ~90vw × 90vh with
   the PDF iframe. Close X dismisses.
4. **Contract detail:** Navigate to `/contracts/[id]`. Same split layout.
   Contract PDF on left, all detail content on right.
5. **Demand letter:** Open the demand letter dialog, complete template picker
   and editor steps. Final step shows PDF preview inline above the send/download
   buttons.
6. **Responsive:** At viewport width < 1024px, PDF panel stacks above detail
   panel. No horizontal overflow.
