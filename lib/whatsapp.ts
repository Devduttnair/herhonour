// WhatsApp OTP via the WhatsApp Cloud API (Meta).
//
// Env-gated: when WHATSAPP_TOKEN / WHATSAPP_PHONE_NUMBER_ID are absent
// this module is a safe no-op returning { sent: false, reason:
// "whatsapp_not_configured" }. When present, sendWhatsAppOtp sends the
// code as an authentication template message. The code is never logged.
//
// Meta charges about Rs 0.115 + GST per authentication message in
// India, about Rs 0.14; not free. Unofficial WhatsApp Web tools are
// not used because they risk a number ban.
//
// Devdutt must provide (Vercel -> Environment Variables, Sensitive):
//   WHATSAPP_TOKEN            - a WhatsApp Business / Cloud API access
//     token from developers.facebook.com (a Meta app with the WhatsApp
//     product added, and the HerHonour business number attached).
//   WHATSAPP_PHONE_NUMBER_ID  - the phone number id of that business
//     number (shown in the Meta app dashboard, not the phone number
//     itself).
//   WHATSAPP_OTP_TEMPLATE     - approved authentication template name,
//     defaults to "otp". Create it in the Meta dashboard first: an
//     authentication template with a {{1}} code placeholder, category
//     AUTHENTICATION, language en.
// No key is ever committed.

export function whatsappConfigured(): boolean {
  return Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

export async function sendWhatsAppOtp(
  to: string,
  code: string,
): Promise<{ sent: boolean; reason?: string }> {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    return { sent: false, reason: "whatsapp_not_configured" };
  }
  const digits = to.replace(/[^0-9]/g, "");
  const template = process.env.WHATSAPP_OTP_TEMPLATE ?? "otp";
  try {
    const res = await fetch(`https://graph.facebook.com/v19.0/${phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: digits,
        type: "template",
        template: {
          name: template,
          language: { code: "en" },
          components: [
            { type: "body", parameters: [{ type: "text", text: code }] },
          ],
        },
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return { sent: false, reason: "whatsapp_failed" };
    return { sent: true };
  } catch {
    return { sent: false, reason: "whatsapp_error" };
  }
}
