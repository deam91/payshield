import type { SubscriptionTier } from "@/types";

const LIMITS = {
  free: {
    // existing
    invoicesPerMonth: 3,
    contractsPerMonth: 1,
    maxProjects: 3,
    expensesPerMonth: 10,
    maxReminderStage: 1,
    // Phase 1
    maxCaseStudies: 2,
    maxSpecialtyTags: 10,
    maxMilestonesPerProject: 5,
    maxChangeOrdersPerProject: 2,
    canCreateProposals: false,
    canUseClauseLibrary: false,
    canUseFreelancerPresets: false,
    canUseAiSummary: false,
    canCreateProofOfWorkCards: false,
    canUseFullMatchPreferences: false,
  },
  pro: {
    // existing
    invoicesPerMonth: Infinity,
    contractsPerMonth: Infinity,
    maxProjects: Infinity,
    expensesPerMonth: Infinity,
    maxReminderStage: 5,
    // Phase 1
    maxCaseStudies: Infinity,
    maxSpecialtyTags: Infinity,
    maxMilestonesPerProject: Infinity,
    maxChangeOrdersPerProject: Infinity,
    canCreateProposals: true,
    canUseClauseLibrary: true,
    canUseFreelancerPresets: true,
    canUseAiSummary: true,
    canCreateProofOfWorkCards: true,
    canUseFullMatchPreferences: true,
  },
} as const;

export function canCreateInvoice(tier: SubscriptionTier, currentCount: number): boolean {
  return currentCount < LIMITS[tier].invoicesPerMonth;
}

export function canCreateContract(tier: SubscriptionTier, currentCount: number): boolean {
  return currentCount < LIMITS[tier].contractsPerMonth;
}

export function canCreateProject(tier: SubscriptionTier, currentCount: number): boolean {
  return currentCount < LIMITS[tier].maxProjects;
}

export function canCreateExpense(tier: SubscriptionTier, currentCount: number): boolean {
  return currentCount < LIMITS[tier].expensesPerMonth;
}

export function canUseReminderStage(tier: SubscriptionTier, stageNumber: number): boolean {
  return stageNumber <= LIMITS[tier].maxReminderStage;
}

export function getReminderStagesForTier(tier: SubscriptionTier): number[] {
  const max = LIMITS[tier].maxReminderStage;
  return Array.from({ length: max }, (_, i) => i + 1);
}

type NumericLimitKey = {
  [K in keyof (typeof LIMITS)["free"]]: (typeof LIMITS)["free"][K] extends number ? K : never;
}[keyof (typeof LIMITS)["free"]];

export function getLimit(tier: SubscriptionTier, feature: NumericLimitKey): number {
  return LIMITS[tier][feature] as number;
}

export function canCreateProposal(tier: SubscriptionTier): boolean {
  return LIMITS[tier].canCreateProposals;
}

export function canCreateCaseStudy(tier: SubscriptionTier, currentCount: number): boolean {
  return currentCount < LIMITS[tier].maxCaseStudies;
}

export function canAddSpecialtyTag(tier: SubscriptionTier, currentCount: number): boolean {
  return currentCount < LIMITS[tier].maxSpecialtyTags;
}

export function canCreateMilestone(tier: SubscriptionTier, currentProjectCount: number): boolean {
  return currentProjectCount < LIMITS[tier].maxMilestonesPerProject;
}

export function canCreateChangeOrder(tier: SubscriptionTier, currentProjectCount: number): boolean {
  return currentProjectCount < LIMITS[tier].maxChangeOrdersPerProject;
}

export function canUseClauseLibrary(tier: SubscriptionTier): boolean {
  return LIMITS[tier].canUseClauseLibrary;
}

export function canUseAiSummary(tier: SubscriptionTier): boolean {
  return LIMITS[tier].canUseAiSummary;
}

export function canCreateProofOfWorkCard(tier: SubscriptionTier): boolean {
  return LIMITS[tier].canCreateProofOfWorkCards;
}

export function canUseFullMatchPreferences(tier: SubscriptionTier): boolean {
  return LIMITS[tier].canUseFullMatchPreferences;
}
