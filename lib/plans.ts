// Plan prices in rupees. Single source of truth: lib/api.ts (the
// browser store) and the Razorpay server routes both read this file,
// so a price can never drift between the app and the payment order.
// Do not change prices without Devdutt's say-so.
export const PLAN_AMOUNTS = {
  free: 0,
  shield: 599,
  armour: 1999,
  shield_human: 2999,
  armour_human: 4999,
  agency: 9999,
  agency_human: 19999,
  emergency: 1999,
} as const;

export type PaidPlanId = "shield" | "armour" | "shield_human" | "armour_human" | "agency" | "agency_human" | "emergency";

export const PLAN_LABELS: Record<string, string> = {
  free: "Suraksha Basic",
  shield: "Shield AI",
  armour: "Armour AI",
  shield_human: "Shield Human",
  armour_human: "Armour Human",
  agency: "Agency AI",
  agency_human: "Agency Human",
  emergency: "Emergency takedown",
};

export function isPaidPlan(plan: string): plan is PaidPlanId {
  return plan === "shield" || plan === "armour" || plan === "shield_human" || plan === "armour_human" || plan === "agency" || plan === "agency_human" || plan === "emergency";
}
