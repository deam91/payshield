// Single source of truth for pricing copy used by the marketing landing page
// and the in-app upgrade page. Update here to keep both in sync.

export const PRICING = {
  currency: "$",
  freeMonthly: 0,
  proMonthly: 19,
  proYearly: 190,
  yearlySavings: 38,
} as const;

export const FREE_FEATURES = [
  "Public profile + portfolio",
  "1 invoice / month",
  "1 contract / month",
  "1 active project",
  "3 milestone per project",
  "1 case study",
  "1-stage invoice reminders",
  "Time & expense tracking",
  "Client portal (no login required)",
];

export const PRO_FEATURES = [
  "Unlimited invoices, contracts & projects",
  "Unlimited case studies & specialty tags",
  "Proposal builder w/ auto-flow to contract & project",
  "Contract clause library & freelancer presets",
  "AI plain-language contract summaries",
  "Proof-of-work shareable cards",
  "Unlimited milestones & change orders",
  "5-stage escalation (reminders → late fees → demand letters)",
  "AI demand letter templates",
  "E-signatures (DocuSign / Dropbox Sign)",
  "CSV + PDF data export",
  "Priority support",
];
