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
  "Up to 2 case studies",
  "3 invoices / month",
  "1 contract / month",
  "3 active projects",
  "5 milestones per project",
  "Client portal (no login required)",
  "1-stage invoice reminders",
  "Time & expense tracking",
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
