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
      "Comprehensive agreement for ongoing freelance services with hourly or fixed-rate billing, built-in scope protection, and payment safeguards.",
    variables: [
      "client_name",
      "provider_name",
      "scope",
      "rate",
      "payment_terms",
      "start_date",
      "end_date",
      "revision_rounds",
      "kill_fee_percentage",
      "late_payment_days",
      "late_payment_rate",
    ],
    content: `# Freelance Service Agreement

**Effective Date:** {{start_date}}

This Freelance Service Agreement ("Agreement") is entered into by and between:

**Client:** {{client_name}}
**Service Provider:** {{provider_name}}

## 1. Scope of Services

The Service Provider agrees to perform the following services for the Client:

{{scope}}

Work not described above is outside the scope of this Agreement. Any additions, modifications, or new deliverables require a written change order signed by both parties before work begins. Change orders may adjust the project fee, timeline, or both.

## 2. Compensation

The Client agrees to pay the Service Provider at the rate of **{{rate}}** for services rendered under this Agreement.

**Payment Terms:** {{payment_terms}}

All invoices are due upon receipt unless otherwise specified above. The Client agrees to provide payment details and process invoices promptly.

## 3. Late Payment

Invoices unpaid after **{{late_payment_days}} days** from the invoice date will accrue interest at a rate of **{{late_payment_rate}}% per month** (or the maximum rate permitted by law, whichever is lower). The Service Provider reserves the right to pause all work until outstanding invoices are settled in full. Any costs incurred in collecting overdue payments, including reasonable legal fees, shall be borne by the Client.

## 4. Revisions

This Agreement includes **{{revision_rounds}} rounds** of revisions per deliverable. A "round" is defined as one consolidated set of feedback provided in writing. Additional revision rounds beyond the included amount will be billed at the agreed hourly rate. Revisions that alter the original scope, direction, or specifications constitute a change order (see Section 1).

## 5. Cancellation & Kill Fee

Either party may terminate this Agreement with 14 days written notice. If the Client terminates or abandons the project after work has commenced, a kill fee of **{{kill_fee_percentage}}%** of the remaining unpaid contract value is due within 14 days of termination. The Service Provider shall deliver all completed work up to the termination date upon receipt of the kill fee and any outstanding invoices.

## 6. Term

This Agreement begins on **{{start_date}}** and ends on **{{end_date}}**, unless terminated earlier in accordance with Section 5.

## 7. Independent Contractor

The Service Provider is an independent contractor and not an employee, partner, or agent of the Client. The Service Provider is solely responsible for their own taxes, insurance, benefits, and equipment. The Client shall not withhold taxes or provide benefits of any kind.

## 8. Intellectual Property

All original work product created under this Agreement shall become the property of the Client upon receipt of full payment for the applicable deliverable. Until full payment is received, all intellectual property rights remain with the Service Provider. The Service Provider retains the right to display completed work in their portfolio, on their website, and in marketing materials unless the Client provides written notice restricting this right. The Service Provider retains the right to reuse general knowledge, techniques, skills, and experience gained during this engagement.

## 9. Confidentiality

Both parties agree to keep confidential any proprietary or sensitive information exchanged during the term of this Agreement, including but not limited to business plans, client lists, technical data, pricing, and trade secrets. This obligation survives termination of this Agreement for a period of two (2) years. Confidentiality obligations do not apply to information that is publicly available, independently developed, or required to be disclosed by law.

## 10. Limitation of Liability

The Service Provider's total liability for any claims arising from this Agreement shall not exceed the total amount paid by the Client under this Agreement. Neither party shall be liable for indirect, incidental, special, or consequential damages, including lost profits or data, regardless of cause. The Client acknowledges that the Service Provider's work product is provided in reliance on information supplied by the Client, and the Service Provider is not liable for issues arising from inaccurate or incomplete information.

## 11. Force Majeure

Neither party shall be liable for delays or failure to perform due to circumstances beyond their reasonable control, including but not limited to natural disasters, pandemics, internet outages, government actions, or acts of war. The affected party shall notify the other party promptly and resume performance as soon as reasonably possible.

## 12. Dispute Resolution

In the event of a dispute arising from this Agreement, both parties agree to first attempt resolution through good-faith negotiation. If negotiation fails within 30 days, the dispute shall be submitted to mediation before pursuing arbitration or litigation. Each party shall bear their own costs during negotiation and mediation.

## 13. Governing Law

This Agreement shall be governed by and construed in accordance with the laws of the jurisdiction in which the Client is located, without regard to conflict of law principles.

## 14. Entire Agreement

This Agreement constitutes the entire understanding between the parties and supersedes all prior discussions, agreements, or representations, whether written or oral. Amendments must be in writing and signed by both parties.

---

**Client Signature:** ___________________________  Date: __________

**Provider Signature:** ___________________________  Date: __________
`,
  },
  {
    id: "project-based",
    name: "Project-Based Contract",
    description:
      "Fixed-scope contract with defined deliverables, milestones, timeline, and payment protection for creative and technical projects.",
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
      "revision_rounds",
      "kill_fee_percentage",
      "late_payment_days",
      "late_payment_rate",
    ],
    content: `# Project-Based Contract

**Effective Date:** {{start_date}}

This Project-Based Contract ("Agreement") is entered into by and between:

**Client:** {{client_name}}
**Service Provider:** {{provider_name}}

## 1. Project Scope

The Service Provider agrees to complete the following project for the Client:

{{scope}}

Work not described above is outside the scope of this Agreement. Any additions, modifications, or new deliverables require a written change order signed by both parties before work begins. Change orders may adjust the project fee, timeline, or both.

## 2. Deliverables

The Service Provider shall deliver the following:

{{deliverables}}

Each deliverable is subject to the Client's review and written acceptance. The Client shall review each deliverable within 5 business days of submission. If no feedback is provided within this period, the deliverable is deemed accepted.

## 3. Milestones & Timeline

{{milestones}}

The project begins on **{{start_date}}** and is expected to conclude by **{{end_date}}**. Delays caused by late client feedback, missing assets, or scope changes may extend the timeline accordingly. The Service Provider shall notify the Client promptly of any anticipated delays.

## 4. Compensation

The total project fee is **{{rate}}**.

**Payment Terms:** {{payment_terms}}

Milestone payments are due upon acceptance of each milestone deliverable. The final payment must be received before the final deliverable files are released to the Client.

## 5. Late Payment

Invoices unpaid after **{{late_payment_days}} days** from the invoice date will accrue interest at a rate of **{{late_payment_rate}}% per month** (or the maximum rate permitted by law, whichever is lower). The Service Provider reserves the right to pause all work until outstanding invoices are settled in full. Any costs incurred in collecting overdue payments, including reasonable legal fees, shall be borne by the Client.

## 6. Revisions

This Agreement includes **{{revision_rounds}} rounds** of revisions per deliverable. A "round" is defined as one consolidated set of feedback provided in writing. Additional revision rounds beyond the included amount will be billed at the agreed hourly rate. Revisions that alter the original scope, direction, or specifications constitute a change order (see Section 1).

## 7. Cancellation & Kill Fee

Either party may terminate this Agreement with 14 days written notice. If the Client terminates or abandons the project after work has commenced, a kill fee of **{{kill_fee_percentage}}%** of the remaining unpaid contract value is due within 14 days of termination. The Service Provider shall deliver all completed work up to the termination date upon receipt of the kill fee and any outstanding invoices.

## 8. Intellectual Property

All original work product created under this Agreement shall become the property of the Client upon receipt of full payment. Until full payment is received, all intellectual property rights remain with the Service Provider. The Service Provider retains the right to display completed work in their portfolio, on their website, and in marketing materials unless the Client provides written notice restricting this right.

## 9. Confidentiality

Both parties agree to keep confidential any proprietary or sensitive information exchanged during the term of this Agreement, including but not limited to business plans, client lists, technical data, pricing, and trade secrets. This obligation survives termination of this Agreement for a period of two (2) years.

## 10. Limitation of Liability

The Service Provider's total liability for any claims arising from this Agreement shall not exceed the total amount paid by the Client under this Agreement. Neither party shall be liable for indirect, incidental, special, or consequential damages, including lost profits or data, regardless of cause.

## 11. Force Majeure

Neither party shall be liable for delays or failure to perform due to circumstances beyond their reasonable control, including but not limited to natural disasters, pandemics, internet outages, government actions, or acts of war. The affected party shall notify the other party promptly.

## 12. Dispute Resolution

In the event of a dispute, both parties agree to first attempt resolution through good-faith negotiation. If negotiation fails within 30 days, the dispute shall be submitted to mediation before pursuing arbitration or litigation.

## 13. Governing Law

This Agreement shall be governed by and construed in accordance with the laws of the jurisdiction in which the Client is located.

## 14. Entire Agreement

This Agreement constitutes the entire understanding between the parties and supersedes all prior discussions, agreements, or representations. Amendments must be in writing and signed by both parties.

---

**Client Signature:** ___________________________  Date: __________

**Provider Signature:** ___________________________  Date: __________
`,
  },
  {
    id: "retainer",
    name: "Retainer Agreement",
    description:
      "Monthly retainer with included hours, overage billing, and ongoing engagement terms for freelancers and agencies.",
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
      "revision_rounds",
      "late_payment_days",
      "late_payment_rate",
      "kill_fee_percentage",
    ],
    content: `# Retainer Agreement

**Effective Date:** {{start_date}}

This Retainer Agreement ("Agreement") is entered into by and between:

**Client:** {{client_name}}
**Service Provider:** {{provider_name}}

## 1. Services

The Service Provider agrees to provide the following services on a retainer basis:

{{scope}}

Work not described above is outside the scope of this Agreement and requires a written change order signed by both parties.

## 2. Retainer Fee & Included Hours

The Client agrees to pay a monthly retainer of **{{monthly_fee}}**, which includes up to **{{hours_included}} hours** of work per month. The retainer fee is due on the first business day of each month, in advance.

## 3. Overage & Unused Hours

Hours exceeding the included amount will be billed at **{{overage_rate}}** per hour, invoiced at the end of each month. Unused hours do not roll over to the following month unless otherwise agreed in writing. The Service Provider shall notify the Client when 80% of the included hours have been used in a given month.

**Payment Terms:** {{payment_terms}}

## 4. Late Payment

Invoices unpaid after **{{late_payment_days}} days** from the invoice date will accrue interest at a rate of **{{late_payment_rate}}% per month** (or the maximum rate permitted by law, whichever is lower). The Service Provider reserves the right to pause all work until outstanding invoices are settled.

## 5. Revisions

This Agreement includes **{{revision_rounds}} rounds** of revisions per deliverable. Additional revision rounds will be billed against the monthly hour allocation or as overage.

## 6. Term & Renewal

This Agreement begins on **{{start_date}}** and continues on a month-to-month basis until **{{end_date}}** or until either party provides 30 days written notice of cancellation. The retainer auto-renews each month unless cancelled.

## 7. Cancellation & Kill Fee

Either party may cancel with 30 days written notice. If the Client cancels with less than 30 days notice, a fee of **{{kill_fee_percentage}}%** of the current monthly retainer is due as compensation for the abbreviated notice period. Outstanding fees must be settled within 15 days of termination.

## 8. Monthly Reporting

The Service Provider shall provide a brief monthly summary of hours worked and tasks completed, delivered within 5 business days of the end of each month.

## 9. Intellectual Property

All work product created under this Agreement shall become the property of the Client upon receipt of full payment for the applicable month. The Service Provider retains the right to display completed work in their portfolio unless the Client provides written notice restricting this right. The Service Provider retains the right to reuse general knowledge, techniques, and skills gained during this engagement.

## 10. Confidentiality

Both parties agree to keep confidential any proprietary or sensitive information exchanged during the term of this Agreement. This obligation survives termination for a period of two (2) years.

## 11. Limitation of Liability

The Service Provider's total liability for any claims arising from this Agreement shall not exceed the total retainer fees paid by the Client in the three (3) months preceding the claim. Neither party shall be liable for indirect, incidental, or consequential damages.

## 12. Force Majeure

Neither party shall be liable for delays or failure to perform due to circumstances beyond their reasonable control.

## 13. Dispute Resolution

In the event of a dispute, both parties agree to first attempt resolution through good-faith negotiation. If negotiation fails within 30 days, the dispute shall be submitted to mediation.

## 14. Governing Law

This Agreement shall be governed by the laws of the jurisdiction in which the Client is located.

## 15. Entire Agreement

This Agreement constitutes the entire understanding between the parties. Amendments must be in writing and signed by both parties.

---

**Client Signature:** ___________________________  Date: __________

**Provider Signature:** ___________________________  Date: __________
`,
  },
  {
    id: "nda",
    name: "Non-Disclosure Agreement",
    description:
      "Mutual or one-way NDA to protect confidential information shared between parties during a business engagement.",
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

"Confidential Information" means any non-public information disclosed by the Disclosing Party, whether orally, in writing, electronically, or by any other means, including but not limited to:

- Business plans, strategies, and forecasts
- Technical data, source code, algorithms, and system architecture
- Trade secrets, proprietary processes, and methodologies
- Client and customer lists, pricing, and contract terms
- Financial information, revenue data, and projections
- Product roadmaps, unreleased features, and prototypes
- Employee and contractor information
- Marketing strategies and unpublished materials

Confidential Information includes any notes, analyses, summaries, or derivative works that contain or reflect such information.

## 3. Obligations of the Receiving Party

The Receiving Party agrees to:

- Hold all Confidential Information in strict confidence using at least the same degree of care used to protect their own confidential information, but no less than reasonable care
- Not disclose Confidential Information to any third party without the prior written consent of the Disclosing Party
- Use Confidential Information solely for the purpose stated in this Agreement
- Limit access to Confidential Information to employees and contractors who have a need to know and are bound by confidentiality obligations at least as protective as those in this Agreement
- Promptly notify the Disclosing Party of any unauthorised disclosure or use of Confidential Information

## 4. Exclusions

This Agreement does not apply to information that:

- Was publicly available at the time of disclosure or becomes publicly available through no fault of the Receiving Party
- Was already known to the Receiving Party prior to disclosure, as documented by written records
- Is independently developed by the Receiving Party without use of or reference to Confidential Information
- Is received from a third party who is not bound by a confidentiality obligation to the Disclosing Party
- Is required to be disclosed by law, regulation, or court order, provided the Receiving Party gives the Disclosing Party prompt written notice and cooperates in seeking a protective order

## 5. Term & Survival

This Agreement remains in effect for **{{duration}}** from the date of execution. The confidentiality obligations in this Agreement shall survive termination for an additional period of two (2) years, or for as long as the information remains a trade secret under applicable law, whichever is longer.

## 6. Return of Materials

Upon termination of this Agreement or upon the Disclosing Party's written request, the Receiving Party shall promptly return or destroy all Confidential Information, including all copies, notes, and derivative works. The Receiving Party shall certify in writing that all materials have been returned or destroyed. Notwithstanding the foregoing, the Receiving Party may retain one archival copy solely for legal compliance purposes, subject to the ongoing confidentiality obligations of this Agreement.

## 7. Remedies

The Receiving Party acknowledges that any breach of this Agreement may cause irreparable harm to the Disclosing Party for which monetary damages may be inadequate. The Disclosing Party shall be entitled to seek injunctive or equitable relief in addition to any other remedies available at law.

## 8. No License or Rights Granted

Nothing in this Agreement grants the Receiving Party any licence, ownership, or rights in the Confidential Information, except the limited right to use it for the stated purpose.

## 9. Dispute Resolution

In the event of a dispute arising from this Agreement, both parties agree to first attempt resolution through good-faith negotiation. If negotiation fails within 30 days, the dispute shall be submitted to mediation.

## 10. Governing Law

This Agreement shall be governed by the laws of the jurisdiction of the Disclosing Party, without regard to conflict of law principles.

## 11. Entire Agreement

This Agreement constitutes the entire understanding between the parties regarding confidentiality and supersedes all prior discussions or agreements. Amendments must be in writing and signed by both parties.

---

**Disclosing Party Signature:** ___________________________  Date: __________

**Receiving Party Signature:** ___________________________  Date: __________
`,
  },
  {
    id: "subcontractor",
    name: "Subcontractor Agreement",
    description:
      "Agreement between a prime contractor and subcontractor for delegated tasks, with IP, confidentiality, and non-solicitation protections.",
    variables: [
      "prime_contractor",
      "subcontractor",
      "tasks",
      "compensation",
      "start_date",
      "end_date",
      "kill_fee_percentage",
      "late_payment_days",
      "late_payment_rate",
    ],
    content: `# Subcontractor Agreement

**Effective Date:** {{start_date}}

This Subcontractor Agreement ("Agreement") is entered into by and between:

**Prime Contractor:** {{prime_contractor}}
**Subcontractor:** {{subcontractor}}

## 1. Scope of Work

The Subcontractor agrees to perform the following tasks as directed by the Prime Contractor:

{{tasks}}

Work not described above is outside the scope of this Agreement. Any additions or modifications require a written change order signed by both parties before work begins.

## 2. Compensation

The Prime Contractor agrees to pay the Subcontractor as follows:

{{compensation}}

Payment shall be made within the agreed terms upon satisfactory completion and acceptance of work.

## 3. Late Payment

Invoices unpaid after **{{late_payment_days}} days** from the invoice date will accrue interest at a rate of **{{late_payment_rate}}% per month** (or the maximum rate permitted by law, whichever is lower). The Subcontractor reserves the right to pause all work until outstanding invoices are settled.

## 4. Term

This Agreement begins on **{{start_date}}** and ends on **{{end_date}}**, unless terminated earlier in accordance with Section 6.

## 5. Deliverables & Acceptance

The Subcontractor shall deliver work product as specified in Section 1. The Prime Contractor shall review and accept or provide feedback within 5 business days of submission. If no feedback is provided within this period, the deliverable is deemed accepted.

## 6. Termination & Kill Fee

Either party may terminate this Agreement with 14 days written notice. If the Prime Contractor terminates or abandons the project after work has commenced, a kill fee of **{{kill_fee_percentage}}%** of the remaining unpaid contract value is due within 14 days. The Subcontractor shall deliver all completed work up to the termination date upon receipt of the kill fee and any outstanding invoices.

## 7. Independent Contractor Status

The Subcontractor is an independent contractor and not an employee, partner, or agent of the Prime Contractor. The Subcontractor is solely responsible for their own taxes, tools, equipment, insurance, and benefits. The Prime Contractor shall not withhold taxes or provide benefits.

## 8. Intellectual Property

All work product created under this Agreement shall be owned by the Prime Contractor upon receipt of full payment. Until full payment is received, all intellectual property rights remain with the Subcontractor. The Subcontractor waives any moral rights to the work product to the extent permitted by law.

## 9. Confidentiality

The Subcontractor agrees to keep all project-related information confidential and not disclose it to third parties without the Prime Contractor's written consent. This includes client information, project details, business processes, and any proprietary data shared during the engagement. This obligation survives termination for a period of two (2) years.

## 10. Non-Solicitation

The Subcontractor agrees not to directly solicit, contact, or contract with the Prime Contractor's clients identified during this engagement for a period of 12 months after termination of this Agreement. This applies only to clients the Subcontractor was introduced to or learned about through this engagement.

## 11. Insurance

The Subcontractor shall maintain appropriate professional liability insurance (or equivalent) sufficient to cover the scope of work performed under this Agreement. Upon request, the Subcontractor shall provide proof of coverage.

## 12. Limitation of Liability

The Subcontractor's total liability for any claims arising from this Agreement shall not exceed the total amount paid under this Agreement. Neither party shall be liable for indirect, incidental, or consequential damages.

## 13. Force Majeure

Neither party shall be liable for delays or failure to perform due to circumstances beyond their reasonable control.

## 14. Dispute Resolution

In the event of a dispute, both parties agree to first attempt resolution through good-faith negotiation. If negotiation fails within 30 days, the dispute shall be submitted to mediation.

## 15. Governing Law

This Agreement shall be governed by the laws of the jurisdiction in which the Prime Contractor is located.

## 16. Entire Agreement

This Agreement constitutes the entire understanding between the parties. Amendments must be in writing and signed by both parties.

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
