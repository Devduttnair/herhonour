// Real SMS OTP integration point (MSG91).
//
// Env-gated: when MSG91 keys are absent this module is a safe no-op and
// the app keeps showing the demo OTP on screen (see lib/api.ts
// requestOtp). When keys are present, requestOtp sends the code by real
// SMS and the app hides the on-screen code.
//
// Devdutt must provide (Vercel -> Environment Variables, Sensitive):
//   MSG91_AUTH_KEY     - MSG91 auth key from msg91.com
//   MSG91_TEMPLATE_ID  - approved OTP template id (DLT template)
//   MSG91_SENDER_ID    - approved sender id, e.g. HRHNOR (optional)
//   MSG91_ROUTE        - optional, defaults to 4 (transactional/OTP)
// No key is ever committed. Twilio can be added the same way later;
// MSG91 is used first because it is the common Indian OTP provider.
//
// MSG91 OTP API used: POST https://api.msg91.com/api/v5/otp
//   ?authkey=...&template_id=...&mobile=...&otp=...&sender=...
// The OTP is never logged.

export type SmsResult =
  | { sent: true; provider: "msg91" }
  | { sent: false; provider?: "msg91"; reason: "sms_not_configured" | "sms_failed" | "sms_error" };

export function isSmsConfigured(): boolean {
  return Boolean(process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID);
}

export async function sendOtp(phone: string, code: string): Promise<SmsResult> {
  const authKey = process.env.MSG91_AUTH_KEY;
  const templateId = process.env.MSG91_TEMPLATE_ID;
  if (!authKey || !templateId) {
    return { sent: false, reason: "sms_not_configured" };
  }
  const digits = phone.replace(/[^0-9]/g, "");
  const mobile = digits.length === 10 ? `91${digits}` : digits;
  const params = new URLSearchParams({
    authkey: authKey,
    template_id: templateId,
    mobile,
    otp: code,
    sender: process.env.MSG91_SENDER_ID ?? "HRHNOR",
  });
  try {
    const res = await fetch(`https://api.msg91.com/api/v5/otp?${params.toString()}`, {
      method: "POST",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { sent: false, provider: "msg91", reason: "sms_failed" };
    const body = (await res.json().catch(() => null)) as { type?: string } | null;
    if (body && body.type === "success") return { sent: true, provider: "msg91" };
    return { sent: false, provider: "msg91", reason: "sms_failed" };
  } catch {
    return { sent: false, provider: "msg91", reason: "sms_error" };
  }
}
