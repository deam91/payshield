import type { SubscriptionTier } from "@/types";

const LIMITS = {
  free: { invoicesPerMonth: 3, contractsPerMonth: 1, maxProjects: 3, expensesPerMonth: 10, maxReminderStage: 1 },
  pro: { invoicesPerMonth: Infinity, contractsPerMonth: Infinity, maxProjects: Infinity, expensesPerMonth: Infinity, maxReminderStage: 5 },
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

export function getLimit(tier: SubscriptionTier, feature: keyof (typeof LIMITS)["free"]): number {
  return LIMITS[tier][feature];
}
