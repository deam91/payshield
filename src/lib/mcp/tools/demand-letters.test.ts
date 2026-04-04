import { describe, expect, it } from "vitest";
import {
  handleDemandLettersCreate,
  handleDemandLettersGetPdf,
  handleDemandLettersList,
} from "./demand-letters";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

const MOCK_LETTER = {
  id: "dl-1",
  invoice_id: "inv-1",
  user_id: "test-user-id",
  template_used: "standard",
  content_html: "<p>Dear Client...</p>",
  sent_via: null,
  sent_at: null,
  created_at: "2026-01-20T00:00:00Z",
};

describe("demand_letters_list", () => {
  it("returns demand letters for an invoice", async () => {
    const supabase = createMockSupabase({
      demand_letters: { data: [MOCK_LETTER], error: null },
    });
    const result = await handleDemandLettersList(supabase as any, {
      invoice_id: "inv-1",
    });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
  });

  it("returns provider_error on database failure", async () => {
    const supabase = createMockSupabase({
      demand_letters: { data: null, error: { message: "connection failed" } },
    });
    const result = await handleDemandLettersList(supabase as any, {
      invoice_id: "inv-1",
    });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("provider_error");
  });
});

describe("demand_letters_create", () => {
  it("creates a demand letter", async () => {
    const supabase = createMockSupabase({
      invoices: {
        data: { id: "inv-1", invoice_number: "INV-001", client: { name: "Acme" } },
        error: null,
      },
      demand_letters: { data: MOCK_LETTER, error: null },
    });
    const result = await handleDemandLettersCreate(supabase as any, TEST_PROFILE, {
      invoice_id: "inv-1",
      template: "standard",
    });
    expect(result.isError).toBeUndefined();
  });

  it("returns not_found when invoice is missing", async () => {
    const supabase = createMockSupabase({
      invoices: { data: null, error: { code: "PGRST116" } },
      demand_letters: { data: null, error: null },
    });
    const result = await handleDemandLettersCreate(supabase as any, TEST_PROFILE, {
      invoice_id: "nonexistent",
      template: "standard",
    });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("not_found");
  });
});

describe("demand_letters_get_pdf", () => {
  it("returns letter content", async () => {
    const supabase = createMockSupabase({
      demand_letters: { data: MOCK_LETTER, error: null },
    });
    const result = await handleDemandLettersGetPdf(supabase as any, {
      id: "dl-1",
    });
    expect(result.isError).toBeUndefined();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.id).toBe("dl-1");
    expect(parsed.content_html).toBe("<p>Dear Client...</p>");
  });

  it("returns not_found for missing letter", async () => {
    const supabase = createMockSupabase({
      demand_letters: { data: null, error: { code: "PGRST116" } },
    });
    const result = await handleDemandLettersGetPdf(supabase as any, {
      id: "nonexistent",
    });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("not_found");
  });
});
