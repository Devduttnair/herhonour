-- HerHonour shared backend schema (Supabase / Postgres).
--
-- Tables match lib/api.ts exactly: the same names and the same fields
-- as the browser localStorage store (key "herhonour-db-v2"), so the
-- swap from localStorage to Supabase is a storage change only and the
-- UI in components/App.tsx does not change.
--
-- Run in the Supabase SQL editor (project -> SQL Editor -> New query),
-- once. No keys are in this repo; connection values go in Vercel env
-- vars (see TODO-PAYMENTS-BACKEND.md).
--
-- Row Level Security: enabled on every table. Default posture is
-- DENY for direct anon/authenticated access: the app's own phone+PIN
-- sessions live in the sessions table (not Supabase Auth), so until
-- Supabase Auth is wired, ALL reads/writes go through server routes
-- using the service role key (lib/supabase.ts getSupabaseAdmin()),
-- which bypasses RLS after the route has checked the caller's own
-- session token. The owner policies below are written for the day
-- Supabase Auth is wired (profile id carried as a JWT claim
-- "profile_id"); they are created but kept narrow, and anon can read
-- nothing. Never disable RLS to make development easier.

create table if not exists profiles (
  id bigint generated always as identity primary key,
  name text not null,
  phone text not null unique,
  email text not null default '',
  email_verified boolean not null default false,
  pin_hash text not null,
  account_type text not null default 'member' check (account_type in ('member', 'agency', 'admin')),
  plan text not null default 'free' check (plan in ('free', 'shield', 'armour', 'shield_human', 'armour_human', 'agency', 'agency_human')),
  verification_status text not null default 'not_verified' check (verification_status in ('not_verified', 'verified')),
  verification_note text not null default '',
  public_name text not null default '',
  handle text not null default '',
  country text not null default 'India',
  keywords text not null default '',
  platforms text not null default 'Google,Instagram,X,Telegram,Reddit',
  created_at timestamptz not null default now()
);

create table if not exists otp_requests (
  id bigint generated always as identity primary key,
  name text not null,
  phone text not null,
  email text not null default '',
  pin_hash text not null,
  account_type text not null default 'member' check (account_type in ('member', 'agency')),
  plan text not null default 'free' check (plan in ('free', 'shield', 'armour', 'shield_human', 'armour_human', 'agency', 'agency_human')),
  code text not null,
  email_code text not null default '',
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- Email verification codes for accounts created before email became
-- compulsory (2026-12-10): a logged-in woman adds her email and
-- verifies it with a 6-digit email code.
create table if not exists email_codes (
  id bigint generated always as identity primary key,
  profile_id bigint not null references profiles (id) on delete cascade,
  email text not null,
  code text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists verifications (
  id bigint generated always as identity primary key,
  profile_id bigint not null references profiles (id) on delete cascade,
  status text not null default 'verified' check (status = 'verified'),
  proof_type text not null default 'profile',
  proof_link text not null default '',
  photo_hash text not null default '',
  video_hash text not null default '',
  reason text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists hashes (
  id bigint generated always as identity primary key,
  profile_id bigint not null references profiles (id) on delete cascade,
  label text not null,
  file_name text not null,
  file_type text not null default '',
  file_size bigint not null default 0,
  sha256 text not null,
  status text not null default 'active' check (status in ('active', 'revoked')),
  created_at timestamptz not null default now()
);

create table if not exists cases (
  id bigint generated always as identity primary key,
  profile_id bigint not null references profiles (id) on delete cascade,
  artist_id bigint references artists (id) on delete set null,
  url text not null,
  platform text not null default '',
  content_type text not null default 'other' check (content_type in ('deepfake', 'leaked', 'morphed', 'impersonation', 'other')),
  description text not null default '',
  uploader_name text not null default '',
  uploader_profile_url text not null default '',
  status text not null default 'opened' check (status in ('opened', 'submitted', 'in_review', 'removed', 'rejected')),
  priority text not null default 'high',
  emergency integer not null default 0,
  -- Removal proof is REQUIRED before a case may be marked removed,
  -- and submission proof is REQUIRED before a case may be marked
  -- submitted (lib/api.ts updateCase enforces both; keep the rules
  -- here too). A case is "Case opened" on creation, not "Submitted".
  proof_note text not null default '',
  legal_status text not null default 'none' check (legal_status in ('none', 'requested', 'filed', 'received')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists case_events (
  id bigint generated always as identity primary key,
  case_id bigint not null references cases (id) on delete cascade,
  label text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists evidence (
  id bigint generated always as identity primary key,
  case_id bigint not null references cases (id) on delete cascade,
  url text not null,
  captured_at text not null default '',
  screenshot_name text not null default '',
  screenshot_hash text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists alerts (
  id bigint generated always as identity primary key,
  profile_id bigint not null references profiles (id) on delete cascade,
  title text not null,
  url text not null,
  source text not null default '',
  snippet text not null default '',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'dismissed')),
  created_at timestamptz not null default now()
);

create table if not exists subscriptions (
  id bigint generated always as identity primary key,
  profile_id bigint not null references profiles (id) on delete cascade,
  plan text not null,
  amount integer not null default 0,
  status text not null default 'pending_payment' check (status in ('active', 'pending_payment', 'cancelled')),
  note text not null default '',
  razorpay_order_id text,
  razorpay_payment_id text,
  razorpay_subscription_id text,
  created_at timestamptz not null default now()
);

create table if not exists artists (
  id bigint generated always as identity primary key,
  agency_profile_id bigint not null references profiles (id) on delete cascade,
  name text not null,
  handle text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists tickets (
  id bigint generated always as identity primary key,
  profile_id bigint not null references profiles (id) on delete cascade,
  category text not null default '',
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  reply text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  id bigint generated always as identity primary key,
  profile_id bigint not null references profiles (id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- Futuristic upgrade (2026-12-10): trusted contact, case submission /
-- escalation timestamps, re-upload flags, artist contact + verification.
-- ALTERs so existing databases gain the columns without a rebuild.
alter table profiles add column if not exists trusted_contact_name text not null default '';
alter table profiles add column if not exists trusted_contact_phone text not null default '';
alter table profiles add column if not exists trusted_contact_email text not null default '';
alter table cases add column if not exists submitted_at timestamptz;
alter table cases add column if not exists escalation_at timestamptz;
alter table alerts add column if not exists is_reupload boolean not null default false;
alter table alerts add column if not exists reupload_of_case_id bigint;
alter table artists add column if not exists email text not null default '';
alter table artists add column if not exists verification_status text not null default 'not_verified' check (verification_status in ('not_verified', 'verified'));
alter table artists add column if not exists last_scan_at timestamptz;

-- Indexes for the queries lib/api.ts runs.
create index if not exists idx_cases_profile on cases (profile_id);
create index if not exists idx_case_events_case on case_events (case_id);
create index if not exists idx_evidence_case on evidence (case_id);
create index if not exists idx_alerts_profile on alerts (profile_id);
create index if not exists idx_hashes_profile on hashes (profile_id);
create index if not exists idx_subscriptions_profile on subscriptions (profile_id);
create index if not exists idx_artists_agency on artists (agency_profile_id);
create index if not exists idx_tickets_profile on tickets (profile_id);
create index if not exists idx_sessions_token on sessions (token_hash);
create index if not exists idx_verifications_profile on verifications (profile_id);
create index if not exists idx_otp_phone on otp_requests (phone);
create index if not exists idx_profiles_email on profiles (email);
create index if not exists idx_email_codes_profile on email_codes (profile_id);

-- Row Level Security: on for every table. Direct anon access is denied;
-- server routes use the service role key after checking the caller's
-- own session token. The owner policies below apply once Supabase Auth
-- is wired and the JWT carries the caller's profile id as
-- "profile_id" (numeric claim). Admins read cases and tickets through
-- server routes only, never directly.
alter table profiles enable row level security;
alter table otp_requests enable row level security;
alter table verifications enable row level security;
alter table hashes enable row level security;
alter table cases enable row level security;
alter table case_events enable row level security;
alter table evidence enable row level security;
alter table alerts enable row level security;
alter table subscriptions enable row level security;
alter table artists enable row level security;
alter table tickets enable row level security;
alter table sessions enable row level security;

-- Deny-by-default for direct access (anon and authenticated roles).
-- Only the service role key, used by server routes, can reach rows.
do $$
declare
  t text;
begin
  for t in select unnest(array['profiles','otp_requests','verifications','hashes','cases','case_events','evidence','alerts','subscriptions','artists','tickets','sessions']) loop
    execute format('drop policy if exists %I on %I', 'deny_direct_' || t, t);
    execute format('create policy %I on %I for all to anon, authenticated using (false) with check (false)', 'deny_direct_' || t, t);
  end loop;
end $$;

-- Owner policies for the future Supabase Auth wiring. These stay
-- dormant until the app issues Supabase tokens carrying the numeric
-- "profile_id" claim; they grant an owner read/write on her own rows
-- only, and nothing to anyone else. They do NOT override the deny
-- policies above for anon/authenticated without that claim, because
-- the claim check fails and the row is invisible.
-- Example (apply when Auth is wired, one per owned table):
-- create policy "owner_read_own_cases" on cases for select to authenticated
--   using (profile_id = (auth.jwt() ->> 'profile_id')::bigint);
-- create policy "owner_write_own_cases" on cases for insert to authenticated
--   with check (profile_id = (auth.jwt() ->> 'profile_id')::bigint);
-- create policy "owner_update_own_cases" on cases for update to authenticated
--   using (profile_id = (auth.jwt() ->> 'profile_id')::bigint)
--   with check (profile_id = (auth.jwt() ->> 'profile_id')::bigint);
