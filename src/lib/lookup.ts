export type LookupResult = {
  id: string;
  title: string;
  subtitle?: string;
  coverUrl?: string;
  /** Extra image URLs tried if coverUrl fails to load. */
  coverFallbacks?: string[];
  description?: string;
  episodes?: number;
  provider: "anilist" | "wikipedia" | "steam";
  url?: string;
  estimatedSessionMinutes?: number;
};

type WikiPage = {
  pageid: number;
  title: string;
  description?: string;
  fullurl?: string;
  thumbnail?: { source?: string };
  pageprops?: { wikibase_item?: string };
};

async function searchAniList(
  query: string,
  type: "ANIME" | "MANGA" = "ANIME",
): Promise<LookupResult[]> {
  const res = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      query: `
        query ($search: String, $type: MediaType) {
          Page(perPage: 8) {
            media(search: $search, type: $type, sort: SEARCH_MATCH) {
              id
              title { romaji english native }
              description(asHtml: false)
              episodes
              coverImage { large }
              siteUrl
            }
          }
        }
      `,
      variables: { search: query, type },
    }),
  });

  if (!res.ok) throw new Error(`AniList error ${res.status}`);

  const json = (await res.json()) as {
    data?: {
      Page?: {
        media?: Array<{
          id: number;
          title: { romaji?: string; english?: string; native?: string };
          description?: string;
          episodes?: number;
          coverImage?: { large?: string };
          siteUrl?: string;
        }>;
      };
    };
  };

  return (json.data?.Page?.media ?? []).map((m) => ({
    id: String(m.id),
    title: m.title.english || m.title.romaji || m.title.native || "Untitled",
    subtitle: m.title.romaji && m.title.english ? m.title.romaji : undefined,
    coverUrl: m.coverImage?.large,
    description: stripHtml(m.description),
    episodes: m.episodes ?? undefined,
    provider: "anilist" as const,
    url: m.siteUrl,
    estimatedSessionMinutes: 24,
  }));
}

async function searchWikipediaPages(query: string): Promise<WikiPage[]> {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.searchParams.set("action", "query");
  url.searchParams.set("generator", "search");
  url.searchParams.set("gsrsearch", query);
  url.searchParams.set("gsrlimit", "10");
  url.searchParams.set("prop", "pageimages|description|info|pageprops");
  url.searchParams.set("ppprop", "wikibase_item");
  url.searchParams.set("inprop", "url");
  url.searchParams.set("piprop", "thumbnail");
  url.searchParams.set("pithumbsize", "600");
  url.searchParams.set("format", "json");
  url.searchParams.set("origin", "*");

  const res = await fetch(url.toString(), {
    headers: {
      "Api-User-Agent": "ShumiHobbyApp/1.0 (hobby manager; cover lookup)",
    },
  });
  if (res.status === 429) return [];
  if (!res.ok) throw new Error(`Wikipedia error ${res.status}`);
  const json = (await res.json()) as {
    query?: { pages?: Record<string, WikiPage> };
  };

  return Object.values(json.query?.pages ?? {}).sort(
    (a, b) => a.pageid - b.pageid,
  );
}

async function searchWikipedia(query: string): Promise<LookupResult[]> {
  const pages = await searchWikipediaPages(query);
  const enriched = await enrichWikiCovers(pages);
  return enriched;
}

/** REST summaries include fair-use box art that pageimages often omits. */
async function fetchWikiSummary(title: string): Promise<{
  title?: string;
  description?: string;
  extract?: string;
  thumbnail?: string;
  original?: string;
  url?: string;
}> {
  const res = await fetch(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
    {
      headers: {
        "Api-User-Agent": "ShumiHobbyApp/1.0 (hobby manager; cover lookup)",
        Accept: "application/json",
      },
    },
  );
  if (!res.ok) return {};
  const json = (await res.json()) as {
    title?: string;
    description?: string;
    extract?: string;
    thumbnail?: { source?: string };
    originalimage?: { source?: string };
    content_urls?: { desktop?: { page?: string } };
  };
  return {
    title: json.title,
    description: json.description,
    extract: json.extract,
    thumbnail: cleanWikiUrl(json.thumbnail?.source),
    original: cleanWikiUrl(json.originalimage?.source),
    url: json.content_urls?.desktop?.page,
  };
}

type WikiDataHints = {
  steam?: string;
  imageUrl?: string;
};

/** Steam AppID (P1733) + image (P18) from Wikidata — one batch, CORS-friendly. */
async function fetchWikiDataHints(
  qids: string[],
): Promise<Record<string, WikiDataHints>> {
  const unique = [...new Set(qids.filter(Boolean))];
  if (unique.length === 0) return {};

  const url = new URL("https://www.wikidata.org/w/api.php");
  url.searchParams.set("action", "wbgetentities");
  url.searchParams.set("ids", unique.slice(0, 20).join("|"));
  url.searchParams.set("props", "claims");
  url.searchParams.set("format", "json");
  url.searchParams.set("origin", "*");

  const res = await fetch(url.toString(), {
    headers: {
      "Api-User-Agent": "ShumiHobbyApp/1.0 (hobby manager; cover lookup)",
    },
  });
  if (!res.ok) return {};

  const json = (await res.json()) as {
    entities?: Record<
      string,
      {
        claims?: {
          P1733?: Array<{
            mainsnak?: { datavalue?: { value?: string } };
          }>;
          P18?: Array<{
            mainsnak?: { datavalue?: { value?: string } };
          }>;
        };
      }
    >;
  };

  const out: Record<string, WikiDataHints> = {};
  for (const [qid, entity] of Object.entries(json.entities ?? {})) {
    const steam = entity.claims?.P1733?.[0]?.mainsnak?.datavalue?.value;
    const file = entity.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
    out[qid] = {
      steam,
      imageUrl: file
        ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=600`
        : undefined,
    };
  }
  return out;
}

function steamCoverCandidates(appId: string): string[] {
  const bases = [
    `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}`,
    `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}`,
  ];
  const files = ["library_600x900.jpg", "library_600x900_2x.jpg", "header.jpg"];
  const urls: string[] = [];
  for (const file of files) {
    for (const base of bases) {
      urls.push(`${base}/${file}`);
    }
  }
  return urls;
}

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  }
  const n = Math.max(1, Math.min(concurrency, items.length || 1));
  await Promise.all(Array.from({ length: n }, () => worker()));
  return out;
}

async function enrichWikiCovers(
  pages: WikiPage[],
  opts?: { preferGames?: boolean; query?: string },
): Promise<LookupResult[]> {
  const ranked = [...pages].sort((a, b) => {
    if (opts?.preferGames || opts?.query) {
      return (
        pageRankScore(b, opts.query, opts.preferGames) -
        pageRankScore(a, opts.query, opts.preferGames)
      );
    }
    return a.pageid - b.pageid;
  });

  const top = ranked.slice(0, 8);
  const hints = await fetchWikiDataHints(
    top.map((p) => p.pageprops?.wikibase_item).filter(Boolean) as string[],
  );

  // REST summaries carry fair-use box art pageimages often omit. Skip when Steam
  // already gives a cover, and keep concurrency low for Wikimedia rate limits.
  const summaries = await mapPool(top, 2, async (p) => {
    const qid = p.pageprops?.wikibase_item;
    const h = qid ? hints[qid] : undefined;
    if (h?.steam) return {};
    if (p.thumbnail?.source && !opts?.preferGames) return {};
    if (p.thumbnail?.source && h?.imageUrl) return {};
    return fetchWikiSummary(p.title);
  });

  return top.map((p, i) => {
    const summary = summaries[i] ?? {};
    const qid = p.pageprops?.wikibase_item;
    const h = qid ? hints[qid] : undefined;
    const steamId = h?.steam;
    const wikiCover =
      summary.original ||
      summary.thumbnail ||
      cleanWikiUrl(p.thumbnail?.source) ||
      h?.imageUrl;
    const steamCovers = steamId ? steamCoverCandidates(steamId) : [];
    const coverUrl = steamCovers[0] || wikiCover;
    const coverFallbacks = uniqueUrls([
      ...steamCovers.slice(1),
      wikiCover,
      summary.thumbnail,
      h?.imageUrl,
    ]).filter((u) => u !== coverUrl);

    return {
      id: String(p.pageid),
      title: cleanGameTitle(summary.title || p.title),
      subtitle: summary.description || p.description,
      coverUrl,
      coverFallbacks: coverFallbacks.length ? coverFallbacks : undefined,
      description: stripHtml(summary.extract) || p.description,
      provider: steamId ? ("steam" as const) : ("wikipedia" as const),
      url: summary.url || p.fullurl,
      estimatedSessionMinutes: opts?.preferGames ? 60 : undefined,
    };
  });
}

function normTitle(value: string): string {
  return value
    .toLowerCase()
    .replace(/[:™®]/g, " ")
    .replace(/\s*\(video game\)\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function titleMatchScore(query: string | undefined, title: string): number {
  if (!query) return 0;
  const q = normTitle(query);
  const t = normTitle(title);
  if (!q || !t) return 0;
  if (t === q) return 100;
  if (t.startsWith(q) || q.startsWith(t)) return 88;
  if (t.includes(q)) return Math.max(55, 78 - Math.min(25, t.length - q.length));
  const qTokens = q.split(" ").filter((tok) => tok.length > 1);
  if (qTokens.length === 0) return 0;
  const hits = qTokens.filter((tok) => t.includes(tok)).length;
  return (hits / qTokens.length) * 50;
}

function pageRankScore(
  page: WikiPage,
  query?: string,
  preferGames?: boolean,
): number {
  const desc = (page.description || "").toLowerCase();
  const title = page.title;
  let score = titleMatchScore(query, title);
  if (preferGames) {
    if (/\bvideo game\b/.test(desc)) score += 12;
    if (/\b\d{4} video game\b/.test(desc)) score += 6;
    if (/\(video game\)/i.test(title)) score += 4;
    if (/\b(series|character|soundtrack|film|album|community|award)\b/.test(desc))
      score -= 10;
    if (/^list of\b/i.test(title)) score -= 20;
  }
  if (page.thumbnail?.source) score += 1;
  return score;
}

function cleanGameTitle(title: string): string {
  return title.replace(/\s*\(video game\)\s*$/i, "").trim();
}

function uniqueUrls(urls: Array<string | undefined>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const u of urls) {
    if (!u || seen.has(u)) continue;
    seen.add(u);
    out.push(u);
  }
  return out;
}

function stripHtml(html?: string): string | undefined {
  if (!html) return undefined;
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim()
    .slice(0, 500);
}

function cleanWikiUrl(url?: string) {
  if (!url) return undefined;
  try {
    const u = new URL(url);
    u.search = "";
    return u.toString();
  } catch {
    return url;
  }
}

async function searchVideoGames(query: string): Promise<LookupResult[]> {
  // One search first to stay under Wikimedia rate limits; widen only if needed.
  let pages = await searchWikipediaPages(query);
  const strongHits = pages.filter(
    (p) => titleMatchScore(query, p.title) >= 70 || gameyDescription(p),
  );
  if (strongHits.length < 3) {
    const more = await searchWikipediaPages(`${query} video game`);
    const merged = new Map<number, WikiPage>();
    for (const page of [...pages, ...more]) {
      if (!merged.has(page.pageid)) merged.set(page.pageid, page);
    }
    pages = [...merged.values()];
  }

  if (pages.length === 0) return [];

  const results = await enrichWikiCovers(pages, {
    preferGames: true,
    query,
  });

  return results
    .filter((r) => {
      const sub = (r.subtitle || "").toLowerCase();
      if (/\b(soundtrack|character|film|album|community|award)\b/.test(sub)) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const byTitle =
        titleMatchScore(query, b.title) - titleMatchScore(query, a.title);
      if (byTitle) return byTitle;
      const aGame = /\bvideo game\b/i.test(a.subtitle || "") ? 1 : 0;
      const bGame = /\bvideo game\b/i.test(b.subtitle || "") ? 1 : 0;
      const aCover = a.coverUrl ? 1 : 0;
      const bCover = b.coverUrl ? 1 : 0;
      return bGame - aGame || bCover - aCover;
    })
    .slice(0, 10);
}

function gameyDescription(page: WikiPage): boolean {
  return /\bvideo game\b/i.test(page.description || "");
}

/** Cover/metadata lookup from the browser (GitHub Pages has no API routes). */
export async function lookupMedia(
  query: string,
  category = "other",
): Promise<LookupResult[]> {
  const q = query.trim();
  if (q.length < 2) throw new Error("Enter at least 2 characters");

  if (category === "anime") {
    return searchAniList(q, "ANIME");
  }
  if (category === "tv-shows") {
    let results = await searchWikipedia(`${q} TV series`);
    if (results.length < 3) {
      const more = await searchWikipedia(`${q} television`);
      results = dedupeByTitle([...results, ...more]);
    }
    return results.slice(0, 10);
  }
  if (category === "movies") {
    let results = await searchWikipedia(`${q} film`);
    if (results.length < 3) {
      const more = await searchWikipedia(`${q} movie`);
      results = dedupeByTitle([...results, ...more]);
    }
    return results.slice(0, 10).map((r) => ({
      ...r,
      estimatedSessionMinutes: r.estimatedSessionMinutes ?? 120,
    }));
  }
  if (category === "video-games") {
    return searchVideoGames(q);
  }
  if (category === "gunpla") {
    let results = await searchWikipedia(`${q} Gunpla OR Gundam model`);
    if (results.length < 3) {
      const more = await searchWikipedia(q);
      results = dedupeByTitle([...results, ...more]).slice(0, 10);
    }
    return results;
  }

  const [wiki, anime] = await Promise.allSettled([
    searchWikipedia(q),
    searchAniList(q, "ANIME"),
  ]);
  return [
    ...(wiki.status === "fulfilled" ? wiki.value : []),
    ...(anime.status === "fulfilled" ? anime.value : []),
  ].slice(0, 10);
}

function dedupeByTitle(results: LookupResult[]): LookupResult[] {
  const seen = new Set<string>();
  const out: LookupResult[] = [];
  for (const r of results) {
    const key = r.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return out;
}

/** Expand a stored cover URL into likely alternates (Steam CDN path variants). */
export function coverUrlCandidates(
  src?: string,
  extra?: string[],
): string[] {
  if (!src) return uniqueUrls(extra ?? []);
  const fromSteam = steamIdsFromUrl(src).flatMap((id) =>
    steamCoverCandidates(id),
  );
  return uniqueUrls([src, ...fromSteam, ...(extra ?? [])]);
}

function steamIdsFromUrl(src: string): string[] {
  const match = src.match(/\/(?:steam\/apps|apps)\/(\d+)\//);
  return match?.[1] ? [match[1]] : [];
}
