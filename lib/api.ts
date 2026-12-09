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

const DB_KEY = "herhonour-db-v2";
const PLANS: Record<string, number> = { free: 0, shield: 599, armour: 1999, agency: 9999, emergency: 1999 };
// Migration only: old plan ids from before the 2026-12-09 pricing change.
// Creator -> Shield, Star -> Armour. Old ids must never be shown to users again.
const LEGACY_PLANS: Record<string, string> = { creator: "shield", star: "armour" };
const LEGACY_PRICES: Record<string, number> = { creator: 599, star: 1999 };

export type ApiResponse<T, K extends keyof T> = T[K] extends (...args: never[]) => infer R ? Awaited<R> : never;

type Qualification = { followers: string; photos: string; urgent: string; socialLink: string; company: string };
type PlanId = "free" | "shield" | "armour" | "agency";
type Profile = {
  id: number; name: string; phone: string; pinHash: string;
  accountType: "member" | "agency" | "admin";
  plan: PlanId;
  qualification: Qualification;
  recommendedPlan: PlanId;
  requestedPlan: PlanId | null;
  planApproval: "none" | "pending" | "approved" | "rejected";
  publicName: string; handle: string; country: string; keywords: string; platforms: string;
  createdAt: string;
};
type OtpRequest = { id: number; name: string; phone: string; pinHash: string; accountType: "member" | "agency"; code: string; expiresAt: string; createdAt: string; qualification: Qualification; recommendedPlan: PlanId };
type HashRow = { id: number; profileId: number; label: string; fileName: string; fileType: string; fileSize: number; sha256: string; status: "active" | "revoked"; createdAt: string };
type CaseRow = { id: number; profileId: number; artistId: number | null; url: string; platform: string; contentType: string; description: string; uploaderName: string; uploaderProfileUrl: string; status: "submitted" | "in_review" | "removed" | "rejected"; priority: string; emergency: number; proofNote: string; legalStatus: "none" | "requested" | "filed" | "received"; createdAt: string; updatedAt: string };
type EvidenceRow = { id: number; caseId: number; url: string; capturedAt: string; screenshotName: string; screenshotHash: string; notes: string; createdAt: string };
type EventRow = { id: number; caseId: number; label: string; note: string; createdAt: string };
type AlertRow = { id: number; profileId: number; title: string; url: string; source: string; snippet: string; status: "pending" | "confirmed" | "dismissed"; createdAt: string };
type SubRow = { id: number; profileId: number; plan: string; amount: number; status: "active" | "pending_payment" | "cancelled"; note: string; createdAt: string };
type ArtistRow = { id: number; agencyProfileId: number; name: string; handle: string; phone: string; createdAt: string };
type TicketRow = { id: number; profileId: number; category: string; subject: string; message: string; status: "open" | "answered" | "closed"; reply: string; createdAt: string };
type SessionRow = { id: number; profileId: number; tokenHash: string; expiresAt: string; createdAt: string };

type DB = {
  profiles: Profile[]; otpRequests: OtpRequest[]; hashes: HashRow[]; cases: CaseRow[];
  evidence: EvidenceRow[]; caseEvents: EventRow[]; alerts: AlertRow[];
  subscriptions: SubRow[]; artists: ArtistRow[]; tickets: TicketRow[]; sessions: SessionRow[];
  seq: Record<string, number>;
};

function emptyDB(): DB {
  return {
    profiles: [], otpRequests: [], hashes: [], cases: [], evidence: [], caseEvents: [],
    alerts: [], subscriptions: [], artists: [], tickets: [], sessions: [],
    seq: { profile: 1, otp: 1, hash: 1, case: 1, evidence: 1, event: 1, alert: 1, sub: 1, artist: 1, ticket: 1, session: 1 },
  };
}

function migratePlanId(v: string): string {
  return LEGACY_PLANS[v] ?? v;
}
function defaultQualification(): Qualification {
  return { followers: "under-1k", photos: "1", urgent: "no", socialLink: "", company: "" };
}
function loadDB(): DB {
  if (typeof window === "undefined") return emptyDB();
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DB;
      if (parsed && Array.isArray(parsed.profiles)) {
        // Pricing change 2026-12-09: Creator -> Shield, Star -> Armour,
        // Agency -> Agency Armour (price 4999 -> 9999). Migrate stored data.
        let changed = false;
        for (const prof of parsed.profiles as unknown as Record<string, unknown>[]) {
          if (typeof prof.plan === "string" && LEGACY_PLANS[prof.plan]) { prof.plan = LEGACY_PLANS[prof.plan]; changed = true; }
          if (prof.accountType === "creator") { prof.accountType = "member"; changed = true; }
          if (!prof.qualification) { prof.qualification = defaultQualification(); changed = true; }
          if (!prof.recommendedPlan) { prof.recommendedPlan = prof.plan === "free" ? "free" : (prof.plan as string); changed = true; }
          if (!("requestedPlan" in prof)) { prof.requestedPlan = null; changed = true; }
          if (!prof.planApproval) { prof.planApproval = (prof.plan as string) === "free" ? "none" : "approved"; changed = true; }
        }
        for (const sub of parsed.subscriptions as unknown as Record<string, unknown>[]) {
          if (typeof sub.plan === "string" && LEGACY_PLANS[sub.plan]) {
            sub.amount = LEGACY_PRICES[sub.plan];
            sub.plan = LEGACY_PLANS[sub.plan];
            changed = true;
          }
          if (sub.plan === "agency" && sub.amount === 4999) { sub.amount = 9999; changed = true; }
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

async function sha(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function toProfile(p: Profile) {
  return {
    id: p.id, name: p.name, phone: p.phone, accountType: p.accountType, plan: p.plan,
    qualification: p.qualification ?? defaultQualification(),
    recommendedPlan: p.recommendedPlan ?? "free",
    requestedPlan: p.requestedPlan ?? null,
    planApproval: p.planApproval ?? "none",
    publicName: p.publicName, handle: p.handle, country: p.country, keywords: p.keywords,
    platforms: p.platforms, createdAt: p.createdAt,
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

export const api = {
  async requestOtp(args: { name: string; phone: string; pin: string; accountType: "member" | "agency"; followers: string; photos: string; urgent: string; socialLink: string; company: string; recommendedPlan: PlanId }) {
    const db = loadDB();
    const name = needStr(args.name, 2, 80, "Name");
    const phone = needStr(args.phone, 7, 20, "Phone number");
    const pin = needStr(args.pin, 4, 12, "PIN");
    if (db.profiles.some((p) => p.phone === phone)) {
      throw new Error("This phone number already has an account. Please log in.");
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const qualification: Qualification = {
      followers: (args.followers ?? "under-1k").slice(0, 20),
      photos: (args.photos ?? "1").slice(0, 10),
      urgent: (args.urgent ?? "no").slice(0, 10),
      socialLink: (args.socialLink ?? "").trim().slice(0, 300),
      company: (args.company ?? "").trim().slice(0, 200),
    };
    const recommendedPlan: PlanId = args.accountType === "agency" ? "agency" : (args.recommendedPlan ?? "free");
    db.otpRequests.push({
      id: nextId(db, "otp"), name, phone, pinHash: await sha(pin), accountType: args.accountType,
      code, expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(), createdAt: nowISO(),
      qualification, recommendedPlan,
    });
    saveDB(db);
    return { code, phone };
  },

  async verifyOtp(args: { phone: string; code: string }) {
    const db = loadDB();
    const phone = needStr(args.phone, 7, 20, "Phone number");
    const code = needStr(args.code, 6, 6, "Verification code");
    const reqs = db.otpRequests.filter((r) => r.phone === phone).sort((a, b) => b.id - a.id);
    const req = reqs[0];
    if (!req || req.code !== code) throw new Error("That code does not match. Please check and try again.");
    if (new Date(req.expiresAt).getTime() < Date.now()) throw new Error("That code has expired. Please request a new one.");
    const isFirst = db.profiles.length === 0;
    const accountType = isFirst ? "admin" as const : req.accountType;
    // Nobody picks a paid plan themselves. Everyone starts on Suraksha Basic.
    // A recommended Shield / Armour / Agency Armour plan waits for admin approval.
    const recommendedPlan: PlanId = req.recommendedPlan ?? "free";
    const needsApproval = recommendedPlan !== "free";
    const plan: PlanId = "free";
    const p: Profile = {
      id: nextId(db, "profile"), name: req.name, phone: req.phone, pinHash: req.pinHash,
      accountType, plan,
      qualification: req.qualification ?? defaultQualification(),
      recommendedPlan, requestedPlan: needsApproval ? recommendedPlan : null,
      planApproval: needsApproval ? "pending" : "none",
      publicName: req.name, handle: "", country: "India", keywords: "",
      platforms: "Google,Instagram,X,Telegram,Reddit", createdAt: nowISO(),
    };
    db.profiles.push(p);
    db.subscriptions.push({
      id: nextId(db, "sub"), profileId: p.id, plan: p.plan, amount: PLANS[p.plan] ?? 0,
      status: p.plan === "free" ? "active" : "pending_payment", note: "Account created", createdAt: nowISO(),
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
    const pendingApprovals = isAdmin
      ? db.profiles.filter((x) => x.planApproval === "pending" && x.requestedPlan).map((x) => ({ id: x.id, name: x.name, phone: x.phone, requestedPlan: x.requestedPlan as PlanId, recommendedPlan: x.recommendedPlan, qualification: x.qualification ?? defaultQualification() }))
      : [];
    return {
      profile: toProfile(me),
      pendingApprovals,
      hashes: hashRows.map((h) => ({ id: h.id, label: h.label, fileName: h.fileName, fileType: h.fileType, fileSize: h.fileSize, sha256: h.sha256, status: h.status, createdAt: h.createdAt })),
      cases: caseRows.map((c) => ({ id: c.id, profileId: c.profileId, artistId: c.artistId, ownerName: nameOf(c.profileId), url: c.url, platform: c.platform, contentType: c.contentType, description: c.description, uploaderName: c.uploaderName, uploaderProfileUrl: c.uploaderProfileUrl, status: c.status, priority: c.priority, emergency: c.emergency === 1, proofNote: c.proofNote, legalStatus: c.legalStatus, createdAt: c.createdAt, updatedAt: c.updatedAt })),
      evidence: evRows.map((e) => ({ id: e.id, caseId: e.caseId, url: e.url, capturedAt: e.capturedAt, screenshotName: e.screenshotName, screenshotHash: e.screenshotHash, notes: e.notes, createdAt: e.createdAt })),
      events: eventRows.map((e) => ({ id: e.id, caseId: e.caseId, label: e.label, note: e.note, createdAt: e.createdAt })),
      alerts: alertRows.map((a) => ({ id: a.id, title: a.title, url: a.url, source: a.source, snippet: a.snippet, status: a.status, createdAt: a.createdAt })),
      subscriptions: subRows.map((s) => ({ id: s.id, plan: s.plan, amount: s.amount, status: s.status, note: s.note, createdAt: s.createdAt })),
      artists: artistRows.map((a) => ({ id: a.id, name: a.name, handle: a.handle, phone: a.phone, createdAt: a.createdAt })),
      tickets: ticketRows.map((t) => ({ id: t.id, profileId: t.profileId, ownerName: nameOf(t.profileId), category: t.category, subject: t.subject, message: t.message, status: t.status, reply: t.reply, createdAt: t.createdAt })),
      stats: {
        members: db.profiles.length,
        openCases: caseRows.filter((c) => c.status === "submitted" || c.status === "in_review").length,
        removed: caseRows.filter((c) => c.status === "removed").length,
        pendingAlerts: alertRows.filter((a) => a.status === "pending").length,
        hashes: hashRows.filter((h) => h.status === "active").length,
      },
    };
  },

  async updateProfile(args: { sessionToken: string; publicName: string; handle: string; country: string; keywords: string; platforms: string }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    me.publicName = (args.publicName ?? "").trim().slice(0, 80);
    me.handle = (args.handle ?? "").trim().slice(0, 80);
    me.country = (args.country ?? "").trim().slice(0, 60);
    me.keywords = (args.keywords ?? "").trim().slice(0, 300);
    me.platforms = (args.platforms ?? "").trim().slice(0, 200);
    saveDB(db);
    return { ok: true };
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
    const url = needStr(args.url, 4, 2000, "Link");
    if (args.artistId != null) {
      const owned = db.artists.find((a) => a.id === args.artistId && a.agencyProfileId === me.id);
      if (!owned) throw new Error("That artist is not on your roster.");
    }
    const id = nextId(db, "case");
    db.cases.push({
      id, profileId: me.id, artistId: args.artistId, url, platform: (args.platform ?? "").trim().slice(0, 60),
      contentType: args.contentType, description: (args.description ?? "").trim().slice(0, 2000),
      uploaderName: (args.uploaderName ?? "").trim().slice(0, 120),
      uploaderProfileUrl: (args.uploaderProfileUrl ?? "").trim().slice(0, 2000),
      status: "submitted", priority: args.emergency ? "emergency" : "high",
      emergency: args.emergency ? 1 : 0, proofNote: "", legalStatus: "none",
      createdAt: nowISO(), updatedAt: nowISO(),
    });
    db.evidence.push({
      id: nextId(db, "evidence"), caseId: id, url, capturedAt: (args.capturedAt ?? "").trim().slice(0, 60),
      screenshotName: (args.screenshotName ?? "").trim().slice(0, 200), screenshotHash: (args.screenshotHash ?? "").trim().slice(0, 128),
      notes: "Evidence preserved at report time", createdAt: nowISO(),
    });
    db.caseEvents.push({
      id: nextId(db, "event"), caseId: id, label: "Submitted",
      note: args.emergency ? "Emergency takedown requested" : "Report received and evidence preserved", createdAt: nowISO(),
    });
    if (args.emergency) {
      db.subscriptions.push({
        id: nextId(db, "sub"), profileId: me.id, plan: "emergency", amount: 1999,
        status: "pending_payment", note: `Emergency takedown for case #${id}`, createdAt: nowISO(),
      });
    }
    saveDB(db);
    return { caseId: id };
  },

  async updateCase(args: {
    sessionToken: string; caseId: number; status: "submitted" | "in_review" | "removed" | "rejected";
    proofNote: string; legalStatus: "none" | "requested" | "filed" | "received"; note: string;
  }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const c = db.cases.find((x) => x.id === args.caseId);
    if (!c) throw new Error("Case not found.");
    if (c.profileId !== me.id && me.accountType !== "admin") throw new Error("You cannot update this case.");
    c.status = args.status;
    c.proofNote = (args.proofNote ?? "").trim().slice(0, 1000);
    c.legalStatus = args.legalStatus;
    c.updatedAt = nowISO();
    const label = args.status === "in_review" ? "In Review" : args.status === "removed" ? "Removed" : args.status === "rejected" ? "Rejected by platform" : "Submitted";
    db.caseEvents.push({
      id: nextId(db, "event"), caseId: args.caseId, label,
      note: (args.note ?? "").trim().slice(0, 1000) || c.proofNote, createdAt: nowISO(),
    });
    saveDB(db);
    return { ok: true };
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
    const terms = [me.publicName || me.name, me.handle, ...me.keywords.split(",").map((k) => k.trim())].filter(Boolean);
    const uniqueTerms = [...new Set(terms)].slice(0, 3);
    if (!uniqueTerms.length) throw new Error("Add your public name or handle in Monitoring settings first.");
    const queries = uniqueTerms.map((t) => `"${t}"`);
    const res = await fetch("/api/scan", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ terms: uniqueTerms }),
    });
    if (!res.ok) throw new Error("The public-web scan could not be reached right now. Please try again in a moment.");
    const data = (await res.json()) as { results?: { title: string; url: string; source: string; snippet: string }[]; weakFiltered?: number };
    const seen = new Set(db.alerts.filter((a) => a.profileId === me.id).map((a) => a.url));
    let found = 0;
    for (const r of (data.results ?? []).slice(0, 24)) {
      if (!r.url || seen.has(r.url)) continue;
      seen.add(r.url);
      db.alerts.push({
        id: nextId(db, "alert"), profileId: me.id, title: r.title || r.url, url: r.url,
        source: r.source ?? "", snippet: (r.snippet ?? "").slice(0, 500), status: "pending", createdAt: nowISO(),
      });
      found += 1;
    }
    saveDB(db);
    return { found, weakFiltered: data.weakFiltered ?? 0, queries };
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
        uploaderProfileUrl: "", status: "submitted", priority: "high", emergency: 0, proofNote: "",
        legalStatus: "none", createdAt: nowISO(), updatedAt: nowISO(),
      });
      db.evidence.push({
        id: nextId(db, "evidence"), caseId, url: a.url, capturedAt: "", screenshotName: "",
        screenshotHash: "", notes: "Preserved from monitoring alert", createdAt: nowISO(),
      });
      db.caseEvents.push({
        id: nextId(db, "event"), caseId, label: "Submitted", note: "Opened from confirmed monitoring alert", createdAt: nowISO(),
      });
    }
    saveDB(db);
    return { caseId };
  },

  async choosePlan(args: { sessionToken: string; plan: "free" | "shield" | "armour" | "agency" | "emergency" }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    if (args.plan === "free") {
      me.plan = "free"; me.requestedPlan = null; me.planApproval = "none"; me.recommendedPlan = "free";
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
      note: args.plan === "emergency" ? "Emergency takedown, per link" : "Monthly plan requested — waiting for HerHonour team approval", createdAt: nowISO(),
    });
    if (args.plan !== "emergency") {
      // Paid plans are requests, not self-selection: the team approves them.
      me.requestedPlan = args.plan as PlanId;
      me.recommendedPlan = args.plan as PlanId;
      me.planApproval = "pending";
    }
    saveDB(db);
    return { ok: true, pendingApproval: args.plan !== "emergency" };
  },

  async approvePlan(args: { sessionToken: string; profileId: number; approve: boolean }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    if (me.accountType !== "admin") throw new Error("Only the HerHonour team can approve plans.");
    const target = db.profiles.find((x) => x.id === args.profileId);
    if (!target) throw new Error("Member not found.");
    if (target.planApproval !== "pending" || !target.requestedPlan) throw new Error("No plan request is waiting for this member.");
    if (args.approve) {
      target.plan = target.requestedPlan;
      target.planApproval = "approved";
    } else {
      target.planApproval = "rejected";
      target.requestedPlan = null;
    }
    saveDB(db);
    return { ok: true, plan: target.plan };
  },

  async addArtist(args: { sessionToken: string; name: string; handle: string; phone: string }) {
    const db = loadDB();
    const me = await requireProfile(db, args.sessionToken);
    const name = needStr(args.name, 2, 80, "Artist name");
    const existing = db.artists.filter((a) => a.agencyProfileId === me.id);
    if (existing.length >= 10) throw new Error("Agency plan covers 10 artists. Remove one before adding another.");
    db.artists.push({
      id: nextId(db, "artist"), agencyProfileId: me.id, name,
      handle: (args.handle ?? "").trim().slice(0, 80), phone: (args.phone ?? "").trim().slice(0, 20), createdAt: nowISO(),
    });
    saveDB(db);
    return { ok: true };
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
