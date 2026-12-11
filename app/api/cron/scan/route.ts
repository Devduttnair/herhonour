// Scheduled-scan endpoint (honest stub).
//
// GET — answers only to a request carrying the x-cron-secret header
// matching CRON_SECRET (set in Vercel -> Environment Variables,
// Sensitive). It does NOT run any scans: scheduled scans need the
// shared backend (Supabase) — the server cannot see browser
// localStorage, so it has no accounts, cases or scan keywords to scan
// for. Until the backend is live, scans run on demand from the app.
// The plans object states the intended schedule by plan once the
// backend exists: free every 30 days, Shield AI / Shield Human every
// 7 days, Armour AI / Armour Human / Agency AI / Agency Human daily. Wire this to a real cron (e.g. Vercel Cron) only after the
// Supabase swap in TODO-PAYMENTS-BACKEND.md is done.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const provided = req.headers.get("x-cron-secret");
  if (!secret || provided !== secret) {
    return Response.json({ error: "Not authorised" }, { status: 401 });
  }
  return Response.json({
    ok: true,
    scheduled: false,
    reason: "Scheduled scans need the shared backend (Supabase) — scans run on demand until then.",
    plans: { free: "30 days", shield: "7 days", armour: "daily", shield_human: "7 days", armour_human: "daily", agency: "daily", agency_human: "daily" },
  });
}
