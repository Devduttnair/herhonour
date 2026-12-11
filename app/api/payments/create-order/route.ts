// Razorpay one-time order for a plan or an emergency takedown.
//
// Env-gated: when RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are absent this
// route answers 503 "payments not connected yet" and never marks a plan
// active. When present it creates a real Razorpay order for the exact
// plan amount from lib/plans.ts (Shield AI 599, Armour AI 1999,
// Shield Human 2999, Armour Human 4999, Agency AI 9999, Agency
// Human 19999, Emergency
// 1999) and returns the order id for Razorpay
// Checkout. No razorpay npm package is used: the Orders API is called
// over HTTPS with Basic auth, so the build cannot break when keys are
// absent. The secret is never returned to the browser.
//
// Devdutt must provide (Vercel -> Environment Variables, Sensitive):
//   RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET (start in Test mode).
// After payment, the browser calls /api/payments/verify, which checks
// the signature server-side. The subscription is marked active only
// after that verification, once the shared Supabase backend is live
// (see TODO-PAYMENTS-BACKEND.md).
import { PLAN_AMOUNTS, PLAN_LABELS, isPaidPlan } from "../../../../lib/plans";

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
  if (!isPaidPlan(plan)) {
    return Response.json({ error: "Plan is not valid." }, { status: 400 });
  }
  const amountPaise = PLAN_AMOUNTS[plan] * 100;
  try {
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: `herhonour-${plan}-${Date.now()}`,
        notes: { plan, plan_label: PLAN_LABELS[plan] ?? plan },
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      return Response.json({ error: "The payment service could not create the order. Please try again." }, { status: 502 });
    }
    const order = (await res.json()) as { id?: string; amount?: number; currency?: string };
    if (!order.id) {
      return Response.json({ error: "The payment service could not create the order. Please try again." }, { status: 502 });
    }
    return Response.json({
      orderId: order.id,
      amount: PLAN_AMOUNTS[plan],
      amountPaise,
      currency: "INR",
      keyId,
      plan,
    });
  } catch {
    return Response.json({ error: "The payment service could not be reached. Please try again." }, { status: 502 });
  }
}
