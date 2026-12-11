# HerHonour — what is real now, and what still needs Devdutt's keys

Status on 2026-12-10: the live app at https://herhonour.vercel.app is a
complete, working app, with the scan, takedowns, evidence and
proof-required removal now real (see below). It still has NO payment
gateway and NO shared server database. Everything (accounts, cases,
hashes, tickets) is stored only in each visitor's own browser
(localStorage key `herhonour-db-v2`). That means:

- A paying customer cannot pay online. Every paid plan and emergency
  order only records "Payment pending" and says honestly in the app
  that there is no online payment yet and the team confirms payment
  manually.
- A case reported on one phone is not visible on another device, and
  the HerHonour team is not notified. The app says this plainly on
  the Dashboard and on the Help page.
- If a visitor clears their browser data, their account and cases are gone.

Do NOT take real paying customers until the two items below are done.
No keys are in this repo and none should ever be committed.

## What is real now (2026-12-10 build)

- **Scan** (`app/api/scan/route.ts`, server-side, no key): Bing web
  search and RSS, Google News RSS, DuckDuckGo Lite, Reddit public
  JSON search, site-restricted Bing queries for public pages on
  Instagram, X, YouTube, Facebook and Telegram public channels,
  YouTube's own search page, and the public search indexes of adult
  sites (Eporner public API, verified working; Pornhub webmasters
  search, attempted, usually blocked from India-based IPs). Every
  alert links to a real URL found in that scan. After each scan the
  app lists exactly which sources were searched and which could not
  be reached. Adult results are shown only as a neutral "Possible
  match on <host>" with the real URL, never a video title or snippet.
  The scan searches by verified name, handle and keywords only. It
  does NOT search by face fingerprint: no search engine indexes by a
  SHA-256 hash. It cannot search private WhatsApp groups, private
  Telegram groups, private accounts, or sites that block automated
  checks. Face matching against the public web needs a real
  image-search API key (not connected).
- **Takedowns**: each of the 4 drafts (IT Act, DMCA, Google,
  cybercrime) has Copy (with Copied confirmation), Download as .txt,
  an Email-this-draft mailto link, and real "Open submission page"
  links: Google removal form, cybercrime.gov.in, and the platform's
  own report page (Instagram, Facebook/Meta NCII, X, YouTube, Reddit,
  Telegram). HerHonour drafts and opens the page; the platform itself
  decides on removal.
- **Evidence**: every case has a "Download evidence file" button
  producing a timestamped .txt record (case id, URL, platform,
  content type, uploader public details, date/time reported,
  screenshot name and hash, all case events, verification status).
- **Removed only with proof**: `lib/api.ts` updateCase throws unless
  a non-empty proofNote is supplied when the status is "removed",
  and the Cases UI requires the "Proof of removal - link or note,
  required" field. No case is ever auto-marked Removed.
- **Signup plans**: all seven plans are shown at signup (Suraksha
  Basic free, Shield AI Rs 599, Armour AI Rs 1,999, Shield Human
  Rs 2,999, Armour Human Rs 4,999, Agency AI Rs 9,999, Agency
  Human Rs 19,999). The chosen plan travels through the OTP flow and the
  account is created on it directly, no approval, exactly like
  choosing from Pricing. Paid plans are recorded as payment pending.
- **Payments code (ready, env-gated)**: `app/api/payments/`
  create-order, verify and create-subscription (UPI Autopay) call the
  Razorpay REST APIs with the exact plan amounts from `lib/plans.ts`.
  With no keys they answer 503 "payments not connected yet" and never
  mark a plan active. No razorpay npm package is used, so the build
  cannot break when keys are absent.
- **SMS code (ready, env-gated)**: `lib/sms.ts` sends the OTP by real
  SMS through MSG91 when keys are set, and `app/api/otp/send/route.ts`
  serves it. With no keys the demo OTP stays on screen.
- **Email OTP code (ready, env-gated, free)**: `lib/email.ts` sends
  the email OTP through Resend (free tier: 100 emails/day,
  3,000/month) when `RESEND_API_KEY` is set, or through any SMTP
  mailbox (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`) when it is not.
  `app/api/email/send/route.ts` serves it. With no keys the demo
  email OTP stays on screen, labelled "Demo email OTP — email not
  connected yet". Both phone and email are compulsory at signup
  since 2026-12-10: two different codes, account created only after
  both match. Accounts created before that are not locked out — they
  log in with phone + PIN and the Dashboard asks them to add and
  verify an email (`requestEmailOtp` / `verifyEmailOtp` in
  `lib/api.ts`). To send real email OTP to every user, verify a
  domain in Resend (herhonour.com once bought) — until then Resend's
  free tier only delivers to the account owner's own address.
- **Supabase code (ready, env-gated)**: `supabase/schema.sql` has all
  12 tables matching `lib/api.ts` with Row Level Security enabled and
  deny-by-default policies; `lib/supabase.ts` is a safe no-op when env
  vars are absent.

## 1. Real payments — Razorpay (Devdutt to provide)

1. Create a Razorpay account (https://razorpay.com) and finish KYC.
2. In the Razorpay dashboard, copy the **Key ID** and **Key Secret**
   (start in Test mode, switch to Live only when ready to charge).
3. In Vercel (project `herhonour`, team `educore6`): Settings → Environment
   Variables, add:
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET` (mark as Sensitive)
4. Code status: the routes already exist and are env-gated
   (`app/api/payments/create-order/route.ts`,
   `app/api/payments/verify/route.ts`,
   `app/api/payments/create-subscription/route.ts`). What is left is
   the UI wiring, in `components/App.tsx`: the Pricing `choose`
   mutation should call the create-order route and open Razorpay
   Checkout instead of recording "Payment pending", and on return call
   the verify route. Until then, the honest "no online payment yet"
   wording must stay. For monthly UPI Autopay, use the
   create-subscription route (monthly AI/Human/Agency AI plans only;
   Emergency is one-time). The verify route proves the payment, but
   the plan is only marked active once the shared database (item 2)
   is live; until then the team confirms payment manually.
5. Test with Razorpay test cards/UPI before going live. Never charge a
   real card in Test mode and never share the Key Secret in chat.

## 2. Shared backend — Supabase (Devdutt to provide)

1. Create a free Supabase project (https://supabase.com) and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - Anon public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Service role key → `SUPABASE_SERVICE_ROLE_KEY` (Sensitive, server only)
2. In Vercel: Settings → Environment Variables, add the three above.
3. Run `supabase/schema.sql` once in the Supabase SQL editor. It
   creates the tables with the same names and fields as `lib/api.ts`
   (`profiles`, `sessions`, `otp_requests`, `hashes`, `cases`,
   `case_events`, `evidence`, `alerts`, `subscriptions`, `artists`,
   `tickets`, `verifications`), with Row Level Security enabled and
   deny-by-default policies. Never disable RLS to make development
   easier.
4. Code to add (integration points already prepared):
   - `lib/api.ts` is the ONLY file that talks to storage. Swap its
     `loadDB`/`saveDB` for Supabase calls (client in
     `lib/supabase.ts`) against those tables. The UI in
     `components/App.tsx` does not need to change.
   - `app/api/payments/verify/route.ts` is where the subscription row
     is flipped to `active` after signature verification, using the
     service role key.
   - Move the OTP out of the screen: real SMS is already wired
     (`lib/sms.ts`, `app/api/otp/send/route.ts`). Once SMS is verified
     working, remove the demo OTP display in `components/App.tsx`
     (AuthScreen) — not before.
5. After the swap, verify: sign up on a phone, log in on a laptop with
   the same account, and confirm the same cases, hashes and tickets
   appear. Then remove the browser-only warning from the Dashboard.

## 3. Still needs Devdutt (no key, no account, no decision exists yet)

- **Razorpay keys** (item 1) — for real payments and UPI Autopay.
- **Supabase project** (item 2) — for a shared backend.
- **MSG91 keys** — `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`,
  `MSG91_SENDER_ID` (optional) — for real SMS OTP. Create an account
  at msg91.com and get an approved OTP (DLT) template first.
- **Resend API key (free) OR SMTP mailbox** — `RESEND_API_KEY` (free
  tier, resend.com) and `EMAIL_FROM` once a domain is verified, or
  `SMTP_HOST`/`SMTP_PORT`/`SMTP_USER`/`SMTP_PASS` — for real email
  OTP. Without either, the demo email OTP stays on screen. Verify
  herhonour.com in Resend to deliver to every user, not only to the
  account owner.
- **Image-search API key** — for face matching against the public
  web. The scan today is name/handle/keyword based; the face SHA-256
  hash cannot be searched anywhere, because no search engine indexes
  by hash. No provider is chosen yet; Devdutt must decide which
  image-search API to use and provide its key.
- **herhonour.com** — buy on GoDaddy and connect in Vercel → Domains.
- **Trademark check** — ipindia.gov.in (Class 42/45) before filing.

## 4. Before launching to real customers

- [ ] Razorpay test payment completes end to end, subscription becomes active
- [ ] Supabase live, same account works on two devices
- [ ] Demo OTP removed, real SMS OTP working
- [ ] Demo email OTP removed, real email OTP working (Resend key or SMTP)
- [ ] Email verified on every new signup (phone + email both compulsory)
- [ ] Agency dashboard tested with a real agency account (roster + report for her)
- [ ] herhonour.com bought on GoDaddy and connected in Vercel → Domains
- [ ] Trademark check done on ipindia.gov.in (Class 42/45) before filing

## 5. Futuristic build (2026-12-10) — all environment variables, and what is still not real

Server routes and alert plumbing added 2026-12-10: generic email sender (`lib/email.ts` `sendEmail`), WhatsApp Cloud API sender (`lib/whatsapp.ts`), case-alert route (`app/api/alerts/send/route.ts`), scheduled-scan stub (`app/api/cron/scan/route.ts`), face-match stub (`app/api/facematch/route.ts`). Full list in the README ("Futuristic build (2026-12-10)").

### All environment variables needed

- `RESEND_API_KEY` — Resend API key (free tier) for real email OTP and email alerts
- `EMAIL_FROM` — verified sender for Resend, e.g. `HerHonour <hello@herhonour.com>`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_SECURE` — SMTP mailbox fallback when `RESEND_API_KEY` is absent
- `MSG91_AUTH_KEY` — MSG91 auth key for real SMS OTP
- `MSG91_TEMPLATE_ID` — approved MSG91 OTP (DLT) template id
- `MSG91_SENDER_ID` — approved MSG91 sender id (optional)
- `WHATSAPP_TOKEN` — WhatsApp Cloud API access token (Meta app, WhatsApp product)
- `WHATSAPP_PHONE_NUMBER_ID` — phone number id of the WhatsApp business number
- `WHATSAPP_OTP_TEMPLATE` — approved authentication template name (defaults to `otp`)
- `FACE_MATCH_API_KEY` — image-search / face-match API key (no provider chosen yet)
- `CRON_SECRET` — secret for the `x-cron-secret` header on the scheduled-scan endpoint
- `RAZORPAY_KEY_ID` — Razorpay Key ID for real payments and UPI Autopay
- `RAZORPAY_KEY_SECRET` — Razorpay Key Secret (Sensitive, server only)
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL for the shared backend
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase anon public key
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key (Sensitive, server only)

### What is still not real

- **Payments** — Razorpay code is ready and env-gated, but no keys: paid plans and emergency orders only record "Payment pending" and the team confirms payment manually.
- **Shared backend** — Supabase schema and client are ready and env-gated, but no project: accounts, cases, hashes and tickets still live only in each visitor's browser (localStorage).
- **Real SMS** — MSG91 sender is ready and env-gated, but no keys: the demo phone OTP stays on screen.
- **WhatsApp** — WhatsApp Cloud API sender is ready and env-gated, but no token/number: no WhatsApp message is ever sent. Meta charges about Rs 0.115 + GST (about Rs 0.14) per authentication message in India — it is not free.
- **Face-match** — no provider chosen and no key: the face-match route always answers 503 and no check ever runs. The scan stays name/handle/keyword based.
- **Scheduled scans** — the cron route is an honest stub: it answers `{ scheduled: false }` and runs no scan. Scans run on demand until the shared backend is live.
