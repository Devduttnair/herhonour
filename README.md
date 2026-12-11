# HerHonour

**Her Honour = Her Dignity.** Every woman is a mother, a life giver. We protect her dignity.

HerHonour is a women-protection platform for the whole world and whole India. It detects deepfake and leaked videos, removes real leaked videos fast, and tracks the uploader — public details immediately, private IP / phone / email only through a police legal request.

This repo is a verbatim port of the HerHonour app built in Muse (the canonical version): the same single-page app, the same copy, colours, Cormorant Garamond headings and hero illustration, and the same 17 actions — rebuilt for Next.js so it can run on Vercel. Data is stored in the browser's localStorage; the UI and behaviour match the Muse app exactly.

## What it does

- **Landing page** — mission, how it works, pricing
- **Phone + email signup with OTP** — both phone number and email address are compulsory at signup. Two different 6-digit codes are sent: one by SMS to the phone, one by email. The account is created only after BOTH codes match. Email OTP is free: Resend free tier (100 emails/day, 3,000/month) via `RESEND_API_KEY`, or SMTP via `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` (see `lib/email.ts`). With no email key set, the demo email OTP is shown on screen, honestly labelled "Demo email OTP — email not connected yet". Accounts created before email became compulsory are not locked out — they log in with phone + PIN as before and the Dashboard asks them to add and verify an email. PIN login — the first account becomes the HerHonour team admin. All seven plans are shown at signup (Suraksha Basic free, Shield AI Rs 599, Armour AI Rs 1,999, Shield Human Rs 2,999, Armour Human Rs 4,999, Agency AI Rs 9,999, Agency Human Rs 19,999); the chosen plan is set directly, no approval, with paid plans recorded as payment pending until Razorpay is connected.
- **Dashboard** — cases, alerts, hash vault and plan at a glance
- **Report a Leak** — evidence preservation (URL, date, time, screenshot note, hash)
- **Hash Vault** — SHA-256 fingerprint made on the device; the original photo/video is never uploaded. The hash is a fingerprint of your own file: no search engine indexes by it, so the scan cannot search by face.
- **Monitoring alerts** — on-demand public-web scan (Bing, Google News, DuckDuckGo, Reddit public search, public pages on Instagram/X/YouTube/Facebook/Telegram public channels via web search, YouTube search, and the public search indexes of adult sites) for your name, handle and keywords; the app lists exactly which sources were searched and which could not be reached. Confirm "Yes, this is me" or "No". The scan cannot search private WhatsApp groups, private Telegram groups, private accounts, or sites that block automated checks.
- **Takedown tracking** — Case opened / Submitted / In Review / Removed, with proof and timeline. A case is only Submitted once the draft has actually been sent to the platform and that is recorded with proof; it can only be marked Removed with a removal proof (link or note).
- **Ready drafts** — IT Act, DMCA, Google de-indexing, cybercrime.gov.in complaint, each with Copy (with Copied confirmation), Download as .txt, Email-this-draft, and real links to the Google removal form, cybercrime.gov.in and the platform's own report page
- **Evidence download** — every case downloads a timestamped evidence record (URL, platform, uploader public details, date/time reported, screenshot name and hash, all case events, verification status)
- **Pricing** — Free Suraksha Basic Rs 0, Shield AI Rs 599/mo, Armour AI Rs 1,999/mo, Shield Human Rs 2,999/mo, Armour Human Rs 4,999/mo, Agency AI Rs 9,999/mo and Agency Human Rs 19,999/mo, each for 10 artists. Human plans are team-assisted: the team searches the full public web with AI help and submits takedowns for the user; private groups/accounts cannot be searched, Emergency takedown Rs 1,999 per link
- **Agency roster, Admin dashboard, Help / legal support tickets**

## Futuristic build (2026-12-10)

Server routes, alert plumbing and integration points for the futuristic upgrade. Each item says what it really is — **Real** (works in the app now), **Env-gated** (code ready, needs Devdutt's key to send anything), or **Not connected** (honest stub, nothing runs yet). Nothing here is bought and no secret is in the repo.

- **24-hour takedown timer + escalation draft** — Real (in-app): the IT Act draft cites the 24-hour removal rule (IT Rules, 2021, Rule 3(2)(b)) and each case records when it was submitted and escalated. There is no server-side countdown — that needs the shared backend.
- **Emergency 1-tap** — Real (in-app): tick Emergency on a report (₹1,999 per link) and the case goes to the front of the queue. Payment is still manual until Razorpay is live.
- **Malayalam/Hindi reporting** — Not connected: reporting is English-only for now; translated report flows are not built yet.
- **Evidence pack** — Real (in-app): every case downloads a timestamped evidence file (URL, platform, uploader public details, date/time, screenshot note and hash, all case events, verification status).
- **Re-upload watch** — Real (in-app): the Hash Vault fingerprint recognises re-uploads of a registered original, and alerts flag matches as re-uploads. Browser-only until the shared backend is live.
- **Uploader legal request pack** — Real (in-app): the cybercrime and IT Act drafts plus legal-status tracking prepare the police legal request for the uploader's private IP / phone / email. Private details come only through police, never directly.
- **Email/SMS/WhatsApp instant alerts** — Env-gated: `app/api/alerts/send/route.ts` sends a case alert by email via the generic sender in `lib/email.ts` (Resend free tier first, SMTP fallback); SMS OTP/alerts go through MSG91 in `lib/sms.ts`; WhatsApp OTP goes through the WhatsApp Cloud API in `lib/whatsapp.ts`. With no keys set the alert route answers `{ sent: false, reason: "email_not_configured" }` and nothing is sent. The alert route wires email only for now — SMS/WhatsApp alerting waits for the shared backend, which is what knows who asked for which alerts.
- **Protection Score** — Not connected: not built yet.
- **Panic help + trusted contact** — Real (in-app): the Help page lists 1930 (cybercrime) and 112 (emergency), and profiles store a trusted contact (name, phone, email). Alerting that contact automatically needs the shared backend.
- **Auto scan schedule by plan** — Not connected: `app/api/cron/scan/route.ts` is an honest stub. With the right `x-cron-secret` it answers `{ scheduled: false }` and the intended schedule — free every 30 days, Shield AI / Shield Human every 7 days, Armour AI / Armour Human / Agency AI / Agency Human daily — but runs no scan. Scans run on demand until the shared backend (Supabase) is live, because the server cannot see browser localStorage.
- **Face-match integration point** — Not connected: `app/api/facematch/route.ts` always answers 503. It needs a real image-search / face-match API key, no provider is chosen, and it never accepts or stores an image — the verified-face photo/video stays on the user's device and only its SHA-256 fingerprint is stored.

### Environment variables

Set in Vercel → Settings → Environment Variables (Sensitive where noted). No key is ever committed.

- `RESEND_API_KEY` — Resend API key (free tier: 100 emails/day) for real email OTP and email alerts
- `EMAIL_FROM` — verified sender for Resend, e.g. `HerHonour <hello@herhonour.com>` once herhonour.com is verified in Resend
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_SECURE` — SMTP mailbox fallback when `RESEND_API_KEY` is absent
- `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`, `MSG91_SENDER_ID` — MSG91 keys for real SMS OTP (approved DLT template first)
- `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_OTP_TEMPLATE` — WhatsApp Cloud API for WhatsApp OTP (Meta charges about Rs 0.115 + GST, about Rs 0.14, per authentication message in India — not free)
- `FACE_MATCH_API_KEY` — image-search / face-match API key for face matching (no provider chosen yet)
- `CRON_SECRET` — secret for the `x-cron-secret` header on the scheduled-scan endpoint
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` — Razorpay keys for real payments and UPI Autopay
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — Supabase project for the shared backend (service role key is server-only)

## Storage

All data is stored in the browser's localStorage for now (no external database yet). No payment gateway is connected yet — paid plans are recorded as **payment-pending** until payment is confirmed. No SMS gateway is connected yet — the demo OTP is shown on screen. No email gateway is connected yet either — the demo email OTP is shown on screen, labelled as demo; set `RESEND_API_KEY` (free tier) or SMTP env vars to send real email OTPs.

The payments, SMS, email and Supabase code is ready and env-gated, so the build passes with no keys set: `app/api/payments/` (create-order, verify, create-subscription for UPI Autopay) answers 503 without Razorpay keys, `lib/sms.ts` + `app/api/otp/send/` sends real SMS through MSG91 when configured, `lib/email.ts` + `app/api/email/send/` sends real email OTP through Resend (free tier) or SMTP when configured, `lib/supabase.ts` is a safe no-op without Supabase env vars, and `supabase/schema.sql` holds the tables with Row Level Security. Plan prices live in one place, `lib/plans.ts`, shared by the app and the payment routes.

**Before real paying customers:** see [TODO-PAYMENTS-BACKEND.md](TODO-PAYMENTS-BACKEND.md) — exactly what Devdutt needs to provide (Razorpay keys, Supabase project, MSG91 keys, and an image-search API key for face matching) to enable real payments, a shared backend, real SMS OTP and face matching. No keys are in this repo.

## Run locally

```bash
npm install
npm run dev
```

## Deploy

Connected to Vercel (team `educore6`, project `herhonour`) via this GitHub repo. Every push to `main` auto-deploys to production at https://herhonour.vercel.app

## Connect herhonour.com later

After buying `herhonour.com` (GoDaddy), add it as a custom domain in the Vercel project dashboard (Project → Settings → Domains) and point the domain's DNS to Vercel. No code change is needed.
