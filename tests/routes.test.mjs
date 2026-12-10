// HerHonour route/lib smoke tests — pure logic, no server is started.
//
// Run: node tests/routes.test.mjs
// Node 24 can import the .ts lib/route files directly (type stripping);
// the files under test use only erasable TypeScript syntax.
//
// What runs here:
//   - lib/whatsapp.ts: whatsappConfigured() is false with env unset, and
//     sendWhatsAppOtp returns whatsapp_not_configured without calling
//     any API.
//   - lib/email.ts: sendEmail / sendEmailOtp return email_not_configured
//     with no key set.
//   - app/api/cron/scan/route.ts: GET answers 401 without the secret,
//     and the honest stub body with it (no scan runs).
//   - app/api/facematch/route.ts: POST always answers 503, with
//     provider_not_implemented once FACE_MATCH_API_KEY is set.
//   - app/api/alerts/send/route.ts: checked by file + source only —
//     plain node cannot resolve its extensionless `../../../../lib/email`
//     import (Next.js resolves that; node does not), so the test asserts
//     the file exists, exports POST, calls sendEmail, validates the
//     email/caseId, and uses the exact alert subject. The sendEmail
//     behaviour it depends on is executed above via lib/email.ts.
import { strict as assert } from "node:assert";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// Hermetic: no keys set, so every env-gated path must report "not configured".
for (const k of [
  "RESEND_API_KEY",
  "SMTP_HOST",
  "SMTP_USER",
  "SMTP_PASS",
  "WHATSAPP_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID",
  "FACE_MATCH_API_KEY",
  "CRON_SECRET",
]) {
  delete process.env[k];
}

let passed = 0;
async function check(name, fn) {
  await fn();
  passed += 1;
  console.log(`ok - ${name}`);
}

// --- lib/whatsapp.ts (executed) ---
const { whatsappConfigured, sendWhatsAppOtp } = await import("../lib/whatsapp.ts");
await check("whatsappConfigured() is false with env unset", () => {
  assert.equal(whatsappConfigured(), false);
});
await check("sendWhatsAppOtp returns whatsapp_not_configured with env unset", async () => {
  const r = await sendWhatsAppOtp("919999999999", "123456");
  assert.deepEqual(r, { sent: false, reason: "whatsapp_not_configured" });
});

// --- lib/email.ts (executed) ---
const { sendEmail, sendEmailOtp } = await import("../lib/email.ts");
await check("sendEmail returns email_not_configured with no key set", async () => {
  const r = await sendEmail("test@example.com", "subject", "text");
  assert.deepEqual(r, { sent: false, reason: "email_not_configured" });
});
await check("sendEmailOtp still returns email_not_configured with no key set", async () => {
  const otp = await sendEmailOtp("test@example.com", "123456", "Test");
  assert.deepEqual(otp, { sent: false, reason: "email_not_configured" });
});

// --- app/api/cron/scan/route.ts (executed; no imports of its own) ---
const cron = await import("../app/api/cron/scan/route.ts");
await check("cron route exports GET", () => {
  assert.equal(typeof cron.GET, "function");
});
await check("cron GET without secret is 401 Not authorised", async () => {
  const res = await cron.GET(new Request("http://localhost/api/cron/scan"));
  assert.equal(res.status, 401);
  assert.deepEqual(await res.json(), { error: "Not authorised" });
});
process.env.CRON_SECRET = "test-secret";
await check("cron GET with secret is the honest stub (scheduled:false, plan cadences)", async () => {
  const ok = await cron.GET(
    new Request("http://localhost/api/cron/scan", { headers: { "x-cron-secret": "test-secret" } }),
  );
  const body = await ok.json();
  assert.equal(ok.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.scheduled, false);
  assert.equal(
    body.reason,
    "Scheduled scans need the shared backend (Supabase) — scans run on demand until then.",
  );
  assert.deepEqual(body.plans, { free: "30 days", shield: "7 days", armour: "daily" });
});
delete process.env.CRON_SECRET;

// --- app/api/facematch/route.ts (executed; no imports of its own) ---
const facematch = await import("../app/api/facematch/route.ts");
await check("facematch route exports POST", () => {
  assert.equal(typeof facematch.POST, "function");
});
await check("facematch POST without key is 503, provider not chosen", async () => {
  const res = await facematch.POST(new Request("http://localhost/api/facematch", { method: "POST" }));
  const body = await res.json();
  assert.equal(res.status, 503);
  assert.equal(body.needed, "FACE_MATCH_API_KEY");
  assert.equal(body.provider, "not chosen");
});
process.env.FACE_MATCH_API_KEY = "fake-key-for-test-only";
await check("facematch POST with key is still 503, provider_not_implemented", async () => {
  const res = await facematch.POST(new Request("http://localhost/api/facematch", { method: "POST" }));
  const body = await res.json();
  assert.equal(res.status, 503);
  assert.equal(body.reason, "provider_not_implemented");
});
delete process.env.FACE_MATCH_API_KEY;

// --- app/api/alerts/send/route.ts (file + source checks; see header) ---
const alertsPath = join(root, "app/api/alerts/send/route.ts");
await check("alerts route file exists", () => {
  assert.equal(existsSync(alertsPath), true);
});
const alertsSrc = readFileSync(alertsPath, "utf8");
for (const [name, needle] of [
  ["alerts route exports POST", "export async function POST"],
  ["alerts route calls the generic sendEmail sender", "sendEmail("],
  ["alerts route validates the recipient email", "EMAIL_RE"],
  ["alerts route validates caseId is a number", 'typeof caseId !== "number"'],
  ["alerts route uses the exact alert subject", "HerHonour alert — new case #"],
  ["alerts route returns email_not_configured when email is not set up", "email_not_configured"],
]) {
  await check(name, () => {
    assert.equal(alertsSrc.includes(needle), true);
  });
}

console.log(`\n${passed} checks passed.`);
