// Plan prices in rupees. Single source of truth: lib/api.ts (the
// browser store) and the Razorpay server routes both read this file,
// so a price can never drift between the app and the payment order.
// Do not change prices without Devdutt's say-so.
export const PLAN_AMOUNTS = {
  free: 0,
  shield: 599,
  armour: 1999,
  agency: 9999,
  emergency: 1999,
} as const;

export type PaidPlanId = "shield" | "armour" | "agency" | "emergency";

export const PLAN_LABELS: Record<string, string> = {
  free: "Suraksha Basic",
  shield: "Shield",
  armour: "Armour",
  agency: "Agency Armour",
  emergency: "Emergency takedown",
};

export function isPaidPlan(plan: string): plan is PaidPlanId {
  return plan === "shield" || plan === "armour" || plan === "agency" || plan === "emergency";
}
