# HerHonour

**Her Honour = Her Dignity.** Every woman is a mother, a life giver. We protect her dignity.

HerHonour is a women-protection platform for the whole world and whole India. It detects deepfake and leaked videos, removes real leaked videos fast, and tracks the uploader — public details immediately, private IP / phone / email only through a police legal request.

This repo is a verbatim port of the HerHonour app built in Muse (the canonical version): the same single-page app, the same copy, colours, Cormorant Garamond headings and hero illustration, and the same 17 actions — rebuilt for Next.js so it can run on Vercel. Data is stored in the browser's localStorage; the UI and behaviour match the Muse app exactly.

## What it does

- **Landing page** — mission, how it works, pricing
- **Phone signup with OTP (demo)** + PIN login — the first account becomes the HerHonour team admin. All four plans are shown at signup (Suraksha Basic free, Shield Rs 599, Armour Rs 1,999, Agency Armour Rs 9,999); the chosen plan is set directly, no approval, with paid plans recorded as payment pending until Razorpay is connected.
- **Dashboard** — cases, alerts, hash vault and plan at a glance
- **Report a Leak** — evidence preservation (URL, date, time, screenshot note, hash)
- **Hash Vault** — SHA-256 fingerprint made on the device; the original photo/video is never uploaded. The hash is a fingerprint of your own file: no search engine indexes by it, so the scan cannot search by face.
- **Monitoring alerts** — on-demand public-web scan (Bing, Google News, DuckDuckGo, Reddit public search, public pages on Instagram/X/YouTube/Facebook/Telegram public channels via web search, YouTube search, and the public search indexes of adult sites) for your name, handle and keywords; the app lists exactly which sources were searched and which could not be reached. Confirm "Yes, this is me" or "No". The scan cannot search private WhatsApp groups, private Telegram groups, private accounts, or sites that block automated checks.
- **Takedown tracking** — Case opened / Submitted / In Review / Removed, with proof and timeline. A case is only Submitted once the draft has actually been sent to the platform and that is recorded with proof; it can only be marked Removed with a removal proof (link or note).
- **Ready drafts** — IT Act, DMCA, Google de-indexing, cybercrime.gov.in complaint, each with Copy (with Copied confirmation), Download as .txt, Email-this-draft, and real links to the Google removal form, cybercrime.gov.in and the platform's own report page
- **Evidence download** — every case downloads a timestamped evidence record (URL, platform, uploader public details, date/time reported, screenshot name and hash, all case events, verification status)
- **Pricing** — Free Suraksha Basic Rs 0, Shield Rs 599/mo, Armour Rs 1,999/mo, Agency Armour Rs 9,999/mo for 10 artists, Emergency takedown Rs 1,999 per link
- **Agency roster, Admin dashboard, Help / legal support tickets**

## Storage

All data is stored in the browser's localStorage for now (no external database yet). No payment gateway is connected yet — paid plans are recorded as **payment-pending** until payment is confirmed. No SMS gateway is connected yet — the demo OTP is shown on screen.

The payments, SMS and Supabase code is ready and env-gated, so the build passes with no keys set: `app/api/payments/` (create-order, verify, create-subscription for UPI Autopay) answers 503 without Razorpay keys, `lib/sms.ts` + `app/api/otp/send/` sends real SMS through MSG91 when configured, `lib/supabase.ts` is a safe no-op without Supabase env vars, and `supabase/schema.sql` holds the tables with Row Level Security. Plan prices live in one place, `lib/plans.ts`, shared by the app and the payment routes.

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
