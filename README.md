# HerHonour

**Her Honour = Her Dignity.** Every woman is a mother, a life giver. We protect her dignity.

HerHonour is a women-protection platform for the whole world and whole India. It detects deepfake and leaked videos, removes real leaked videos fast, and tracks the uploader — public details immediately, private IP / phone / email only through a police legal request.

## What it does

- **Landing page** — mission, how it works, pricing
- **Phone signup with OTP (demo)** + PIN login — the first account becomes the HerHonour team admin
- **Dashboard** — cases, alerts, hash vault and plan at a glance
- **Report a Leak** — evidence preservation (URL, date, time, screenshot note, hash)
- **Hash Vault** — SHA-256 fingerprint made on the device; the original photo/video is never uploaded
- **Monitoring alerts** — simulated public-web scan; confirm "Yes, this is me" or "No"
- **Takedown tracking** — Submitted / In Review / Removed, with proof and timeline
- **Ready drafts** — IT Act, DMCA, Google de-indexing, cybercrime.gov.in complaint
- **Pricing** — Free Suraksha Basic Rs 0, Creator Rs 299/mo, Star Rs 999/mo, Agency Rs 4,999/mo for 10 artists, Emergency takedown Rs 1,999 per link
- **Agency roster, Admin dashboard, Help / legal support tickets**

## Storage

All data is stored in the browser's localStorage for now (no external database yet). No payment gateway is connected yet — paid plans are recorded as **payment-pending** until payment is confirmed. No SMS gateway is connected yet — the demo OTP is shown on screen.

## Run locally

```bash
npm install
npm run dev
```

## Deploy

Connected to Vercel (team `educore6`, project `herhonour`) via this GitHub repo. Every push to `main` auto-deploys to production at https://herhonour.vercel.app

## Connect herhonour.com later

After buying `herhonour.com` (GoDaddy), add it as a custom domain in the Vercel project dashboard (Project → Settings → Domains) and point the domain's DNS to Vercel. No code change is needed.
