import { describe, it, expect } from "vitest";
import { extractBearerToken } from "./auth";

describe("extractBearerToken", () => {
  it("extracts token from valid Authorization header", () => {
    const request = new Request("http://localhost/api/mcp", {
      headers: { Authorization: "Bearer test-token-123" },
    });
    expect(extractBearerToken(request)).toBe("test-token-123");
  });

  it("returns null when no Authorization header", () => {
    const request = new Request("http://localhost/api/mcp");
    expect(extractBearerToken(request)).toBeNull();
  });

  it("returns null for non-Bearer scheme", () => {
    const request = new Request("http://localhost/api/mcp", {
      headers: { Authorization: "Basic abc123" },
    });
    expect(extractBearerToken(request)).toBeNull();
  });

  it("returns null for malformed Bearer header", () => {
    const request = new Request("http://localhost/api/mcp", {
      headers: { Authorization: "Bearer " },
    });
    expect(extractBearerToken(request)).toBeNull();
  });
});
