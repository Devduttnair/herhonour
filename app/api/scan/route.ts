// Public-web scan for HerHonour monitoring.
//
// The canonical Muse app's runMonitoringScan action uses the platform
// web-search tool. On Vercel the same on-demand search runs here, server
// side, with no key and no account: up to 3 quoted terms (public name /
// handle / keywords), up to 8 results each. Only public results are
// returned; nothing private is ever searched.
//
// COVERAGE (Dec 2026, expanded at Devdutt's "search everywhere" request):
// every public source reachable without a key or login is attempted in
// parallel for each term, and the route reports which sources were
// actually reached and which failed, so the app never claims a source
// was searched when it was not:
//   - Bing result pages and Bing RSS (general web)
//   - Google News RSS
//   - DuckDuckGo Lite
//   - Reddit public JSON search (no auth)
//   - Site-restricted Bing queries: site:instagram.com, site:x.com,
//     site:youtube.com, site:facebook.com, site:t.me (Telegram public
//     channels only). Instagram, X, YouTube and Facebook have no public
//     search API and need a login for their own search, so web search
//     over their indexed public pages is the only keyless route.
//   - YouTube's own public search page (attempted; usually bot-blocked)
//   - Adult sites ONLY through their public search indexes: Eporner
//     public API (verified working) and Pornhub webmasters search
//     (attempted; returns a block page from India-based IPs, so it
//     usually counts as failed here and may work from other regions).
//     Adult results are sanitised: the alert shows only a neutral
//     "Possible match on <host>" title and the real URL, never the
//     video title or snippet, so no explicit content ever enters an
//     alert, the API response, the code or a report.
//
// HARD LIMITS, stated plainly in the app too: no source can search
// private WhatsApp groups, private Telegram groups, private accounts,
// or sites that block automated checks. A source that answers with a
// challenge page, a login wall or a non-OK status counts as FAILED,
// not as "no results". If every source fails for every term the route
// answers 502 and the app shows "scan could not be reached" instead of
// pretending there are no mentions.
//
// FACE HASH: the verified face SHA-256 hash is a fingerprint of the
// user's own file. No search engine indexes by that hash, so the scan
// CANNOT search by face. The scan searches by verified name, handle
// and keywords only. Face matching against the public web needs a
// real image-search API key, which is not connected yet.
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";
const FETCH_MS = 6000;

type SearchResult = { title: string; url: string; source: string; snippet: string };
// Internal result: adult results carry the real title only so the
// relevance check can use it; the public title is neutralised later.
type RawResult = SearchResult & { adult?: boolean };

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x2F;/g, "/");
}

function stripTags(s: string): string {
  return decodeEntities(s.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim());
}

function stripCdata(s: string): string {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
}

function hostOf(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
}

function isChallenge(html: string): boolean {
  return /anomaly-modal|captcha|are you a robot|unusual traffic/i.test(html);
}

function cleanBingUrl(raw: string): string {
  let href = decodeEntities(raw.trim());
  try {
    if (href.startsWith("//")) href = "https:" + href;
    const u = new URL(href, "https://www.bing.com");
    if (u.hostname.includes("bing.com")) {
      // Click-tracking link: /ck/a?...&u=<base64url of the real URL>
      const encoded = u.searchParams.get("u");
      if (encoded) {
        const b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
        const decoded = Buffer.from(b64, "base64").toString("utf8");
        if (/^https?:\/\//.test(decoded)) return decoded;
      }
      return "";
    }
    return u.toString();
  } catch {
    return "";
  }
}

function parseBing(html: string): RawResult[] | null {
  if (isChallenge(html)) return null;
  const out: RawResult[] = [];
  const re = /<h2><a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a><\/h2>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null && out.length < 8) {
    const url = cleanBingUrl(m[1]);
    if (!url) continue;
    const title = stripTags(m[2]);
    if (!title) continue;
    const rest = html.slice(m.index, m.index + 3000);
    const snip = rest.match(/<div class="b_caption">[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/);
    out.push({ title, url, source: hostOf(url), snippet: snip ? stripTags(snip[1]).slice(0, 500) : "" });
  }
  return out;
}

function cleanDdgUrl(raw: string): string {
  let href = decodeEntities(raw.trim());
  try {
    if (href.startsWith("//")) href = "https:" + href;
    const u = new URL(href);
    const uddg = u.searchParams.get("uddg");
    if (uddg) return decodeURIComponent(uddg);
    if (u.hostname.includes("duckduckgo.com")) return "";
    return u.toString();
  } catch {
    return "";
  }
}

function parseDdg(html: string): RawResult[] | null {
  if (isChallenge(html)) return null;
  const out: RawResult[] = [];
  const linkRe = /<a[^>]*class="(?:result-link|result__a)"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(html)) !== null && out.length < 8) {
    const url = cleanDdgUrl(m[1]);
    if (!url) continue;
    const title = stripTags(m[2]);
    if (!title) continue;
    const rest = html.slice(m.index, m.index + 4000);
    const snip = rest.match(/class="result-snippet"[^>]*>([\s\S]*?)<\/td>/)
      ?? rest.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/);
    out.push({ title, url, source: hostOf(url), snippet: snip ? stripTags(snip[1]).slice(0, 500) : "" });
  }
  return out;
}

function parseRss(xml: string): RawResult[] {
  const out: RawResult[] = [];
  const itemRe = /<item>([\s\S]*?)<\/item>/g;
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(xml)) !== null && out.length < 8) {
    const item = m[1];
    const title = (item.match(/<title>([\s\S]*?)<\/title>/) || [])[1];
    const link = (item.match(/<link>([\s\S]*?)<\/link>/) || [])[1];
    const desc = (item.match(/<description>([\s\S]*?)<\/description>/) || [])[1];
    const src = (item.match(/<source[^>]*>([\s\S]*?)<\/source>/) || [])[1];
    if (!title || !link) continue;
    const url = stripCdata(link).trim();
    if (!/^https?:\/\//.test(url)) continue;
    out.push({
      title: stripTags(stripCdata(title)),
      url,
      source: src ? stripTags(stripCdata(src)) : hostOf(url),
      snippet: desc ? stripTags(stripCdata(desc)).slice(0, 500) : "",
    });
  }
  return out;
}

async function fetchOk(url: string, accept: string): Promise<Response | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: accept },
      signal: AbortSignal.timeout(FETCH_MS),
    });
    if (!res.ok) return null;
    return res;
  } catch {
    return null;
  }
}

async function fetchText(url: string): Promise<string | null> {
  const res = await fetchOk(url, "text/html,application/xhtml+xml,application/rss+xml,application/xml");
  if (!res) return null;
  try { return await res.text(); } catch { return null; }
}

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetchOk(url, "application/json");
  if (!res) return null;
  try { return await res.json(); } catch { return null; }
}

// QA fix (Dec 2026): the scan used to return every page that mentioned a
// search term, including generic documentation (e.g. Meta's "test-users"
// docs for the name "Test User"), and "Yes, this is me" turned one into a
// takedown case. A result is only a real match when the searched name or
// handle clearly appears in it. Generic words (test, user, demo, sample,
// example, name, video, photo, official, account) never count on their own.
// Tightened 2026-12-10: a weak test phrase such as "Test Three" still
// produced 17 alerts, mostly pages that only contained the word "three".
// Number words (one, two, three, ...) and common stopwords are generic
// too, and a multi-token name/handle now needs at least 2 distinctive
// tokens to match — a single common word is never enough.
const GENERIC = new Set(["test", "user", "users", "demo", "sample", "example", "name", "video", "photo", "photos", "videos", "official", "account", "new", "best", "top", "free", "online", "watch", "download",
  "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
  "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth",
  "the", "a", "an", "and", "or", "of", "in", "on", "at", "for", "to", "with", "from", "by", "is", "are", "was", "were", "it", "its", "this", "that", "her", "his", "she", "he", "they", "you", "we", "my", "your", "our", "miss", "mr", "mrs", "ms", "dr"]);

function tokensOf(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

function isStrong(result: RawResult, term: string): boolean {
  const hay = `${result.title} ${result.snippet}`.toLowerCase();
  const clean = term.replace(/^@+/, "").trim().toLowerCase();
  if (!clean) return false;
  // Distinctive tokens first: a phrase made only of generic words
  // ("Test", "Test Three") has none, so it can never be a match —
  // the full-phrase check below must not let it through on its own.
  const termTokens = [...new Set(tokensOf(clean))].filter((t) => !GENERIC.has(t) && !/^\d+$/.test(t));
  if (termTokens.length === 0) return false;
  // The full name/handle phrase appears in the title or snippet.
  if (hay.includes(clean)) return true;
  const hayWords = new Set(tokensOf(hay));
  const hits = termTokens.filter((t) => hayWords.has(t));
  // A name or handle with 2 or more distinctive tokens needs at least
  // 2 of them to appear — one common word on its own is not a match.
  if (termTokens.length >= 2) return hits.length >= 2;
  // A single-token name/handle is only a match when that one token is
  // distinctive (at least 5 letters, not a number) and it is in the
  // title itself, not just somewhere in the snippet.
  if (hits.length === 1 && termTokens[0].length >= 5 && tokensOf(result.title.toLowerCase()).includes(hits[0])) return true;
  return false;
}

// Adult-index results are sanitised before they leave the server: the
// alert shows only a neutral title and the real URL, never the video
// title or snippet, so no explicit content ever enters an alert, the
// API response, the code or a report.
function toPublic(r: RawResult): SearchResult {
  if (!r.adult) return { title: r.title, url: r.url, source: r.source, snippet: r.snippet };
  return { title: `Possible match on ${hostOf(r.url) || "adult site"}`, url: r.url, source: r.source, snippet: "" };
}

// Reddit public JSON search, no auth. Often 429/403 to datacentre IPs;
// that counts as failed, not as "no results".
async function fetchReddit(clean: string): Promise<RawResult[] | null> {
  const j = await fetchJson(`https://www.reddit.com/search.json?q=${encodeURIComponent(`"${clean}"`)}&sort=relevance&limit=8`);
  const children = (j as { data?: { children?: unknown[] } } | null)?.data?.children;
  if (!Array.isArray(children)) return null;
  const out: RawResult[] = [];
  for (const ch of children) {
    const d = (ch as { data?: Record<string, unknown> } | null)?.data;
    if (!d || typeof d.title !== "string" || typeof d.permalink !== "string") continue;
    out.push({
      title: d.title,
      url: `https://www.reddit.com${d.permalink}`,
      source: typeof d.subreddit === "string" && d.subreddit ? `Reddit r/${d.subreddit}` : "Reddit",
      snippet: typeof d.selftext === "string" ? d.selftext.slice(0, 500) : "",
    });
    if (out.length >= 8) break;
  }
  return out;
}

// YouTube's own public search page. It usually serves a consent or
// bot-check page to datacentre IPs, so "no videoRenderer markers" is
// treated as failed, not as "no results".
async function fetchYouTube(clean: string): Promise<RawResult[] | null> {
  const html = await fetchText(`https://www.youtube.com/results?search_query=${encodeURIComponent(`"${clean}"`)}`);
  if (html === null || !html.includes("videoRenderer")) return null;
  const out: RawResult[] = [];
  const idRe = /"videoRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"/g;
  let m: RegExpExecArray | null;
  while ((m = idRe.exec(html)) !== null && out.length < 8) {
    const id = m[1];
    const rest = html.slice(m.index, m.index + 4000);
    const titleMatch = rest.match(/"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/);
    let title = "";
    if (titleMatch) {
      try { title = JSON.parse(`"${titleMatch[1]}"`) as string; } catch { title = ""; }
    }
    if (!title) continue;
    out.push({ title, url: `https://www.youtube.com/watch?v=${id}`, source: "youtube.com", snippet: "" });
  }
  return out;
}

// Adult public search indexes. These are keyword indexes, so the term
// is sent unquoted. Results are sanitised (see toPublic) before they
// leave the server.
// Eporner public API (no key): verified working Dec 2026, returns
// { total_count, videos: [{ title, url, ... }] }.
async function fetchEporner(clean: string): Promise<RawResult[] | null> {
  const j = await fetchJson(`https://www.eporner.com/api/v2/video/search/?query=${encodeURIComponent(clean)}&per_page=10&page=1&format=json&order=latest`);
  const vids = (j as { videos?: unknown[] } | null)?.videos;
  if (!Array.isArray(vids)) return null;
  const out: RawResult[] = [];
  for (const v of vids) {
    const rec = v as Record<string, unknown> | null;
    if (!rec || typeof rec.title !== "string" || typeof rec.url !== "string") continue;
    if (!/^https?:\/\//.test(rec.url)) continue;
    out.push({ title: rec.title, url: rec.url, source: "eporner.com", snippet: "", adult: true });
    if (out.length >= 8) break;
  }
  return out;
}

// Pornhub webmasters search (no key, documented public endpoint).
// From India-based IPs it returns a block page instead of JSON, so a
// non-JSON answer counts as failed here; it may work from other
// regions, and the route reports that honestly per scan.
async function fetchPornhub(clean: string): Promise<RawResult[] | null> {
  const res = await fetchOk(`https://www.pornhub.com/webmasters/search?search=${encodeURIComponent(clean)}`, "application/json");
  if (!res) return null;
  let j: unknown;
  try { j = await res.json(); } catch { return null; }
  const vids = (j as { videos?: unknown[] } | null)?.videos;
  if (!Array.isArray(vids)) return null;
  const out: RawResult[] = [];
  for (const v of vids) {
    const rec = v as Record<string, unknown> | null;
    if (!rec || typeof rec.title !== "string" || typeof rec.url !== "string") continue;
    if (!/^https?:\/\//.test(rec.url)) continue;
    out.push({ title: rec.title, url: rec.url, source: "pornhub.com", snippet: "", adult: true });
    if (out.length >= 8) break;
  }
  return out;
}

// Public pages on Instagram, X, YouTube, Facebook and Telegram public
// channels, found through Bing's site-restricted search. These
// platforms have no public search API and need a login for their own
// search, so this is the only keyless route to their indexed public
// pages.
const SITE_SEARCHES = [
  { label: "Instagram public pages (web search)", site: "instagram.com" },
  { label: "X public posts (web search)", site: "x.com" },
  { label: "YouTube public pages (web search)", site: "youtube.com" },
  { label: "Facebook public pages (web search)", site: "facebook.com" },
  { label: "Telegram public channels (web search)", site: "t.me" },
];

type TermScan = { results: SearchResult[]; weakFiltered: number; failed: boolean; sourcesReached: string[]; sourcesFailed: string[] };

async function searchTerm(term: string): Promise<TermScan> {
  // A social handle is searched as its username: the leading "@" is not
  // part of the name, and quoting "@handle" makes engines return pages
  // about the "@" symbol itself.
  const clean = term.replace(/^@+/, "").trim();
  if (!clean) return { results: [], weakFiltered: 0, failed: false, sourcesReached: [], sourcesFailed: [] };
  const q = `"${clean}"`;
  const attempts: { label: string; run: () => Promise<RawResult[] | null> }[] = [
    { label: "Bing web search", run: async () => { const h = await fetchText("https://www.bing.com/search?q=" + encodeURIComponent(q)); return h === null ? null : parseBing(h); } },
    { label: "Bing web search (RSS)", run: async () => { const x = await fetchText("https://www.bing.com/search?q=" + encodeURIComponent(q) + "&format=rss"); return x === null ? null : parseRss(x); } },
    { label: "Google News", run: async () => { const x = await fetchText("https://news.google.com/rss/search?q=" + encodeURIComponent(q) + "&hl=en-IN&gl=IN&ceid=IN:en"); return x === null ? null : parseRss(x); } },
    { label: "DuckDuckGo", run: async () => { const h = await fetchText("https://lite.duckduckgo.com/lite/?q=" + encodeURIComponent(q)); return h === null ? null : parseDdg(h); } },
    { label: "Reddit public search", run: () => fetchReddit(clean) },
    ...SITE_SEARCHES.map((s) => ({
      label: s.label,
      run: async () => { const h = await fetchText("https://www.bing.com/search?q=" + encodeURIComponent(`site:${s.site} ${q}`)); return h === null ? null : parseBing(h); },
    })),
    { label: "YouTube search", run: () => fetchYouTube(clean) },
    { label: "Eporner public search", run: () => fetchEporner(clean) },
    { label: "Pornhub public search", run: () => fetchPornhub(clean) },
  ];
  const settled = await Promise.allSettled(attempts.map((a) => a.run()));
  const sourcesReached: string[] = [];
  const sourcesFailed: string[] = [];
  const strong: RawResult[] = [];
  let weakFiltered = 0;
  settled.forEach((s, i) => {
    const label = attempts[i].label;
    if (s.status === "fulfilled" && s.value !== null) {
      sourcesReached.push(label);
      const strongHere = s.value.filter((r) => isStrong(r, clean));
      weakFiltered += s.value.length - strongHere.length;
      strong.push(...strongHere);
    } else {
      sourcesFailed.push(label);
    }
  });
  const seen = new Set<string>();
  const results: SearchResult[] = [];
  for (const r of strong) {
    if (seen.has(r.url)) continue;
    seen.add(r.url);
    results.push(toPublic(r));
  }
  return { results, weakFiltered, failed: sourcesReached.length === 0, sourcesReached, sourcesFailed };
}

export async function POST(req: Request) {
  let terms: string[] = [];
  try {
    const body = (await req.json()) as { terms?: string[] };
    terms = (body.terms ?? []).filter(Boolean).slice(0, 3);
  } catch {
    return Response.json({ results: [] }, { status: 400 });
  }
  const perTerm = await Promise.all(terms.map(searchTerm));
  const results: SearchResult[] = [];
  const seen = new Set<string>();
  const reached = new Set<string>();
  const failed = new Set<string>();
  let allFailed = terms.length > 0;
  let weakFiltered = 0;
  for (const t of perTerm) {
    if (!t.failed) allFailed = false;
    weakFiltered += t.weakFiltered;
    for (const s of t.sourcesReached) reached.add(s);
    for (const s of t.sourcesFailed) failed.add(s);
    for (const r of t.results) {
      if (seen.has(r.url)) continue;
      seen.add(r.url);
      results.push(r);
    }
  }
  if (allFailed) {
    return Response.json(
      { error: "The public-web scan could not be reached right now. Please try again in a moment." },
      { status: 502 },
    );
  }
  return Response.json({
    results,
    weakFiltered,
    sourcesReached: [...reached],
    sourcesFailed: [...failed].filter((s) => !reached.has(s)),
  });
}
