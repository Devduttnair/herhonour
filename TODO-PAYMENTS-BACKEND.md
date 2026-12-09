# HerHonour — what is still needed for real payments and a shared backend

Status on 2026-12-09: the live app at https://herhonour.vercel.app is a
complete, working demo, but it has NO payment gateway and NO shared server
database. Everything (accounts, cases, hashes, tickets) is stored only in
each visitor's own browser (localStorage key `herhonour-db-v2`). That means:

- A paying customer cannot pay online. Every paid plan and emergency order
  only records "Payment pending" and says honestly in the app that there is
  no online payment yet and the team confirms payment manually.
- A case reported on one phone is not visible on another device, and the
  HerHonour team is not notified. The app now says this plainly on the
  Dashboard and on the Help page.
- If a visitor clears their browser data, their account and cases are gone.

Do NOT take real paying customers until the two items below are done.
No keys are in this repo and none should ever be committed.

## 1. Real payments — Razorpay (Devdutt to provide)

1. Create a Razorpay account (https://razorpay.com) and finish KYC.
2. In the Razorpay dashboard, copy the **Key ID** and **Key Secret**
   (start in Test mode, switch to Live only when ready to charge).
3. In Vercel (project `herhonour`, team `educore6`): Settings → Environment
   Variables, add:
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET` (mark as Sensitive)
4. Code to add (integration points already prepared):
   - New server route `app/api/payments/create-order/route.ts` that creates a
     Razorpay order with the plan amount from `lib/api.ts` PLANS
     (Shield ₹599, Armour ₹1999, Agency Armour ₹9999, Emergency ₹1999).
   - New server route `app/api/payments/verify/route.ts` that verifies the
     Razorpay signature with the secret and only then marks the
     subscription `active` in the database (see item 2).
   - In `components/App.tsx`, the Pricing `choose` mutation should call the
     create-order route and open Razorpay Checkout instead of recording
     "Payment pending". Until then, the honest "no online payment yet"
     wording must stay.
5. Test with Razorpay test cards/UPI before going live. Never charge a
   real card in Test mode and never share the Key Secret in chat.

## 2. Shared backend — Supabase (Devdutt to provide)

1. Create a free Supabase project (https://supabase.com) and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - Anon public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - Service role key → `SUPABASE_SERVICE_ROLE_KEY` (Sensitive, server only)
2. In Vercel: Settings → Environment Variables, add the three above.
3. Code to add (integration point already prepared):
   - `lib/api.ts` is the ONLY file that talks to storage. It is a verbatim
     port of the canonical Muse app's 17 server actions, currently backed
     by localStorage. Swap its `loadDB`/`saveDB` for Supabase calls against
     tables with the same names as the canonical Drizzle schema
     (`profiles`, `sessions`, `otp_requests`, `hashes`, `cases`,
     `case_events`, `evidence`, `alerts`, `subscriptions`, `artists`,
     `tickets`) — see `~/workspace/ts-spaces/herhonour/server/src/schema.ts`
     for the canonical schema. The UI in `components/App.tsx` does not
     need to change.
   - Enable Row Level Security and grant access to `authenticated`/`anon`
     exactly as the canonical app does; never disable RLS to make
     development easier.
   - Move the OTP out of the screen: send it by real SMS (MSG91/Twilio)
     once the database is live. The demo OTP shown on screen must be
     removed at that point.
4. After the swap, verify: sign up on a phone, log in on a laptop with the
   same account, and confirm the same cases, hashes and tickets appear.
   Then remove the browser-only warning from the Dashboard.

## 3. Before launching to real customers

- [ ] Razorpay test payment completes end to end, subscription becomes active
- [ ] Supabase live, same account works on two devices
- [ ] Demo OTP removed, real SMS OTP working
- [ ] Agency dashboard tested with a real agency account (roster + report for her)
- [ ] herhonour.com bought on GoDaddy and connected in Vercel → Domains
- [ ] Trademark check done on ipindia.gov.in (Class 42/45) before filing
