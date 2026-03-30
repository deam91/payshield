import { describe, it, expect } from "vitest";
import { DEMAND_LETTER_TEMPLATES, fillTemplate, type TemplateVariables } from "@/lib/demand-letters/templates";

const vars: TemplateVariables = {
  client_name: "John Smith",
  client_company: "Acme Corp",
  amount: "$5,000.00",
  currency: "USD",
  invoice_number: "INV-0042",
  due_date: "Mar 1, 2026",
  days_overdue: "30",
  freelancer_name: "Jane Doe",
  freelancer_business: "Jane Doe Design",
  service_description: "Website redesign",
  late_fee_amount: "$250.00",
  total_with_fees: "$5,250.00",
  date: "Mar 31, 2026",
};

describe("DEMAND_LETTER_TEMPLATES", () => {
  it("has 5 templates", () => {
    expect(Object.keys(DEMAND_LETTER_TEMPLATES)).toHaveLength(5);
  });

  it("all templates have name, description, and body", () => {
    for (const tmpl of Object.values(DEMAND_LETTER_TEMPLATES)) {
      expect(tmpl.name).toBeTruthy();
      expect(tmpl.description).toBeTruthy();
      expect(tmpl.body).toBeTruthy();
    }
  });
});

describe("fillTemplate", () => {
  it("replaces all variables in the standard template", () => {
    const result = fillTemplate("standard", vars);
    expect(result).toContain("John Smith");
    expect(result).toContain("$5,000.00");
    expect(result).toContain("INV-0042");
    expect(result).toContain("Mar 1, 2026");
    expect(result).toContain("Jane Doe Design");
    expect(result).not.toContain("{client_name}");
    expect(result).not.toContain("{amount}");
  });

  it("includes disclaimer in every template", () => {
    for (const key of Object.keys(DEMAND_LETTER_TEMPLATES)) {
      const result = fillTemplate(key, vars);
      expect(result).toContain("does not constitute legal advice");
    }
  });

  it("handles empty optional variables", () => {
    const minVars: TemplateVariables = { ...vars, client_company: "", late_fee_amount: "", total_with_fees: "" };
    const result = fillTemplate("standard", minVars);
    expect(result).toContain("John Smith");
    expect(result).not.toContain("{client_company}");
  });
});
