import { describe, expect, it } from "vitest";
import {
  handleInvoicesApplyLateFee,
  handleInvoicesCreate,
  handleInvoicesDelete,
  handleInvoicesGet,
  handleInvoicesList,
  handleInvoicesMarkPaid,
  handleInvoicesSend,
  handleInvoicesSendReminder,
  handleInvoicesSkipToStage,
  handleInvoicesUpdate,
} from "./invoices";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

const MOCK_INVOICE = {
  id: "inv-1",
  user_id: "test-user-id",
  client_id: "client-1",
  invoice_number: "INV-001",
  status: "draft",
  amount: 1500,
  currency: "USD",
  due_date: "2026-02-15",
  paid_date: null,
  line_items: [{
    description: "Web Design",
    quantity: 10,
    rate: 150,
    amount: 1500,
  }],
  notes: null,
  tax_rate: 0,
  tax_amount: 0,
  discount_amount: 0,
  late_fee_amount: 0,
  late_fee_applied_at: null,
  supply_date: null,
  pdf_url: null,
  view_count: 0,
  first_viewed_at: null,
  last_viewed_at: null,
  created_at: "2026-01-15T00:00:00Z",
};

describe("invoices_list", () => {
  it("returns invoices with optional filters", async () => {
    const supabase = createMockSupabase({
      invoices: { data: [MOCK_INVOICE], error: null },
    });
    const result = await handleInvoicesList(supabase as any, {});
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].invoice_number).toBe("INV-001");
  });
});

describe("invoices_get", () => {
  it("returns a single invoice with reminder stages", async () => {
    const supabase = createMockSupabase({
      invoices: { data: MOCK_INVOICE, error: null },
      reminder_stages: { data: [], error: null },
    });
    const result = await handleInvoicesGet(supabase as any, { id: "inv-1" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.invoice_number).toBe("INV-001");
  });
});

describe("invoices_create", () => {
  it("creates a draft invoice", async () => {
    const supabase = createMockSupabase({
      invoices: { data: [MOCK_INVOICE], error: null },
    });
    const result = await handleInvoicesCreate(supabase as any, TEST_PROFILE, {
      client_id: "client-1",
      due_date: "2026-02-15",
      line_items: [{
        description: "Web Design",
        quantity: 10,
        rate: 150,
        amount: 1500,
      }],
      tax_rate: 0,
      discount_amount: 0,
      currency: "USD",
    });
    expect(result.isError).toBeUndefined();
  });
});

describe("invoices_delete", () => {
  it("deletes a draft invoice", async () => {
    const supabase = createMockSupabase({
      invoices: { data: { ...MOCK_INVOICE, status: "draft" }, error: null },
    });
    const result = await handleInvoicesDelete(supabase as any, { id: "inv-1" });
    expect(result.isError).toBeUndefined();
  });

  it("rejects deleting a sent invoice", async () => {
    const supabase = createMockSupabase({
      invoices: { data: { ...MOCK_INVOICE, status: "sent" }, error: null },
    });
    const result = await handleInvoicesDelete(supabase as any, { id: "inv-1" });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("invalid_state");
  });
});

describe("invoices_mark_paid", () => {
  it("marks an invoice as paid", async () => {
    const supabase = createMockSupabase({
      invoices: { data: { ...MOCK_INVOICE, status: "paid" }, error: null },
    });
    const result = await handleInvoicesMarkPaid(supabase as any, {
      id: "inv-1",
    });
    expect(result.isError).toBeUndefined();
  });
});

describe("invoices_apply_late_fee", () => {
  it("applies late fee to overdue invoice", async () => {
    const supabase = createMockSupabase({
      invoices: {
        data: { ...MOCK_INVOICE, status: "overdue", late_fee_applied_at: null },
        error: null,
      },
    });
    const result = await handleInvoicesApplyLateFee(
      supabase as any,
      TEST_PROFILE,
      { id: "inv-1" },
    );
    expect(result.isError).toBeUndefined();
  });
});
