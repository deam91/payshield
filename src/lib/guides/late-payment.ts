import fs from "node:fs";
import path from "node:path";

// Loader for the programmatic late-payment jurisdiction pages.
// Data lives in `content/late-payment-jurisdictions.json` so it can be edited
// without touching code. Each row generates one static page at
// `/guides/late-payment/[country]` via generateStaticParams.

const DATA_PATH = path.join(
  process.cwd(),
  "content",
  "late-payment-jurisdictions.json",
);

export interface Jurisdiction {
  slug: string;
  country: string;
  countryCode: string;
  currency: string;
  statuteName: string;
  statuteShortName: string;
  interestFormula: string;
  effectiveRateHint: string;
  flatFeeAmount: string;
  flatFeeLabel: string;
  defaultPaymentTerm: string;
  publicSectorMax: string;
  enforcementName: string;
  enforcementBlurb: string;
  enforcementUrl: string;
  smallClaimsLimit: string;
  notableFact: string;
  language: string;
}

let cache: Jurisdiction[] | null = null;

function load(): Jurisdiction[] {
  if (cache) return cache;
  const raw = fs.readFileSync(DATA_PATH, "utf8");
  cache = JSON.parse(raw) as Jurisdiction[];
  return cache;
}

export function getAllJurisdictions(): Jurisdiction[] {
  return load();
}

export function getJurisdictionBySlug(slug: string): Jurisdiction | null {
  return load().find((j) => j.slug === slug) ?? null;
}
