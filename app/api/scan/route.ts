// Public-web scan for HerHonour monitoring.
//
// The canonical Muse app's runMonitoringScan action uses the platform
// web-search tool. On Vercel the same on-demand search runs here, server
// side, with no key and no account: up to 3 quoted terms (public name /
// handle / keywords), up to 8 results each. Only public results are
// returned; nothing private is ever searched.
//
// ADAPTATION: there is no keyless search API. The route tries, in
// parallel for each term, four public sources and takes the first that
// returns results: Bing result pages, Bing RSS, Google News RSS and
// DuckDuckGo Lite/HTML. Search engines serve bot challenges to
// datacentre IPs (DuckDuckGo always does; Bing sometimes does), so a
// source that answers with a challenge page counts as failed, not as
// "no results". If every source fails for every term the route answers
// 502 and the app shows "scan could not be reached" instead of
// pretending there are no mentions.
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

type SearchResult = { title: string; url: string; source: string; snippet: string };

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

function parseBing(html: string): SearchResult[] | null {
  if (isChallenge(html)) return null;
  const out: SearchResult[] = [];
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

function parseDdg(html: string): SearchResult[] | null {
  if (isChallenge(html)) return null;
  const out: SearchResult[] = [];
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

function parseRss(xml: string): SearchResult[] {
  const out: SearchResult[] = [];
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

async function fetchText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml,application/rss+xml,application/xml" },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return null;
    return res.text();
  } catch {
    return null;
  }
}

// QA fix (Dec 2026): the scan used to return every page that mentioned a
// search term, including generic documentation (e.g. Meta's "test-users"
// docs for the name "Test User"), and "Yes, this is me" turned one into a
// takedown case. A result is only a real match when the searched name or
// handle clearly appears in it. Generic words (test, user, demo, sample,
// example, name, video, photo, official, account) never count on their own.
const GENERIC = new Set(["test", "user", "users", "demo", "sample", "example", "name", "video", "photo", "photos", "videos", "official", "account", "new", "best", "top", "free", "online", "watch", "download"]);

function tokensOf(text: string): string[] {
  return text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

function isStrong(result: SearchResult, term: string): boolean {
  const hay = `${result.title} ${result.snippet}`.toLowerCase();
  const clean = term.replace(/^@+/, "").trim().toLowerCase();
  if (!clean) return false;
  // The full name/handle phrase appears in the title or snippet.
  if (hay.includes(clean)) return true;
  const termTokens = [...new Set(tokensOf(clean))].filter((t) => !GENERIC.has(t));
  if (termTokens.length === 0) return false;
  const hayWords = new Set(tokensOf(hay));
  const hits = termTokens.filter((t) => hayWords.has(t));
  if (hits.length >= 2) return true;
  // One distinctive token, and it is in the title itself.
  if (hits.length === 1 && tokensOf(result.title.toLowerCase()).includes(hits[0])) return true;
  return false;
}

async function searchTerm(term: string): Promise<{ results: SearchResult[]; weakFiltered: number; failed: boolean }> {
  // A social handle is searched as its username: the leading "@" is not
  // part of the name, and quoting "@handle" makes engines return pages
  // about the "@" symbol itself.
  const clean = term.replace(/^@+/, "").trim();
  if (!clean) return { results: [], weakFiltered: 0, failed: false };
  const q = `"${clean}"`;
  const attempts = await Promise.allSettled([
    (async () => { const h = await fetchText("https://www.bing.com/search?q=" + encodeURIComponent(q)); return h === null ? null : parseBing(h); })(),
    (async () => { const x = await fetchText("https://www.bing.com/search?q=" + encodeURIComponent(q) + "&format=rss"); return x === null ? null : parseRss(x); })(),
    (async () => { const x = await fetchText("https://news.google.com/rss/search?q=" + encodeURIComponent(q) + "&hl=en-IN&gl=IN&ceid=IN:en"); return x === null ? null : parseRss(x); })(),
    (async () => { const h = await fetchText("https://lite.duckduckgo.com/lite/?q=" + encodeURIComponent(q)); return h === null ? null : parseDdg(h); })(),
  ]);
  let anySourceOk = false;
  const weakUrls = new Set<string>();
  for (const a of attempts) {
    if (a.status === "fulfilled" && a.value !== null) {
      anySourceOk = true;
      if (a.value.length) {
        const strong = a.value.filter((r) => isStrong(r, clean));
        for (const r of a.value) if (!strong.includes(r)) weakUrls.add(r.url);
        if (strong.length) return { results: strong, weakFiltered: weakUrls.size, failed: false };
      }
    }
  }
  // No source returned a clearly relevant result. If at least one source
  // answered cleanly, that is a genuine "no mentions"; otherwise blocked.
  return { results: [], weakFiltered: weakUrls.size, failed: !anySourceOk };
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
  let allFailed = terms.length > 0;
  let weakFiltered = 0;
  for (const t of perTerm) {
    if (!t.failed) allFailed = false;
    weakFiltered += t.weakFiltered;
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
  return Response.json({ results, weakFiltered });
}
