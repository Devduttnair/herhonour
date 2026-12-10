// Send the signup / account email OTP by real email (Resend free
// tier first, SMTP fallback — see lib/email.ts).
//
// Called by lib/api.ts requestOtp / requestEmailOtp after it generates
// the code. When email is not configured this answers { sent: false,
// reason: "email_not_configured" } and the app keeps showing the demo
// email OTP on screen, honestly labelled. When configured it sends
// the code by email and the app hides the on-screen code. The OTP
// value itself is never logged.
import { sendEmailOtp } from "../../../../lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  let body: { to?: string; email?: string; code?: string; name?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ sent: false, reason: "email_failed" }, { status: 400 });
  }
  const to = String(body.to ?? body.email ?? "").trim().toLowerCase();
  const code = String(body.code ?? "").trim();
  const name = String(body.name ?? "").trim().slice(0, 80) || "there";
  if (!EMAIL_RE.test(to) || to.length > 254 || !/^\d{6}$/.test(code)) {
    return Response.json({ sent: false, reason: "email_failed" }, { status: 400 });
  }
  const result = await sendEmailOtp(to, code, name);
  return Response.json(result);
}
