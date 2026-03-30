export interface TemplateVariables {
  client_name: string;
  client_company: string;
  amount: string;
  currency: string;
  invoice_number: string;
  due_date: string;
  days_overdue: string;
  freelancer_name: string;
  freelancer_business: string;
  service_description: string;
  late_fee_amount: string;
  total_with_fees: string;
  date: string;
}

interface DemandLetterTemplate {
  name: string;
  description: string;
  body: string;
}

const DISCLAIMER = '<p style="margin-top:32px;padding-top:16px;border-top:1px solid #e5e5e5;font-size:11px;color:#999;"><em>This letter was prepared using a template tool. It does not constitute legal advice.</em></p>';

export const DEMAND_LETTER_TEMPLATES: Record<string, DemandLetterTemplate> = {
  standard: {
    name: "Standard",
    description: "Professional, neutral tone. Suitable for most situations.",
    body: `<div style="font-family:serif;max-width:700px;margin:0 auto;line-height:1.8;"><p style="text-align:right;">{date}</p><p><strong>{client_name}</strong><br/>{client_company}</p><p>Re: Demand for Payment — Invoice {invoice_number}</p><p>Dear {client_name},</p><p>This letter serves as a formal demand for payment of invoice {invoice_number} in the amount of {amount}, which was due on {due_date} and is now {days_overdue} days overdue.</p><p>The services described as "{service_description}" were provided by {freelancer_business} and have been completed in full. Despite previous reminders, payment has not been received.</p><p>Please arrange payment of the full outstanding balance within 10 business days of the date of this letter. If a late fee has been applied, the total amount due is {total_with_fees}.</p><p>If payment has already been sent, please disregard this notice and accept our thanks.</p><p>Sincerely,<br/><strong>{freelancer_name}</strong><br/>{freelancer_business}</p>${DISCLAIMER}</div>`,
  },
  firm: {
    name: "Firm",
    description: "Stronger language, references potential consequences. For unresponsive clients.",
    body: `<div style="font-family:serif;max-width:700px;margin:0 auto;line-height:1.8;"><p style="text-align:right;">{date}</p><p><strong>{client_name}</strong><br/>{client_company}</p><p>Re: URGENT — Demand for Payment — Invoice {invoice_number}</p><p>Dear {client_name},</p><p>Despite multiple prior communications, invoice {invoice_number} for {amount} remains unpaid. This invoice was due on {due_date} — now {days_overdue} days ago.</p><p>The services ("{service_description}") were delivered in full by {freelancer_business}. Payment was due upon the agreed terms, which have not been honored.</p><p>I am formally requesting that payment of {total_with_fees} (including any applicable late fees) be made within 7 business days of this letter. Failure to do so may result in further action to recover the debt, which could include reporting to credit agencies or pursuing the matter through appropriate legal channels.</p><p>I trust this can be resolved promptly without the need for further escalation.</p><p>Sincerely,<br/><strong>{freelancer_name}</strong><br/>{freelancer_business}</p>${DISCLAIMER}</div>`,
  },
  final_notice: {
    name: "Final Notice",
    description: "Maximum urgency. Last attempt before external action.",
    body: `<div style="font-family:serif;max-width:700px;margin:0 auto;line-height:1.8;"><p style="text-align:right;">{date}</p><p><strong>{client_name}</strong><br/>{client_company}</p><p>Re: FINAL DEMAND FOR PAYMENT — Invoice {invoice_number}</p><p>Dear {client_name},</p><p>This constitutes a final demand for payment of invoice {invoice_number}, originally due on {due_date}, now {days_overdue} days overdue. The outstanding amount is {total_with_fees}.</p><p>{freelancer_business} provided the agreed services ("{service_description}") in good faith. All prior attempts to resolve this matter amicably have gone unanswered.</p><p>If full payment is not received within 5 business days of this letter, I will have no choice but to pursue all available remedies to recover the amount owed.</p><p>This is your final opportunity to resolve this matter directly.</p><p>Sincerely,<br/><strong>{freelancer_name}</strong><br/>{freelancer_business}</p>${DISCLAIMER}</div>`,
  },
  contractor: {
    name: "Contractor / Freelance",
    description: "References contract terms and completed deliverables. For project-based work.",
    body: `<div style="font-family:serif;max-width:700px;margin:0 auto;line-height:1.8;"><p style="text-align:right;">{date}</p><p><strong>{client_name}</strong><br/>{client_company}</p><p>Re: Demand for Payment — Invoice {invoice_number} — Completed Work</p><p>Dear {client_name},</p><p>I am writing regarding the outstanding balance of {amount} for invoice {invoice_number}, due on {due_date} and now {days_overdue} days past due.</p><p>As per our agreement, {freelancer_business} completed the following work: "{service_description}". This work was delivered and, to the best of my knowledge, accepted without objection. Under the terms of our agreement, payment was due upon completion.</p><p>I respectfully request that you remit payment of {total_with_fees} within 10 business days. If there is a dispute regarding the work delivered, I am open to discussing it — however, withholding payment for completed and accepted work is not an acceptable resolution.</p><p>Sincerely,<br/><strong>{freelancer_name}</strong><br/>{freelancer_business}</p>${DISCLAIMER}</div>`,
  },
  international: {
    name: "International",
    description: "Neutral, no jurisdiction-specific language. For cross-border disputes.",
    body: `<div style="font-family:serif;max-width:700px;margin:0 auto;line-height:1.8;"><p style="text-align:right;">{date}</p><p><strong>{client_name}</strong><br/>{client_company}</p><p>Re: Payment Request — Invoice {invoice_number}</p><p>Dear {client_name},</p><p>This letter is to formally request payment for invoice {invoice_number} in the amount of {amount} ({currency}), which was due on {due_date} and is now {days_overdue} days overdue.</p><p>The services provided by {freelancer_business}, described as "{service_description}", have been completed as agreed. Previous communications regarding this outstanding balance have not resulted in payment.</p><p>I kindly request that the total of {total_with_fees} be transferred within 14 business days of the date of this letter. Please contact me if you require updated payment details or if there is any matter you wish to discuss regarding this invoice.</p><p>Thank you for your prompt attention to this matter.</p><p>Sincerely,<br/><strong>{freelancer_name}</strong><br/>{freelancer_business}</p>${DISCLAIMER}</div>`,
  },
};

export function fillTemplate(templateKey: string, variables: TemplateVariables): string {
  const template = DEMAND_LETTER_TEMPLATES[templateKey];
  if (!template) throw new Error(`Unknown template: ${templateKey}`);

  let result = template.body;
  for (const [key, value] of Object.entries(variables)) {
    result = result.replaceAll(`{${key}}`, value);
  }
  return result;
}
