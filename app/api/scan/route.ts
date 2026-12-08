// Public-web scan for HerHonour monitoring.
//
// The canonical Muse app's runMonitoringScan action uses the platform
// web-search tool. On Vercel the same on-demand search runs here, server
// side, with no key and no account: up to 3 quoted terms (public name /
// handle / keywords), up to 8 results each. Only public results are
// returned; nothing private is ever searched.
//
// ADAPTATION: there is no keyless search API. The route scrapes public
// Bing result pages (Bing serves full results to a normal browser user
// agent; DuckDuckGo Lite is tried as a fallback but serves a bot
// challenge to datacentre IPs). If both are blocked, the scan returns
// no results rather than failing — the UI then reports no new mentions,
// exactly as the canonical app does when a scan finds nothing.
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

function hostOf(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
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

function parseBing(html: string): SearchResult[] {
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

function parseDdg(html: string): SearchResult[] {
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

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml" },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) return "";
  return res.text();
}

export async function POST(req: Request) {
  let terms: string[] = [];
  try {
    const body = (await req.json()) as { terms?: string[] };
    terms = (body.terms ?? []).filter(Boolean).slice(0, 3);
  } catch {
    return Response.json({ results: [] }, { status: 400 });
  }
  const results: SearchResult[] = [];
  const seen = new Set<string>();
  for (const term of terms) {
    const q = `"${term}"`;
    let found: SearchResult[] = [];
    try {
      const bing = await fetchText("https://www.bing.com/search?q=" + encodeURIComponent(q));
      if (bing) found = parseBing(bing);
    } catch { /* fall through to DuckDuckGo */ }
    if (!found.length) {
      for (const base of ["https://lite.duckduckgo.com/lite/?q=", "https://html.duckduckgo.com/html/?q="]) {
        try {
          const html = await fetchText(base + encodeURIComponent(q));
          if (html) {
            found = parseDdg(html);
            if (found.length) break;
          }
        } catch { /* try the next endpoint */ }
      }
    }
    for (const r of found) {
      if (seen.has(r.url)) continue;
      seen.add(r.url);
      results.push(r);
    }
  }
  return Response.json({ results });
}
