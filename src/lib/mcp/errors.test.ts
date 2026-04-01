import { describe, it, expect } from "vitest";
import { toolResult, toolError, tierLimitError } from "./errors";

describe("toolResult", () => {
  it("wraps data in MCP content format", () => {
    const result = toolResult([{ id: "1", name: "Test" }]);
    expect(result.content).toHaveLength(1);
    expect(result.content[0].type).toBe("text");
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toEqual([{ id: "1", name: "Test" }]);
  });

  it("handles empty data", () => {
    const result = toolResult([]);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed).toEqual([]);
  });
});

describe("toolError", () => {
  it("returns error with isError flag", () => {
    const result = toolError("not_found", "Invoice not found");
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("not_found");
    expect(parsed.message).toBe("Invoice not found");
  });

  it("includes details when provided", () => {
    const result = toolError("validation_error", "Bad input", { field: "email" });
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.details).toEqual({ field: "email" });
  });
});

describe("tierLimitError", () => {
  it("returns formatted tier limit error", () => {
    const result = tierLimitError("invoices per month", 3, 3);
    expect(result.isError).toBe(true);
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.error).toBe("tier_limit");
    expect(parsed.current_tier).toBe("free");
    expect(parsed.limit).toBe(3);
    expect(parsed.used).toBe(3);
    expect(parsed.upgrade_hint).toContain("Pro");
  });
});
