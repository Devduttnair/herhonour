// Razorpay Subscriptions (UPI Autopay) for monthly plans.
//
// Env-gated: when RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are absent
// this route answers 503 "payments not connected yet" and never marks
// a plan active. When present it creates a real Razorpay plan for the
// exact monthly amount from lib/plans.ts (Shield AI 599, Armour AI
// 1999, Shield Human 2999, Armour Human 4999, Agency AI 9999,
// Agency Human 19999) and
// then a subscription against it, and returns
// the subscription's checkout URL (short_url) for Razorpay Checkout
// with UPI Autopay. Emergency takedowns are one-time, not monthly, so
// they are rejected here; use /api/payments/create-order for those.
//
// No razorpay npm package is used: the Plans and Subscriptions APIs
// are called over HTTPS with Basic auth, so the build cannot break
// when keys are absent. The secret is never returned to the browser.
//
// Note: this creates one Razorpay plan per subscription call. When
// volumes grow, Devdutt should create fixed plans once in the
// Razorpay dashboard and store their ids in RAZORPAY_PLAN_SHIELD /
// RAZORPAY_PLAN_ARMOUR / RAZORPAY_PLAN_AGENCY, and this route should
// read those instead. Until the shared Supabase backend is live, a
// verified subscription is recorded as "payment pending" and the team
// confirms it manually (see TODO-PAYMENTS-BACKEND.md).
import { PLAN_AMOUNTS, PLAN_LABELS } from "../../../../lib/plans";

const MONTHLY_PLANS = ["shield", "armour", "shield_human", "armour_human", "agency", "agency_human"] as const;

function razorpayAuth(keyId: string, keySecret: string): string {
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
}

export async function POST(req: Request) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return Response.json(
      { error: "Payments are not connected yet. The HerHonour team confirms payment manually for now." },
      { status: 503 },
    );
  }
  let plan = "";
  try {
    const body = (await req.json()) as { plan?: string };
    plan = String(body.plan ?? "");
  } catch {
    return Response.json({ error: "Plan is not valid." }, { status: 400 });
  }
  if (!(MONTHLY_PLANS as readonly string[]).includes(plan)) {
    return Response.json({ error: "Only Shield AI, Armour AI, Shield Human, Armour Human, Agency AI and Agency Human are monthly plans. Emergency takedown is a one-time payment." }, { status: 400 });
  }
  const amountPaise = PLAN_AMOUNTS[plan as keyof typeof PLAN_AMOUNTS] * 100;
  try {
    const planRes = await fetch("https://api.razorpay.com/v1/plans", {
      method: "POST",
      headers: { Authorization: razorpayAuth(keyId, keySecret), "Content-Type": "application/json" },
      body: JSON.stringify({
        period: "monthly",
        interval: 1,
        item: { name: `HerHonour ${PLAN_LABELS[plan] ?? plan}`, amount: amountPaise, currency: "INR" },
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!planRes.ok) {
      return Response.json({ error: "The payment service could not create the subscription plan. Please try again." }, { status: 502 });
    }
    const razorpayPlan = (await planRes.json()) as { id?: string };
    if (!razorpayPlan.id) {
      return Response.json({ error: "The payment service could not create the subscription plan. Please try again." }, { status: 502 });
    }
    const subRes = await fetch("https://api.razorpay.com/v1/subscriptions", {
      method: "POST",
      headers: { Authorization: razorpayAuth(keyId, keySecret), "Content-Type": "application/json" },
      body: JSON.stringify({
        plan_id: razorpayPlan.id,
        quantity: 1,
        total_count: 12,
        customer_notify: 1,
        notes: { plan },
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!subRes.ok) {
      return Response.json({ error: "The payment service could not create the subscription. Please try again." }, { status: 502 });
    }
    const sub = (await subRes.json()) as { id?: string; short_url?: string; status?: string };
    if (!sub.id) {
      return Response.json({ error: "The payment service could not create the subscription. Please try again." }, { status: 502 });
    }
    return Response.json({
      subscriptionId: sub.id,
      planId: razorpayPlan.id,
      checkoutUrl: sub.short_url ?? null,
      status: sub.status ?? null,
      amount: PLAN_AMOUNTS[plan as keyof typeof PLAN_AMOUNTS],
      currency: "INR",
      plan,
    });
  } catch {
    return Response.json({ error: "The payment service could not be reached. Please try again." }, { status: 502 });
  }
}
