// HerHonour data layer — browser localStorage only (no external DB yet).
// All demo seed data is clearly fictional and labelled as demo data.
const KEY = "herhonour_db_v1";

export const PLANS = {
  free: { id: "free", name: "Suraksha Basic", price: 0, per: "Free forever", features: ["1 profile", "Hash registration for 1 photo / video", "Monthly scan", "Report help", "Cybercrime complaint draft"] },
  creator: { id: "creator", name: "Creator", price: 299, per: "per month", yearly: 2999, features: ["5 photos / videos", "Daily scan", "Instant alert", "Auto takedown up to 10 links / month"] },
  star: { id: "star", name: "Star", price: 999, per: "per month", yearly: 9999, features: ["20 photos / videos", "24x7 scan", "Unlimited takedown", "Priority support", "Manager access", "Legal help"] },
  agency: { id: "agency", name: "Agency", price: 4999, per: "per month, for 10 artists", features: ["Dashboard for 10 artists", "Team login", "Monthly safety report", "Priority takedown"] },
};

export const EMERGENCY_PRICE = 1999;

function seed() {
  const now = new Date();
  const daysAgo = (n) => new Date(now.getTime() - n * 86400000).toISOString();
  return {
    users: [],
    sessionPhone: null,
    cases: [
      {
        id: "HH-1001", title: "Deepfake video — Instagram Reels", type: "Deepfake", platform: "Instagram",
        url: "https://instagram.com/reel/demo-case-1001", status: "In Review",
        createdAt: daysAgo(2), description: "AI-generated fake video using the creator's face, shared as a Reel. Reported by the creator.",
        uploader: { username: "@fake_reels_daily", profileUrl: "https://instagram.com/fake_reels_daily", followers: "12,400", uploadTime: daysAgo(2), bio: "Viral reels daily. No real identity shown." },
        evidence: { url: "https://instagram.com/reel/demo-case-1001", date: daysAgo(2).slice(0, 10), time: "21:14", screenshotNote: "Screenshot saved — Reel thumbnail and profile page captured.", hash: "a91f…c204 (SHA-256, demo)" },
        proof: "", timeline: [
          { date: daysAgo(2), text: "Case reported by creator and evidence preserved." },
          { date: daysAgo(2), text: "Hash added to registry to block re-uploads." },
          { date: daysAgo(1), text: "IT Act takedown notice sent to Instagram. Awaiting removal." },
        ],
        legalRequest: { status: "Not filed", note: "Police legal request not filed yet — public details collected first." },
      },
      {
        id: "HH-1002", title: "Leaked private video — Telegram channel", type: "Leaked video", platform: "Telegram",
        url: "https://t.me/demo_channel_1002", status: "Submitted",
        createdAt: daysAgo(1), description: "Real private video shared without consent in a public Telegram channel.",
        uploader: { username: "t.me/leakhub_demo", profileUrl: "https://t.me/leakhub_demo", followers: "8,900", uploadTime: daysAgo(1), bio: "Channel reposting viral clips." },
        evidence: { url: "https://t.me/demo_channel_1002", date: daysAgo(1).slice(0, 10), time: "09:40", screenshotNote: "Screenshot saved — channel post and member count captured.", hash: "77be…90aa (SHA-256, demo)" },
        proof: "", timeline: [{ date: daysAgo(1), text: "Case reported. Evidence preserved, video NOT downloaded or shared further." }],
        legalRequest: { status: "Not filed", note: "Waiting for victim confirmation before filing." },
      },
      {
        id: "HH-1003", title: "Morphed photo — X (Twitter)", type: "Deepfake", platform: "X",
        url: "https://x.com/demo_post_1003", status: "Removed",
        createdAt: daysAgo(9), description: "Morphed photo posted from an anonymous account. Removed after DMCA + IT Act notice.",
        uploader: { username: "@anon_poster_77", profileUrl: "https://x.com/anon_poster_77", followers: "1,150", uploadTime: daysAgo(9), bio: "Anonymous account, no bio." },
        evidence: { url: "https://x.com/demo_post_1003", date: daysAgo(9).slice(0, 10), time: "18:02", screenshotNote: "Screenshot saved before removal.", hash: "c310…5d7e (SHA-256, demo)" },
        proof: "Removal confirmed 2026-12-05 — post returns 'This post is unavailable' and Google result de-indexed.",
        timeline: [
          { date: daysAgo(9), text: "Case reported and evidence preserved." },
          { date: daysAgo(8), text: "DMCA + IT Act takedown sent to X." },
          { date: daysAgo(7), text: "Google de-indexing request filed." },
          { date: daysAgo(4), text: "Removed. Proof screenshot saved." },
        ],
        legalRequest: { status: "Filed", note: "Cybercrime complaint filed. Police requested IP and email from X through legal process." },
      },
    ],
    hashes: [
      { id: "H-1", fileName: "profile-photo.jpg", hash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", createdAt: daysAgo(5), owner: "demo" },
    ],
    alerts: [
      { id: "A-1", source: "Google Search", platform: "Google", title: "New result matching your registered photo", url: "https://example.com/search-result-demo-1", detectedAt: daysAgo(1), status: "pending" },
      { id: "A-2", source: "Public Telegram channel", platform: "Telegram", title: "Video with your face detected in a public channel", url: "https://t.me/demo_alert_2", detectedAt: daysAgo(3), status: "confirmed" },
      { id: "A-3", source: "Reddit", platform: "Reddit", title: "Post flagged — looks similar but not you", url: "https://reddit.com/r/demo_alert_3", detectedAt: daysAgo(4), status: "not-me" },
    ],
    subscriptions: [
      { id: "S-1", userPhone: "demo", plan: "creator", amount: 299, status: "payment-pending", createdAt: daysAgo(6), note: "Demo billing record — payment pending, no gateway connected." },
    ],
    artists: [
      { id: "AR-1", name: "Ananya S.", handle: "@ananya.creates", platform: "Instagram", followers: "1.2M", plan: "star", status: "Protected", cases: 2 },
      { id: "AR-2", name: "Priya M.", handle: "@priya.makes", platform: "YouTube", followers: "860K", plan: "creator", status: "Protected", cases: 1 },
      { id: "AR-3", name: "Kavya R.", handle: "@kavya.reels", platform: "Instagram", followers: "540K", plan: "creator", status: "Monitoring", cases: 0 },
      { id: "AR-4", name: "Divya N.", handle: "@divya.acts", platform: "X", followers: "320K", plan: "free", status: "Monitoring", cases: 0 },
    ],
    tickets: [
      { id: "T-1", subject: "Need help filing a cybercrime complaint", message: "A video of mine was shared on Telegram. I need the complaint draft and next steps.", status: "Open", createdAt: daysAgo(1), userPhone: "demo" },
      { id: "T-2", subject: "How does Hash Vault work?", message: "Is my original photo uploaded anywhere?", status: "Answered", createdAt: daysAgo(5), userPhone: "demo" },
    ],
    emergencyOrders: [],
  };
}

export function loadDB() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* fall through to seed */ }
  const db = seed();
  try { window.localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
  return db;
}

export function saveDB(db) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(db));
}

export function currentUser(db) {
  if (!db || !db.sessionPhone) return null;
  return db.users.find((u) => u.phone === db.sessionPhone) || null;
}

export function isAdmin(db) {
  const u = currentUser(db);
  return !!u && !!u.isAdmin;
}

export function uid(prefix) {
  return prefix + "-" + Math.random().toString(36).slice(2, 8).toUpperCase();
}
