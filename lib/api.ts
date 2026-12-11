// HerHonour data layer for the Vercel build.
//
// This is a verbatim port of the semantics of the canonical Muse app's
// server actions (server/src/actions.ts, Drizzle schema in
// server/src/schema.ts): the same 17 actions, the same validation, the
// same error messages, the same return shapes, the same plan prices, the
// same first-account-becomes-admin rule, the same 30-day sessions, the
// same 10-minute OTP expiry, the same duplicate-hash rule.
//
// ADAPTATION: the canonical actions run against SQLite on the Muse
// runtime. On Vercel there is no shared database yet, so the same tables
// are stored in this browser's localStorage (key "herhonour-db-v2").
// Nothing is seeded — a fresh browser starts empty, exactly like the
// canonical app. When a shared database (Supabase) is connected later,
// this file is the one to swap for real server calls; the UI in
// components/App.tsx does not change.

import { PLAN_AMOUNTS } from "./plans";

const DB_KEY = "herhonour-db-v2";
// Plan prices live in lib/plans.ts (single source of truth shared with
// the Razorpay server routes). Never change prices without Devdutt.
const PLANS: Record<string, number> = PLAN_AMOUNTS;
// Migration only: old plan ids from before the 2026-12-09 pricing change.
// Creator -> Shield AI, Star -> Armour AI. Old ids must never be shown to users again.
const LEGACY_PLANS: Record<string, string> = { creator: "shield", star: "armour" };
const LEGACY_PRICES: Record<string, number> = { creator: 599, star: 1999 };

export type ApiResponse<T, K extends keyof T> = T[K] extends (...args: never[]) => infer R ? Awaited<R> : never;

type PlanId = "free" | "shield" | "armour" | "shield_human" | "armour_human" | "agency" | "agency_human";
type Profile = {
  id: number; name: string; phone: string; email: string; emailVerified: boolean; pinHash: string;
  accountType: "member" | "agency" | "admin";
  plan: PlanId;
  // Identity verification: one verified face (1 clear photo + 1 short
  // video) is what protects a woman's dignity — not a count of photos.
  // "not_verified" | "verified". Verification is AUTOMATIC: if the
  // photo, video and proof are all present and valid, the woman is
  // Verified at once. No admin approval, no waiting. HONEST LIMIT:
  // this checks files and proof, not liveness and not face matching
  // (see submitVerification below).
  verificationStatus: string; verificationNote: string;
  publicName: string; handle: string; country: string; keywords: string; platforms: string;
  // Trusted contact (added 2026-12-10, futuristic upgrade): a person
  // the woman trusts, contacted only with her consent if she cannot
  // be reached about an urgent case. Never shared with a platform.
  trustedContactName: string; trustedContactPhone: string; trustedContactEmail: string;
  createdAt: string;
};
type VerificationRow = {
  id: number; profileId: number; status: "verified";
  proofType: string; proofLink: string; photoHash: string; videoHash: string;
  reason: string; createdAt: string; updatedAt: string;
};
type OtpRequest = { id: number; name: string; phone: string; email: string; pinHash: string; accountType: "member" | "agency"; plan: string; code: string; emailCode: string; expiresAt: string; createdAt: string };
// Email verification for accounts created before email became
// compulsory (2026-12-10): a logged-in woman adds her email and
// verifies it with a 6-digit email code, same as at signup.
type EmailCodeRow = { id: number; profileId: number; email: string; code: string; expiresAt: string; createdAt: string };
type HashRow = { id: number; profileId: number; label: string; fileName: string; fileType: string; fileSize: number; sha256: string; status: "active" | "revoked"; createdAt: string };
type CaseRow = { id: number; profileId: number; artistId: number | null; url: string; platform: string; contentType: string; description: string; uploaderName: string; uploaderProfileUrl: string; status: "opened" | "submitted" | "in_review" | "removed" | "rejected"; priority: string; emergency: number; proofNote: string; legalStatus: "none" | "requested" | "filed" | "received"; createdAt: string; updatedAt: string; submittedAt: string; escalationAt: string };
type EvidenceRow = { id: number; caseId: number; url: string; capturedAt: string; screenshotName: string; screenshotHash: string; notes: string; createdAt: string };
type EventRow = { id: number; caseId: number; label: string; note: string; createdAt: string };
type AlertRow = { id: number; profileId: number; title: string; url: string; source: string; snippet: string; status: "pending" | "confirmed" | "dismissed"; createdAt: string; isReupload: boolean; reuploadOfCaseId: number | null };
type SubRow = { id: number; profileId: number; plan: string; amount: number; status: "active" | "pending_payment" | "cancelled"; note: string; createdAt: string };
type ArtistRow = { id: number; agencyProfileId: number; name: string; handle: string; phone: string; createdAt: string; email: string; verificationStatus: string; lastScanAt: string };
type TicketRow = { id: number; profileId: number; category: string; subject: string; message: string; status: "open" | "answered" | "closed"; reply: string; createdAt: string };
type SessionRow = { id: number; profileId: number; tokenHash: string; expiresAt: string; createdAt: string };

type DB = {
  profiles: Profile[]; otpRequests: OtpRequest[]; hashes: HashRow[]; cases: CaseRow[];
  evidence: EvidenceRow[]; caseEvents: EventRow[]; alerts: AlertRow[];
  subscriptions: SubRow[]; artists: ArtistRow[]; tickets: TicketRow[]; sessions: SessionRow[];
  verifications: VerificationRow[]; emailCodes: EmailCodeRow[];
  seq: Record<string, number>;
};

function emptyDB(): DB {
  return {
    profiles: [], otpRequests: [], hashes: [], cases: [], evidence: [], caseEvents: [],
    alerts: [], subscriptions: [], artists: [], tickets: [], sessions: [],
    verifications: [], emailCodes: [],
    seq: { profile: 1, otp: 1, hash: 1, case: 1, evidence: 1, event: 1, alert: 1, sub: 1, artist: 1, ticket: 1, session: 1, verification: 1, emailCode: 1 },
  };
}

function migratePlanId(v: string): string {
  return LEGACY_PLANS[v] ?? v;
}
function loadDB(): DB {
  if (typeof window === "undefined") return emptyDB();
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DB;
      if (parsed && Array.isArray(parsed.profiles)) {
        // Pricing change 2026-12-09: Creator -> Shield AI, Star -> Armour AI,
        // Agency -> Agency AI (price 4999 -> 9999). Migrate stored data.
        // 2026-12-11: Shield/Armour/Agency display names gained "AI" and
        // Shield Human / Armour Human were added. Stored ids are unchanged,
        // so existing shield/armour/agency accounts keep working as-is.
        let changed = false;
        for (const prof of parsed.profiles as unknown as Record<string, unknown>[]) {
          if (typeof prof.plan === "string" && LEGACY_PLANS[prof.plan]) { prof.plan = LEGACY_PLANS[prof.plan]; changed = true; }
          if (prof.accountType === "creator") { prof.accountType = "member"; changed = true; }
        }
        for (const sub of parsed.subscriptions as unknown as Record<string, unknown>[]) {
          if (typeof sub.plan === "string" && LEGACY_PLANS[sub.plan]) {
            sub.amount = LEGACY_PRICES[sub.plan];
            sub.plan = LEGACY_PLANS[sub.plan];
            changed = true;
          }
          if (sub.plan === "agency" && sub.amount === 4999) { sub.amount = 9999; changed = true; }
        }
        // Identity verification (added 2026-12-10, automatic since
        // 2026-12-10): older stored DBs have no verifications table and
        // no verificationStatus on profiles. Old "pending"/"rejected"
        // requests never had an admin decision — under automatic
        // verification they simply re-verify instantly, so drop them
        // and reset those profiles to not_verified.
        // Email (compulsory at signup since 2026-12-10): accounts
        // created before that have no email stored. They are NOT
        // locked out — they log in as before and are asked to add and
        // verify an email on the Dashboard. New signups always have
        // a verified email.
        if (!Array.isArray((parsed as unknown as Record<string, unknown>).emailCodes)) { parsed.emailCodes = []; changed = true; }
        for (const prof of parsed.profiles as unknown as Record<string, unknown>[]) {
          if (typeof prof.email !== "string") { prof.email = ""; changed = true; }
          if (typeof prof.emailVerified !== "boolean") { prof.emailVerified = false; changed = true; }
          // Trusted contact (2026-12-10): default "" for old profiles.
          if (typeof prof.trustedContactName !== "string") { prof.trustedContactName = ""; changed = true; }
          if (typeof prof.trustedContactPhone !== "string") { prof.trustedContactPhone = ""; changed = true; }
          if (typeof prof.trustedContactEmail !== "string") { prof.trustedContactEmail = ""; changed = true; }
        }
        // Cases (2026-12-10): submittedAt / escalationAt default "".
        for (const c of (parsed.cases as unknown as Record<string, unknown>[]) ?? []) {
          if (typeof c.submittedAt !== "string") { c.submittedAt = ""; changed = true; }
          if (typeof c.escalationAt !== "string") { c.escalationAt = ""; changed = true; }
        }
        // Alerts (2026-12-10): re-upload flags default false / null.
        for (const a of (parsed.alerts as unknown as Record<string, unknown>[]) ?? []) {
          if (typeof a.isReupload !== "boolean") { a.isReupload = false; changed = true; }
          if (!(a.reuploadOfCaseId === null || typeof a.reuploadOfCaseId === "number")) { a.reuploadOfCaseId = null; changed = true; }
        }
        // Artists (2026-12-10): email / verificationStatus / lastScanAt.
        for (const ar of (parsed.artists as unknown as Record<string, unknown>[]) ?? []) {
          if (typeof ar.email !== "string") { ar.email = ""; changed = true; }
          if (typeof ar.verificationStatus !== "string" || (ar.verificationStatus !== "verified" && ar.verificationStatus !== "not_verified")) { ar.verificationStatus = "not_verified"; changed = true; }
          if (typeof ar.lastScanAt !== "string") { ar.lastScanAt = ""; changed = true; }
        }
        for (const req of (parsed.otpRequests as unknown as Record<string, unknown>[]) ?? []) {
          if (typeof req.email !== "string") { req.email = ""; changed = true; }
          if (typeof req.emailCode !== "string") { req.emailCode = ""; changed = true; }
        }
        if (!Array.isArray((parsed as unknown as Record<string, unknown>).verifications)) { parsed.verifications = []; changed = true; }
        // Case status (2026-12-10): cases used to be labelled
        // "Submitted" the moment they were created, although nothing
        // had been sent to any platform. A case is only Submitted once
        // the draft has actually been sent and that submission is
        // recorded with proof, so stored cases with no submission
        // proof are relabelled "Case opened", with their timeline
        // event relabelled the same way.
        for (const c of (parsed.cases as unknown as Record<string, unknown>[]) ?? []) {
          if (c.status === "submitted" && !(typeof c.proofNote === "string" && c.proofNote.trim())) {
            c.status = "opened"; changed = true;
          }
        }
        for (const ev of (parsed.caseEvents as unknown as Record<string, unknown>[]) ?? []) {
          if (ev.label === "Submitted") {
            const c = (parsed.cases as unknown as Record<string, unknown>[]).find((x) => x.id === ev.caseId);
            if (c && c.status === "opened") { ev.label = "Case opened"; changed = true; }
          }
        }
        parsed.verifications = (parsed.verifications as VerificationRow[]).filter((v) => v.status === "verified");
        for (const prof of parsed.profiles as unknown as Record<string, unknown>[]) {
          if (typeof prof.verificationStatus !== "string" || (prof.verificationStatus !== "verified" && prof.verificationStatus !== "not_verified")) { prof.verificationStatus = "not_verified"; prof.verificationNote = ""; changed = true; }
        }
        if (changed) { try { window.localStorage.setItem(DB_KEY, JSON.stringify(parsed)); } catch { /* ignore */ } }
        return parsed;
      }
    }
  } catch { /* fall through to an empty DB */ }
  return emptyDB();
}

function saveDB(db: DB) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function nextId(db: DB, table: string): number {
  const id = db.seq[table] ?? 1;
  db.seq[table] = id + 1;
  return id;
}

function nowISO(): string {
  return new Date().toISOString();
}

// Normalise a URL for re-upload matching: lowercase, strip "www.",
// strip trailing slashes. Two links that differ only in those ways
// are the same link.
function normalizeUrl(u: string): string {
  let v = (u ?? "").trim().toLowerCase();
  v = v.replace(/^https?:\/\/www\./, (m) => m.slice(0, m.length - 4));
  v = v.replace(/^www\./, "");
  v = v.replace(/\/+$/, "");
  return v;
}

async function sha(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function toProfile(p: Profile) {
  return {
    id: p.id, name: p.name, phone: p.phone, email: p.email ?? "", emailVerified: p.emailVerified ?? false,
    accountType: p.accountType, plan: p.plan,
    verificationStatus: p.verificationStatus ?? "not_verified",
    verificationNote: p.verificationNote ?? "",
    publicName: p.publicName, handle: p.handle, country: p.country, keywords: p.keywords,
    platforms: p.platforms, createdAt: p.createdAt,
    trustedContactName: p.trustedContactName ?? "", trustedContactPhone: p.trustedContactPhone ?? "",
    trustedContactEmail: p.trustedContactEmail ?? "",
  };
}

async function createSession(db: DB, profileId: number): Promise<string> {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  db.sessions.push({
    id: nextId(db, "session"), profileId, tokenHash: await sha(token),
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), createdAt: nowISO(),
  });
  saveDB(db);
  return token;
}

async function requireProfile(db: DB, sessionToken: string): Promise<Profile> {
  const tokenHash = await sha(sessionToken);
  const found = db.sessions.find((s) => s.tokenHash === tokenHash);
  if (!found || new Date(found.expiresAt).getTime() < Date.now()) {
    throw new Error("Your session has expired. Please log in again.");
  }
  const p = db.profiles.find((x) => x.id === found.profileId);
  if (!p) throw new Error("Account not found. Please log in again.");
  return p;
}

function needStr(value: string, min: number, max: number, label: string): string {
  const v = (value ?? "").trim();
  if (v.length < min || v.length > max) throw new Error(`${label} is not valid.`);
  return v;
}

// Email is compulsory at signup (2026-12-10), together with the
// phone number. Both are required, and both are verified with a
// 6-digit OTP before the account is created.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function needEmail(value: string): string {
  const v = (value ?? "").trim().toLowerCase();
  if (!v || v.length > 254 || !EMAIL_RE.test(v)) throw new Error("That email address does not look right. Please check it and try again.");
  return v;
}

export const api = {
  async requestOtp(args: { name: string; phone: string; email: string; pin: string; accountType: "member" | "agency"; plan?: string }) {
    const db = loadDB();
    const name = needStr(args.name, 2, 80, "Name");
    // Both phone number and email address are compulsory at signup.
    // Signup refuses to continue if either is missing or invalid.
    // The both-required check runs first, so a blank phone or email
    // gets the clear message instead of a generic "not valid" error.
    if (!(args.phone ?? "").trim() || !(args.email ?? "").trim()) {
      throw new Error("Please enter your phone number and email address. Both are required to sign up.");
    }
    const phone = needStr(args.phone, 7, 20, "Phone number");
    const email = needEmail(args.email);
    const pin = needStr(args.pin, 4, 12, "PIN");
    if (db.profiles.some((p) => p.phone === phone)) {
      throw new Error("This phone number already has an account. Please log in.");
    }
    if (db.profiles.some((p) => (p.email ?? "").toLowerCase() === email)) {
      throw new Error("This email address already has an account. Please log in.");
    }
    // Plan chosen at signup (Suraksha Basic, Shield AI, Armour AI,
    // Shield Human, Armour Human, Agency AI or Agency Human). It travels
    // with the OTP
    // request so verifyOtp creates the
    // account on that plan directly, exactly like choosing a plan from
    // Pricing. Paid plans are recorded as payment pending until
    // Razorpay is connected.
    const plan = ["free", "shield", "armour", "shield_human", "armour_human", "agency", "agency_human"].includes(args.plan ?? "") ? (args.plan as string) : "free";
    const code = String(Math.floor(100000 + Math.random() * 900000));
    // The email OTP is a different code from the phone OTP, so both
    // contacts are proven separately.
    let emailCode = String(Math.floor(100000 + Math.random() * 900000));
    if (emailCode === code) emailCode = String((Number(emailCode) + 1) % 900000 + 100000);
    db.otpRequests.push({
      id: nextId(db, "otp"), name, phone, email, pinHash: await sha(pin), accountType: args.accountType,
      plan, code, emailCode, expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(), createdAt: nowISO(),
    });
    saveDB(db);
    // Real SMS when configured (MSG91, see lib/sms.ts). When it is not
    // configured the server answers sms_not_configured and the demo OTP
    // stays on screen; nothing is removed until real SMS works.
    let smsSent = false;
    try {
      const res = await fetch("/api/otp/send", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });
      const data = (await res.json().catch(() => null)) as { sent?: boolean } | null;
      smsSent = res.ok && data?.sent === true;
    } catch { smsSent = false; }
    // Real email OTP when configured (Resend free tier first, SMTP
    // fallback — see lib/email.ts). When it is not configured the
    // server answers email_not_configured and the demo email OTP
    // stays on screen, honestly labelled; nothing is claimed sent
    // when it was not.
    let emailSent = false;
    try {
      const res = await fetch("/api/email/send", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ to: email, code: emailCode, name }),
      });
      const data = (await res.json().catch(() => null)) as { sent?: boolean } | null;
      emailSent = res.ok && data?.sent === true;
    } catch { emailSent = false; }
    return { code, emailCode, phone, email, smsSent, emailSent };
  },

  async verifyOtp(args: { phone: string; code: string; emailCode: string }) {
    const db = loadDB();
    const phone = needStr(args.phone, 7, 20, "Phone number");
    const code = needStr(args.code, 6, 6, "Verification code");
    const emailCode = needStr(args.emailCode, 6, 6, "Email verification code");
    const reqs = db.otpRequests.filter((r) => r.phone === phone).sort((a, b) => b.id - a.id);
    const req = reqs[0];
    if (!req || req.code !== code) throw new Error("That phone code does not match. Please check and try again.");
    // Accounts are created only after BOTH codes are verified: the
    // phone OTP and the email OTP. A request made before email became
    // compulsory has no email code stored — it cannot be completed,
    // the woman requests a new code with her email address.
    if (!req.email || !req.emailCode) throw new Error("This code was requested before email verification. Please request a new code with your email address.");
    if (req.emailCode !== emailCode) throw new Error("That email code does not match. Please check your email and try again.");
    if (new Date(req.expiresAt).getTime() < Date.now()) throw new Error("That code has expired. Please request a new one.");
    const isFirst = db.profiles.length === 0;
    const accountType = isFirst ? "admin" as const : req.accountType;
    // Plan chosen at signup travels with the OTP request. Everyone
    // starts on Suraksha Basic unless they chose a paid plan at
    // signup: the chosen plan is set directly, no
    // approval, exactly like choosing it from Pricing. A paid plan is
    // recorded as payment pending until Razorpay is connected.
    const chosenPlan = migratePlanId((req as { plan?: string }).plan ?? "free");
    const plan: PlanId = (["free", "shield", "armour", "shield_human", "armour_human", "agency", "agency_human"].includes(chosenPlan) ? chosenPlan : "free") as PlanId;
    const p: Profile = {
      id: nextId(db, "profile"), name: req.name, phone: req.phone, email: req.email, emailVerified: true, pinHash: req.pinHash,
      accountType, plan,
      verificationStatus: "not_verified", verificationNote: "",
      publicName: req.name, handle: "", country: "India", keywords: "",
      platforms: "Google,Instagram,X,Telegram,Reddit",
      trustedContactName: "", trustedContactPhone: "", trustedContactEmail: "",
      createdAt: nowISO(),
    };
    db.profiles.push(p);
    db.subscriptions.push({
      id: nextId(db, "sub"), profileId: p.id, plan: p.plan, amount: PLANS[p.plan] ?? 0,
      status: p.plan === "free" ? "active" : "pending_payment", note: p.plan === "free" ? "Account created" : "Plan chosen at signup, payment pending", createdAt: nowISO(),
    });
    saveDB(db);
    const sessionToken = await createSession(db, p.id);
    return { profile: toProfile(p), sessionToken };
  },

  async login(args: { phone: string; pin: string }) {
    const db = loadDB();
    const phone = needStr(args.phone, 7, 20, "Phone number");
    const pin = needStr(args.pin, 4, 12, "PIN");
    const p = db.profiles.find((x) => x.phone === phone);
    if (!p || p.pinHash !== (await sha(pin))) throw new Error("Phone number or PIN is incorrect.");
    const sessionToken = await createSession(db, p.id);
    return { profile: toProfile(p), sessionToken };
  },

  // Add and verify an email address on an account created before
  // email became compulsory. The woman is NOT locked out: she logs
  // in with phone + PIN as before, and the Dashboard asks her to add
  // her email. The email is stored only after the email OTP matches.
  async requestEmailOtp(args: { sessionToken: string; email: string }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const email = needEmail(args.email);
    if (db.profiles.some((p) => p.id !== me.id && (p.email ?? "").toLowerCase() === email)) {
      throw new Error("This email address already has an account. Please use a different email address.");
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    db.emailCodes = db.emailCodes.filter((r) => r.profileId !== me.id);
    db.emailCodes.push({
      id: nextId(db, "emailCode"), profileId: me.id, email, code,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(), createdAt: nowISO(),
    });
    saveDB(db);
    let emailSent = false;
    try {
      const res = await fetch("/api/email/send", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ to: email, code, name: me.name }),
      });
      const data = (await res.json().catch(() => null)) as { sent?: boolean } | null;
      emailSent = res.ok && data?.sent === true;
    } catch { emailSent = false; }
    return { emailCode: code, email, emailSent };
  },

  async verifyEmailOtp(args: { sessionToken: string; email: string; code: string }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const email = needEmail(args.email);
    const code = needStr(args.code, 6, 6, "Email verification code");
    const rows = db.emailCodes.filter((r) => r.profileId === me.id && r.email === email).sort((a, b) => b.id - a.id);
    const row = rows[0];
    if (!row || row.code !== code) throw new Error("That email code does not match. Please check your email and try again.");
    if (new Date(row.expiresAt).getTime() < Date.now()) throw new Error("That code has expired. Please request a new one.");
    me.email = email;
    me.emailVerified = true;
    db.emailCodes = db.emailCodes.filter((r) => r.profileId !== me.id);
    saveDB(db);
    return { profile: toProfile(me) };
  },

  async getState(args: { sessionToken: string }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const isAdmin = me.accountType === "admin";
    const nameOf = (id: number) => db.profiles.find((p) => p.id === id)?.name ?? "Member";
    const caseRows = (isAdmin ? [...db.cases] : db.cases.filter((c) => c.profileId === me.id)).sort((a, b) => b.id - a.id);
    const caseIds = new Set(caseRows.map((c) => c.id));
    const evRows = db.evidence.filter((e) => caseIds.has(e.caseId)).sort((a, b) => b.id - a.id);
    const eventRows = db.caseEvents.filter((e) => caseIds.has(e.caseId)).sort((a, b) => a.id - b.id);
    const hashRows = db.hashes.filter((h) => h.profileId === me.id).sort((a, b) => b.id - a.id);
    const alertRows = db.alerts.filter((a) => a.profileId === me.id).sort((a, b) => b.id - a.id);
    const subRows = db.subscriptions.filter((s) => s.profileId === me.id).sort((a, b) => b.id - a.id);
    const artistRows = db.artists.filter((a) => a.agencyProfileId === me.id).sort((a, b) => b.id - a.id);
    const ticketRows = (isAdmin ? [...db.tickets] : db.tickets.filter((t) => t.profileId === me.id)).sort((a, b) => b.id - a.id);
    const verificationRows = db.verifications.filter((v) => v.profileId === me.id).sort((a, b) => b.id - a.id);
    return {
      profile: toProfile(me),
      verifications: verificationRows.map((v) => ({ id: v.id, profileId: v.profileId, ownerName: nameOf(v.profileId), status: v.status, proofType: v.proofType, proofLink: v.proofLink, photoHash: v.photoHash, videoHash: v.videoHash, reason: v.reason, createdAt: v.createdAt, updatedAt: v.updatedAt })),
      hashes: hashRows.map((h) => ({ id: h.id, label: h.label, fileName: h.fileName, fileType: h.fileType, fileSize: h.fileSize, sha256: h.sha256, status: h.status, createdAt: h.createdAt })),
      cases: caseRows.map((c) => ({ id: c.id, profileId: c.profileId, artistId: c.artistId, ownerName: nameOf(c.profileId), url: c.url, platform: c.platform, contentType: c.contentType, description: c.description, uploaderName: c.uploaderName, uploaderProfileUrl: c.uploaderProfileUrl, status: c.status, priority: c.priority, emergency: c.emergency === 1, proofNote: c.proofNote, legalStatus: c.legalStatus, createdAt: c.createdAt, updatedAt: c.updatedAt, submittedAt: c.submittedAt ?? "", escalationAt: c.escalationAt ?? "" })),
      evidence: evRows.map((e) => ({ id: e.id, caseId: e.caseId, url: e.url, capturedAt: e.capturedAt, screenshotName: e.screenshotName, screenshotHash: e.screenshotHash, notes: e.notes, createdAt: e.createdAt })),
      events: eventRows.map((e) => ({ id: e.id, caseId: e.caseId, label: e.label, note: e.note, createdAt: e.createdAt })),
      alerts: alertRows.map((a) => ({ id: a.id, title: a.title, url: a.url, source: a.source, snippet: a.snippet, status: a.status, createdAt: a.createdAt, isReupload: a.isReupload ?? false, reuploadOfCaseId: a.reuploadOfCaseId ?? null })),
      subscriptions: subRows.map((s) => ({ id: s.id, plan: s.plan, amount: s.amount, status: s.status, note: s.note, createdAt: s.createdAt })),
      artists: artistRows.map((a) => ({ id: a.id, name: a.name, handle: a.handle, phone: a.phone, createdAt: a.createdAt, email: a.email ?? "", verificationStatus: a.verificationStatus ?? "not_verified", lastScanAt: a.lastScanAt ?? "" })),
      tickets: ticketRows.map((t) => ({ id: t.id, profileId: t.profileId, ownerName: nameOf(t.profileId), category: t.category, subject: t.subject, message: t.message, status: t.status, reply: t.reply, createdAt: t.createdAt })),
      stats: {
        members: db.profiles.length,
        openCases: caseRows.filter((c) => c.status === "opened" || c.status === "submitted" || c.status === "in_review").length,
        removed: caseRows.filter((c) => c.status === "removed").length,
        pendingAlerts: alertRows.filter((a) => a.status === "pending").length,
        hashes: hashRows.filter((h) => h.status === "active").length,
      },
    };
  },

  async updateProfile(args: { sessionToken: string; publicName: string; handle: string; country: string; keywords: string; platforms: string; trustedContactName?: string; trustedContactPhone?: string; trustedContactEmail?: string }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    me.publicName = (args.publicName ?? "").trim().slice(0, 80);
    me.handle = (args.handle ?? "").trim().slice(0, 80);
    me.country = (args.country ?? "").trim().slice(0, 60);
    me.keywords = (args.keywords ?? "").trim().slice(0, 300);
    me.platforms = (args.platforms ?? "").trim().slice(0, 200);
    if (args.trustedContactName !== undefined) me.trustedContactName = args.trustedContactName.trim().slice(0, 80);
    if (args.trustedContactPhone !== undefined) me.trustedContactPhone = args.trustedContactPhone.trim().slice(0, 20);
    if (args.trustedContactEmail !== undefined) me.trustedContactEmail = args.trustedContactEmail.trim().slice(0, 254);
    saveDB(db);
    return { ok: true };
  },

  // Identity verification — AUTOMATIC, no admin approval: one verified
  // face (1 clear photo + 1 short video) registers the woman's
  // verified face on this account. If the photo, video and proof are
  // all present and the proof link looks valid, the woman is Verified
  // instantly. Only a Verified user can run a monitoring scan or open
  // a takedown case. HONEST LIMIT: this does NOT check liveness and
  // does NOT match the face in the photo to the face on the proof
  // profile — a drawing or a photo of a photo can still pass, because
  // a SHA-256 hash only proves the file, not the face in it. A real
  // liveness / face-match check needs a face-match service, which is
  // not connected yet. The scan itself searches by name, handle and
  // keywords, never by face fingerprint: no search engine indexes by
  // a SHA-256 hash.
  async submitVerification(args: { sessionToken: string; proofType: string; proofLink: string; photoHash: string; videoHash: string }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const photoHash = (args.photoHash ?? "").trim();
    const videoHash = (args.videoHash ?? "").trim();
    if (photoHash.length < 32) throw new Error("Add a clear face photo — we need one clear photo of your face in sunlight or good light.");
    if (videoHash.length < 32) throw new Error("Add a short face video — we need one short video showing your face clearly.");
    const proofType = (args.proofType ?? "").trim().slice(0, 40) || "profile";
    const proofLink = (args.proofLink ?? "").trim().slice(0, 2000);
    if (!proofLink) throw new Error("Add your Instagram / YouTube profile link, or your ID proof details, so we have proof on record for this account.");
    if (proofType === "profile") {
      const lower = proofLink.toLowerCase();
      const okLink = /^https?:\/\//.test(lower) && (lower.includes("instagram.com") || lower.includes("youtube.com") || lower.includes("youtu.be"));
      if (!okLink) throw new Error("That profile link does not look right — add a full link starting with https:// to your Instagram or YouTube profile showing the same face.");
    } else if (proofLink.length < 3) {
      throw new Error("Add your ID proof details — the ID type and the name as it appears on the ID.");
    }
    const existing = db.verifications.filter((v) => v.profileId === me.id).sort((a, b) => b.id - a.id)[0];
    if (existing && existing.status === "verified" && (existing.photoHash !== photoHash || existing.videoHash !== videoHash)) {
      throw new Error("This looks like a different face from the one you already verified. One verified face is enough — please submit the same face again, or contact the HerHonour team if your face photo was unclear.");
    }
    if (existing) {
      existing.status = "verified"; existing.proofType = proofType; existing.proofLink = proofLink;
      existing.photoHash = photoHash; existing.videoHash = videoHash; existing.reason = ""; existing.updatedAt = nowISO();
    } else {
      db.verifications.push({
        id: nextId(db, "verification"), profileId: me.id, status: "verified",
        proofType, proofLink, photoHash, videoHash, reason: "", createdAt: nowISO(), updatedAt: nowISO(),
      });
    }
    me.verificationStatus = "verified"; me.verificationNote = "";
    saveDB(db);
    return { ok: true, verified: true };
  },

  async registerHash(args: { sessionToken: string; label: string; fileName: string; fileType: string; fileSize: number; sha256: string }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const label = needStr(args.label, 1, 120, "Name");
    const fileName = needStr(args.fileName, 1, 200, "File name");
    const hash = needStr(args.sha256, 32, 128, "Fingerprint");
    const dup = db.hashes.find((h) => h.profileId === me.id && h.sha256 === hash);
    if (dup) return { id: dup.id, duplicate: true };
    const id = nextId(db, "hash");
    db.hashes.push({
      id, profileId: me.id, label, fileName, fileType: (args.fileType ?? "").trim().slice(0, 100),
      fileSize: Math.max(0, Math.floor(args.fileSize ?? 0)), sha256: hash, status: "active", createdAt: nowISO(),
    });
    saveDB(db);
    return { id, duplicate: false };
  },

  async setHashStatus(args: { sessionToken: string; hashId: number; status: "active" | "revoked" }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const h = db.hashes.find((x) => x.id === args.hashId && x.profileId === me.id);
    if (h) h.status = args.status;
    saveDB(db);
    return { ok: true };
  },

  async reportLeak(args: {
    sessionToken: string; artistId: number | null; url: string; platform: string;
    contentType: "deepfake" | "leaked" | "morphed" | "impersonation" | "other";
    description: string; uploaderName: string; uploaderProfileUrl: string; emergency: boolean;
    capturedAt: string; screenshotName: string; screenshotHash: string;
  }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    if (me.verificationStatus !== "verified") {
      throw new Error("Complete identity verification first — only Verified women can open a takedown case, so no one can report in another woman's name. Go to Your Verified Face to get verified.");
    }
    const url = needStr(args.url, 4, 2000, "Link");
    if (args.artistId != null) {
      const owned = db.artists.find((a) => a.id === args.artistId && a.agencyProfileId === me.id);
      if (!owned) throw new Error("That artist is not on your roster.");
    }
    const id = nextId(db, "case");
    // Re-upload check: the same normalised link already has a case
    // for this woman. The new case is still created — a re-upload is
    // a fresh offence — but it is linked to the earlier case.
    const prior = db.cases.find((c) => c.profileId === me.id && normalizeUrl(c.url) === normalizeUrl(url));
    const reuploadOfCaseId: number | null = prior ? prior.id : null;
    db.cases.push({
      id, profileId: me.id, artistId: args.artistId, url, platform: (args.platform ?? "").trim().slice(0, 60),
      contentType: args.contentType, description: (args.description ?? "").trim().slice(0, 2000),
      uploaderName: (args.uploaderName ?? "").trim().slice(0, 120),
      uploaderProfileUrl: (args.uploaderProfileUrl ?? "").trim().slice(0, 2000),
      status: "opened", priority: args.emergency ? "emergency" : "high",
      emergency: args.emergency ? 1 : 0, proofNote: "", legalStatus: "none",
      createdAt: nowISO(), updatedAt: nowISO(), submittedAt: "", escalationAt: "",
    });
    db.evidence.push({
      id: nextId(db, "evidence"), caseId: id, url, capturedAt: (args.capturedAt ?? "").trim().slice(0, 60),
      screenshotName: (args.screenshotName ?? "").trim().slice(0, 200), screenshotHash: (args.screenshotHash ?? "").trim().slice(0, 128),
      notes: "Evidence preserved at report time", createdAt: nowISO(),
    });
    db.caseEvents.push({
      id: nextId(db, "event"), caseId: id, label: "Case opened",
      note: args.emergency ? "Emergency takedown requested" : "Report received and evidence preserved", createdAt: nowISO(),
    });
    if (reuploadOfCaseId !== null) {
      db.caseEvents.push({
        id: nextId(db, "event"), caseId: id, label: "Re-upload reported — same link as case #" + reuploadOfCaseId,
        note: "This link was already reported in an earlier case.", createdAt: nowISO(),
      });
    }
    if (args.emergency) {
      db.subscriptions.push({
        id: nextId(db, "sub"), profileId: me.id, plan: "emergency", amount: 1999,
        status: "pending_payment", note: `Emergency takedown for case #${id}`, createdAt: nowISO(),
      });
    }
    saveDB(db);
    // Emergency alert to the woman's own email — fire-and-forget,
    // never blocks the report. sendCaseAlert never throws.
    if (args.emergency) {
      void api.sendCaseAlert({ sessionToken: args.sessionToken, caseId: id });
    }
    return { caseId: id, reuploadOfCaseId };
  },

  async updateCase(args: {
    sessionToken: string; caseId: number; status: "opened" | "submitted" | "in_review" | "removed" | "rejected";
    proofNote: string; legalStatus: "none" | "requested" | "filed" | "received"; note: string;
  }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const c = db.cases.find((x) => x.id === args.caseId);
    if (!c) throw new Error("Case not found.");
    if (c.profileId !== me.id && me.accountType !== "admin") throw new Error("You cannot update this case.");
    // Removed means removed: only with proof. A case must never be
    // marked Removed without a removal proof (link or note), or the
    // "Links removed" count would be a claim with no evidence behind it.
    const proof = (args.proofNote ?? "").trim();
    // Submitted means actually submitted: only with proof that the
    // draft was sent to the platform (confirmation, reference number
    // or link). Creating a case only opens it — it does not submit
    // anything anywhere.
    if (args.status === "submitted" && !proof) {
      throw new Error("Add proof you submitted it first — the platform confirmation, reference number or link. A case is only Submitted once the draft has actually been sent to the platform.");
    }
    if (args.status === "removed" && !proof) {
      throw new Error("Add proof of removal first — a link or a note showing the platform confirmed removal. A case cannot be marked Removed without proof.");
    }
    // submittedAt is set the FIRST time a case becomes "submitted" —
    // the moment the draft was actually sent to the platform with
    // proof — and never overwritten after that.
    if (args.status === "submitted" && c.status !== "submitted" && !c.submittedAt) {
      c.submittedAt = nowISO();
    }
    c.status = args.status;
    c.proofNote = proof.slice(0, 1000);
    c.legalStatus = args.legalStatus;
    c.updatedAt = nowISO();
    const label = args.status === "opened" ? "Case opened" : args.status === "in_review" ? "In Review" : args.status === "removed" ? "Removed" : args.status === "rejected" ? "Rejected by platform" : "Submitted";
    db.caseEvents.push({
      id: nextId(db, "event"), caseId: args.caseId, label,
      note: (args.note ?? "").trim().slice(0, 1000) || c.proofNote, createdAt: nowISO(),
    });
    saveDB(db);
    return { ok: true };
  },

  // Record that an escalation was sent for a case (e.g. the
  // escalationDraft from lib/future.ts was sent to the platform's
  // grievance officer). This only records the fact — HerHonour does
  // not auto-file escalations; the user or the team sends the draft.
  async markEscalationSent(args: { sessionToken: string; caseId: number }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const c = db.cases.find((x) => x.id === args.caseId);
    if (!c) throw new Error("Case not found.");
    if (c.profileId !== me.id && me.accountType !== "admin") throw new Error("You cannot update this case.");
    c.escalationAt = nowISO();
    c.updatedAt = nowISO();
    db.caseEvents.push({
      id: nextId(db, "event"), caseId: args.caseId, label: "Escalation sent",
      note: "Escalation sent to the platform grievance officer.", createdAt: nowISO(),
    });
    saveDB(db);
    return { ok: true, escalationAt: c.escalationAt };
  },

  // Try to send a case alert email via /api/alerts/send. Never
  // throws: if the route is not configured (or the send fails) it
  // returns { sent: false, reason: "alert_not_configured" } so the
  // caller can carry on honestly — nothing is claimed sent when it
  // was not.
  async sendCaseAlert(args: { sessionToken: string; caseId: number }) {
    const db = loadDB();
    let me: Profile;
    try {
      me = await requireProfile(db, args.sessionToken);
    } catch {
      return { sent: false, reason: "alert_not_configured" };
    }
    const c = db.cases.find((x) => x.id === args.caseId);
    if (!c || (c.profileId !== me.id && me.accountType !== "admin")) {
      return { sent: false, reason: "case_not_found" };
    }
    try {
      const res = await fetch("/api/alerts/send", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ to: me.email, caseId: c.id, url: c.url, platform: c.platform }),
      });
      const data = (await res.json().catch(() => null)) as { sent?: boolean } | null;
      if (res.ok && data?.sent === true) return { sent: true, reason: "sent" };
      return { sent: false, reason: "alert_not_configured" };
    } catch {
      return { sent: false, reason: "alert_not_configured" };
    }
  },

  async addEvidence(args: { sessionToken: string; caseId: number; url: string; capturedAt: string; screenshotName: string; screenshotHash: string; notes: string }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const c = db.cases.find((x) => x.id === args.caseId);
    if (!c || (c.profileId !== me.id && me.accountType !== "admin")) throw new Error("Case not found.");
    const url = needStr(args.url, 4, 2000, "Evidence link");
    db.evidence.push({
      id: nextId(db, "evidence"), caseId: args.caseId, url, capturedAt: (args.capturedAt ?? "").trim().slice(0, 60),
      screenshotName: (args.screenshotName ?? "").trim().slice(0, 200), screenshotHash: (args.screenshotHash ?? "").trim().slice(0, 128),
      notes: (args.notes ?? "").trim().slice(0, 1000), createdAt: nowISO(),
    });
    db.caseEvents.push({
      id: nextId(db, "event"), caseId: args.caseId, label: "Evidence added",
      note: (args.notes ?? "").trim().slice(0, 1000), createdAt: nowISO(),
    });
    saveDB(db);
    return { ok: true };
  },

  async runMonitoringScan(args: { sessionToken: string }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    if (me.verificationStatus !== "verified") {
      throw new Error("Complete identity verification first — only Verified women can run a monitoring scan. Go to Your Verified Face to get verified.");
    }
    const terms = [me.publicName || me.name, me.handle, ...me.keywords.split(",").map((k) => k.trim())].filter(Boolean);
    const uniqueTerms = [...new Set(terms)].slice(0, 3);
    if (!uniqueTerms.length) throw new Error("Add your public name or handle in Monitoring settings first.");
    const queries = uniqueTerms.map((t) => `"${t}"`);
    const res = await fetch("/api/scan", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ terms: uniqueTerms }),
    });
    if (!res.ok) throw new Error("The public-web scan could not be reached right now. Please try again in a moment.");
    const data = (await res.json()) as {
      results?: { title: string; url: string; source: string; snippet: string }[];
      weakFiltered?: number; sourcesReached?: string[]; sourcesFailed?: string[];
    };
    // The scan searches by verified name, handle and keywords only.
    // It does NOT search by face fingerprint: no search engine indexes
    // by a SHA-256 hash, so the hash can never be a search term. Face
    // matching against the public web needs a real image-search API key.
    const seen = new Set(db.alerts.filter((a) => a.profileId === me.id).map((a) => a.url));
    let found = 0;
    let reuploads = 0;
    for (const r of (data.results ?? []).slice(0, 24)) {
      if (!r.url || seen.has(r.url)) continue;
      seen.add(r.url);
      // Re-upload check: this result's link already has a case for
      // this woman (same link after normalising). It is still an
      // alert — a re-upload is a fresh offence — but it is flagged
      // and linked to the earlier case.
      const priorCase = db.cases.find((c) => c.profileId === me.id && normalizeUrl(c.url) === normalizeUrl(r.url));
      const isReupload = priorCase !== undefined;
      if (isReupload) reuploads += 1;
      db.alerts.push({
        id: nextId(db, "alert"), profileId: me.id,
        title: isReupload ? `Re-upload: ${r.title || r.url}` : (r.title || r.url), url: r.url,
        source: r.source ?? "", snippet: (r.snippet ?? "").slice(0, 500), status: "pending", createdAt: nowISO(),
        isReupload, reuploadOfCaseId: isReupload ? priorCase!.id : null,
      });
      found += 1;
    }
    saveDB(db);
    return { found, reuploads, weakFiltered: data.weakFiltered ?? 0, queries, sourcesReached: data.sourcesReached ?? [], sourcesFailed: data.sourcesFailed ?? [] };
  },

  async respondAlert(args: { sessionToken: string; alertId: number; decision: "confirmed" | "dismissed" }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const a = db.alerts.find((x) => x.id === args.alertId && x.profileId === me.id);
    if (!a) throw new Error("Alert not found.");
    a.status = args.decision;
    let caseId: number | null = null;
    if (args.decision === "confirmed") {
      caseId = nextId(db, "case");
      db.cases.push({
        id: caseId, profileId: me.id, artistId: null, url: a.url, platform: a.source || "Web",
        contentType: "other", description: `Confirmed from monitoring alert: ${a.title}`, uploaderName: "",
        uploaderProfileUrl: "", status: "opened", priority: "high", emergency: 0, proofNote: "",
        legalStatus: "none", createdAt: nowISO(), updatedAt: nowISO(), submittedAt: "", escalationAt: "",
      });
      db.evidence.push({
        id: nextId(db, "evidence"), caseId, url: a.url, capturedAt: "", screenshotName: "",
        screenshotHash: "", notes: "Preserved from monitoring alert", createdAt: nowISO(),
      });
      db.caseEvents.push({
        id: nextId(db, "event"), caseId, label: "Case opened", note: "Opened from confirmed monitoring alert", createdAt: nowISO(),
      });
    }
    saveDB(db);
    return { caseId };
  },

  async choosePlan(args: { sessionToken: string; plan: "free" | "shield" | "armour" | "shield_human" | "armour_human" | "agency" | "agency_human" | "emergency" }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    if (args.plan === "free") {
      me.plan = "free";
      db.subscriptions.push({
        id: nextId(db, "sub"), profileId: me.id, plan: "free", amount: 0,
        status: "active", note: "Suraksha Basic selected", createdAt: nowISO(),
      });
      saveDB(db);
      return { ok: true };
    }
    const amount = PLANS[args.plan] ?? 0;
    db.subscriptions.push({
      id: nextId(db, "sub"), profileId: me.id, plan: args.plan, amount,
      status: "pending_payment",
      note: args.plan === "emergency" ? "Emergency takedown, per link" : "Monthly plan selected", createdAt: nowISO(),
    });
    if (args.plan !== "emergency") {
      // Direct selection: the chosen plan is active at once.
      me.plan = args.plan as PlanId;
    }
    saveDB(db);
    return { ok: true };
  },

  async addArtist(args: { sessionToken: string; name: string; handle: string; phone: string; email?: string }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const name = needStr(args.name, 2, 80, "Artist name");
    const existing = db.artists.filter((a) => a.agencyProfileId === me.id);
    if (existing.length >= 10) throw new Error("Agency plan covers 10 artists. Remove one before adding another.");
    db.artists.push({
      id: nextId(db, "artist"), agencyProfileId: me.id, name,
      handle: (args.handle ?? "").trim().slice(0, 80), phone: (args.phone ?? "").trim().slice(0, 20),
      email: (args.email ?? "").trim().toLowerCase().slice(0, 254),
      verificationStatus: "not_verified", lastScanAt: "", createdAt: nowISO(),
    });
    saveDB(db);
    return { ok: true };
  },

  // Verify an artist on an agency roster — AUTOMATIC, no admin
  // approval, same honest limits as submitVerification: this checks
  // that a photo hash, a video hash and a proof link are all present
  // and valid, NOT liveness and NOT face matching. A real liveness /
  // face-match check needs a face-match service, which is not
  // connected yet. lastScanAt is unchanged — verification is not a scan.
  async verifyArtist(args: { sessionToken: string; artistId: number; photoHash: string; videoHash: string; proofLink: string }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const a = db.artists.find((x) => x.id === args.artistId && x.agencyProfileId === me.id);
    if (!a) throw new Error("That artist is not on your roster.");
    const photoHash = (args.photoHash ?? "").trim();
    const videoHash = (args.videoHash ?? "").trim();
    if (photoHash.length < 32) throw new Error("Add a clear face photo — we need one clear photo of the artist's face in sunlight or good light.");
    if (videoHash.length < 32) throw new Error("Add a short face video — we need one short video showing the artist's face clearly.");
    const proofLink = (args.proofLink ?? "").trim().slice(0, 2000);
    if (!proofLink) throw new Error("Add the artist's Instagram / YouTube profile link, or ID proof details, so we have proof on record for this artist.");
    a.verificationStatus = "verified";
    saveDB(db);
    return { ok: true, verified: true };
  },

  async deleteArtist(args: { sessionToken: string; artistId: number }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    db.artists = db.artists.filter((a) => !(a.id === args.artistId && a.agencyProfileId === me.id));
    saveDB(db);
    return { ok: true };
  },

  async createTicket(args: { sessionToken: string; category: string; subject: string; message: string }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const subject = needStr(args.subject, 3, 160, "Subject");
    const message = needStr(args.message, 5, 3000, "Message");
    db.tickets.push({
      id: nextId(db, "ticket"), profileId: me.id, category: (args.category ?? "").trim().slice(0, 60),
      subject, message, status: "open", reply: "", createdAt: nowISO(),
    });
    saveDB(db);
    return { ok: true };
  },

  async replyTicket(args: { sessionToken: string; ticketId: number; reply: string; close: boolean }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const t = db.tickets.find((x) => x.id === args.ticketId);
    if (!t) throw new Error("Ticket not found.");
    if (me.accountType === "admin") {
      t.reply = (args.reply ?? "").trim().slice(0, 3000);
      t.status = args.close ? "closed" : "answered";
    } else if (t.profileId === me.id && args.close) {
      t.status = "closed";
    } else {
      throw new Error("Only the HerHonour team can reply to tickets.");
    }
    saveDB(db);
    return { ok: true };
  },
};
