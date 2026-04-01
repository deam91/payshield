import { describe, expect, it } from "vitest";
import {
  handleContractsCreate,
  handleContractsDelete,
  handleContractsGet,
  handleContractsList,
  handleContractsSend,
  handleContractsSendForSigning,
  handleContractsUpdate,
} from "./contracts";
import { createMockSupabase, TEST_PROFILE } from "../test-helpers";

const MOCK_CONTRACT = {
  id: "contract-1",
  user_id: "test-user-id",
  client_id: "client-1",
  title: "Service Agreement",
  template_used: "service_agreement",
  content_md: "# Service Agreement\n\nTerms here...",
  pdf_url: null,
  status: "draft",
  sent_at: null,
  signing_provider: null,
  signing_envelope_id: null,
  signing_url: null,
  client_signed_at: null,
  user_signed_at: null,
  notes: null,
  created_at: "2026-01-15T00:00:00Z",
};

describe("contracts_list", () => {
  it("returns all contracts", async () => {
    const supabase = createMockSupabase({
      contracts: { data: [MOCK_CONTRACT], error: null },
    });
    const result = await handleContractsList(supabase as any, {});
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].title).toBe("Service Agreement");
  });
});

describe("contracts_create", () => {
  it("creates a draft contract", async () => {
    const supabase = createMockSupabase({
      contracts: { data: MOCK_CONTRACT, error: null },
    });
    const result = await handleContractsCreate(supabase as any, TEST_PROFILE, {
      title: "Service Agreement",
      client_id: "client-1",
      template_used: "service_agreement",
      content_md: "# Terms",
    });
    expect(result.isError).toBeUndefined();
  });
});

describe("contracts_delete", () => {
  it("rejects deleting a sent contract", async () => {
    const supabase = createMockSupabase({
      contracts: { data: { ...MOCK_CONTRACT, status: "sent" }, error: null },
    });
    const result = await handleContractsDelete(supabase as any, {
      id: "contract-1",
    });
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("invalid_state");
  });
});

describe("contracts_send_for_signing", () => {
  it("returns error when no signing provider configured", async () => {
    const profile = { ...TEST_PROFILE, signing_provider: null };
    const supabase = createMockSupabase({
      contracts: { data: MOCK_CONTRACT, error: null },
    });
    const result = await handleContractsSendForSigning(
      supabase as any,
      profile,
      { id: "contract-1" },
    );
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("validation_error");
  });
});
