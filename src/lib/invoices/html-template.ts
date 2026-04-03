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

function esc(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function generateInvoiceHtml(invoice: Invoice, profile: Profile): string {
  const businessName = esc(profile.business_name ?? "My Business");
  const subtotal = invoice.line_items.reduce((sum, item) => sum + item.amount, 0);

  const addressParts = [
    profile.address_line1,
    profile.address_line2,
    profile.country,
    profile.email,
    profile.phone,
    profile.tax_id ? `Tax ID: ${profile.tax_id}` : null,
  ]
    .filter(Boolean)
    .map(esc)
    .join("<br>");

  const clientSection = invoice.client
    ? `<p>
        <strong>${esc(invoice.client.name)}</strong><br>
        ${invoice.client.company ? `${esc(invoice.client.company)}<br>` : ""}
        ${invoice.client.address_line1 ? `${esc(invoice.client.address_line1)}<br>` : ""}
        ${invoice.client.address_line2 ? `${esc(invoice.client.address_line2)}<br>` : ""}
        ${invoice.client.country ? `${esc(invoice.client.country)}<br>` : ""}
        ${esc(invoice.client.email)}
      </p>`
    : "<p>No client</p>";

  const lineItemRows = invoice.line_items
    .map(
      (item) => `
      <tr>
        <td>${esc(item.description || "Untitled")}</td>
        <td>${item.quantity}</td>
        <td>${esc(formatCurrency(item.rate, invoice.currency))}</td>
        <td>${esc(formatCurrency(item.amount, invoice.currency))}</td>
      </tr>`
    )
    .join("");

  const discountRow =
    invoice.discount_amount > 0
      ? `<tr>
          <td colspan="3">Discount</td>
          <td>-${esc(formatCurrency(invoice.discount_amount, invoice.currency))}</td>
        </tr>`
      : "";

  const notesSection = invoice.notes
    ? `<h2>Notes</h2><p>${esc(invoice.notes)}</p>`
    : "";

  return `
<h1>${businessName}</h1>
${addressParts ? `<p>${addressParts}</p>` : ""}

<p>
  <strong>Invoice #:</strong> ${esc(invoice.invoice_number)}<br>
  <strong>Issued:</strong> ${esc(formatDate(invoice.created_at))}<br>
  <strong>Due:</strong> ${esc(formatDate(invoice.due_date))}${
    invoice.supply_date
      ? `<br><strong>Service Date:</strong> ${esc(formatDate(invoice.supply_date))}`
      : ""
  }
</p>

<hr>

<h2>Bill To</h2>
${clientSection}

<hr>

<table>
  <tr>
    <th>Description</th>
    <th>Qty</th>
    <th>Rate</th>
    <th>Amount</th>
  </tr>
  ${lineItemRows}
  <tr>
    <td colspan="3">Subtotal</td>
    <td>${esc(formatCurrency(subtotal, invoice.currency))}</td>
  </tr>
  ${discountRow}
  <tr>
    <td colspan="3">Tax (${invoice.tax_rate}%)</td>
    <td>${esc(formatCurrency(invoice.tax_amount, invoice.currency))}</td>
  </tr>
  <tr>
    <td colspan="3"><strong>Total</strong></td>
    <td><strong>${esc(formatCurrency(invoice.amount, invoice.currency))}</strong></td>
  </tr>
</table>

${notesSection}
`.trim();
}
