// Razorpay payment verification (server-side signature check).
//
// Env-gated: when RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are absent
// this route answers 503 and verifies nothing. When present it
// recomputes the HMAC-SHA256 of "order_id|payment_id" with the secret
// and compares it with the razorpay_signature from Checkout. Only a
// matching signature counts as paid.
//
// This route proves the payment is real. It does NOT mark a plan
// active by itself: plan activation writes to the shared database,
// which does not exist yet (storage is browser localStorage). Once the
// Supabase backend is live (see TODO-PAYMENTS-BACKEND.md), this route
// is where the subscription row is flipped to "active" and the profile
// plan is set, using the service role key. Until then, paid plans stay
// "payment pending" and the team confirms payment manually.
import { createHmac, timingSafeEqual } from "crypto";
import { isPaidPlan } from "../../../../lib/plans";

export async function POST(req: Request) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return Response.json(
      { error: "Payments are not connected yet. The HerHonour team confirms payment manually for now." },
      { status: 503 },
    );
  }
  let body: { razorpay_order_id?: string; razorpay_payment_id?: string; razorpay_signature?: string; plan?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "Payment details are not valid." }, { status: 400 });
  }
  const orderId = String(body.razorpay_order_id ?? "");
  const paymentId = String(body.razorpay_payment_id ?? "");
  const signature = String(body.razorpay_signature ?? "");
  const plan = String(body.plan ?? "");
  if (!orderId || !paymentId || !signature || !isPaidPlan(plan)) {
    return Response.json({ error: "Payment details are not valid." }, { status: 400 });
  }
  const expected = createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest("hex");
  let match = false;
  try {
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(signature, "utf8");
    match = a.length === b.length && timingSafeEqual(a, b);
  } catch {
    match = false;
  }
  if (!match) {
    return Response.json({ verified: false, error: "Payment signature does not match. The payment was not accepted." }, { status: 400 });
  }
  return Response.json({
    verified: true,
    plan,
    orderId,
    paymentId,
    note: "Payment verified. The plan becomes active once the shared backend records it; until then the team confirms payment manually.",
  });
}
