// Send the signup OTP by real SMS (MSG91, see lib/sms.ts).
//
// Called by lib/api.ts requestOtp after it generates the code. When
// SMS is not configured this answers { sent: false, reason:
// "sms_not_configured" } and the app keeps showing the demo OTP on
// screen. When configured it sends the code by SMS and the app hides
// the on-screen code. The OTP value itself is never logged.
import { sendOtp } from "../../../../lib/sms";

export async function POST(req: Request) {
  let body: { phone?: string; code?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ sent: false, reason: "sms_failed" }, { status: 400 });
  }
  const phone = String(body.phone ?? "").trim();
  const code = String(body.code ?? "").trim();
  if (phone.length < 7 || phone.length > 20 || !/^\d{6}$/.test(code)) {
    return Response.json({ sent: false, reason: "sms_failed" }, { status: 400 });
  }
  const result = await sendOtp(phone, code);
  return Response.json(result);
}
