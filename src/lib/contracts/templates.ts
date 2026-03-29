export interface ContractTemplate {
  id: string;
  name: string;
  description: string;
  variables: string[];
  content: string;
}

export const contractTemplates: ContractTemplate[] = [
  {
    id: "freelance-service",
    name: "Freelance Service Agreement",
    description:
      "General-purpose agreement for ongoing freelance services with hourly or fixed-rate billing.",
    variables: [
      "client_name",
      "provider_name",
      "scope",
      "rate",
      "payment_terms",
      "start_date",
      "end_date",
    ],
    content: `# Freelance Service Agreement

**Effective Date:** {{start_date}}

This Freelance Service Agreement ("Agreement") is entered into by and between:

**Client:** {{client_name}}
**Service Provider:** {{provider_name}}

## 1. Scope of Services

The Service Provider agrees to perform the following services:

{{scope}}

## 2. Compensation

The Client agrees to pay the Service Provider at the rate of **{{rate}}** for services rendered under this Agreement.

**Payment Terms:** {{payment_terms}}

## 3. Term

This Agreement begins on **{{start_date}}** and ends on **{{end_date}}**, unless terminated earlier by either party with 14 days written notice.

## 4. Independent Contractor

The Service Provider is an independent contractor and not an employee. The Service Provider is responsible for their own taxes, insurance, and benefits.

## 5. Intellectual Property

All work product created under this Agreement shall be owned by the Client upon full payment. The Service Provider retains the right to display work in their portfolio unless otherwise agreed.

## 6. Confidentiality

Both parties agree to keep confidential any proprietary information exchanged during the term of this Agreement.

## 7. Limitation of Liability

Neither party shall be liable for indirect, incidental, or consequential damages arising from this Agreement.

## 8. Governing Law

This Agreement shall be governed by and construed in accordance with the laws of the jurisdiction in which the Client is located.

---

**Client Signature:** ___________________________  Date: __________

**Provider Signature:** ___________________________  Date: __________
`,
  },
  {
    id: "project-based",
    name: "Project-Based Contract",
    description:
      "Fixed-scope contract with defined deliverables, milestones, and timeline.",
    variables: [
      "client_name",
      "provider_name",
      "scope",
      "rate",
      "payment_terms",
      "start_date",
      "end_date",
      "deliverables",
      "milestones",
    ],
    content: `# Project-Based Contract

**Effective Date:** {{start_date}}

This Project-Based Contract ("Agreement") is entered into by and between:

**Client:** {{client_name}}
**Service Provider:** {{provider_name}}

## 1. Project Scope

{{scope}}

## 2. Deliverables

The Service Provider shall deliver the following:

{{deliverables}}

## 3. Milestones & Timeline

{{milestones}}

The project begins on **{{start_date}}** and is expected to conclude by **{{end_date}}**.

## 4. Compensation

The total project fee is **{{rate}}**.

**Payment Terms:** {{payment_terms}}

## 5. Revisions

Up to two rounds of revisions are included. Additional revisions will be billed at the agreed hourly rate.

## 6. Intellectual Property

All deliverables become the property of the Client upon full payment.

## 7. Termination

Either party may terminate this Agreement with 14 days written notice. The Client shall pay for all work completed up to the termination date.

## 8. Limitation of Liability

The Service Provider's total liability shall not exceed the total amount paid under this Agreement.

---

**Client Signature:** ___________________________  Date: __________

**Provider Signature:** ___________________________  Date: __________
`,
  },
  {
    id: "retainer",
    name: "Retainer Agreement",
    description:
      "Monthly retainer with included hours and overage billing for ongoing engagements.",
    variables: [
      "client_name",
      "provider_name",
      "scope",
      "monthly_fee",
      "hours_included",
      "overage_rate",
      "payment_terms",
      "start_date",
      "end_date",
    ],
    content: `# Retainer Agreement

**Effective Date:** {{start_date}}

This Retainer Agreement ("Agreement") is entered into by and between:

**Client:** {{client_name}}
**Service Provider:** {{provider_name}}

## 1. Services

The Service Provider agrees to provide the following services on a retainer basis:

{{scope}}

## 2. Retainer Fee

The Client agrees to pay a monthly retainer of **{{monthly_fee}}**, which includes up to **{{hours_included}} hours** of work per month.

## 3. Overage

Hours exceeding the included amount will be billed at **{{overage_rate}}** per hour.

**Payment Terms:** {{payment_terms}}

## 4. Term

This Agreement begins on **{{start_date}}** and continues until **{{end_date}}**, renewing monthly unless either party provides 30 days written notice of cancellation.

## 5. Unused Hours

Unused hours do not roll over to the following month unless otherwise agreed in writing.

## 6. Confidentiality

Both parties agree to maintain confidentiality of proprietary information shared during this engagement.

## 7. Termination

Either party may terminate with 30 days written notice. Outstanding fees must be settled within 15 days of termination.

---

**Client Signature:** ___________________________  Date: __________

**Provider Signature:** ___________________________  Date: __________
`,
  },
  {
    id: "nda",
    name: "Non-Disclosure Agreement",
    description:
      "Mutual or one-way NDA to protect confidential information shared between parties.",
    variables: ["discloser", "recipient", "purpose", "duration"],
    content: `# Non-Disclosure Agreement

This Non-Disclosure Agreement ("Agreement") is entered into by and between:

**Disclosing Party:** {{discloser}}
**Receiving Party:** {{recipient}}

## 1. Purpose

The parties wish to explore a potential business relationship concerning:

{{purpose}}

In connection with this, the Disclosing Party may share certain confidential information with the Receiving Party.

## 2. Definition of Confidential Information

"Confidential Information" means any non-public information disclosed by the Disclosing Party, whether orally, in writing, or electronically, including but not limited to business plans, technical data, trade secrets, client lists, and financial information.

## 3. Obligations

The Receiving Party agrees to:
- Hold all Confidential Information in strict confidence
- Not disclose Confidential Information to third parties without written consent
- Use Confidential Information solely for the stated purpose
- Protect Confidential Information with reasonable security measures

## 4. Exclusions

This Agreement does not apply to information that:
- Was publicly available at the time of disclosure
- Becomes publicly available through no fault of the Receiving Party
- Was already known to the Receiving Party prior to disclosure
- Is independently developed without use of Confidential Information

## 5. Term

This Agreement remains in effect for **{{duration}}** from the date of execution.

## 6. Return of Materials

Upon termination or request, the Receiving Party shall return or destroy all Confidential Information.

## 7. Governing Law

This Agreement shall be governed by the laws of the jurisdiction of the Disclosing Party.

---

**Disclosing Party Signature:** ___________________________  Date: __________

**Receiving Party Signature:** ___________________________  Date: __________
`,
  },
  {
    id: "subcontractor",
    name: "Subcontractor Agreement",
    description:
      "Agreement between a prime contractor and subcontractor for delegated tasks.",
    variables: [
      "prime_contractor",
      "subcontractor",
      "tasks",
      "compensation",
      "start_date",
      "end_date",
    ],
    content: `# Subcontractor Agreement

**Effective Date:** {{start_date}}

This Subcontractor Agreement ("Agreement") is entered into by and between:

**Prime Contractor:** {{prime_contractor}}
**Subcontractor:** {{subcontractor}}

## 1. Scope of Work

The Subcontractor agrees to perform the following tasks:

{{tasks}}

## 2. Compensation

The Prime Contractor agrees to pay the Subcontractor as follows:

{{compensation}}

## 3. Term

This Agreement begins on **{{start_date}}** and ends on **{{end_date}}**.

## 4. Independent Contractor Status

The Subcontractor is an independent contractor and not an employee of the Prime Contractor. The Subcontractor is responsible for their own taxes, tools, and insurance.

## 5. Confidentiality

The Subcontractor agrees to keep all project-related information confidential and not disclose it to third parties without the Prime Contractor's written consent.

## 6. Non-Solicitation

The Subcontractor agrees not to directly solicit or contract with the Prime Contractor's clients for a period of 12 months after termination of this Agreement.

## 7. Intellectual Property

All work product created under this Agreement shall be owned by the Prime Contractor. The Subcontractor waives any moral rights to the work product.

## 8. Termination

Either party may terminate this Agreement with 14 days written notice. The Subcontractor shall be paid for all work completed up to the termination date.

---

**Prime Contractor Signature:** ___________________________  Date: __________

**Subcontractor Signature:** ___________________________  Date: __________
`,
  },
];

export function getTemplate(id: string): ContractTemplate | undefined {
  return contractTemplates.find((t) => t.id === id);
}

export function renderTemplate(
  template: ContractTemplate,
  values: Record<string, string>
): string {
  let rendered = template.content;
  for (const variable of template.variables) {
    const value = values[variable] ?? "";
    rendered = rendered.replaceAll(`{{${variable}}}`, value);
  }
  return rendered;
}

export function extractVariables(content: string): string[] {
  const matches = content.match(/\{\{(\w+)\}\}/g) ?? [];
  return [...new Set(matches.map((m) => m.slice(2, -2)))];
}
