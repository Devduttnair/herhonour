"use client";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
ShieldCheck, Siren, Fingerprint, BellRing, FileSearch, Crown, Users, LifeBuoy,
LayoutDashboard, Eye, Scale, Trash2, Copy, Download, Check, X, Search,
Lock, Globe2, BadgeCheck, Clock3, ChevronRight, LogOut,
} from "lucide-react";
import { api, type ApiResponse } from "../lib/api";
import {
  deadlineForCase, isOverdue, hoursLeft, escalationDraft, legalRequestDraft,
  protectionScore, evidencePackText, scanIntervalDays, nextScanISO,
} from "../lib/future";
// ADAPTATION: the canonical app imports its hero from its own assets folder.
// The same hero.webp file is copied verbatim to /public/hero.webp in this repo.
const heroImg = "/hero.webp";
// The real HerHonour logo (gold shield, mother holding child in a lotus,
// "HerHonour" / "PROTECT HER DIGNITY" on burgundy), copied verbatim to
// /public/herhonour-logo.png. Used in the header, hero, auth and footer.
const logoImg = "/herhonour-logo.png";
// ADAPTATION: the canonical app uses the Hatch space-sdk field macro to
// generate input props. On Vercel those props are plain empty objects;
// validation and error messages live in lib/api.ts, exactly as in the
// canonical server actions.
const FIELDS = {
  requestOtp: { name: {}, phone: {}, email: {}, pin: {} },
  verifyOtp: { code: {}, emailCode: {} },
  reportLeak: { url: {}, description: {}, uploaderName: {}, uploaderProfileUrl: {} },
  registerHash: { label: {} },
  updateProfile: { publicName: {}, handle: {}, country: {}, keywords: {} },
  addEvidence: { url: {}, notes: {} },
  updateCase: { proofNote: {}, note: {} },
  addArtist: { name: {}, handle: {}, phone: {} },
  createTicket: { subject: {}, message: {} },
  replyTicket: { reply: {} },
} as const;

type State = ApiResponse<typeof api, "getState">;
type CaseRow = State["cases"][number];
type View = "home" | "dashboard" | "report" | "vault" | "alerts" | "cases" | "pricing" | "team" | "admin" | "agency" | "help" | "auth";

const PLATFORMS = ["Google", "Instagram", "X", "Telegram", "Reddit", "YouTube", "Facebook", "Adult site", "Other website"];
// Monitoring watches public sources only. "Adult site" stays a report
// option (a woman reports a link she found), but it is not a watchable
// platform in the picker: adult sites are checked through their public
// search indexes, not through this list.
const MONITOR_PLATFORMS = PLATFORMS.filter((p) => p !== "Adult site");
export const FREE_SCAN_RULE = "First scan is FREE for every woman — one full scan, one time. After that, Suraksha Basic gives 1 scan per month, with manual help. Weekly or daily scans and instant alerts need Shield AI, Armour AI, Shield Human or Armour Human. On Human plans, our team searches the full public web for you, with AI help, and works to protect your dignity — private WhatsApp groups, private Telegram groups and private accounts cannot be searched.";
export const VERIFIED_FACE_LINE = "1 verified face photo + 1 video — your verified face on this account";
type SignupPlan = "free" | "shield" | "armour" | "shield_human" | "armour_human" | "agency" | "agency_human";
const PLANS = [
  { id: "free", name: "Suraksha Basic", price: 0, tag: "Free for every woman", badge: "", features: ["1 verified face photo + 1 video — your verified face on this account", "1 scan per month", "Report leaked or morphed links", "Evidence preservation", "Cybercrime complaint draft"] },
  { id: "shield", name: "Shield AI", price: 599, tag: "Good AI protection", badge: "Good protection", features: ["Everything in Suraksha Basic", "1 verified face photo + 1 video — your verified face on this account", "AI scan of your name and handle, every week", "Instant alert", "5 takedowns per month"] },
  { id: "armour", name: "Armour AI", price: 1999, tag: "Strong AI protection, daily", badge: "Most Popular", features: ["Everything in Shield AI", "1 verified face photo + 1 video — your verified face on this account", "AI daily 24x7 scan of your name and handle", "Unlimited takedown", "Priority support", "Legal help"] },
  { id: "shield_human", name: "Shield Human", price: 2999, tag: "Real human team + AI help", badge: "Human + AI", features: ["Everything in Shield AI", "Our team manually searches the full public web for you every week, with AI help", "A human reviews every possible match before alerting you, so fewer false alerts", "Our team prepares and submits takedown requests for you and records proof", "Personal support from a real person"] },
  { id: "armour_human", name: "Armour Human", price: 4999, tag: "Dedicated human protection, daily", badge: "Best Protection — Human + AI", features: ["Everything in Armour AI", "Our team manually searches the full public web for you every day, with AI help", "Dedicated case manager — a real person who knows your case", "Our team submits unlimited takedowns for you, follows up after 24 hours and records proof", "Priority legal help and emergency front of queue", "Personal support from a real person"] },
  { id: "agency", name: "Agency AI", price: 9999, tag: "AI protection for 10 artists", badge: "", features: ["Everything in Armour AI, for 10 artists", "Each artist: 1 verified face photo + 1 video", "Report and track per artist", "One dashboard for the whole team", "Agency support tickets"] },
  { id: "agency_human", name: "Agency Human", price: 19999, tag: "Best for agencies — Human + AI", badge: "Best for agencies — Human + AI", features: ["Everything in Agency AI", "Our team manually searches the full public web every day for every artist, with AI help, working to keep your artists safe and protect their dignity", "Dedicated agency case manager — a real person", "Our team reviews every match, submits unlimited takedowns for all 10 artists, follows up after 24 hours and records proof", "Priority legal help and emergency front of queue for all artists", "One dashboard for the whole team, with per-artist report and tracking"] },
] as const;
const HUMAN_PLAN_NOTE = "Human plans are team-assisted: our team searches the full public web for you and your artists, with AI help, reviews matches, and submits takedowns for you, working to keep you safe and protect your dignity. On AI plans you confirm matches and submit takedowns yourself, with ready drafts. No plan can search private WhatsApp groups, private Telegram groups or private accounts.";

// Optional plan helper — only shown when the user taps "Help me choose a plan".
// It asks a few questions and SUGGESTS a plan with a reason.
// The suggestion is only a suggestion: the user still picks any plan
// directly, with no questions forced and no approval needed.
// Shield vs Armour, AI vs Human, is protection level only — NOT a photo count. One
// verified face (1 clear photo + 1 video) is enough on every plan.
type HelperPlan = "shield" | "armour" | "shield_human" | "armour_human" | "agency" | "agency_human";
function suggestPlan(a: { followers: string; role: string; activity: string; urgent: string; legal: string }): { plan: HelperPlan; name: string; price: string; reasons: string[] } {
  if (a.role === "agency") return { plan: "agency", name: "Agency AI", price: "₹9,999/month", reasons: ["you protect artists for an agency"] };
  const reasons: string[] = [];
  let armourScore = 0;
  if (a.followers === "10k-100k" || a.followers === "100k+") { armourScore += 2; reasons.push("you have 10,000+ followers"); }
  else if (a.followers === "1k-10k") reasons.push("you have 1,000+ followers");
  if (a.urgent === "yes") { armourScore += 2; reasons.push("you need urgent 24x7 protection"); }
  if (a.legal === "yes") { armourScore += 2; reasons.push("you need legal help"); }
  if (a.role === "actress") { armourScore += 1; reasons.push("you are a public figure"); }
  if (a.role === "creator") reasons.push("you are a creator");
  if (a.activity === "daily" || a.activity === "many") { armourScore += 1; reasons.push("you are very active on social media"); }
  // Highest need (public figure / very active / urgent / legal, in
  // combination) -> Armour Human, a dedicated human team daily.
  // Strong need -> Armour AI daily. Otherwise Shield AI weekly.
  if (armourScore >= 5) return { plan: "armour_human", name: "Armour Human", price: "₹4,999/month", reasons };
  if (armourScore >= 3) return { plan: "armour", name: "Armour AI", price: "₹1,999/month", reasons };
  return { plan: "shield", name: "Shield AI", price: "₹599/month", reasons };
}

function PlanHelper({ onTake, busy }: { onTake?: (plan: HelperPlan) => void; busy?: boolean }) {
  const [open, setOpen] = useState(false);
  const [followers, setFollowers] = useState("under-1k");
  const [role, setRole] = useState("woman");
  const [activity, setActivity] = useState("rarely");
  const [urgent, setUrgent] = useState("no");
  const [legal, setLegal] = useState("no");
  const suggestion = suggestPlan({ followers, role, activity, urgent, legal });
  const reasonText = suggestion.reasons.length > 0 ? `because ${suggestion.reasons.join(" and ")}` : "for good everyday protection";
  return (
    <div className="mt-3">
      <button type="button" className={btnGhost} onClick={() => setOpen(!open)}>{open ? "Hide the plan helper" : "Help me choose a plan — which plan is best for me?"}</button>
      {open && (
        <div className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-4">
          <h2 className="font-bold">A few quick questions — we suggest a plan for you</h2>
          <p className="mt-1 text-sm text-[var(--dim)]">Optional. The suggestion is only a suggestion — you can still take any plan directly.</p>
          <div className="mt-3 space-y-3">
            <div><label className={labelCls} htmlFor="h-followers">How many followers do you have?</label>
              <select id="h-followers" className={inputCls} value={followers} onChange={(e) => setFollowers(e.target.value)}>
                <option value="under-1k">Under 1,000</option><option value="1k-10k">1,000 to 10,000</option><option value="10k-100k">10,000 to 100,000</option><option value="100k+">Over 100,000</option>
              </select></div>
            <div><label className={labelCls} htmlFor="h-role">Are you an actor / creator?</label>
              <select id="h-role" className={inputCls} value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="woman">A woman (personal use)</option><option value="creator">Creator / influencer</option><option value="actress">Actress / public figure</option><option value="agency">Agency</option>
              </select></div>
            <div><label className={labelCls} htmlFor="h-activity">How active are you on social media?</label>
              <select id="h-activity" className={inputCls} value={activity} onChange={(e) => setActivity(e.target.value)}>
                <option value="rarely">Rarely</option><option value="weekly">A few times a week</option><option value="daily">Daily</option><option value="many">Many times a day</option>
              </select></div>
            <div><label className={labelCls} htmlFor="h-urgent">Do you need urgent 24x7 protection?</label>
              <select id="h-urgent" className={inputCls} value={urgent} onChange={(e) => setUrgent(e.target.value)}>
                <option value="no">No, normal protection is fine</option><option value="yes">Yes, I need urgent 24x7 protection</option>
              </select></div>
            <div><label className={labelCls} htmlFor="h-legal">Do you need legal help?</label>
              <select id="h-legal" className={inputCls} value={legal} onChange={(e) => setLegal(e.target.value)}>
                <option value="no">No, not right now</option><option value="yes">Yes, I need legal help against the uploader</option>
              </select></div>
          </div>
          <div className="mt-4 rounded-2xl bg-[var(--accent)] p-4 text-[var(--on-accent)]">
            <p className="font-bold">{`We suggest ${suggestion.name} — ${suggestion.price}`}</p>
            <p className="mt-1 text-sm opacity-90">{`We suggest ${suggestion.name} ${reasonText}. This is only our suggestion — take any plan you want, no approval needed.`}</p>
          </div>
          {onTake ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btnPrimary} disabled={busy} onClick={() => onTake(suggestion.plan)}>{`Take ${suggestion.name}`}</button>
              {suggestion.plan !== "shield" && <button type="button" className={btnGhost} disabled={busy} onClick={() => onTake("shield")}>Take Shield AI</button>}
              {suggestion.plan !== "armour" && <button type="button" className={btnGhost} disabled={busy} onClick={() => onTake("armour")}>Take Armour AI</button>}
              {suggestion.plan !== "armour_human" && suggestion.plan !== "agency" && <button type="button" className={btnGhost} disabled={busy} onClick={() => onTake("armour_human")}>Take Armour Human</button>}
              {suggestion.plan === "agency" && <button type="button" className={btnGhost} disabled={busy} onClick={() => onTake("agency_human")}>Take Agency Human</button>}
            </div>
          ) : (
            <p className="mt-3 text-sm font-semibold">Sign up free first, then choose this plan directly from Pricing — no approval needed.</p>
          )}
        </div>
      )}
    </div>
  );
}
const sessionToken = () => (typeof window === "undefined" ? "" : localStorage.getItem("herhonour-token") ?? "");
const inputCls = "w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-base shadow-sm outline-none focus:border-[var(--accent2)] focus:shadow-md";
const labelCls = "block text-sm font-semibold mb-1.5";
const btnPrimary = "inline-flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 font-semibold text-[var(--on-accent)] shadow-md hover:shadow-lg active:scale-[.98] disabled:opacity-50";
const btnGhost = "inline-flex items-center justify-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 font-semibold shadow-sm hover:shadow disabled:opacity-50";
const cardCls = "rise rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[0_1px_2px_rgba(43,16,32,0.05),0_8px_24px_-12px_rgba(43,16,32,0.18)] sm:p-6";

function fmtDate(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}
function statusLabel(s: string) {
  // A case is "Case opened" when it is created. "Submitted" is only
  // used once the draft has actually been sent to a platform and that
  // submission is recorded with proof (see updateCase in lib/api.ts).
  return ({ opened: "Case opened", submitted: "Submitted", in_review: "In Review", removed: "Removed", rejected: "Rejected", pending: "Pending", confirmed: "Confirmed", dismissed: "Dismissed", active: "Active", revoked: "Revoked", pending_payment: "Payment pending", cancelled: "Cancelled", open: "Open", answered: "Answered", closed: "Closed", none: "Not started", requested: "Requested", filed: "Filed with police", received: "Received" } as Record<string, string>)[s] ?? s;
}
function planLabel(p: string) {
  return ({ free: "Suraksha Basic", shield: "Shield AI", armour: "Armour AI", shield_human: "Shield Human", armour_human: "Armour Human", agency: "Agency AI", agency_human: "Agency Human", emergency: "Emergency" } as Record<string, string>)[p] ?? p;
}
function contentTypeLabel(s: string) {
  return ({ deepfake: "Deepfake", leaked: "Real leaked", morphed: "Morphed", impersonation: "Impersonation", other: "Other misuse" } as Record<string, string>)[s] ?? s;
}
// File sizes must never show "0 KB" for a real file: 254 bytes is "254 B".
function fmtFileSize(bytes: number): string {
  if (!(bytes > 0)) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2).replace(/\.?0+$/, "")} KB`;
  return `${(bytes / 1048576).toFixed(2).replace(/\.?0+$/, "")} MB`;
}
function statusColor(s: string) {
  if (s === "removed" || s === "active" || s === "confirmed" || s === "answered") return "bg-emerald-100 text-emerald-900";
  if (s === "in_review" || s === "pending" || s === "pending_payment" || s === "open" || s === "opened") return "bg-amber-100 text-amber-900";
  if (s === "rejected" || s === "dismissed" || s === "revoked" || s === "cancelled") return "bg-rose-100 text-rose-900";
  return "bg-[var(--surface2)] text-[var(--text)]";
}
function Chip({ children, tone }: { children: ReactNode; tone?: string }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${tone ?? statusColor(String(children))}`}>{children}</span>;
}
// Deepfake face-match is NOT connected yet. The scan searches by
// name, handle and keywords, never by face.
function FaceMatchNote() {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm leading-relaxed">
      <p className="font-bold">Deepfake face-match: not connected yet.</p>
      <p className="mt-1 text-[var(--dim)]">This needs a real image-search / face-match API key. The scan today searches by your name, handle and keywords, never by your face.</p>
    </div>
  );
}

// Auto scan schedule. lastScanAt is not stored yet, so the next scan
// is computed from account creation until scan history is stored.
function ScanSchedule({ plan, profile }: { plan: string; profile: { plan: string; createdAt: string } }) {
  const days = scanIntervalDays(plan);
  const next = nextScanISO(profile, undefined);
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm leading-relaxed">
      <p className="font-bold">Your plan scans {days === 1 ? "every day" : `every ${days} days`} (Suraksha Basic 30 days, Shield AI / Shield Human 7 days, Armour AI / Armour Human / Agency AI / Agency Human daily).</p>
      <p className="mt-1 text-[var(--dim)]">Next scan: {fmtDate(next)}. Scans run on demand now. Scheduled scans start once the shared backend is live.</p>
    </div>
  );
}

// What to do to earn each protection-score item.
function scoreAction(label: string, done: boolean): string {
  if (label.includes("Verified face")) return done ? "Done. Your face is verified on this account." : "Not done. Verify from Your Verified Face: 1 clear face photo + 1 short face video.";
  if (label.includes("Email verified")) return done ? "Done. Your email is verified." : "Not done. Add and verify your email from the Dashboard.";
  if (label.includes("Monitoring scan")) return done ? "Done. A scan ran in the last 7 days." : "Not done. Run a scan to earn this.";
  if (label.includes("No open cases")) return "Done. Nothing to do. Report any new link fast if one appears.";
  if (label.includes("Open cases being tracked")) return "Done. Keep tracking them until each one is Removed with proof.";
  if (label.includes("removal with proof")) return done ? "Done. At least one link was removed with proof." : "Not done. Mark a case Removed with proof once a platform confirms removal.";
  if (label.includes("Paid plan")) return done ? "Done. Your plan includes monitoring." : "Not done. Choose Shield AI, Armour AI, Shield Human or Armour Human from Pricing to turn on monitoring.";
  return done ? "Done." : "Not done. Complete this step to earn points.";
}

function ProtectionScoreCard({ data }: { data: State }) {
  const result = protectionScore({
    verified: (data.profile.verificationStatus ?? "not_verified") === "verified",
    emailVerified: data.profile.emailVerified,
    // No scan history is stored yet, so lastScanAt stays undefined
    // and the scan item shows as not done until a scan runs.
    lastScanAt: undefined,
    openCases: data.stats.openCases,
    removedCases: data.stats.removed,
    plan: data.profile.plan,
  });
  return (
    <section className={cardCls}>
      <h2 className="font-display text-3xl font-bold">Your protection score</h2>
      <p className="mt-1 text-4xl font-extrabold">{result.score}<span className="text-lg font-semibold text-[var(--dim)]"> / {result.max}</span></p>
      <div className="mt-3 h-3 overflow-hidden rounded-full bg-[var(--surface2)]" role="progressbar" aria-valuenow={result.score} aria-valuemin={0} aria-valuemax={result.max} aria-label="Protection score">
        <div className="h-full rounded-full bg-[var(--accent2)]" style={{ width: `${result.score}%` }} />
      </div>
      <p className="mt-2 text-sm text-[var(--dim)]">Based only on what is in your account. Nothing is guessed.</p>
      <ul className="mt-4 space-y-3">
        {result.items.map((item) => (
          <li key={item.label} className="flex items-start gap-3 rounded-2xl border border-[var(--border)] px-4 py-3">
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${item.done ? "bg-emerald-100 text-emerald-900" : "bg-[var(--surface2)]"}`}>{item.done ? <Check size={17} /> : <Clock3 size={17} />}</span>
            <span className="min-w-0 flex-1"><span className="block font-bold">{item.label} · {item.points} points</span><span className="block text-sm text-[var(--dim)]">{scoreAction(item.label, item.done)}</span></span>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function fileHash(file: File): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Real media checks, client-side, no paid key. A SHA-256 hash alone
// proves nothing about what a file shows: a drawing labelled
// "TEST FACE" hashes just like a real face photo, so hashing alone
// let a synthetic placeholder pass verification. Before a file counts
// for verification we check it actually decodes as a photo or a video
// of a sensible size. This still does NOT prove the face is live or
// that it is the face on the proof profile — see the note in
// VerificationForm. Face detection is attempted only when the browser
// ships it (Chrome's FaceDetector); it is absent in this Chromium,
// in Safari and in Firefox, so it is a bonus, never a requirement,
// and a missing API never blocks verification.
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((r) => window.setTimeout(() => r(null), ms))]);
}
async function detectFace(source: HTMLImageElement | HTMLCanvasElement): Promise<boolean | null> {
  try {
    const FD = (window as unknown as { FaceDetector?: new (o?: object) => { detect: (s: unknown) => Promise<unknown[]> } }).FaceDetector;
    if (!FD) return null;
    const faces = await withTimeout(new FD({ maxDetectedFaces: 1 }).detect(source), 5000);
    if (faces == null) return null;
    return faces.length > 0;
  } catch { return null; }
}
// Returns an error message, or null when the photo is usable.
async function checkPhotoFile(file: File): Promise<string | null> {
  if (!file.type.startsWith("image/")) return "That file is not a photo — upload a clear face photo (JPG or PNG).";
  if (file.size < 1024) return "That photo file is too small to check — upload a clear face photo.";
  const url = URL.createObjectURL(file);
  try {
    const img = await withTimeout(new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("not an image"));
      el.src = url;
    }), 8000);
    if (!img) return "That photo could not be opened — upload a clear face photo.";
    if (img.naturalWidth < 240 || img.naturalHeight < 240) return "That photo is too small — upload a clear face photo at least 240×240.";
    const hasFace = await detectFace(img);
    if (hasFace === false) return "No face was found in this photo — upload a clear photo showing your face, front-on, in good light.";
    return null;
  } catch {
    return "That photo could not be opened — upload a clear face photo.";
  } finally {
    URL.revokeObjectURL(url);
  }
}
// Returns an error message, or null when the video is usable.
async function checkVideoFile(file: File): Promise<string | null> {
  if (!file.type.startsWith("video/")) return "That file is not a video — upload a short face video (MP4 or MOV).";
  if (file.size < 1024) return "That video file is too small to check — upload a short face video.";
  const url = URL.createObjectURL(file);
  try {
    const video = await withTimeout(new Promise<HTMLVideoElement>((resolve, reject) => {
      const el = document.createElement("video");
      el.preload = "metadata"; el.muted = true; el.playsInline = true;
      el.onloadedmetadata = () => resolve(el);
      el.onerror = () => reject(new Error("not a video"));
      el.src = url;
    }), 8000);
    if (!video) return "That video could not be opened — upload a short face video.";
    if (video.videoWidth < 240 || video.videoHeight < 240) return "That video is too small — upload a face video at least 240×240.";
    if (!(video.duration >= 1)) return "That video is too short — upload a face video of at least 1 second.";
    // If the browser can detect faces, check one frame of the video.
    // A missing API simply skips this step, it never blocks verification.
    const FD = (window as unknown as { FaceDetector?: unknown }).FaceDetector;
    if (FD) {
      try {
        await withTimeout(new Promise<void>((resolve) => {
          video.currentTime = Math.min(0.5, (video.duration || 1) / 2);
          video.onseeked = () => resolve();
          window.setTimeout(() => resolve(), 4000);
        }), 5000);
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        canvas.getContext("2d")?.drawImage(video, 0, 0);
        const hasFace = await detectFace(canvas);
        if (hasFace === false) return "No face was found in this video — upload a short video showing your face clearly, in good light.";
      } catch { /* frame check failed — the metadata checks above still stand */ }
    }
    return null;
  } catch {
    return "That video could not be opened — upload a short face video.";
  } finally {
    URL.revokeObjectURL(url);
  }
}
// Download a text file. The old version revoked the blob URL in the
// same tick as the click, so on mobile browsers the download often
// never started and the tap did nothing, with no feedback. This
// version appends the link to the document (some mobile browsers
// ignore clicks on detached links), only revokes the blob URL after
// 5 seconds, and returns false when the browser cannot download at
// all, so the caller can show real feedback instead of claiming
// success. On browsers that ignore the download attribute (old iOS
// Safari) it opens the file in a new tab so the user can save it.
async function downloadText(name: string, text: string): Promise<boolean> {
  try {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    try {
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.rel = "noopener";
      if (!("download" in a)) {
        window.open(url, "_blank");
      } else {
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } finally {
      // Do NOT revoke in the same tick: mobile Chrome needs the blob
      // URL to stay alive while the download starts.
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
    return true;
  } catch {
    return false;
  }
}

function verificationLabel(s: string) {
  return ({ not_verified: "Not verified", verified: "Verified" } as Record<string, string>)[s] ?? s;
}

// Identity verification: one verified face — 1 clear face photo + 1 short
// face video in good light — is enough to register a verified face.
// We check that the photo and video are real files that decode, and
// that a profile link or ID proof details were given.
// HONEST LIMIT: this does NOT check liveness and it does NOT match
// the face in the photo to the face on the proof profile. A drawing,
// a photo of a photo, or someone else's photo can still pass, because
// a SHA-256 hash only proves the file, not the face in it. A real
// liveness / face-match check needs a face-match service, which is
// not connected yet — the app says so on this page and in the FAQ.
// Only a Verified user can run a monitoring scan or open a takedown
// case. Verification is AUTOMATIC — if the photo, video and proof
// are all present and valid, you are Verified at once. No admin
// approval, no waiting.
function VerificationForm({ data, refresh, say }: { data: State; refresh: () => void; say: (m: string) => void }) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [photoHash, setPhotoHash] = useState("");
  const [videoHash, setVideoHash] = useState("");
  const [proofType, setProofType] = useState("profile");
  const [proofLink, setProofLink] = useState("");
  const [error, setError] = useState("");
  const [mediaError, setMediaError] = useState("");
  const [busy, setBusy] = useState(false);
  const status = data.profile.verificationStatus ?? "not_verified";
  const lastVer = (data.verifications ?? [])[0];
  const differentFace = status !== "verified" && lastVer != null && ((photoHash && lastVer.photoHash && photoHash !== lastVer.photoHash) || (videoHash && lastVer.videoHash && videoHash !== lastVer.videoHash));
  const submit = useMutation({
    mutationFn: async () => {
      if (photo) await api.registerHash({ sessionToken: sessionToken(), label: "Verified face photo", fileName: photo.name, fileType: photo.type, fileSize: photo.size, sha256: photoHash });
      if (video) await api.registerHash({ sessionToken: sessionToken(), label: "Verified face video", fileName: video.name, fileType: video.type, fileSize: video.size, sha256: videoHash });
      return api.submitVerification({ sessionToken: sessionToken(), proofType, proofLink, photoHash, videoHash });
    },
    onSuccess: () => { refresh(); say("Verified — your photo, video and proof were checked as real files. This check does not check liveness and does not match faces."); },
    onError: (e) => setError(e instanceof Error ? e.message : String(e)),
  });
  const pickPhoto = async (f: File | null) => {
    setPhoto(f); setPhotoHash(""); setMediaError("");
    if (!f) return;
    setBusy(true);
    const problem = await checkPhotoFile(f);
    if (problem) { setMediaError(problem); setBusy(false); return; }
    setPhotoHash(await fileHash(f)); setBusy(false);
  };
  const pickVideo = async (f: File | null) => {
    setVideo(f); setVideoHash(""); setMediaError("");
    if (!f) return;
    setBusy(true);
    const problem = await checkVideoFile(f);
    if (problem) { setMediaError(problem); setBusy(false); return; }
    setVideoHash(await fileHash(f)); setBusy(false);
  };
  return (
    <section className={cardCls}>
      <h2 className="flex items-center gap-2 text-xl font-bold"><BadgeCheck /> Get verified — one face is enough</h2>
      <p className="mt-2 leading-relaxed text-[var(--dim)]">We protect your dignity, not a pile of photos. One clear face photo and one short video of your face in sunlight or good light is enough — your verified face is registered to this account, so only you can scan and report in your name. The scan itself searches the public web for your name, handle and keywords, never by your face fingerprint.</p>
      <p className="mt-2 leading-relaxed text-[var(--dim)]">What verification checks: that your photo and video are real files that open as a photo and a video, and that a profile link or ID proof details were given. It does <strong>not</strong> check liveness, and it does <strong>not</strong> match faces — it does not match the face in the photo to the face on your profile. That needs a face-match service, which is not connected yet. Until then, Verified means your photo, video and proof were checked as real files, not a guarantee the face is live.</p>
      <p className="mt-2 font-semibold">Status: <Chip>{verificationLabel(status)}</Chip></p>
      {status === "verified" && <p className="mt-2 font-semibold text-emerald-700">You are Verified. You can run monitoring scans and open takedown cases.</p>}
      {status !== "verified" && (
        <div className="mt-4 space-y-4">
          <p className="rounded-2xl bg-[var(--surface2)] px-4 py-3 text-sm font-semibold leading-relaxed">We check your photo, video and proof so no one can open a fake account in another woman's name with only a name and a phone number. Your photo and video are fingerprinted on your device — the originals are never uploaded.</p>
          <div className="grid gap-4 md:grid-cols-2">
            <div><label className={labelCls} htmlFor="ver-photo">1. Your clear face photo (sunlight / good light)</label>
              <input id="ver-photo" type="file" accept="image/*" className={inputCls} onChange={(e) => pickPhoto(e.target.files?.[0] ?? null)} />
              {photo && <p className="mt-1.5 text-sm font-semibold">{photo.name} · fingerprinted on your device</p>}</div>
            <div><label className={labelCls} htmlFor="ver-video">2. Your short face video (clear face, good light)</label>
              <input id="ver-video" type="file" accept="video/*" className={inputCls} onChange={(e) => pickVideo(e.target.files?.[0] ?? null)} />
              {video && <p className="mt-1.5 text-sm font-semibold">{video.name} · fingerprinted on your device</p>}</div>
          </div>
          <div><label className={labelCls} htmlFor="ver-proof-type">3. Proof that this face is you</label>
            <select id="ver-proof-type" className={inputCls} value={proofType} onChange={(e) => setProofType(e.target.value)}>
              <option value="profile">My Instagram / YouTube profile (same face)</option>
              <option value="id">ID proof (details below)</option>
            </select></div>
          <div><label className={labelCls} htmlFor="ver-proof">{proofType === "profile" ? "Your Instagram / YouTube profile link" : "ID proof details (type and name on the ID — never share the full ID number here)"}</label>
            <input id="ver-proof" className={inputCls} value={proofLink} onChange={(e) => setProofLink(e.target.value)} placeholder={proofType === "profile" ? "https://instagram.com/yourhandle" : "e.g. Aadhaar — name as on ID"} /></div>
          {busy && <p className="font-semibold">Checking your photo and video on your device…</p>}
          {mediaError && <p className="rounded-xl bg-rose-100 px-3 py-2 font-semibold text-rose-900" role="alert">{mediaError}</p>}
          {error && <p className="rounded-xl bg-rose-100 px-3 py-2 font-semibold text-rose-900" role="alert">{error}</p>}
          {differentFace && <p className="rounded-xl bg-amber-100 px-3 py-2 font-semibold text-amber-900" role="alert">This file is different from the one you already verified. One verified face is enough — please submit the same photo and video again.</p>}
          <button type="button" className={btnPrimary} disabled={!photoHash || !videoHash || Boolean(mediaError) || differentFace || submit.isPending} onClick={() => { setError(""); submit.mutate(); }}>
            <BadgeCheck size={18} /> {submit.isPending ? "Verifying…" : "Verify me now — automatic"}
          </button>
          <p className="text-sm text-[var(--dim)]">Verification is automatic — no admin approval, no waiting. If your photo, video and proof are correct, you are Verified at once and can scan right away. It checks your files and proof as real files — it does not check liveness and does not match faces.</p>
          {(!photoHash || !videoHash) && <p className="text-sm text-[var(--dim)]">Add both your face photo and your face video to verify.</p>}
        </div>
      )}
    </section>
  );
}

function draftFor(kind: string, c: CaseRow, profileName: string, phone: string): string {
  const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  const head = `Date: ${today}\nFrom: ${profileName} (Phone: ${phone})\nCase reference: HerHonour #${c.id}\nContent URL: ${c.url}\nPlatform: ${c.platform}\nUploader (public): ${c.uploaderName || "Unknown"} ${c.uploaderProfileUrl}\n`;
  if (kind === "it") return `${head}\nTo,\nThe Grievance Officer,\n${c.platform}\n\nSubject: Urgent removal request - non-consensual / morphed content depicting me\n\nRespected Sir/Madam,\n\nI am the woman depicted in the content at the URL above. This content is ${c.contentType === "deepfake" ? "a deepfake / artificially morphed depiction of me" : "shared without my consent"} and violates my dignity and privacy.\n\nUnder Rule 3(2)(b) of the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, an intermediary must remove or disable access to content showing a person in full or partial nudity, in a sexual act, or impersonating them including artificially morphed images, within 24 hours of a complaint by the person depicted.\n\nI request you to:\n1. Remove / disable access to the URL above immediately.\n2. Preserve the uploader's account records, IP logs and upload metadata for law-enforcement purposes.\n3. Confirm removal to me in writing.\n\n${c.description ? `Details: ${c.description}\n` : ""}I declare that the above is true and I am the person depicted.\n\nYours faithfully,\n${profileName}\n${phone}`;
  if (kind === "dmca") return `${head}\nDMCA TAKEDOWN NOTICE (17 U.S.C. 512)\n\nTo the designated copyright / abuse agent of ${c.platform}:\n\nI am the person depicted in, and hold rights in, the original work misused at the URL above. The material is ${c.contentType === "deepfake" ? "an artificially generated / morphed depiction of me" : "used without my authorisation"}.\n\nI have a good-faith belief that the use is not authorised by me, my agent, or the law. I declare, under penalty of perjury, that this notice is accurate and I am authorised to act.\n\nPlease remove or disable access to the material immediately, preserve uploader records for law enforcement, and confirm removal.\n\n${profileName}\n${phone}\nElectronic signature: ${profileName}`;
  if (kind === "google") return `${head}\nGOOGLE DE-INDEXING / REMOVAL REQUEST\n\nI request removal of the URL above from Google Search results. It contains non-consensual / morphed intimate imagery depicting me, shared without my consent.\n\n- I am the person depicted.\n- I did not consent to this content being created or shared.\n- The content is ${c.contentType}.\n\nPlease de-index this URL from Search and remove cached thumbnails. I have also reported the content to the host platform (${c.platform}).\n\n${profileName}\n${phone}`;
  return `${head}\nCYBERCRIME COMPLAINT DRAFT - for cybercrime.gov.in\n\nCategory: Women / Child related crime - non-consensual intimate image / morphed image\n\nI, ${profileName}, state that content depicting me has been uploaded without my consent at the URL above on ${c.platform}. ${c.contentType === "deepfake" ? "The content is a deepfake / morphed depiction of me." : ""}\n\nUploader public details: ${c.uploaderName || "Unknown"} ${c.uploaderProfileUrl}\n${c.description ? `Details: ${c.description}\n` : ""}\nI request:\n1. Immediate removal of the content.\n2. Identification of the uploader through a legal request to the platform for IP address, phone and email records.\n3. Action under the IT Act and applicable law.\n\nEvidence preserved: URL, date/time of capture and screenshot record in HerHonour case #${c.id}.\n\n${profileName}\n${phone}`;
}

// Real submission pages. The Google removal form and the cybercrime
// portal are the same for every case; the platform page depends on the
// case platform. Instagram and Facebook share Meta's NCII report page.
// X's help centre could not be fetched from this workspace (domain
// blocked), so its link is from knowledge and must be tapped once in
// live QA; the rest were verified from the platforms' own help pages.
const GOOGLE_REMOVAL_URL = "https://support.google.com/websearch/troubleshooter/3111061";
const CYBERCRIME_URL = "https://cybercrime.gov.in";
function platformReportPage(platform: string): { label: string; url: string } | null {
  switch (platform) {
    case "Instagram": return { label: "Instagram report page", url: "https://help.instagram.com/1769410010008691" };
    case "Facebook": return { label: "Facebook and Instagram NCII report page", url: "https://www.meta.com/en-gb/help/policies/1437976901029950/" };
    case "X": return { label: "X report page", url: "https://help.x.com/en/safety-and-security/report-abusive-behavior" };
    case "YouTube": return { label: "YouTube report page", url: "https://support.google.com/youtube/answer/2802027" };
    case "Reddit": return { label: "Reddit report page", url: "https://www.reddit.com/report" };
    case "Telegram": return { label: "Telegram support page", url: "https://telegram.org/support" };
    case "Google": return { label: "Google removal form", url: GOOGLE_REMOVAL_URL };
    default: return null;
  }
}
function submissionLinks(kind: string, platform: string): { label: string; url: string }[] {
  const links: { label: string; url: string }[] = [];
  const page = platformReportPage(platform);
  if (kind === "google") {
    links.push({ label: "Open Google removal form", url: GOOGLE_REMOVAL_URL });
    if (page && page.url !== GOOGLE_REMOVAL_URL) links.push({ label: `Open ${page.label}`, url: page.url });
  } else if (kind === "cyber") {
    links.push({ label: "Open cybercrime.gov.in", url: CYBERCRIME_URL });
    if (page) links.push({ label: `Open ${page.label}`, url: page.url });
  } else {
    if (page) links.push({ label: `Open ${page.label}`, url: page.url });
    links.push({ label: "Open Google removal form", url: GOOGLE_REMOVAL_URL });
  }
  if (kind !== "cyber") links.push({ label: "Open cybercrime.gov.in", url: CYBERCRIME_URL });
  return links;
}
// Email the IT Act / DMCA draft. No grievance-officer address is
// invented: the user adds the platform's grievance officer address,
// except Telegram, whose published abuse contact is abuse@telegram.org.
function draftMailto(kind: string, c: CaseRow, draft: string): string | null {
  if (kind !== "it" && kind !== "dmca" && kind !== "escalation") return null;
  const to = c.platform === "Telegram" ? "abuse@telegram.org" : "";
  const subject = kind === "escalation" ? `Escalation: 24-hour deadline missed - HerHonour case #${c.id} - ${c.platform}` : `Takedown request - HerHonour case #${c.id} - ${c.platform}`;
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(draft)}`;
}

// Downloadable evidence record for a case: the preserved record, not
// the original photo or video, only their records.
function evidenceText(c: CaseRow, data: State): string {
  const ev = data.evidence.filter((e) => e.caseId === c.id);
  const events = data.events.filter((e) => e.caseId === c.id);
  const lines = [
    "HERHONOUR EVIDENCE RECORD",
    `Case: HerHonour #${c.id}`,
    `Reported by: ${data.profile.name} (${data.profile.phone})`,
    `Verification status: ${verificationLabel(data.profile.verificationStatus ?? "not_verified")}`,
    `Content URL: ${c.url}`,
    `Platform: ${c.platform}`,
    `Content type: ${contentTypeLabel(c.contentType)}`,
    `Uploader (public): ${c.uploaderName || "Unknown"} ${c.uploaderProfileUrl}`,
    `Date and time reported: ${fmtDate(c.createdAt)}`,
    `Status: ${statusLabel(c.status)}`,
    `Removal proof: ${c.proofNote || "Not recorded yet"}`,
    "",
    "PRESERVED EVIDENCE",
    ...(ev.length ? ev.map((e) => `- ${e.url} | Captured: ${e.capturedAt || fmtDate(e.createdAt)}${e.screenshotName ? ` | Screenshot: ${e.screenshotName}` : ""}${e.screenshotHash ? ` | Screenshot hash: ${e.screenshotHash}` : ""}${e.notes ? ` | ${e.notes}` : ""}`) : ["- No evidence rows recorded yet."]),
    "",
    "CASE TIMELINE",
    ...(events.length ? events.map((e) => `- ${fmtDate(e.createdAt)} - ${e.label}${e.note ? `: ${e.note}` : ""}`) : ["- No events recorded yet."]),
    "",
    "This file is the preserved record for this case: the URL, the date and time it was reported, the screenshot record and hash, and every case event. Keep it safe. It does not contain the original photo or video, only their records.",
  ];
  return lines.join("\n");
}

function AppInner({ initialView }: { initialView?: View }) {
  const qc = useQueryClient();
  const [token, setToken] = useState<string | null>(() => (typeof window === "undefined" ? null : localStorage.getItem("herhonour-token")));
  const [view, setView] = useState<View>(initialView ?? "home");
  // Plan chosen from a "Choose …" button on the
  // home page. It must pre-select that plan at signup — previously the
  // choice was dropped and signup always opened on Suraksha Basic.
  const [signupPlan, setSignupPlan] = useState<SignupPlan>("free");
  // Emergency 1-tap: Dashboard sets this, Report opens with emergency
  // pre-checked. Cleared as soon as the user leaves the Report view.
  const [emergencyPreset, setEmergencyPreset] = useState(false);
  useEffect(() => { if (view !== "report") setEmergencyPreset(false); }, [view]);
  const [notice, setNotice] = useState("");
  const state = useQuery({
    queryKey: ["state", token],
    queryFn: () => api.getState({ sessionToken: token ?? "" }),
    enabled: token != null,
  });
  useEffect(() => { if (token != null && (view === "home" || view === "auth")) setView("dashboard"); }, [token, view]);
  const invalidate = () => qc.invalidateQueries({ queryKey: ["state", token] });
  const say = (m: string) => { setNotice(m); window.setTimeout(() => setNotice(""), 4500); };

  const logout = () => { localStorage.removeItem("herhonour-token"); setToken(null); setView("home"); };
  const onAuth = (t: string) => { localStorage.setItem("herhonour-token", t); setToken(t); setView("dashboard"); };

  if (token == null) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
        
        {(view === "auth" || (initialView !== undefined && initialView !== "home"))
          ? <AuthScreen initialPlan={signupPlan} onAuth={onAuth} onBack={() => setView("home")} />
          : <Landing onStart={() => setView("auth")} onPricing={(plan) => { setSignupPlan(plan); setView("auth"); }} />}
      </div>
    );
  }
  if (state.isPending) return <div className="min-h-screen bg-[var(--bg)] p-8 text-center text-[var(--text)]"><p className="font-display text-3xl">HerHonour</p><p className="mt-2 text-[var(--dim)]">Opening your protected space…</p></div>;
  if (state.error || !state.data) return (
    <div className="min-h-screen bg-[var(--bg)] p-8 text-center text-[var(--text)]">
      
      <p className="font-display text-3xl">We could not open your account</p>
      <p className="mt-2 text-[var(--dim)]">{state.error ? String(state.error) : ""}</p>
      <button type="button" className={`${btnPrimary} mt-5`} onClick={logout}>Log in again</button>
    </div>
  );
  const data = state.data;
  const isAdmin = data.profile.accountType === "admin";
  const showAgency = data.profile.plan === "agency" || data.profile.plan === "agency_human" || data.profile.accountType === "agency" || data.artists.length > 0;
  const nav: { id: View; label: string; short: string; icon: ReactNode }[] = [
    { id: "dashboard", label: "Dashboard", short: "Dashboard", icon: <LayoutDashboard size={20} /> },
    { id: "report", label: "Report a Leak", short: "Report", icon: <Siren size={20} /> },
    { id: "vault", label: "Your Verified Face", short: "Face", icon: <Fingerprint size={20} /> },
    { id: "alerts", label: "Alerts", short: "Alerts", icon: <BellRing size={20} /> },
    { id: "cases", label: "Takedowns", short: "Takedowns", icon: <FileSearch size={20} /> },
    { id: "pricing", label: "Pricing", short: "Pricing", icon: <Crown size={20} /> },
    ...(isAdmin ? [{ id: "admin" as View, label: "Admin", short: "Admin", icon: <Users size={20} /> }] : []),
    ...(showAgency ? [{ id: "agency" as View, label: "Agency", short: "Agency", icon: <Users size={20} /> }] : []),
    { id: "help", label: "Help & Legal", short: "Help", icon: <LifeBuoy size={20} /> },
  ];
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg)]/95 pt-safe shadow-[0_1px_12px_rgba(43,16,32,0.06)] backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <button type="button" onClick={() => setView("dashboard")} className="flex min-w-0 items-center gap-2 text-left" aria-label="HerHonour dashboard">
            <img src={logoImg} alt="HerHonour logo" className="h-10 w-10 shrink-0 rounded-xl object-cover" />
            <span className="min-w-0"><span className="font-display block truncate text-2xl font-bold leading-none">HerHonour</span><span className="block truncate text-xs text-[var(--dim)]">{`${data.profile.name} · ${planLabel(data.profile.plan)} plan · ${verificationLabel(data.profile.verificationStatus ?? "not_verified")}`}</span></span>
          </button>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" className={btnPrimary} onClick={() => setView("report")}><Siren size={18} /> Report</button>
            <button type="button" className={btnGhost} onClick={logout} aria-label="Log out"><LogOut size={18} /></button>
          </div>
        </div>
        <nav className="mx-auto hidden max-w-6xl gap-1 px-4 pb-3 md:flex" aria-label="Main">
          {nav.map((n) => (
            <button key={n.id} type="button" onClick={() => setView(n.id)} className={`rounded-full px-3.5 py-2 text-sm font-semibold ${view === n.id ? "bg-[var(--accent)] text-[var(--on-accent)]" : "text-[var(--dim)]"}`}>{n.label}</button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl overflow-x-hidden px-4 pb-48 pt-5 sm:px-5 md:pb-12">
        {notice && <div className="mb-4 rounded-2xl border border-[var(--gold)] bg-[var(--surface2)] px-4 py-3 font-semibold" role="status">{notice}</div>}
        {view === "dashboard" && <Dashboard data={data} go={setView} refresh={invalidate} onEmergency={() => { setEmergencyPreset(true); setView("report"); }} />}
        {view === "report" && <ReportForm data={data} emergencyPreset={emergencyPreset} done={(id, reuploadOf) => { invalidate(); say(reuploadOf ? `Case #${id} opened. This link was already in case #${reuploadOf}. It is back, so this case is linked to it.` : `Case #${id} opened. Evidence preserved and takedown tracking started.`); setView("cases"); }} />}
        {view === "vault" && <Vault data={data} refresh={invalidate} say={say} />}
        {view === "alerts" && <Alerts data={data} refresh={invalidate} say={say} go={setView} />}
        {view === "cases" && <Cases data={data} refresh={invalidate} say={say} go={setView} />}
        {view === "pricing" && <Pricing data={data} refresh={invalidate} say={say} />}
        {view === "team" && <Team data={data} refresh={invalidate} say={say} go={setView} mode={isAdmin ? "admin" : "agency"} />}
        {view === "admin" && <Team data={data} refresh={invalidate} say={say} go={setView} mode="admin" />}
        {view === "agency" && <Team data={data} refresh={invalidate} say={say} go={setView} mode="agency" />}
        {view === "help" && <Help data={data} refresh={invalidate} say={say} go={setView} />}
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border)] bg-[var(--surface)] pb-safe md:hidden" aria-label="Main">
        <div className="flex flex-wrap">
          {nav.map((n) => (
            <button key={n.id} type="button" onClick={() => setView(n.id)} className={`flex min-w-[25%] flex-1 flex-col items-center gap-1 border-t border-[var(--border)] px-1 py-2.5 text-[11px] font-bold ${view === n.id ? "text-[var(--accent2)]" : "text-[var(--dim)]"}`}>{n.icon}<span className="truncate">{n.short}</span></button>
          ))}
        </div>
      </nav>
    </div>
  );
}

function Landing({ onStart, onPricing }: { onStart: () => void; onPricing: (plan: SignupPlan) => void }) {
  const steps = [
    { icon: <Fingerprint />, title: "Verify your face — one photo, one video", text: "One clear face photo and one short face video in good light is enough. They are fingerprinted on your own phone, and we check your photo, video and proof — so no one can open a fake account in another woman's name with only a name and a phone number. The originals are never uploaded and never shown." },
    { icon: <Eye />, title: "We watch for misuse", text: "Monitoring the public web for your name, handle and keywords: Bing and Google News, Reddit public search, public pages on Instagram, X, YouTube, Facebook and Telegram public channels, and the public search indexes of adult sites." },
    { icon: <BellRing />, title: "You confirm: Yes or No", text: "When something is found, you get an alert. Tap \"Yes, this is me\" and the takedown case opens at once. Tap \"No\" and it is dismissed." },
    { icon: <Scale />, title: "Removal and legal action", text: "Takedown under the IT Act and DMCA, Google de-indexing, evidence preservation, and a cybercrime complaint draft for cybercrime.gov.in." },
  ];
  return (
    <main>
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <span className="flex items-center gap-2"><img src={logoImg} alt="HerHonour logo" className="h-10 w-10 shrink-0 rounded-xl object-cover" /><span className="font-display text-3xl font-bold">HerHonour</span></span>
        <button type="button" className={btnGhost} onClick={onStart}>Log in</button>
      </div>
      <section className="mx-auto grid max-w-6xl items-center gap-6 px-4 pb-12 pt-2 sm:gap-8 sm:px-5 md:grid-cols-2">
        <div>
          <img src={logoImg} alt="HerHonour — Protect Her Dignity" className="mb-5 w-36 rounded-2xl border border-[var(--border)] object-cover" />
          <p className="font-semibold text-[var(--accent2)]">For actresses, influencers — and every woman, everywhere.</p>
          <h1 className="font-display mt-3 text-[40px] font-bold leading-[1.08] sm:text-5xl md:text-6xl">{"Every woman is a mother, a life giver. We protect her dignity."}</h1>
          <p className="mt-5 text-lg leading-relaxed text-[var(--dim)]">{"If a deepfake, morphed or leaked video of you appears anywhere, HerHonour helps you preserve evidence, get it removed fast, and pursue the uploader through the legal route."}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button type="button" className={`${btnPrimary} px-7 py-3 text-lg`} onClick={onStart}><ShieldCheck size={20} /> {"Start free protection"}</button>
            <button type="button" className={`${btnGhost} px-6 py-3 text-lg`} onClick={onStart}><Siren size={20} /> {"Report a leak now"}</button>
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm text-[var(--dim)]"><Lock size={16} /> Free Suraksha Basic for every woman. No original photo or video is ever uploaded.</p>
        </div>
        <img src={heroImg} alt="Illustration of women of many cultures standing together beneath a protective arch, one holding her child" className="w-full rounded-[2rem] border border-[var(--border)] object-cover" />
      </section>
      <section className="border-y border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <h2 className="font-display text-4xl font-bold">{"How HerHonour protects you"}</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {steps.map((s, i) => (
              <div key={s.title} className="flex gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--surface2)] text-[var(--accent)]">{s.icon}</span>
                <div><h3 className="text-lg font-bold">{i + 1}. {s.title}</h3><p className="mt-1 leading-relaxed text-[var(--dim)]">{s.text}</p></div>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-2" aria-label="Monitored platforms">
            {["Google", "Instagram", "X", "Telegram public channels", "Reddit", "YouTube", "Facebook", "Adult sites (public search only)"].map((p) => <Chip key={p} tone="bg-[var(--surface2)] text-[var(--text)]">{p}</Chip>)}
          </div>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[var(--dim)]">Adult sites are checked only through their public search indexes. We cannot search private WhatsApp groups, private Telegram groups, private accounts, or sites that block automated checks. If a source cannot be reached, the scan says so instead of pretending it searched. The scan searches by your name, handle and keywords, never by your face fingerprint.</p>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="font-display text-4xl font-bold">The uploader will be pursued — legally</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className={cardCls}><h3 className="flex items-center gap-2 text-lg font-bold"><Globe2 size={20} /> Public details, immediately</h3><p className="mt-2 leading-relaxed text-[var(--dim)]">The uploader's public username, profile link and platform are recorded in your case from day one, with preserved evidence: URL, date, time and screenshot record.</p></div>
          <div className={cardCls}><h3 className="flex items-center gap-2 text-lg font-bold"><Scale size={20} /> Private details, through police</h3><p className="mt-2 leading-relaxed text-[var(--dim)]">IP address, phone and email can only be obtained by police through a legal request to the platform. HerHonour prepares that request and tracks it in your case, so nothing is lost.</p></div>
        </div>
        <div className="mt-10 rounded-3xl border border-[var(--gold)] bg-[var(--surface2)] p-6">
          <h3 className="text-xl font-bold">Verified, so no one can pretend to be you</h3>
          <p className="mt-2 leading-relaxed text-[var(--dim)]">Before anyone can scan or open a case, we verify her identity — phone, name, one clear face photo, one short face video, and a profile or ID proof. Only a Verified woman can scan and report. Verification checks that the photo and video are real files and that a proof link or ID proof details were given; it does not check liveness and does not match faces — that needs a face-match service. We protect her dignity, not just her photos.</p>
        </div>
        <div className="mt-5 rounded-3xl border border-[var(--gold)] bg-[var(--surface2)] p-6">
          <h3 className="text-xl font-bold">Free scan — how it works</h3>
          <p className="mt-2 leading-relaxed text-[var(--dim)]">{FREE_SCAN_RULE}</p>
        </div>
        <h2 className="font-display mt-12 text-4xl font-bold">Simple, honest pricing</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {PLANS.map((p) => (
            <div key={p.id} className={`${cardCls} flex flex-col ${p.id === "agency_human" ? "outline-2 outline-[var(--gold)] shadow-lg md:col-span-2 xl:col-span-3" : p.id === "armour_human" ? "outline-2 outline-[var(--gold)] shadow-lg" : p.id === "armour" ? "outline-2 outline-[var(--gold)]" : ""}`}>
              {p.badge && <span className="mb-2 inline-block self-start rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-bold text-[var(--on-accent)]">{p.badge}</span>}
              <h3 className="text-lg font-bold">{p.name}</h3><p className="text-sm text-[var(--dim)]">{p.tag}</p>
              <p className="mt-3 text-3xl font-extrabold">₹{p.price.toLocaleString("en-IN")}<span className="text-base font-semibold text-[var(--dim)]">{p.price ? " /month" : " forever"}</span></p>
              <ul className="mb-5 mt-4 space-y-2 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-[var(--accent2)]" />{f}</li>)}</ul>
              <button type="button" className={`${btnPrimary} mt-auto w-full`} onClick={() => onPricing(p.id)}>Choose {p.name}</button>
            </div>
          ))}
        </div>
        <p className="mt-5 rounded-2xl border border-[var(--gold)] bg-[var(--surface2)] px-4 py-3 text-sm font-semibold leading-relaxed">{HUMAN_PLAN_NOTE}</p>
        <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-3xl bg-[var(--accent)] p-6 text-[var(--on-accent)] md:flex-row md:items-center">
          <div><h3 className="text-xl font-bold">Emergency takedown — ₹1,999 per link</h3><p className="opacity-90">A link is spreading right now? Open an emergency case and it goes to the front of the queue.</p></div>
          <button type="button" className="rounded-full bg-[var(--surface)] px-6 py-3 font-bold text-[var(--accent)]" onClick={onStart}>Start emergency case</button>
        </div>
        <h2 className="font-display mt-12 text-4xl font-bold">Questions, answered plainly</h2>
        <div className="mt-5 space-y-3">
          {[
            ["Is my original photo or video uploaded?", "No. The fingerprint (SHA-256 hash) is created on your device. Only the hash is stored, so re-uploads can be recognised. Your original never leaves your phone and is never shown to anyone. One clear face photo and one short face video is enough to register your verified face. The scan searches the public web for your name, handle and keywords, never by your face fingerprint."],
            ["Does verification prove the face is live and really mine?", "No — not yet, and we will not pretend it does. Verification checks that your photo and video are real files that open as a photo and a video, and that a profile link or ID proof details were given. It does not do a liveness check and it does not match faces. A drawing or a photo of a photo can still pass. A real liveness and face-match check needs a face-match service, which is not connected yet. Until then, Verified means your photo, video and proof were checked as real files."],            ["Does the scan search by my face or my face fingerprint?", "No. Your face fingerprint (SHA-256 hash) is a fingerprint of your own file, and no search engine indexes by that hash, so it cannot be searched on the public web. The scan searches by your verified name, handle and keywords. Face matching against the public web needs a real image-search API key, which is not connected yet."],
            ["How fast must platforms remove morphed or intimate content in India?", "Under Rule 3(2)(b) of the IT Rules, 2021, when the woman depicted complains, the platform must remove or disable access within 24 hours. HerHonour's takedown draft cites this rule for you."],
            ["Can you give me the uploader's phone number or IP address?", "No one can legally hand that over directly. Police can obtain IP, phone and email from the platform through a legal request. We record the public details immediately, prepare the legal request, and track it with your cybercrime complaint."],
            ["I am not famous. Can I still use HerHonour?", "Yes. Suraksha Basic is free for every woman, in India and worldwide. Shield AI, Armour AI, Shield Human, Armour Human, Agency AI and Agency Human members get monitoring and priority on paid plans. On Human plans our team searches the full public web for you, with AI help; private groups and private accounts cannot be searched."],
          ].map(([q, a]) => (
            <details key={q} className={`${cardCls} py-4`}><summary className="cursor-pointer font-bold">{q}</summary><p className="mt-2 leading-relaxed text-[var(--dim)]">{a}</p></details>
          ))}
        </div>
        <div className="mt-12 text-center">
          <img src={logoImg} alt="HerHonour — Protect Her Dignity" className="mx-auto w-28 rounded-2xl border border-[var(--border)] object-cover" />
          <p className="font-display mt-3 text-3xl font-bold">Her honour is not negotiable.</p>
          <button type="button" className={`${btnPrimary} mt-5 px-7 py-3 text-lg`} onClick={onStart}>Protect my dignity — free</button>
        </div>
      </section>
    </main>
  );
}

function AuthScreen({ onAuth, onBack, initialPlan }: { onAuth: (token: string) => void; onBack: () => void; initialPlan?: SignupPlan }) {
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [email, setEmail] = useState(""); const [pin, setPin] = useState("");
  // Plan chosen at signup. All seven plans are shown: Suraksha Basic
  // (free), Shield AI, Armour AI, Shield Human, Armour Human,
  // Agency AI and Agency Human. The agency plans are the
  // agency account type (up to 10 artists); the rest are member
  // accounts. The chosen plan travels through the OTP flow and the
  // account is created on it directly, no approval, exactly like
  // choosing it from Pricing. Paid plans are recorded as payment
  // pending until Razorpay is connected. When the user tapped
  // "Choose …" on the home page, that plan
  // arrives here as initialPlan and is pre-selected.
  const [plan, setPlan] = useState<SignupPlan>(initialPlan ?? "free");
  useEffect(() => { if (initialPlan) setPlan(initialPlan); }, [initialPlan]);
  const accountType = plan === "agency" || plan === "agency_human" ? "agency" as const : "member" as const;
  const [code, setCode] = useState(""); const [emailCode, setEmailCode] = useState("");
  const [sentCode, setSentCode] = useState(""); const [sentEmailCode, setSentEmailCode] = useState("");
  const [smsSent, setSmsSent] = useState(false); const [emailSent, setEmailSent] = useState(false); const [error, setError] = useState("");
  const fail = (e: unknown) => setError(e instanceof Error ? e.message : String(e));
  // Both phone number and email address are compulsory at signup.
  // Two different 6-digit codes are sent: one by SMS to the phone,
  // one by email. The account is created only after BOTH codes match.
  const request = useMutation({ mutationFn: () => api.requestOtp({ name, phone, email, pin, accountType, plan }), onSuccess: (r) => { setSentCode(r.code); setSentEmailCode(r.emailCode); setSmsSent(r.smsSent ?? false); setEmailSent(r.emailSent ?? false); setError(""); }, onError: fail });
  const verify = useMutation({ mutationFn: () => api.verifyOtp({ phone, code, emailCode }), onSuccess: (r) => onAuth(r.sessionToken), onError: fail });
  const login = useMutation({ mutationFn: () => api.login({ phone, pin }), onSuccess: (r) => onAuth(r.sessionToken), onError: fail });
  const submit = (e: FormEvent) => {
    e.preventDefault(); setError("");
    if (mode === "login") { login.mutate(); return; }
    if (!sentCode) {
      if (!name.trim()) { setError("Please enter your name."); return; }
      if (!phone.trim() || !email.trim()) { setError("Please enter your phone number and email address. Both are required to sign up."); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) { setError("That email address does not look right. Please check it and try again."); return; }
      request.mutate(); return;
    }
    verify.mutate();
  };
  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <button type="button" className={btnGhost} onClick={onBack}>← Back</button>
      <div className="mt-6 text-center">
        <img src={logoImg} alt="HerHonour logo" className="mx-auto h-14 w-14 rounded-2xl object-cover" />
        <h1 className="font-display mt-3 text-4xl font-bold">{mode === "signup" ? "Start your protection" : "Welcome back"}</h1>
        <p className="mt-1 text-[var(--dim)]">Phone number, email address and a private PIN. Both phone and email are required.</p>
      </div>
      <div className="mt-6 grid grid-cols-2 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1" role="tablist" aria-label="Account">
        {(["signup", "login"] as const).map((m) => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setSentCode(""); setSentEmailCode(""); setSmsSent(false); setEmailSent(false); setEmailCode(""); setCode(""); setError(""); }} className={`rounded-full py-2.5 font-bold ${mode === m ? "bg-[var(--accent)] text-[var(--on-accent)]" : "text-[var(--dim)]"}`}>{m === "signup" ? "Sign up" : "Log in"}</button>
        ))}
      </div>
      <form onSubmit={submit} className={`${cardCls} mt-5 space-y-4`}>
        {mode === "signup" && !sentCode && (<>
          <div><label className={labelCls} htmlFor="auth-name">Your name</label><input id="auth-name" {...FIELDS.requestOtp.name} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></div>
          <div><label className={labelCls} htmlFor="auth-email">Email address (required)</label><input id="auth-email" {...FIELDS.requestOtp.email} className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" autoComplete="email" type="email" placeholder="you@example.com" /></div>
          <fieldset>
            <legend className={labelCls}>Choose your plan</legend>
            {initialPlan && initialPlan !== "free" && <p className="mb-2 rounded-xl bg-[var(--surface2)] px-3 py-2 text-sm font-semibold">{`${planLabel(initialPlan)} selected from the home page — you can change it here before you sign up.`}</p>}
            <div className="space-y-2" role="radiogroup" aria-label="Choose your plan">
              {([
                ["free", "Suraksha Basic", "Free forever", "Free protection for every woman."],
                ["shield", "Shield AI", "Rs 599/month", "AI weekly scan of your name and handle, instant alerts, 5 takedowns a month."],
                ["armour", "Armour AI", "Rs 1,999/month", "AI daily scan of your name and handle, unlimited takedowns, priority support and legal help."],
                ["shield_human", "Shield Human", "Rs 2,999/month", "Real human team + AI help. Our team searches the full public web for you every week, reviews matches and submits takedowns for you."],
                ["armour_human", "Armour Human", "Rs 4,999/month", "Dedicated human protection, daily. Our team searches the full public web for you every day, with AI help, and submits unlimited takedowns for you."],
                ["agency", "Agency AI", "Rs 9,999/month", "AI protection for 10 artists, one dashboard."],
                ["agency_human", "Agency Human", "Rs 19,999/month", "Best for agencies — Human + AI. Our team searches the full public web every day for all 10 artists, with AI help, and submits unlimited takedowns for you."],
              ] as const).map(([id, planName, price, desc]) => (
                <button key={id} type="button" role="radio" aria-checked={plan === id} onClick={() => setPlan(id)} className={`flex w-full items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-left ${plan === id ? "border-[var(--accent)] bg-[var(--surface2)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
                  <span><span className="block font-bold">{planName}</span><span className="block text-sm text-[var(--dim)]">{desc}</span></span>
                  <span className="shrink-0 font-extrabold">{price}</span>
                </button>
              ))}
            </div>
            {plan !== "free" && <p className="mt-2 text-sm font-semibold text-[var(--dim)]">Paid plan: recorded as payment pending. There is no online payment yet, the HerHonour team confirms payment manually and will contact you.</p>}
            <p className="mt-2 text-sm text-[var(--dim)]">You can change your plan any time from Pricing. No approval needed.</p>
          </fieldset>
          <PlanHelper onTake={(p) => setPlan(p)} />
        </>)}
        <div><label className={labelCls} htmlFor="auth-phone">Phone number (required)</label><input id="auth-phone" {...FIELDS.requestOtp.phone} className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="+91 …" /></div>
        {!(mode === "signup" && sentCode) && <div><label className={labelCls} htmlFor="auth-pin">{mode === "signup" ? "Create a PIN (4 or more digits)" : "Your PIN"}</label><input id="auth-pin" {...FIELDS.requestOtp.pin} className={inputCls} value={pin} onChange={(e) => setPin(e.target.value)} inputMode="numeric" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} /></div>}
        {mode === "signup" && sentCode && (<>
          {smsSent ? (
            <div className="rounded-2xl bg-[var(--surface2)] p-4 text-center">
              <p className="font-bold">We sent a verification code by SMS to {phone}.</p>
              <p className="mt-1 text-sm text-[var(--dim)]">Enter it below. It expires in 10 minutes.</p>
            </div>
          ) : (
            <div className="rounded-2xl bg-[var(--surface2)] p-4 text-center">
              <p className="text-sm font-semibold text-[var(--dim)]">Your one-time phone verification code for this device</p>
              <p className="mt-1 text-4xl font-extrabold tracking-[0.3em]">{sentCode}</p>
              <p className="mt-1 text-sm text-[var(--dim)]">Enter it below to verify {phone}. It expires in 10 minutes.</p>
            </div>
          )}
          <div><label className={labelCls} htmlFor="auth-code">Phone verification code (OTP)</label><input id="auth-code" {...FIELDS.verifyOtp.code} className={inputCls} value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" /></div>
          {emailSent ? (
            <div className="rounded-2xl bg-[var(--surface2)] p-4 text-center">
              <p className="font-bold">We sent a verification code by email to {email}.</p>
              <p className="mt-1 text-sm text-[var(--dim)]">Enter it below. It expires in 10 minutes.</p>
            </div>
          ) : (
            <div className="rounded-2xl bg-[var(--surface2)] p-4 text-center">
              <p className="text-sm font-semibold text-[var(--dim)]">Demo email OTP — email not connected yet. No email was sent.</p>
              <p className="mt-1 text-4xl font-extrabold tracking-[0.3em]">{sentEmailCode}</p>
              <p className="mt-1 text-sm text-[var(--dim)]">Enter it below to verify {email}. It expires in 10 minutes.</p>
            </div>
          )}
          <div><label className={labelCls} htmlFor="auth-email-code">Email verification code (OTP)</label><input id="auth-email-code" {...FIELDS.verifyOtp.emailCode} className={inputCls} value={emailCode} onChange={(e) => setEmailCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" /></div>
        </>)}
        {error && <p className="rounded-xl bg-rose-100 px-3 py-2 font-semibold text-rose-900" role="alert">{error}</p>}
        <button type="submit" className={`${btnPrimary} w-full py-3 text-lg`} disabled={request.isPending || verify.isPending || login.isPending}>
          {mode === "login" ? "Log in" : sentCode ? "Verify both codes and create my account" : "Send verification codes"}
        </button>
        <p className="flex items-center justify-center gap-2 text-center text-sm text-[var(--dim)]"><Lock size={15} /> Your originals are never uploaded. Only fingerprints are stored.</p>
      </form>
    </main>
  );
}

// Add and verify an email address on an account created before
// email became compulsory at signup (2026-12-10). The woman is NOT
// locked out: she logs in with phone + PIN as before, and this card
// asks her to add her email. The email is stored only after the
// email OTP matches. New signups never see this card — they verified
// their email at signup.
function EmailPrompt({ data, refresh }: { data: State; refresh?: () => void }) {
  const [email, setEmail] = useState(data.profile.email ?? "");
  const [code, setCode] = useState(""); const [sentCode, setSentCode] = useState(""); const [emailSent, setEmailSent] = useState(false);
  const [error, setError] = useState(""); const [done, setDone] = useState(false);
  const fail = (e: unknown) => setError(e instanceof Error ? e.message : String(e));
  const request = useMutation({
    mutationFn: () => api.requestEmailOtp({ sessionToken: sessionToken(), email }),
    onSuccess: (r) => { setSentCode(r.emailCode); setEmailSent(r.emailSent ?? false); setError(""); },
    onError: fail,
  });
  const verify = useMutation({
    mutationFn: () => api.verifyEmailOtp({ sessionToken: sessionToken(), email, code }),
    onSuccess: () => { setDone(true); setError(""); refresh?.(); },
    onError: fail,
  });
  if (data.profile.email && data.profile.emailVerified) return null;
  if (done) return <p className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">Email verified — {data.profile.email || email}. We will use it for account recovery and important notices.</p>;
  return (
    <div className={`${cardCls} space-y-3`}>
      <h2 className="text-lg font-bold">Add your email address</h2>
      <p className="text-sm leading-relaxed text-[var(--dim)]">Email is now required on every account, together with your phone number. Add yours and verify it with the code we send — your phone login still works, and nothing else changes.</p>
      {!sentCode ? (<>
        <div><label className={labelCls} htmlFor="add-email">Email address</label><input id="add-email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" type="email" placeholder="you@example.com" /></div>
        <button type="button" className={btnPrimary} disabled={request.isPending || !email.trim()} onClick={() => { setError(""); request.mutate(); }}>{request.isPending ? "Sending…" : "Send email verification code"}</button>
      </>) : (<>
        {emailSent ? (
          <p className="rounded-2xl bg-[var(--surface2)] px-4 py-3 text-sm font-semibold">We sent a verification code by email to {email}. Enter it below. It expires in 10 minutes.</p>
        ) : (
          <p className="rounded-2xl bg-[var(--surface2)] px-4 py-3 text-sm font-semibold">Demo email OTP — email not connected yet. No email was sent. Your code is <strong className="text-lg tracking-[0.3em]">{sentCode}</strong></p>
        )}
        <div><label className={labelCls} htmlFor="add-email-code">Email verification code (OTP)</label><input id="add-email-code" className={inputCls} value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" /></div>
        <button type="button" className={btnPrimary} disabled={verify.isPending || !code.trim()} onClick={() => { setError(""); verify.mutate(); }}>{verify.isPending ? "Verifying…" : "Verify my email"}</button>
      </>)}
      {error && <p className="rounded-xl bg-rose-100 px-3 py-2 font-semibold text-rose-900" role="alert">{error}</p>}
    </div>
  );
}

function Dashboard({ data, go, refresh, onEmergency }: { data: State; go: (v: View) => void; refresh?: () => void; onEmergency: () => void }) {
  const checklist = [
    { done: (data.profile.verificationStatus ?? "not_verified") === "verified", label: "Get verified — 1 clear face photo + 1 short face video", view: "vault" as View },
    { done: data.hashes.some((h) => h.status === "active"), label: "Your verified face fingerprint is registered", view: "vault" as View },
    { done: Boolean(data.profile.handle || data.profile.keywords), label: "Set your name, handle and monitoring keywords", view: "alerts" as View },
    { done: data.cases.length > 0, label: "Know how to report a leak in one minute", view: "report" as View },
    { done: data.profile.plan !== "free", label: "Turn on monitoring with Shield AI, Armour AI, Shield Human or Armour Human", view: "pricing" as View },
  ];
  const vStatus = data.profile.verificationStatus ?? "not_verified";
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-bold">{`Namaste, ${data.profile.name.split(" ")[0]}. You are protected here.`}</h1>
        <p className="mt-1 text-[var(--dim)]">{data.profile.accountType === "admin" ? "Admin workspace — every case and ticket saved in this browser." : `${planLabel(data.profile.plan)} plan · monitoring ${data.profile.platforms.split(",").join(", ")}`}</p>
        <p className="mt-1 text-sm text-[var(--dim)]">{data.profile.email ? `Email: ${data.profile.email}${data.profile.emailVerified ? " · verified" : " · not verified yet"}` : "No email on this account yet — add one below."}</p>
        {data.profile.trustedContactName && <p className="mt-1 text-sm text-[var(--dim)]">{`Trusted contact: ${data.profile.trustedContactName}${data.profile.trustedContactPhone ? ` · ${data.profile.trustedContactPhone}` : ""}${data.profile.trustedContactEmail ? ` · ${data.profile.trustedContactEmail}` : ""}`}</p>}
        <EmailPrompt data={data} refresh={refresh} />
        {data.alerts.some((a) => a.status === "pending" && a.isReupload) && (
          <p className="mt-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-900" role="alert">A link you already reported is back. Check Alerts.</p>
        )}
        {vStatus === "verified" ? (
          <p className="mt-3 flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900"><BadgeCheck size={18} /> Verified — your face is protected. You can run scans and open takedown cases.</p>
        ) : (
          <button type="button" onClick={() => go("vault")} className="mt-3 block w-full rounded-2xl border border-[var(--gold)] bg-[var(--surface2)] px-4 py-3 text-left text-sm font-bold leading-relaxed">Get verified to start protection — 1 clear face photo + 1 short face video, plus your profile or ID proof. Only Verified women can scan and open cases. Tap here to verify →</button>
        )}
        <p className="mt-3 rounded-2xl border border-[var(--gold)] bg-[var(--surface2)] px-4 py-3 text-sm font-semibold leading-relaxed">Your account, cases and hashes are stored only in this browser for now. They are not shared with the HerHonour team yet, and they will be lost if this browser's data is cleared. A shared account is coming — see Pricing for what is live today.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { n: data.stats.openCases, label: "Open takedown cases", view: "cases" as View },
          { n: data.stats.removed, label: "Links removed", view: "cases" as View },
          { n: data.stats.pendingAlerts, label: "Alerts waiting for you", view: "alerts" as View },
          { n: data.stats.hashes, label: "Hash fingerprints active", view: "vault" as View },
        ].map((s) => (
          <button key={s.label} type="button" onClick={() => go(s.view)} className={`${cardCls} text-left`}>
            <span className="block text-4xl font-extrabold">{s.n}</span><span className="mt-1 block text-sm font-semibold text-[var(--dim)]">{s.label}</span>
          </button>
        ))}
      </div>
      <ProtectionScoreCard data={data} />
      <ScanSchedule plan={data.profile.plan} profile={data.profile} />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className={cardCls}>
          <h2 className="font-display text-3xl font-bold">Your protection checklist</h2>
          <div className="mt-4 space-y-3">
            {checklist.map((c) => (
              <button key={c.label} type="button" onClick={() => go(c.view)} className="flex w-full items-center gap-3 rounded-2xl border border-[var(--border)] px-4 py-3 text-left font-semibold">
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${c.done ? "bg-emerald-100 text-emerald-900" : "bg-[var(--surface2)]"}`}>{c.done ? <Check size={17} /> : <Clock3 size={17} />}</span>
                <span className="min-w-0 flex-1 break-words">{c.label}</span><ChevronRight size={18} className="shrink-0 text-[var(--dim)]" />
              </button>
            ))}
          </div>
        </section>
        <section className={cardCls}>
          <h2 className="font-display text-3xl font-bold">Latest cases</h2>
          {data.cases.length === 0
            ? <div className="mt-4"><p className="leading-relaxed text-[var(--dim)]">No cases yet — and we pray it stays that way. If a link ever appears, report it and we will track Case opened, Submitted, In Review and Removed with proof.</p><button type="button" className={`${btnPrimary} mt-4`} onClick={() => go("report")}><Siren size={18} /> Report a leak</button></div>
            : <div className="mt-4 space-y-3">{[...data.cases].sort((a, b) => Number(b.emergency) - Number(a.emergency)).slice(0, 4).map((c) => (
              <button key={c.id} type="button" onClick={() => go("cases")} className="flex w-full items-center gap-3 rounded-2xl border border-[var(--border)] px-4 py-3 text-left">
                <span className="min-w-0 flex-1"><span className="block truncate font-bold">{`Case #${c.id} · ${c.platform}`}</span><span className="block break-all text-sm text-[var(--dim)]">{c.url}</span></span>
                <Chip>{statusLabel(c.status)}</Chip>
              </button>))}</div>}
        </section>
      </div>
      <section className="rounded-3xl bg-[var(--accent)] p-6 text-[var(--on-accent)]">
        <h2 className="font-display text-3xl font-bold">{"A link is spreading right now?"}</h2>
        <p className="mt-1 opacity-90">{"Open an emergency takedown case (₹1,999 per link). Evidence is preserved first, then the removal drafts are ready in your case."}</p>
        <button type="button" className="mt-4 rounded-full bg-[var(--surface)] px-6 py-3 font-bold text-[var(--accent)]" onClick={onEmergency}>{"Emergency: 1 tap"}</button>
      </section>
    </div>
  );
}

function ReportForm({ data, done, emergencyPreset }: { data: State; done: (id: number, reuploadOfCaseId?: number | null) => void; emergencyPreset?: boolean }) {
  const [url, setUrl] = useState(""); const [platform, setPlatform] = useState("Instagram");
  const [contentType, setContentType] = useState<"deepfake" | "leaked" | "morphed" | "impersonation" | "other">("deepfake");
  const [description, setDescription] = useState(""); const [uploaderName, setUploaderName] = useState("");
  const [uploaderProfileUrl, setUploaderProfileUrl] = useState(""); const [emergency, setEmergency] = useState(emergencyPreset ?? false);
  const [artistId, setArtistId] = useState<string>(""); const [error, setError] = useState("");
  const [shotName, setShotName] = useState(""); const [shotHash, setShotHash] = useState("");
  const mut = useMutation({
    mutationFn: () => api.reportLeak({
      sessionToken: sessionToken(), artistId: artistId ? Number(artistId) : null, url, platform, contentType,
      description, uploaderName, uploaderProfileUrl, emergency,
      capturedAt: new Date().toLocaleString("en-IN"), screenshotName: shotName, screenshotHash: shotHash,
    }),
    onSuccess: (r) => done(r.caseId, r.reuploadOfCaseId ?? null),
    onError: (e) => setError(e instanceof Error ? e.message : String(e)),
  });
  const submit = (e: FormEvent) => { e.preventDefault(); if (!url.trim()) { setError("Please paste the link where the content appears."); return; } setError(""); mut.mutate(); };
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div><h1 className="font-display text-4xl font-bold">{"Report a leak"}</h1><p className="mt-1 leading-relaxed text-[var(--dim)]">{"Paste the link. We preserve the evidence record first — URL, date and time — then open your takedown case with ready-to-send IT Act, DMCA, Google and cybercrime drafts."}</p>
      {data.profile.verificationStatus !== "verified" && <p className="mt-3 rounded-2xl border border-[var(--gold)] bg-[var(--surface2)] px-4 py-3 text-sm font-bold leading-relaxed">{"Only Verified women can open a takedown case — get verified first from Your Verified Face, so no one can report in another woman's name."}</p>}</div>
      <form onSubmit={submit} className={`${cardCls} space-y-4`}>
        <div><label className={labelCls} htmlFor="rep-url">{"Link where the content appears"}</label><input id="rep-url" {...FIELDS.reportLeak.url} className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" inputMode="url" /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={labelCls} htmlFor="rep-platform">{"Platform"}</label><select id="rep-platform" className={inputCls} value={platform} onChange={(e) => setPlatform(e.target.value)}>{PLATFORMS.map((p) => <option key={p}>{p}</option>)}</select></div>
          <div><label className={labelCls} htmlFor="rep-type">{"What is this content?"}</label>
            <select id="rep-type" className={inputCls} value={contentType} onChange={(e) => setContentType(e.target.value as typeof contentType)}>
              <option value="deepfake">{"Deepfake video / image"}</option><option value="leaked">{"Real leaked video / image"}</option>
              <option value="morphed">{"Morphed / edited image"}</option><option value="impersonation">{"Fake account impersonating me"}</option><option value="other">{"Other misuse"}</option>
            </select></div>
        </div>
        {data.artists.length > 0 && <div><label className={labelCls} htmlFor="rep-artist">{"For which artist?"}</label>
          <select id="rep-artist" className={inputCls} value={artistId} onChange={(e) => setArtistId(e.target.value)}>
            <option value="">{"Myself / agency"}</option>{data.artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select></div>}
        <div><label className={labelCls} htmlFor="rep-desc">{"What happened? (optional)"}</label><textarea id="rep-desc" {...FIELDS.reportLeak.description} className={inputCls} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={"When you saw it, who sent it to you, anything that helps…"} /></div>
        <div className="rounded-2xl bg-[var(--surface2)] p-4">
          <h2 className="font-bold">{"Uploader — public details"}</h2>
          <p className="mt-1 text-sm text-[var(--dim)]">{"Recorded in your case immediately. Private IP, phone and email come only through a police legal request, which we prepare and track."}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div><label className={labelCls} htmlFor="rep-up">{"Uploader username"}</label><input id="rep-up" {...FIELDS.reportLeak.uploaderName} className={inputCls} value={uploaderName} onChange={(e) => setUploaderName(e.target.value)} placeholder="@username" /></div>
            <div><label className={labelCls} htmlFor="rep-upurl">{"Uploader profile link"}</label><input id="rep-upurl" {...FIELDS.reportLeak.uploaderProfileUrl} className={inputCls} value={uploaderProfileUrl} onChange={(e) => setUploaderProfileUrl(e.target.value)} placeholder="https://…" /></div>
          </div>
        </div>
        <div>
          <label className={labelCls} htmlFor="rep-shot">{"Screenshot evidence (optional, stays on your device)"}</label>
          <input id="rep-shot" type="file" accept="image/*" className={inputCls} onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setShotName(f.name); setShotHash(await fileHash(f)); } }} />
          {shotName && <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold"><BadgeCheck size={16} /> {`${shotName} fingerprinted. Only its hash is stored.`}</p>}
        </div>
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[var(--border)] p-4">
          <input type="checkbox" className="mt-1 h-5 w-5" checked={emergency} onChange={(e) => setEmergency(e.target.checked)} />
          <span><span className="font-bold">{"Emergency takedown — ₹1,999 for this link"}</span><span className="block text-sm text-[var(--dim)]">{"Front of the queue, highest priority. Recorded in your billing. There is no online payment yet — the team confirms payment manually and will contact you."}</span></span>
        </label>
        {emergency && (
          <p className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-bold leading-relaxed text-rose-900" role="status">{"Emergency priority: evidence is preserved first, your case goes to the front of the queue for the HerHonour team, and the drafts are ready to send. The team files it and you also submit via the real link. The app does not file it to the platform by itself."}</p>
        )}
        {error && <p className="rounded-xl bg-rose-100 px-3 py-2 font-semibold text-rose-900" role="alert">{error}</p>}
        <button type="submit" className={`${btnPrimary} w-full py-3 text-lg`} disabled={mut.isPending || data.profile.verificationStatus !== "verified"}><Siren size={20} /> {mut.isPending ? "Preserving evidence…" : "Preserve evidence and open case"}</button>
      </form>
    </div>
  );
}

function Vault({ data, refresh, say }: { data: State; refresh: () => void; say: (m: string) => void }) {
  const [label, setLabel] = useState(""); const [file, setFile] = useState<File | null>(null);
  const [hash, setHash] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [sameFace, setSameFace] = useState(false);
  // One verified face only: 1 photo + 1 video. A second, different face
  // must not be registered silently — warn and ask the admin to check.
  const activeHashes = data.hashes.filter((h) => h.status === "active");
  const hasPhoto = activeHashes.some((h) => h.fileType.startsWith("image/") || h.label === "Verified face photo");
  const hasVideo = activeHashes.some((h) => h.fileType.startsWith("video/") || h.label === "Verified face video");
  const secondFace = (file?.type.startsWith("image/") && hasPhoto) || (file?.type.startsWith("video/") && hasVideo);
  const register = useMutation({
    mutationFn: () => api.registerHash({ sessionToken: sessionToken(), label: label || (file?.name ?? "Original"), fileName: file?.name ?? "manual-hash", fileType: file?.type ?? "", fileSize: file?.size ?? 0, sha256: hash }),
    onSuccess: (r) => { refresh(); say(r.duplicate ? "This fingerprint is already in your registry." : "Fingerprint registered. Re-uploads of this original can now be recognised."); setFile(null); setHash(""); setLabel(""); },
    onError: (e) => setError(e instanceof Error ? e.message : String(e)),
  });
  const toggle = useMutation({
    mutationFn: (v: { hashId: number; status: "active" | "revoked" }) => api.setHashStatus({ sessionToken: sessionToken(), ...v }),
    onSuccess: refresh, onError: (e) => say(e instanceof Error ? e.message : String(e)),
  });
  const pick = async (f: File | null) => { setFile(f); setHash(""); if (f) { setBusy(true); setHash(await fileHash(f)); setBusy(false); if (!label) setLabel(f.name.replace(/\.[^.]+$/, "")); } };
  return (
    <div className="space-y-5">
      <div><h1 className="font-display text-4xl font-bold">Your verified face</h1><p className="mt-1 max-w-3xl leading-relaxed text-[var(--dim)]">One verified face is enough. Register 1 clear face photo and 1 short face video — the fingerprint is created on your device, the originals are never uploaded and never shown. That one face is your verified face on this account, so only you can scan and report in your name. The scan searches the public web for your name, handle and keywords, never by your face fingerprint. We protect your dignity, not a pile of photos.</p></div>
      <VerificationForm data={data} refresh={refresh} say={say} />
      <FaceMatchNote />
      <section className={cardCls}>
        <h2 className="flex items-center gap-2 text-xl font-bold"><Fingerprint /> Register a fingerprint — 1 photo + 1 video</h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">Your verified face is 1 photo and 1 video. {hasPhoto && hasVideo ? "You already have both — replace one only if it is the same face and the earlier one was unclear." : hasPhoto ? "You already have your face photo — now add your face video." : hasVideo ? "You already have your face video — now add your face photo." : "Add your clear face photo first, then your short face video."}</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div><label className={labelCls} htmlFor="vault-file">Choose your original photo or video</label><input id="vault-file" type="file" accept="image/*,video/*" className={inputCls} onChange={(e) => pick(e.target.files?.[0] ?? null)} /></div>
          <div><label className={labelCls} htmlFor="vault-label">Name for this original</label><input id="vault-label" {...FIELDS.registerHash.label} className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Film still, profile photo" /></div>
        </div>
        {busy && <p className="mt-3 font-semibold">Creating fingerprint on your device…</p>}
        {hash && <div className="mt-4 rounded-2xl bg-[var(--surface2)] p-4"><p className="text-sm font-bold">SHA-256 fingerprint</p><p className="mt-1 break-all font-mono text-sm">{hash}</p><p className="mt-1 break-all text-sm text-[var(--dim)]">{file ? `${file.name} · ${fmtFileSize(file.size)} · original stays on your device` : "original stays on your device"}</p></div>}
        {secondFace && (
          <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4">
            <p className="font-bold text-amber-900">You already have a {file?.type.startsWith("image/") ? "face photo" : "face video"} registered.</p>
            <p className="mt-1 text-sm leading-relaxed text-amber-900">One verified face is enough. Registering a different face here would let someone protect a face that is not theirs — it will not be verified. Only continue if this is the SAME face and your earlier file was unclear.</p>
            <label className="mt-3 flex cursor-pointer items-start gap-2 font-semibold text-amber-900">
              <input type="checkbox" className="mt-1 h-5 w-5" checked={sameFace} onChange={(e) => setSameFace(e.target.checked)} />
              <span>This is the same face — my earlier file was unclear</span>
            </label>
          </div>
        )}
        {error && <p className="mt-3 rounded-xl bg-rose-100 px-3 py-2 font-semibold text-rose-900" role="alert">{error}</p>}
        <button type="button" className={`${btnPrimary} mt-4`} disabled={!hash || (secondFace && !sameFace) || register.isPending} onClick={() => register.mutate()}><ShieldCheck size={18} /> Register fingerprint</button>
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-3xl font-bold">Your registry ({data.hashes.length})</h2>
        {data.hashes.length === 0 && <p className={`${cardCls} text-[var(--dim)]`}>Nothing registered yet. Add your one clear face photo and your one short face video — that is all we need to verify you and start your protection.</p>}
        {data.hashes.map((h) => (
          <article key={h.id} className={cardCls}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0"><h3 className="text-lg font-bold break-words">{h.label}</h3><p className="text-sm text-[var(--dim)] break-words">{`${h.fileName} · ${fmtFileSize(h.fileSize)} · ${fmtDate(h.createdAt)}`}</p></div>
              <Chip>{statusLabel(h.status)}</Chip>
            </div>
            <p className="mt-3 break-all rounded-xl bg-[var(--surface2)] px-3 py-2 font-mono text-xs">{h.sha256}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btnGhost} onClick={async () => { await navigator.clipboard.writeText(h.sha256); say("Fingerprint copied."); }}><Copy size={16} /> Copy hash</button>
              <button type="button" className={btnGhost} onClick={() => toggle.mutate({ hashId: h.id, status: h.status === "active" ? "revoked" : "active" })}>{h.status === "active" ? "Revoke" : "Reactivate"}</button>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}

function Alerts({ data, refresh, say, go }: { data: State; refresh: () => void; say: (m: string) => void; go: (v: View) => void }) {
  const [publicName, setPublicName] = useState(data.profile.publicName);
  const [handle, setHandle] = useState(data.profile.handle);
  const [country, setCountry] = useState(data.profile.country);
  const [keywords, setKeywords] = useState(data.profile.keywords);
  const [platforms, setPlatforms] = useState<string[]>(data.profile.platforms.split(",").filter(Boolean));
  const [scanMsg, setScanMsg] = useState("");
  const [scanSources, setScanSources] = useState<{ reached: string[]; failed: string[] } | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const save = useMutation({
    mutationFn: () => api.updateProfile({ sessionToken: sessionToken(), publicName, handle, country, keywords, platforms: platforms.join(",") }),
    onSuccess: () => { refresh(); say("Monitoring settings saved."); },
    onError: (e) => say(e instanceof Error ? e.message : String(e)),
  });
  const scan = useMutation({
    mutationFn: () => api.runMonitoringScan({ sessionToken: sessionToken() }),
    onSuccess: (r) => { refresh(); setScanSources({ reached: r.sourcesReached ?? [], failed: r.sourcesFailed ?? [] }); setScanMsg(`Scan complete. ${r.found ? `${r.found} new public mention${r.found === 1 ? "" : "s"} found for your review below.` : "No new public mentions found this time."}${r.reuploads ? ` ${r.reuploads} of these ${r.reuploads === 1 ? "is" : "are"} a re-upload of a link you already reported.` : ""}${r.weakFiltered ? ` ${r.weakFiltered} weak match${r.weakFiltered === 1 ? " was" : "es were"} hidden because they did not clearly mention you.` : ""}`); },
    onError: (e) => { setScanSources(null); setScanMsg(e instanceof Error ? e.message : String(e)); },
  });
  const respond = useMutation({
    mutationFn: (v: { alertId: number; decision: "confirmed" | "dismissed" }) => api.respondAlert({ sessionToken: sessionToken(), ...v }),
    onSuccess: (r) => { refresh(); if (r.caseId) { say(`Confirmed. Takedown case #${r.caseId} opened.`); go("cases"); } else say("Dismissed. We will not show that one again."); },
    onError: (e) => say(e instanceof Error ? e.message : String(e)),
  });
  const pending = data.alerts.filter((a) => a.status === "pending");
  const past = data.alerts.filter((a) => a.status !== "pending");
  return (
    <div className="space-y-5">
      <div><h1 className="font-display text-4xl font-bold">Monitoring alerts</h1><p className="mt-1 max-w-3xl leading-relaxed text-[var(--dim)]">We scan the public web for your name, handle and keywords: Bing and Google News, Reddit public search, public pages on Instagram, X, YouTube, Facebook and Telegram public channels, and the public search indexes of adult sites. The scan searches by your name, handle and keywords, never by your face fingerprint. You decide on every alert: <strong>Yes, this is me</strong> opens a takedown case; <strong>No</strong> dismisses it.</p>
      <p className="mt-3 max-w-3xl rounded-2xl border border-[var(--gold)] bg-[var(--surface2)] px-4 py-3 text-sm font-semibold leading-relaxed">{FREE_SCAN_RULE}</p>
      <div className="mt-3 max-w-3xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm leading-relaxed">
        <p className="font-bold">What this scan can and cannot do</p>
        <p className="mt-1 text-[var(--dim)]">It searches the public web only. It cannot search private WhatsApp groups, private Telegram groups, private accounts, or sites that block automated checks. After each scan we list exactly which sources were searched and which could not be reached. Face matching against the public web needs a real image-search API key, which is not connected yet.</p>
      </div></div>
      <section className={cardCls}>
        <h2 className="text-xl font-bold">Who should we watch for?</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div><label className={labelCls} htmlFor="al-name">Public name</label><input id="al-name" {...FIELDS.updateProfile.publicName} className={inputCls} value={publicName} onChange={(e) => setPublicName(e.target.value)} /></div>
          <div><label className={labelCls} htmlFor="al-handle">Social handle</label><input id="al-handle" {...FIELDS.updateProfile.handle} className={inputCls} value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="@yourhandle" /></div>
          <div><label className={labelCls} htmlFor="al-country">Country</label><input id="al-country" {...FIELDS.updateProfile.country} className={inputCls} value={country} onChange={(e) => setCountry(e.target.value)} /></div>
          <div><label className={labelCls} htmlFor="al-keywords">Extra keywords (comma separated)</label><input id="al-keywords" {...FIELDS.updateProfile.keywords} className={inputCls} value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="film name, stage name…" /></div>
        </div>
        <fieldset className="mt-4"><legend className={labelCls}>Platforms to watch</legend>
          <div className="flex flex-wrap gap-2">{MONITOR_PLATFORMS.map((p) => {
            const on = platforms.includes(p);
            return <button key={p} type="button" aria-pressed={on} onClick={() => setPlatforms(on ? platforms.filter((x) => x !== p) : [...platforms, p])} className={`rounded-full border px-3.5 py-2 text-sm font-bold ${on ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>{p}</button>;
          })}</div>
          <p className="mt-2 text-sm text-[var(--dim)]">Adult sites are checked through their public search indexes, not through this list.</p>
        </fieldset>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" className={btnGhost} disabled={save.isPending} onClick={() => save.mutate()}>Save settings</button>
          <button type="button" className={btnPrimary} disabled={scan.isPending || data.profile.verificationStatus !== "verified"} onClick={() => scan.mutate()}><Search size={18} /> {scan.isPending ? "Scanning the public web…" : "Run monitoring scan now"}</button>
        </div>
        {data.profile.verificationStatus !== "verified" && <p className="mt-3 rounded-xl bg-[var(--surface2)] px-3 py-2 text-sm font-semibold">Only Verified women can run a monitoring scan — get verified first from Your Verified Face.</p>}
        {scanMsg && <p className="mt-3 rounded-xl bg-[var(--surface2)] px-3 py-2 font-semibold" role="status">{scanMsg}</p>}
        {scanSources && (
          <div className="mt-3 rounded-xl bg-[var(--surface2)] px-3 py-2 text-sm leading-relaxed" role="status">
            <p><strong>Searched:</strong> {scanSources.reached.length ? scanSources.reached.join(", ") : "No source could be reached."}</p>
            {scanSources.failed.length > 0 && <p className="mt-1"><strong>Could not be reached:</strong> {scanSources.failed.join(", ")}. These were not searched, and the scan does not pretend they were.</p>}
          </div>
        )}
      </section>
      <ScanSchedule plan={data.profile.plan} profile={data.profile} />
      <FaceMatchNote />
      <section className="space-y-3">
        <h2 className="font-display text-3xl font-bold">Waiting for your decision ({pending.length})</h2>
        {pending.length === 0 && <p className={`${cardCls} text-[var(--dim)]`}>No alerts waiting. Run a scan, and any new public mention of you will appear here for your Yes / No decision.</p>}
        {pending.map((a) => (
          <article key={a.id} className={cardCls}>
            <div className="flex flex-wrap items-center gap-2"><Chip tone="bg-amber-100 text-amber-900">Possible match</Chip>{a.isReupload && <Chip tone="bg-rose-100 text-rose-900">Re-upload</Chip>}<span className="text-sm text-[var(--dim)]">{`${a.source} · ${fmtDate(a.createdAt)}`}</span></div>
            {a.isReupload && <p className="mt-2 text-sm font-bold text-rose-900">{a.reuploadOfCaseId != null ? `This link was already in case #${a.reuploadOfCaseId}. It is back.` : "This link was already reported before. It is back."}</p>}
            <h3 className="mt-2 text-lg font-bold break-words">{a.title}</h3>
            {a.snippet && <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-[var(--dim)]">{a.snippet}</p>}
            <a href={a.url} target="_blank" rel="noreferrer" className="mt-2 block break-all font-semibold text-[var(--accent2)] underline">{a.url}</a>
            {confirmId === a.id ? (
              <div className="mt-4 rounded-2xl border border-[var(--gold)] bg-[var(--surface2)] p-4">
                <p className="font-bold">Please check before you confirm</p>
                <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">Only confirm if this page really shows you, your photo or your video. A wrong confirmation opens a takedown case against a page that may have nothing to do with you. Open the link above and check it first.</p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <button type="button" className={btnPrimary} disabled={respond.isPending} onClick={() => { setConfirmId(null); respond.mutate({ alertId: a.id, decision: "confirmed" }); }}><Check size={18} /> Yes, this is really me — open a case</button>
                  <button type="button" className={btnGhost} onClick={() => setConfirmId(null)}>Cancel</button>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" className={btnPrimary} disabled={respond.isPending} onClick={() => setConfirmId(a.id)}><Check size={18} /> Yes, this is me</button>
                <button type="button" className={btnGhost} disabled={respond.isPending} onClick={() => respond.mutate({ alertId: a.id, decision: "dismissed" })}><X size={18} /> No, not me</button>
              </div>
            )}
          </article>
        ))}
      </section>
      {past.length > 0 && <section className="space-y-3"><h2 className="font-display text-3xl font-bold">Past alerts</h2>
        {past.map((a) => <article key={a.id} className={`${cardCls} py-4`}><div className="flex flex-wrap items-center justify-between gap-2"><span className="min-w-0 flex-1 truncate font-bold">{a.title}</span><span className="flex items-center gap-2">{a.isReupload && <Chip tone="bg-rose-100 text-rose-900">Re-upload</Chip>}<Chip>{statusLabel(a.status)}</Chip></span></div><p className="mt-1 truncate text-sm text-[var(--dim)]">{a.url}</p>{a.isReupload && <p className="mt-1 text-sm font-bold text-rose-900">{a.reuploadOfCaseId != null ? `This link was already in case #${a.reuploadOfCaseId}. It is back.` : "This link was already reported before. It is back."}</p>}</article>)}
      </section>}
    </div>
  );
}

function Cases({ data, refresh, say, go }: { data: State; refresh: () => void; say: (m: string) => void; go: (v: View) => void }) {
  const [filter, setFilter] = useState("all");
  const [openId, setOpenId] = useState<number | null>(null);
  const shown = useMemo(() => data.cases.filter((c) => filter === "all" || c.status === filter), [data.cases, filter]);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-4xl font-bold">Takedown tracking</h1><p className="mt-1 text-[var(--dim)]">Every case moves Case opened → Submitted → In Review → Removed, with proof and preserved evidence. A case is only Submitted once you have actually sent the draft to the platform and recorded proof of that.</p></div>
        <button type="button" className={btnPrimary} onClick={() => go("report")}><Siren size={18} /> Report a leak</button>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter cases">
        {[["all", "All"], ["opened", "Case opened"], ["submitted", "Submitted"], ["in_review", "In Review"], ["removed", "Removed"], ["rejected", "Rejected"]].map(([id, label]) => (
          <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id ?? "all")} className={`rounded-full border px-4 py-2 font-bold ${filter === id ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>{label}</button>
        ))}
      </div>
      {shown.length === 0 && <p className={`${cardCls} text-[var(--dim)]`}>No cases here yet. When you report a link or confirm an alert, it will be tracked here until removal.</p>}
      {shown.map((c) => (
        <CaseCard key={c.id} c={c} data={data} open={openId === c.id} toggle={() => setOpenId(openId === c.id ? null : c.id)} refresh={refresh} say={say} />
      ))}
    </div>
  );
}

function CaseCard({ c, data, open, toggle, refresh, say }: { c: CaseRow; data: State; open: boolean; toggle: () => void; refresh: () => void; say: (m: string) => void }) {
  const [status, setStatus] = useState(c.status);
  const [proofNote, setProofNote] = useState(c.proofNote);
  const [legalStatus, setLegalStatus] = useState(c.legalStatus);
  const [note, setNote] = useState("");
  const [draftKind, setDraftKind] = useState("it");
  const [copiedKind, setCopiedKind] = useState<string | null>(null);
  // Download feedback lives here, next to the buttons: the top-of-page
  // notice from say() is off-screen when a case card is open further
  // down, so a tap that did download a file looked like it did
  // nothing. These states show "Downloaded" on the button itself and
  // a short message under it, naming the file to look for.
  const [downloadedDraft, setDownloadedDraft] = useState<string | null>(null);
  const [downloadedEvidence, setDownloadedEvidence] = useState(false);
  const [downloadedPack, setDownloadedPack] = useState(false);
  const [copiedLegal, setCopiedLegal] = useState(false);
  const [downloadedLegal, setDownloadedLegal] = useState(false);
  const [updateError, setUpdateError] = useState("");
  const [evUrl, setEvUrl] = useState(""); const [evNotes, setEvNotes] = useState("");
  const ev = data.evidence.filter((e) => e.caseId === c.id);
  const events = data.events.filter((e) => e.caseId === c.id);
  const artist = data.artists.find((a) => a.id === c.artistId);
  const update = useMutation({
    mutationFn: () => api.updateCase({ sessionToken: sessionToken(), caseId: c.id, status: status as "opened" | "submitted" | "in_review" | "removed" | "rejected", proofNote, legalStatus: legalStatus as "none" | "requested" | "filed" | "received", note }),
    onSuccess: () => { refresh(); setNote(""); say(`Case #${c.id} updated: ${statusLabel(status)}.`); },
    onError: (e) => say(e instanceof Error ? e.message : String(e)),
  });
  const markEscalation = useMutation({
    mutationFn: () => api.markEscalationSent({ sessionToken: sessionToken(), caseId: c.id }),
    onSuccess: () => { refresh(); say(`Escalation for case #${c.id} marked as sent. Keep the sent copy safe.`); },
    onError: (e) => say(e instanceof Error ? e.message : String(e)),
  });
  const addEv = useMutation({
    mutationFn: () => api.addEvidence({ sessionToken: sessionToken(), caseId: c.id, url: evUrl, capturedAt: new Date().toLocaleString("en-IN"), screenshotName: "", screenshotHash: "", notes: evNotes }),
    onSuccess: () => { refresh(); setEvUrl(""); setEvNotes(""); say("Evidence preserved in the case."); },
    onError: (e) => say(e instanceof Error ? e.message : String(e)),
  });
  // The escalation draft comes from lib/future.ts. It says plainly
  // that the user or the team sends it: the app never auto-files it.
  const draft = draftKind === "escalation" ? escalationDraft(c, data.profile.name, data.profile.phone) : draftFor(draftKind, c, data.profile.name, data.profile.phone);
  const legalDraft = legalRequestDraft(c, data.profile.name, data.profile.phone, data.profile.email);
  const showDeadline = c.status !== "removed" && c.status !== "rejected";
  const deadline = deadlineForCase(c);
  const overdue = isOverdue(c);
  const hours = Math.max(0, Math.floor(hoursLeft(c)));
  const draftKinds: [string, string][] = [["it", "IT Act takedown"], ["dmca", "DMCA notice"], ["google", "Google de-indexing"], ["cyber", "Cybercrime complaint"]];
  if (overdue) draftKinds.push(["escalation", "Escalation after 24 hours"]);
  const mailto = draftMailto(draftKind, c, draft);
  const links = submissionLinks(draftKind, c.platform);
  const steps = ["opened", "submitted", "in_review", "removed"];
  const stepIdx = steps.indexOf(c.status);
  return (
    <article className={cardCls}>
      <button type="button" onClick={toggle} className="w-full text-left" aria-expanded={open}>
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-lg font-extrabold">Case #{c.id}</span><Chip>{statusLabel(c.status)}</Chip>
          {c.emergency && <Chip tone="bg-rose-100 text-rose-900">Emergency</Chip>}
          {showDeadline && (overdue ? <Chip tone="bg-rose-100 text-rose-900">OVERDUE</Chip> : <Chip tone="bg-amber-100 text-amber-900">{`${hours}h left`}</Chip>)}
          <span className="text-sm font-semibold text-[var(--dim)]">{`${c.platform} · ${contentTypeLabel(c.contentType)} · ${fmtDate(c.createdAt)}${artist ? ` · for ${artist.name}` : ""}${data.profile.accountType === "admin" ? ` · ${c.ownerName}` : ""}`}</span>
        </span>
        <span className="mt-1 block break-all text-sm text-[var(--dim)]">{c.url}</span>
      </button>
      <div className="mt-4 flex items-center gap-1" aria-label={`Progress: ${statusLabel(c.status)}`}>
        {steps.map((s, i) => (
          <span key={s} className="flex flex-1 items-center gap-1">
            <span className={`h-2.5 flex-1 rounded-full ${c.status === "rejected" ? "bg-rose-300" : i <= stepIdx ? "bg-[var(--accent2)]" : "bg-[var(--border)]"}`} />
            <span className="hidden text-xs font-bold sm:block">{statusLabel(s)}</span>
          </span>
        ))}
      </div>
      {open && (
        <div className="mt-5 space-y-6 border-t border-[var(--border)] pt-5">
          {showDeadline && (
            <div className={`rounded-2xl border px-4 py-3 ${overdue ? "border-rose-300 bg-rose-50" : "border-[var(--gold)] bg-[var(--surface2)]"}`}>
              {overdue ? (
                <p className="font-bold text-rose-900" role="alert">OVERDUE: 24 hours have passed without removal.</p>
              ) : (
                <p className="font-bold">Platform deadline: {fmtDate(deadline.toISOString())}. {hours} hours left under IT Rules Rule 3(2)(b), 24 hours.</p>
              )}
              {overdue && c.escalationAt ? <p className="mt-1 text-sm font-semibold text-rose-900">Escalation sent on {fmtDate(c.escalationAt)}.</p> : null}
              <p className="mt-1 text-sm text-[var(--dim)]">The 24 hour deadline runs from when you reported this case.</p>
            </div>
          )}
          {c.description && <p className="leading-relaxed">{c.description}</p>}
          <div className="grid gap-4 md:grid-cols-2">
            <section className="rounded-2xl bg-[var(--surface2)] p-4">
              <h3 className="font-bold">Uploader — public details</h3>
              <p className="mt-1 text-sm">{c.uploaderName || "Username not recorded yet"}</p>
              {c.uploaderProfileUrl && <a href={c.uploaderProfileUrl} target="_blank" rel="noreferrer" className="break-all text-sm font-semibold text-[var(--accent2)] underline">{c.uploaderProfileUrl}</a>}
              <p className="mt-2 text-sm text-[var(--dim)]">Private IP, phone and email: <strong>{statusLabel(c.legalStatus)}</strong>{`. These come only through a police legal request to ${c.platform}.`}</p>
            </section>
            <section className="rounded-2xl bg-[var(--surface2)] p-4">
              <h3 className="font-bold">Removal proof</h3>
              <p className="mt-1 text-sm leading-relaxed">{c.proofNote || "Proof will be recorded here when the platform confirms removal — confirmation message, date and dead-link check."}</p>
            </section>
          </div>
          <section>
            <h3 className="font-display text-2xl font-bold">Ready-to-send drafts</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {draftKinds.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={draftKind === id} onClick={() => setDraftKind(id ?? "it")} className={`rounded-full border px-3.5 py-2 text-sm font-bold ${draftKind === id ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-[var(--border)]"}`}>{label}</button>
              ))}
            </div>
            <label className="sr-only" htmlFor={`draft-${c.id}`}>Draft text</label>
            <textarea id={`draft-${c.id}`} className={`${inputCls} mt-3 font-mono text-sm`} rows={12} readOnly value={draft} />
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btnPrimary} onClick={async () => { await navigator.clipboard.writeText(draft); setCopiedKind(draftKind); say("Draft copied. Paste it into the platform grievance form or email."); window.setTimeout(() => setCopiedKind((k) => (k === draftKind ? null : k)), 3000); }}>{copiedKind === draftKind ? <><Check size={16} /> Copied</> : <><Copy size={16} /> Copy draft</>}</button>
              <button type="button" className={btnGhost} onClick={async () => { const ok = await downloadText(`herhonour-case-${c.id}-${draftKind}.txt`, draft); if (ok) { setDownloadedDraft(draftKind); window.setTimeout(() => setDownloadedDraft((k) => (k === draftKind ? null : k)), 5000); } say(ok ? "Draft downloaded — check your Downloads folder for the .txt file." : "Download did not start on this browser. Tap Copy draft instead, then paste it into a note or email."); }}>{downloadedDraft === draftKind ? <><Check size={16} /> Downloaded</> : <><Download size={16} /> Download draft as .txt</>}</button>
              {mailto && <a className={btnGhost} href={mailto}>Email this draft</a>}
              {draftKind === "escalation" && (
                <button type="button" className={btnPrimary} disabled={markEscalation.isPending || Boolean(c.escalationAt)} onClick={() => markEscalation.mutate()}>
                  {c.escalationAt ? "Escalation sent" : markEscalation.isPending ? "Marking sent…" : "Mark escalation sent"}
                </button>
              )}
              {draftKind === "cyber" && <span className="self-center text-sm font-semibold text-[var(--dim)]">File it at cybercrime.gov.in → Report Women/Child Related Crime</span>}
            </div>
            {downloadedDraft === draftKind && <p className="mt-2 rounded-xl bg-emerald-100 px-3 py-2 font-semibold text-emerald-900" role="status">Downloaded — check your Downloads folder for {`herhonour-case-${c.id}-${draftKind}.txt`}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {links.map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className={btnGhost}>{l.label} ↗</a>
              ))}
            </div>
            {draftKind === "escalation" && <p className="mt-2 text-sm font-semibold">You send this draft yourself, or the HerHonour team sends it. The app does not file it for you.</p>}
            <p className="mt-2 text-sm text-[var(--dim)]">HerHonour drafts the complaint and opens the real submission page for you. The platform itself decides on removal; this app does not file it for you.</p>
          </section>
          <section>
            <h3 className="font-display text-2xl font-bold">Uploader legal request pack</h3>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">The public uploader details are shown above. Private IP, phone and email come only through a police legal request. HerHonour never hands them out directly.</p>
            <label className="sr-only" htmlFor={`legal-draft-${c.id}`}>Legal request draft</label>
            <textarea id={`legal-draft-${c.id}`} className={`${inputCls} mt-3 font-mono text-sm`} rows={10} readOnly value={legalDraft} />
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btnPrimary} onClick={async () => { await navigator.clipboard.writeText(legalDraft); setCopiedLegal(true); say("Legal request draft copied."); window.setTimeout(() => setCopiedLegal(false), 3000); }}>{copiedLegal ? <><Check size={16} /> Copied</> : <><Copy size={16} /> Copy legal request</>}</button>
              <button type="button" className={btnGhost} onClick={async () => { const ok = await downloadText(`herhonour-legal-request-case-${c.id}.txt`, legalDraft); if (ok) { setDownloadedLegal(true); window.setTimeout(() => setDownloadedLegal(false), 5000); } say(ok ? "Legal request downloaded. Check your Downloads folder for the .txt file." : "Download did not start on this browser. Tap Copy legal request instead."); }}>{downloadedLegal ? <><Check size={16} /> Downloaded</> : <><Download size={16} /> Download as .txt</>}</button>
            </div>
            {downloadedLegal && <p className="mt-2 rounded-xl bg-emerald-100 px-3 py-2 font-semibold text-emerald-900" role="status">Downloaded. Check your Downloads folder for {`herhonour-legal-request-case-${c.id}.txt`}</p>}
          </section>
          <section>
            <h3 className="font-display text-2xl font-bold">Preserved evidence ({ev.length})</h3>
            <div className="mt-3">
              <button type="button" className={btnGhost} onClick={async () => { const ok = await downloadText(`herhonour-evidence-case-${c.id}.txt`, evidenceText(c, data)); if (ok) { setDownloadedEvidence(true); window.setTimeout(() => setDownloadedEvidence(false), 5000); } say(ok ? "Evidence file downloaded — check your Downloads folder for the .txt file." : "Download did not start on this browser. Tap Copy on the draft above, or take a screenshot of this case, and try again."); }}>{downloadedEvidence ? <><Check size={16} /> Downloaded</> : <><Download size={16} /> Download evidence file</>}</button>
              {downloadedEvidence && <p className="mt-2 rounded-xl bg-emerald-100 px-3 py-2 font-semibold text-emerald-900" role="status">Downloaded — check your Downloads folder for {`herhonour-evidence-case-${c.id}.txt`}</p>}
              <button type="button" className={btnGhost} onClick={async () => { const ok = await downloadText(`herhonour-evidence-pack-case-${c.id}.txt`, evidencePackText(c, data.profile, ev, events, data.hashes)); if (ok) { setDownloadedPack(true); window.setTimeout(() => setDownloadedPack(false), 5000); } say(ok ? "Evidence pack downloaded. Check your Downloads folder for the .txt file." : "Download did not start on this browser. Tap Copy on the draft above, or take a screenshot of this case, and try again."); }}>{downloadedPack ? <><Check size={16} /> Downloaded</> : <><Download size={16} /> Download evidence pack</>}</button>
              {downloadedPack && <p className="mt-2 rounded-xl bg-emerald-100 px-3 py-2 font-semibold text-emerald-900" role="status">Downloaded. Check your Downloads folder for {`herhonour-evidence-pack-case-${c.id}.txt`}</p>}
              <p className="mt-2 text-sm font-semibold">Preserved record, not a court order.</p>
              <p className="mt-2 text-sm text-[var(--dim)]">A timestamped record for this case: URL, platform, uploader public details, date and time reported, screenshot name and hash, all case events and verification status.</p>
            </div>
            <div className="mt-3 space-y-2">
              {ev.map((e) => (
                <div key={e.id} className="rounded-2xl border border-[var(--border)] px-4 py-3 text-sm">
                  <p className="break-all font-semibold">{e.url}</p>
                  <p className="mt-0.5 break-words text-[var(--dim)]">{`Captured: ${e.capturedAt || fmtDate(e.createdAt)}${e.screenshotName ? ` · Screenshot: ${e.screenshotName}` : ""}${e.notes ? ` · ${e.notes}` : ""}`}</p>
                  {e.screenshotHash && <p className="break-all font-mono text-xs text-[var(--dim)]">Screenshot hash: {e.screenshotHash}</p>}
                </div>
              ))}
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <div><label className={labelCls} htmlFor={`ev-url-${c.id}`}>Add evidence URL</label><input id={`ev-url-${c.id}`} {...FIELDS.addEvidence.url} className={inputCls} value={evUrl} onChange={(e) => setEvUrl(e.target.value)} placeholder="https://…" /></div>
              <div><label className={labelCls} htmlFor={`ev-notes-${c.id}`}>Note</label><input id={`ev-notes-${c.id}`} {...FIELDS.addEvidence.notes} className={inputCls} value={evNotes} onChange={(e) => setEvNotes(e.target.value)} placeholder="Re-upload seen today…" /></div>
              <button type="button" className={`${btnGhost} self-end`} disabled={!evUrl.trim() || addEv.isPending} onClick={() => addEv.mutate()}>Preserve</button>
            </div>
          </section>
          <section className="grid gap-5 md:grid-cols-2">
            <div>
              <h3 className="font-display text-2xl font-bold">Timeline</h3>
              <ol className="mt-3 space-y-3">
                {events.map((e) => (
                  <li key={e.id} className="flex gap-3"><span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--accent2)]" /><span><strong>{e.label}</strong> <span className="text-sm text-[var(--dim)]">{fmtDate(e.createdAt)}</span>{e.note && <span className="block text-sm text-[var(--dim)]">{e.note}</span>}</span></li>
                ))}
              </ol>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); if (status === "submitted" && !proofNote.trim()) { setUpdateError("Add proof you submitted it — the platform confirmation, reference number or link. A case is only Submitted once you have actually sent the draft to the platform."); return; } if (status === "removed" && !proofNote.trim()) { setUpdateError("Proof of removal is required to mark a case Removed. Add a link or a note showing the platform confirmed removal."); return; } setUpdateError(""); update.mutate(); }} className="space-y-3 rounded-2xl border border-[var(--border)] p-4">
              <h3 className="font-bold">Update this case</h3>
              <div><label className={labelCls} htmlFor={`st-${c.id}`}>Status</label>
                <select id={`st-${c.id}`} className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as "opened" | "submitted" | "in_review" | "removed" | "rejected")}>
                  <option value="opened">Case opened — draft ready</option><option value="submitted">Submitted to platform</option><option value="in_review">In Review</option><option value="removed">Removed</option><option value="rejected">Rejected by platform</option>
                </select></div>
              <div><label className={labelCls} htmlFor={`legal-${c.id}`}>Private uploader details (police legal request)</label>
                <select id={`legal-${c.id}`} className={inputCls} value={legalStatus} onChange={(e) => setLegalStatus(e.target.value as "none" | "requested" | "filed" | "received")}>
                  <option value="none">Not started</option><option value="requested">Requested</option><option value="filed">Filed with police</option><option value="received">Received from platform</option>
                </select></div>
              <div><label className={labelCls} htmlFor={`proof-${c.id}`}>{status === "removed" ? "Proof of removal - link or note, required" : status === "submitted" ? "Proof you submitted it - link, reference or note, required" : "Submission / removal proof"}</label><textarea id={`proof-${c.id}`} {...FIELDS.updateCase.proofNote} className={inputCls} rows={2} value={proofNote} onChange={(e) => setProofNote(e.target.value)} placeholder="Platform confirmed removal on…" /></div>
              <div><label className={labelCls} htmlFor={`note-${c.id}`}>Timeline note</label><input id={`note-${c.id}`} {...FIELDS.updateCase.note} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Grievance officer replied…" /></div>
              {updateError && <p className="rounded-xl bg-rose-100 px-3 py-2 font-semibold text-rose-900" role="alert">{updateError}</p>}
              <button type="submit" className={`${btnPrimary} w-full`} disabled={update.isPending}>Save case update</button>
            </form>
          </section>
        </div>
      )}
    </article>
  );
}

function Pricing({ data, refresh, say }: { data: State; refresh: () => void; say: (m: string) => void }) {
  const choose = useMutation({
    mutationFn: (plan: SignupPlan | "emergency") => api.choosePlan({ sessionToken: sessionToken(), plan }),
    onSuccess: (_r, plan) => { refresh(); say(plan === "free" ? "Suraksha Basic is active. Free, forever." : plan === "emergency" ? "Emergency takedown recorded. There is no online payment yet — the HerHonour team confirms payment manually and will contact you." : `${planLabel(plan)} selected. There is no online payment yet — the HerHonour team confirms payment manually and will contact you.`); },
    onError: (e) => say(e instanceof Error ? e.message : String(e)),
  });
  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-4xl font-bold">Pricing & subscription</h1><p className="mt-1 text-[var(--dim)]">{`You are on the ${planLabel(data.profile.plan)} plan. Paid plans are recorded here. There is no online payment yet — the HerHonour team confirms payment manually and will contact you to complete it.`}</p>
      <p className="mt-3 max-w-3xl rounded-2xl border border-[var(--gold)] bg-[var(--surface2)] px-4 py-3 text-sm font-semibold leading-relaxed">{FREE_SCAN_RULE}</p>
      <PlanHelper onTake={(plan) => choose.mutate(plan)} busy={choose.isPending} />
</div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {PLANS.map((p) => {
          const isCurrent = data.profile.plan === p.id;
          return (
          <section key={p.id} className={`${cardCls} flex flex-col ${p.id === "agency_human" ? "outline-2 outline-[var(--gold)] shadow-lg md:col-span-2 xl:col-span-3" : p.id === "armour_human" ? "outline-2 outline-[var(--gold)] shadow-lg" : p.id === "armour" ? "outline-2 outline-[var(--gold)]" : ""} ${isCurrent ? "outline-2 outline-[var(--gold)]" : ""}`}>
            {p.badge && <span className="mb-2 inline-block self-start rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-bold text-[var(--on-accent)]">{p.badge}</span>}
            <h2 className="text-lg font-bold">{p.name}</h2><p className="text-sm text-[var(--dim)]">{p.tag}</p>
            <p className="mt-3 text-3xl font-extrabold">₹{p.price.toLocaleString("en-IN")}<span className="text-base font-semibold text-[var(--dim)]">{p.price ? " /month" : " forever"}</span></p>
            <ul className="mb-5 mt-4 space-y-2 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-[var(--accent2)]" />{f}</li>)}</ul>
            <button type="button" className={`${isCurrent ? btnGhost : btnPrimary} mt-auto w-full`} disabled={isCurrent || choose.isPending} onClick={() => choose.mutate(p.id)}>
              {isCurrent ? "Current plan" : p.id === "free" ? "Choose Suraksha Basic" : `Choose ${p.name}`}
            </button>
          </section>
          );
        })}
      </div>
      <p className="rounded-2xl border border-[var(--gold)] bg-[var(--surface2)] px-4 py-3 text-sm font-semibold leading-relaxed">{HUMAN_PLAN_NOTE}</p>
      <section className="flex flex-col items-start justify-between gap-3 rounded-3xl bg-[var(--accent)] p-6 text-[var(--on-accent)] md:flex-row md:items-center">
        <div><h2 className="text-xl font-bold">Emergency takedown — ₹1,999 per link</h2><p className="opacity-90">One spreading link, front of the queue. Report the link and tick Emergency, or order here first.</p></div>
        <button type="button" className="rounded-full bg-[var(--surface)] px-6 py-3 font-bold text-[var(--accent)]" disabled={choose.isPending} onClick={() => choose.mutate("emergency")}>Order emergency takedown</button>
      </section>
      <section className={cardCls}>
        <h2 className="font-display text-3xl font-bold">Billing history</h2>
        {data.subscriptions.length === 0 ? <p className="mt-3 text-[var(--dim)]">No billing entries yet.</p> : (
          <div className="mt-4 space-y-2">{data.subscriptions.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] px-4 py-3">
              <span><strong className="capitalize">{planLabel(s.plan)}</strong>{" "}<span className="text-sm text-[var(--dim)]">{`${s.note} · ${fmtDate(s.createdAt)}`}</span></span>
              <span className="flex items-center gap-2"><strong>₹{s.amount.toLocaleString("en-IN")}</strong><Chip>{statusLabel(s.status)}</Chip></span>
            </div>))}</div>
        )}
      </section>
    </div>
  );
}

function Team({ data, refresh, say, go, mode }: { data: State; refresh: () => void; say: (m: string) => void; go: (v: View) => void; mode: "admin" | "agency" }) {
  const [name, setName] = useState(""); const [handle, setHandle] = useState(""); const [phone, setPhone] = useState(""); const [email, setEmail] = useState("");
  // The first account becomes admin, so an Agency-plan admin must still
  // reach the Agency roster. Admin and Agency are separate views now:
  // "admin" shows the HerHonour queue, "agency" shows the artist roster.
  // A non-admin opening the admin view falls through to the roster.
  const isAdmin = data.profile.accountType === "admin" && mode === "admin";
  const add = useMutation({
    mutationFn: () => api.addArtist({ sessionToken: sessionToken(), name, handle, phone, email }),
    onSuccess: () => { refresh(); setName(""); setHandle(""); setPhone(""); setEmail(""); say("Artist added to your roster."); },
    onError: (e) => say(e instanceof Error ? e.message : String(e)),
  });
  const remove = useMutation({
    mutationFn: (artistId: number) => api.deleteArtist({ sessionToken: sessionToken(), artistId }),
    onSuccess: () => { refresh(); say("Artist removed from the roster."); },
    onError: (e) => say(e instanceof Error ? e.message : String(e)),
  });
  if (isAdmin) {
    return (
      <div className="space-y-5">
        <div><h1 className="font-display text-4xl font-bold">Admin dashboard</h1><p className="mt-1 text-[var(--dim)]">The whole HerHonour queue: members, cases and support tickets.</p></div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[[data.stats.members, "Members"], [data.stats.openCases, "Open cases"], [data.stats.removed, "Links removed"], [data.tickets.filter((t) => t.status === "open").length, "Open tickets"]].map(([n, label]) => (
            <div key={String(label)} className={cardCls}><span className="block text-4xl font-extrabold">{n}</span><span className="mt-1 block text-sm font-semibold text-[var(--dim)]">{label}</span></div>
          ))}
        </div>
        <section className={cardCls}>
          <h2 className="font-display text-3xl font-bold">Case queue</h2>
          {data.cases.length === 0 ? <p className="mt-3 text-[var(--dim)]">No cases yet.</p> : <div className="mt-4 space-y-2">{[...data.cases].sort((a, b) => Number(b.emergency) - Number(a.emergency)).map((c) => (
            <button key={c.id} type="button" onClick={() => go("cases")} className="flex w-full flex-wrap items-center gap-2 rounded-2xl border border-[var(--border)] px-4 py-3 text-left">
              <strong>Case #{c.id}</strong><Chip>{statusLabel(c.status)}</Chip>{c.emergency && <Chip tone="bg-rose-100 text-rose-900">Emergency</Chip>}
              <span className="min-w-0 flex-1 break-all text-sm text-[var(--dim)]">{`${c.ownerName} · ${c.platform} · ${c.url}`}</span>
            </button>))}</div>}
        </section>
        <section className={cardCls}>
          <h2 className="font-display text-3xl font-bold">Support tickets</h2>
          <p className="mt-1 text-sm text-[var(--dim)]">Reply to members from Help &amp; Legal. Tickets are saved in each member's own browser for now, so the team inbox is filled once shared accounts go live.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className={btnPrimary} onClick={() => go("help")}>Open tickets</button>
            {(data.profile.plan === "agency" || data.profile.plan === "agency_human") && <button type="button" className={btnGhost} onClick={() => go("agency")}><Users size={18} /> Your Agency roster</button>}
          </div>
        </section>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <div><h1 className="font-display text-4xl font-bold">Agency dashboard</h1><p className="mt-1 text-[var(--dim)]">{data.profile.plan === "agency_human" ? `Protect up to 10 artists under one Agency Human plan (₹19,999/month). Our team searches the full public web every day for every artist, with AI help. You are using ${data.artists.length} of 10 seats.` : data.profile.plan === "agency" ? `Protect up to 10 artists under one Agency AI plan (₹9,999/month). You are using ${data.artists.length} of 10 seats.` : `Protect up to 10 artists with Agency AI (₹9,999/month) or Agency Human (₹19,999/month). You are using ${data.artists.length} of 10 seats.`}</p></div>
      <section className={cardCls}>
        <h2 className="text-xl font-bold">Add an artist</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div><label className={labelCls} htmlFor="art-name">Artist name</label><input id="art-name" {...FIELDS.addArtist.name} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><label className={labelCls} htmlFor="art-handle">Handle</label><input id="art-handle" {...FIELDS.addArtist.handle} className={inputCls} value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="@handle" /></div>
          <div><label className={labelCls} htmlFor="art-phone">Phone</label><input id="art-phone" {...FIELDS.addArtist.phone} className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" /></div>
          <div><label className={labelCls} htmlFor="art-email">Email</label><input id="art-email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" type="email" placeholder="artist@example.com" /></div>
        </div>
        <button type="button" className={`${btnPrimary} mt-4`} disabled={!name.trim() || add.isPending} onClick={() => add.mutate()}><Users size={18} /> Add artist</button>
        {data.profile.plan !== "agency" && data.profile.plan !== "agency_human" && <p className="mt-3 text-sm font-semibold text-[var(--dim)]">Tip: choose Agency AI or Agency Human in Pricing to cover the full roster.</p>}
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-3xl font-bold">Your roster</h2>
        {data.artists.length === 0 && <p className={`${cardCls} text-[var(--dim)]`}>No artists yet. Add your first artist above, then report leaks for her from Report a Leak.</p>}
        {data.artists.map((a) => {
          const artistCases = data.cases.filter((c) => c.artistId === a.id);
          return (
            <article key={a.id} className={cardCls}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h3 className="text-lg font-bold break-words">{a.name}</h3><p className="text-sm text-[var(--dim)] break-words">{`${a.handle}${a.phone ? ` · ${a.phone}` : ""}${a.email ? ` · ${a.email}` : " · Email not recorded"} · ${artistCases.length} case${artistCases.length === 1 ? "" : "s"} · ${artistCases.filter((c) => c.status === "removed").length} removed`}</p><p className="mt-1 text-sm font-semibold">Verification: <Chip>{verificationLabel(a.verificationStatus ?? "not_verified")}</Chip></p><p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">Ask the artist to verify herself from her own account. Agency cannot verify another woman's face for her.</p></div>
                <div className="flex gap-2">
                  <button type="button" className={btnGhost} onClick={() => go("report")}><Siren size={16} /> Report for her</button>
                  <button type="button" className={btnGhost} aria-label={`Remove ${a.name}`} onClick={() => remove.mutate(a.id)}><Trash2 size={16} /></button>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}

function Help({ data, refresh, say, go }: { data: State; refresh: () => void; say: (m: string) => void; go: (v: View) => void }) {
  const [category, setCategory] = useState("Legal support"); const [subject, setSubject] = useState(""); const [message, setMessage] = useState("");
  const [tcName, setTcName] = useState(data.profile.trustedContactName ?? "");
  const [tcPhone, setTcPhone] = useState(data.profile.trustedContactPhone ?? "");
  const [tcEmail, setTcEmail] = useState(data.profile.trustedContactEmail ?? "");
  const [replies, setReplies] = useState<Record<number, string>>({}); const [ticketError, setTicketError] = useState("");
  const isAdmin = data.profile.accountType === "admin";
  const saveTrusted = useMutation({
    mutationFn: () => api.updateProfile({ sessionToken: sessionToken(), publicName: data.profile.publicName, handle: data.profile.handle, country: data.profile.country, keywords: data.profile.keywords, platforms: data.profile.platforms, trustedContactName: tcName, trustedContactPhone: tcPhone, trustedContactEmail: tcEmail }),
    onSuccess: () => { refresh(); say("Trusted contact saved."); },
    onError: (e) => say(e instanceof Error ? e.message : String(e)),
  });
  const create = useMutation({
    mutationFn: () => api.createTicket({ sessionToken: sessionToken(), category, subject, message }),
    onSuccess: () => { refresh(); setSubject(""); setMessage(""); say("Ticket saved on this device. Until the shared team inbox is live, the team is not notified automatically — for urgent help, call 1930 or 112."); },
    onError: (e) => say(e instanceof Error ? e.message : String(e)),
  });
  const reply = useMutation({
    mutationFn: (v: { ticketId: number; reply: string; close: boolean }) => api.replyTicket({ sessionToken: sessionToken(), ...v }),
    onSuccess: () => { refresh(); say("Ticket updated."); },
    onError: (e) => say(e instanceof Error ? e.message : String(e)),
  });
  return (
    <div className="space-y-6">
      <div><h1 className="font-display text-4xl font-bold">{"Help & legal support"}</h1><p className="mt-1 max-w-3xl leading-relaxed text-[var(--dim)]">You are not alone in this. Here is the legal path in plain words, and a direct line to the HerHonour team.</p></div>
      <section className="rounded-3xl border border-rose-300 bg-rose-50 p-6">
        <h2 className="font-display text-3xl font-bold text-rose-900">Panic: I need help now</h2>
        <p className="mt-2 leading-relaxed text-rose-900">If you are in danger right now, call for help first. Preserve the evidence after you are safe.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a className="inline-flex items-center justify-center gap-2 rounded-full bg-rose-600 px-5 py-2.5 font-semibold text-white" href="tel:1930">{"Call 1930: cybercrime helpline"}</a>
          <a className="inline-flex items-center justify-center gap-2 rounded-full bg-rose-600 px-5 py-2.5 font-semibold text-white" href="tel:112">{"Call 112: emergency"}</a>
          <button type="button" className={btnPrimary} onClick={() => go("report")}>Preserve evidence now</button>
        </div>
      </section>
      <section className="grid gap-5 md:grid-cols-3">
        {[
          { title: "1. Platform removal — 24 hours", text: "Under Rule 3(2)(b) of the IT Rules, 2021, when you complain about intimate or morphed content depicting you, the platform must remove or disable access within 24 hours. Use the IT Act draft inside your case." },
          { title: "2. Cybercrime complaint", text: "File at cybercrime.gov.in under Women/Child Related Crime, or call the national cybercrime helpline 1930. Your case contains a ready complaint draft with preserved evidence." },
          { title: "3. Uploader identification", text: "Public username and profile are recorded immediately. IP, phone and email are disclosed by the platform only to police on a legal request — we prepare and track that request in your case." },
        ].map((s) => <article key={s.title} className={cardCls}><h2 className="text-lg font-bold">{s.title}</h2><p className="mt-2 leading-relaxed text-[var(--dim)]">{s.text}</p></article>)}
      </section>
      <section className={cardCls}>
        <h2 className="font-display text-3xl font-bold">{"In immediate danger?"}</h2>
        <p className="mt-2 leading-relaxed text-[var(--dim)]">{"If someone is threatening you or demanding money over a video, do not pay and do not delete the messages. Preserve evidence here, then call 1930 (cybercrime) or 112 (emergency) in India, and file at cybercrime.gov.in."}</p>
      </section>
      <section className={cardCls}>
        <h2 className="font-display text-3xl font-bold">Your trusted contact</h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">When you open an emergency case we will email your trusted contact (if email is connected; demo until the email key is connected).</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div><label className={labelCls} htmlFor="tc-name">Trusted contact name</label><input id="tc-name" className={inputCls} value={tcName} onChange={(e) => setTcName(e.target.value)} placeholder="Someone you trust" /></div>
          <div><label className={labelCls} htmlFor="tc-phone">Trusted contact phone</label><input id="tc-phone" className={inputCls} value={tcPhone} onChange={(e) => setTcPhone(e.target.value)} inputMode="tel" /></div>
          <div><label className={labelCls} htmlFor="tc-email">Trusted contact email</label><input id="tc-email" className={inputCls} value={tcEmail} onChange={(e) => setTcEmail(e.target.value)} inputMode="email" type="email" placeholder="trusted@example.com" /></div>
        </div>
        <button type="button" className={`${btnPrimary} mt-4`} disabled={saveTrusted.isPending} onClick={() => saveTrusted.mutate()}>{saveTrusted.isPending ? "Saving…" : "Save trusted contact"}</button>
        {data.profile.trustedContactName && <p className="mt-3 text-sm font-semibold">Saved trusted contact: {data.profile.trustedContactName}{data.profile.trustedContactPhone ? ` · ${data.profile.trustedContactPhone}` : ""}{data.profile.trustedContactEmail ? ` · ${data.profile.trustedContactEmail}` : ""}</p>}
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={(e) => { e.preventDefault(); if (!subject.trim()) { setTicketError("Please add a subject."); return; } if (!message.trim()) { setTicketError("Please write your message."); return; } setTicketError(""); create.mutate(); }} className={`${cardCls} space-y-4`}>
          <h2 className="font-display text-3xl font-bold">Ask the HerHonour team</h2>
          <p className="text-sm leading-relaxed text-[var(--dim)]">Tickets are saved on this device for now. The team is not notified automatically yet — for urgent help, call 1930 or 112.</p>
          <div><label className={labelCls} htmlFor="tk-cat">Category</label>
            <select id="tk-cat" className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option>Legal support</option><option>Takedown help</option><option>Monitoring</option><option>Billing</option><option>Agency</option><option>Other</option>
            </select></div>
          <div><label className={labelCls} htmlFor="tk-subject">Subject</label><input id="tk-subject" {...FIELDS.createTicket.subject} className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
          <div><label className={labelCls} htmlFor="tk-message">Your message</label><textarea id="tk-message" {...FIELDS.createTicket.message} className={inputCls} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} /></div>
          {ticketError && <p className="rounded-xl bg-rose-100 px-3 py-2 font-semibold text-rose-900" role="alert">{ticketError}</p>}
          <button type="submit" className={`${btnPrimary} w-full`} disabled={create.isPending}>Open support ticket</button>
        </form>
        <section className="space-y-3">
          <h2 className="font-display text-3xl font-bold">{isAdmin ? "All tickets" : "Your tickets"}</h2>
          {data.tickets.length === 0 && <p className={`${cardCls} text-[var(--dim)]`}>No tickets yet.</p>}
          {data.tickets.map((t) => (
            <article key={t.id} className={cardCls}>
              <div className="flex flex-wrap items-center gap-2"><strong>{t.subject}</strong><Chip>{statusLabel(t.status)}</Chip><span className="text-sm text-[var(--dim)]">{`${t.category}${isAdmin ? ` · ${t.ownerName}` : ""} · ${fmtDate(t.createdAt)}`}</span></div>
              <p className="mt-2 leading-relaxed">{t.message}</p>
              {t.reply && <p className="mt-3 rounded-2xl bg-[var(--surface2)] px-4 py-3 leading-relaxed"><strong>HerHonour team:</strong> {t.reply}</p>}
              {isAdmin && t.status !== "closed" && (
                <div className="mt-3 space-y-2">
                  <label className={labelCls} htmlFor={`reply-${t.id}`}>Reply to {t.ownerName}</label>
                  <textarea id={`reply-${t.id}`} {...FIELDS.replyTicket.reply} className={inputCls} rows={2} value={replies[t.id] ?? ""} onChange={(e) => setReplies({ ...replies, [t.id]: e.target.value })} />
                  <div className="flex gap-2">
                    <button type="button" className={btnPrimary} disabled={!(replies[t.id] ?? "").trim() || reply.isPending} onClick={() => reply.mutate({ ticketId: t.id, reply: replies[t.id] ?? "", close: false })}>Send reply</button>
                    <button type="button" className={btnGhost} onClick={() => reply.mutate({ ticketId: t.id, reply: replies[t.id] ?? t.reply, close: true })}>Reply & close</button>
                  </div>
                </div>
              )}
              {!isAdmin && t.status !== "closed" && <button type="button" className={`${btnGhost} mt-3`} onClick={() => reply.mutate({ ticketId: t.id, reply: "", close: true })}>Close ticket</button>}
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}

// ADAPTATION: the canonical app is wrapped in the Hatch SDK QueryClient in
// main.tsx. On Vercel the same App is wrapped here in a plain QueryClient.
export function App({ initialView }: { initialView?: View }) {
  const [qc] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={qc}>
      <AppInner initialView={initialView} />
    </QueryClientProvider>
  );
}
