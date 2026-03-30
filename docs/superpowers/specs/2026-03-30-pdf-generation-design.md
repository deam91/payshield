# PDF Generation & Email Attachment — Design Spec

## Problem

Invoices are sent as HTML-only emails with no PDF. Contracts can generate PDFs on-demand but don't store them and have no email sending flow. Both need: generate PDF on create/edit, store persistently, attach to emails on send.

## Shared Pattern

For both invoices and contracts:

1. **On create** → generate PDF via jsPDF, upload to Supabase Storage (`pdfs/invoices/{id}.pdf` or `pdfs/contracts/{id}.pdf`), save URL to `pdf_url` column
2. **On edit** → regenerate PDF, replace in storage, update `pdf_url`
3. **On send** → fetch PDF from storage, attach to email via Resend
4. **Download** → link directly to `pdf_url` (no on-demand generation)

---

## DB Migration

```sql
ALTER TABLE invoices ADD COLUMN pdf_url TEXT;
```

(Contracts already have `pdf_url`.)

Update Invoice type to add `pdf_url: string | null`.

---

## Supabase Storage

Bucket: `pdfs` (create if not exists)

Paths:
- Invoices: `{user_id}/invoices/{invoice_id}.pdf`
- Contracts: `{user_id}/contracts/{contract_id}.pdf`

Public URLs for download.

---

## New Files

### `src/lib/pdf/invoice-pdf.ts`

Generates invoice PDF using jsPDF. Layout:
- **Top left:** Business name (bold, 18pt) + business email
- **Top right:** "INVOICE" (24pt mono) + issued date + due date
- **Bill To:** Client name (bold), company, email
- **Line items table:** Description | Qty | Rate | Amount headers, rows with data, divider lines
- **Summary:** Right-aligned — Subtotal, Tax (0%), Total (bold, large)
- **Notes:** If present, separated by horizontal line
- No Stripe link

Function signature:
```typescript
export async function generateInvoicePdf(invoice: Invoice, profile: Profile): Promise<Buffer>
```

### `src/lib/pdf/contract-pdf.ts`

Extract existing jsPDF logic from `/src/app/api/contracts/pdf/route.ts` into a reusable function.

```typescript
export async function generateContractPdf(contract: Contract): Promise<Buffer>
```

### `src/lib/pdf/storage.ts`

Upload/replace PDF in Supabase Storage.

```typescript
export async function storePdf(
  supabase: SupabaseClient,
  userId: string,
  type: "invoices" | "contracts",
  entityId: string,
  pdfBuffer: Buffer
): Promise<string>  // returns public URL
```

---

## Invoice Flow Changes

### Create (`src/components/invoices/invoice-form.tsx`)
After successful insert, call API to generate + store PDF:
- New API route: `POST /api/invoice/generate-pdf` — takes `invoiceId`, generates PDF, stores in Supabase, updates `pdf_url`
- Called after invoice insert, before redirect

### Send (`src/app/api/invoice/send/route.ts`)
- Fetch `pdf_url` from invoice
- Download PDF bytes from storage URL
- Attach to Resend email as attachment

### Edit (future)
- After any invoice update that changes line items/amount/dates, call generate-pdf again

### Download
- Invoice detail page download button → links to `pdf_url` directly
- Fallback: generate on-demand if `pdf_url` is null (for existing invoices)

---

## Contract Flow Changes

### Create (`src/components/contracts/contract-form.tsx`)
After successful insert, call API to generate + store PDF:
- New API route: `POST /api/contracts/generate-pdf` — takes `contractId`, generates PDF, stores in Supabase, updates `pdf_url`

### Send (NEW: `src/app/api/contracts/send/route.ts`)
- Takes `contractId`
- Fetches contract with client
- Downloads PDF from `pdf_url`
- Sends email via Resend with PDF attachment
- Updates contract `status` to `"sent"` and `sent_at`

### Edit
- After contract content changes, regenerate PDF

### Download
- Existing `/api/contracts/pdf` route → redirect to `pdf_url` or generate on-demand as fallback

---

## Email Templates

### Invoice email
Existing HTML template + PDF attachment. No changes to HTML content. Just add:
```typescript
attachments: [{
  filename: `${invoice.invoice_number}.pdf`,
  content: pdfBuffer,
}]
```

### Contract email (NEW)
HTML email:
- Subject: `Contract: {title} from {businessName}`
- Body: Professional template with contract title, client greeting, "Please review the attached contract", business name signature
- Attachment: `{contract.title}.pdf`

---

## Verification

1. Create invoice → check `pdf_url` is populated in DB
2. Download invoice PDF → verify professional layout
3. Send invoice → check email has PDF attachment
4. Create contract → check `pdf_url` is populated
5. Send contract → check email has PDF attachment
6. Edit invoice → check PDF is regenerated
7. `npm run build` passes
