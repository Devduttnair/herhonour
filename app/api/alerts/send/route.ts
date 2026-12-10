// Instant email alert for a newly opened case.
//
// POST { to, caseId, url, platform } — validates that `to` is an email
// address and `caseId` is a number, then sends a plain-text alert email
// naming the case URL and platform and telling the recipient to open
// the app. Returns { sent: true } on success, or { sent: false,
// reason: "email_not_configured" | "email_failed" } when email is not
// set up or the send fails. This route never sends or includes OTP
// codes. SMS / WhatsApp alerts are env-gated senders in lib/sms.ts and
// lib/whatsapp.ts; they are not wired into this route until the shared
// backend (Supabase) is live, because the server cannot see which
// alerts a browser-only account has asked for.
import { sendEmail } from "../../../../lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(req: Request) {
  let body: { to?: unknown; caseId?: unknown; url?: unknown; platform?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ sent: false, reason: "email_failed" }, { status: 400 });
  }
  const to = String(body.to ?? "").trim().toLowerCase();
  const caseId = body.caseId;
  const url = String(body.url ?? "").trim().slice(0, 500);
  const platform = String(body.platform ?? "").trim().slice(0, 80) || "the platform";
  if (!EMAIL_RE.test(to) || to.length > 254 || typeof caseId !== "number" || !Number.isFinite(caseId)) {
    return Response.json({ sent: false, reason: "email_failed" }, { status: 400 });
  }
  const subject = `HerHonour alert — new case #${caseId}`;
  const text =
    `A new case (#${caseId}) was opened on HerHonour for content on ${platform}.` +
    (url ? `\n\nCase URL: ${url}` : "") +
    `\n\nOpen the HerHonour app to review the case and start the takedown.` +
    `\n\nHerHonour — Protect Her Dignity\nhttps://herhonour.vercel.app`;
  const result = await sendEmail(to, subject, text);
  if (result.sent) return Response.json({ sent: true });
  // NOTE: this project runs tsc with strict:false, which disables
  // discriminated-union narrowing on EmailResult, so the failure reason
  // is read through a cast instead of result.reason.
  const failure = result as { reason?: string };
  const reason = failure.reason === "email_not_configured" ? "email_not_configured" : "email_failed";
  return Response.json({ sent: false, reason });
}
