import {
  isJunkGameResult,
  mergeGameLookups,
  searchSteamCatalog,
  searchSteamGridDb,
  steamCoverCandidates,
} from "./game-covers";
import {
  estimateAnimeSession,
  estimateGameSession,
  estimateGunplaSession,
  estimateMovieSession,
  estimateTvSession,
} from "./session-estimate";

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
  /** Typical one-sitting length for Pick time budgets. */
  estimatedSessionMinutes?: number;
  /** Human hint, e.g. "≈24 min episode" or "Short sessions". */
  sessionHint?: string;
  genres?: string[];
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
              duration
              format
              genres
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
          duration?: number | null;
          format?: string | null;
          genres?: string[];
          coverImage?: { large?: string };
          siteUrl?: string;
        }>;
      };
    };
  };

  return (json.data?.Page?.media ?? []).map((m) => {
    const isMovie = m.format === "MOVIE";
    const session = isMovie
      ? {
          minutes: m.duration && m.duration > 1 ? m.duration : 120,
          label:
            m.duration && m.duration > 1
              ? `≈${m.duration} min runtime`
              : "≈120 min runtime",
        }
      : estimateAnimeSession(m.duration ?? undefined);
    const bits = [
      m.title.romaji && m.title.english ? m.title.romaji : undefined,
      session.label,
      m.episodes ? `${m.episodes} eps` : undefined,
    ].filter(Boolean);

    return {
      id: String(m.id),
      title: m.title.english || m.title.romaji || m.title.native || "Untitled",
      subtitle: bits.join(" · ") || undefined,
      coverUrl: m.coverImage?.large,
      description: stripHtml(m.description),
      episodes: m.episodes ?? undefined,
      provider: "anilist" as const,
      url: m.siteUrl,
      estimatedSessionMinutes: session.minutes,
      sessionHint: session.label,
      genres: m.genres,
    };
  });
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
  durationMinutes?: number;
  genreLabels?: string[];
};

type WikiClaimValue = {
  mainsnak?: {
    datavalue?: {
      value?:
        | string
        | { id?: string; amount?: string; unit?: string };
    };
  };
};

/** Steam AppID, image, runtime, and genres from Wikidata — CORS-friendly. */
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
          P1733?: WikiClaimValue[];
          P18?: WikiClaimValue[];
          P2047?: WikiClaimValue[];
          P136?: WikiClaimValue[];
        };
      }
    >;
  };

  const out: Record<string, WikiDataHints> = {};
  const genreIds: string[] = [];

  for (const [qid, entity] of Object.entries(json.entities ?? {})) {
    const steamRaw = entity.claims?.P1733?.[0]?.mainsnak?.datavalue?.value;
    const steam = typeof steamRaw === "string" ? steamRaw : undefined;
    const fileRaw = entity.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
    const file = typeof fileRaw === "string" ? fileRaw : undefined;
    const durationRaw = entity.claims?.P2047?.[0]?.mainsnak?.datavalue?.value;
    const genres = (entity.claims?.P136 ?? [])
      .map((c) => {
        const v = c.mainsnak?.datavalue?.value;
        return v && typeof v === "object" ? v.id : undefined;
      })
      .filter((id): id is string => Boolean(id));
    genreIds.push(...genres);
    out[qid] = {
      steam,
      imageUrl: file
        ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=600`
        : undefined,
      durationMinutes: parseWikiDurationMinutes(durationRaw),
      genreLabels: genres,
    };
  }

  const labels = await fetchWikiEntityLabels(genreIds);
  for (const hint of Object.values(out)) {
    hint.genreLabels = (hint.genreLabels ?? [])
      .map((id) => labels[id] || id)
      .filter(Boolean);
  }
  return out;
}

async function fetchWikiEntityLabels(
  ids: string[],
): Promise<Record<string, string>> {
  const unique = [...new Set(ids.filter(Boolean))].slice(0, 40);
  if (unique.length === 0) return {};
  const url = new URL("https://www.wikidata.org/w/api.php");
  url.searchParams.set("action", "wbgetentities");
  url.searchParams.set("ids", unique.join("|"));
  url.searchParams.set("props", "labels");
  url.searchParams.set("languages", "en");
  url.searchParams.set("format", "json");
  url.searchParams.set("origin", "*");
  const res = await fetch(url.toString(), {
    headers: {
      "Api-User-Agent": "ShumiHobbyApp/1.0 (hobby manager; cover lookup)",
    },
  });
  if (!res.ok) return {};
  const json = (await res.json()) as {
    entities?: Record<string, { labels?: { en?: { value?: string } } }>;
  };
  const out: Record<string, string> = {};
  for (const [id, entity] of Object.entries(json.entities ?? {})) {
    const label = entity.labels?.en?.value;
    if (label) out[id] = label;
  }
  return out;
}

function parseWikiDurationMinutes(
  value?: string | { id?: string; amount?: string; unit?: string },
): number | undefined {
  if (!value || typeof value === "string") return undefined;
  const amount = Math.abs(Number(value.amount));
  if (!Number.isFinite(amount) || amount <= 0) return undefined;
  const unit = value.unit || "";
  if (unit.endsWith("/Q7727")) return Math.round(amount); // minute
  if (unit.endsWith("/Q11574")) return Math.max(1, Math.round(amount / 60)); // second
  if (unit.endsWith("/Q25235")) return Math.round(amount * 60); // hour
  // Many film runtimes are stored in minutes with a minute unit; fall back carefully.
  if (amount >= 5 && amount <= 400) return Math.round(amount);
  return undefined;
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

    const title = cleanGameTitle(summary.title || p.title);
    const description = stripHtml(summary.extract) || p.description;
    const session = opts?.preferGames
      ? estimateGameSession({
          title,
          description,
          genres: h?.genreLabels,
        })
      : opts?.query && /\b(film|movie)\b/i.test(p.description || "")
        ? estimateMovieSession(h?.durationMinutes)
        : undefined;

    return {
      id: String(p.pageid),
      title,
      subtitle: [summary.description || p.description, session?.label]
        .filter(Boolean)
        .join(" · ") || undefined,
      coverUrl,
      coverFallbacks: coverFallbacks.length ? coverFallbacks : undefined,
      description,
      provider: steamId ? ("steam" as const) : ("wikipedia" as const),
      url: summary.url || p.fullurl,
      estimatedSessionMinutes: session?.minutes,
      sessionHint: session?.label,
      genres: h?.genreLabels,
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
  // Prefer catalog sources; qualify Wikipedia as "video game" so actors/franchises
  // don't dominate when Steam/SteamGridDB are slow or blocked.
  const settled = await Promise.allSettled([
    searchSteamCatalog(query),
    searchSteamGridDb(query),
    searchWikipediaPages(`${query} video game`),
    searchWikipediaPages(query),
  ]);
  // Every source failed: that's "couldn't search", not "no such game".
  if (settled.every((r) => r.status === "rejected")) {
    throw new LookupUnavailableError();
  }
  const [steam, sgdb, wikiGamePages, wikiPlainPages] = settled;

  const pages = new Map<number, WikiPage>();
  for (const list of [
    wikiGamePages.status === "fulfilled" ? wikiGamePages.value : [],
    wikiPlainPages.status === "fulfilled" ? wikiPlainPages.value : [],
  ]) {
    for (const page of list) {
      if (!isLikelyGameWikiPage(page, query)) continue;
      if (!pages.has(page.pageid)) pages.set(page.pageid, page);
    }
  }

  const wikiResults =
    pages.size > 0
      ? await enrichWikiCovers([...pages.values()], {
          preferGames: true,
          query,
        })
      : [];

  return mergeGameLookups(query, [
    steam.status === "fulfilled" ? steam.value : [],
    sgdb.status === "fulfilled" ? sgdb.value : [],
    wikiResults,
  ]);
}

function isLikelyGameWikiPage(page: WikiPage, query: string): boolean {
  const desc = (page.description || "").toLowerCase();
  const title = page.title;
  if (titleMatchScore(query, title) < 35) return false;
  if (/^list of\b/i.test(title)) return false;
  if (/\bdisambiguation\b/i.test(title) || /\bcommunity\b/i.test(title)) return false;
  if (/\b(actor|actress|singer|developer|publisher|composer|director|personality)\b/.test(desc))
    return false;
  if (/\(born\b/.test(desc)) return false;
  if (/\b(franchise|video game series)\b/.test(desc)) return false;
  if (/\b(law|legal|contract law|topics referred)\b/.test(desc) && !/\bvideo game\b/.test(desc))
    return false;
  if (/\b\d{4} video game\b/.test(desc) || /\(video game\)/i.test(title)) {
    return true;
  }
  // Allow a strong title match even without a clean description.
  return titleMatchScore(query, title) >= 80;
}

/** Cover/metadata lookup from the browser (GitHub Pages has no API routes). */
/** The lookup services couldn't be reached (offline, or a source is down). */
export class LookupUnavailableError extends Error {
  constructor() {
    super("Couldn’t reach the cover search");
    this.name = "LookupUnavailableError";
  }
}

export async function lookupMedia(
  query: string,
  category = "other",
): Promise<LookupResult[]> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new LookupUnavailableError();
  }
  try {
    return await lookupMediaFrom(query, category);
  } catch (e) {
    // fetch() rejects with a TypeError when the network or CORS fails.
    if (e instanceof TypeError || /\berror \d{3}\b/i.test(String(e))) {
      throw new LookupUnavailableError();
    }
    throw e;
  }
}

async function lookupMediaFrom(
  query: string,
  category: string,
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
    return dropPersonResults(results)
      .slice(0, 10)
      .map((r) => {
        const session = estimateTvSession({ description: r.description });
        return {
          ...r,
          estimatedSessionMinutes: r.estimatedSessionMinutes ?? session.minutes,
          sessionHint: r.sessionHint ?? session.label,
        };
      });
  }
  if (category === "movies") {
    let results = await searchWikipedia(`${q} film`);
    if (results.length < 3) {
      const more = await searchWikipedia(`${q} movie`);
      results = dedupeByTitle([...results, ...more]);
    }
    return dropPersonResults(results)
      .slice(0, 10)
      .map((r) => {
        const session = estimateMovieSession(r.estimatedSessionMinutes);
        return {
          ...r,
          estimatedSessionMinutes: r.estimatedSessionMinutes ?? session.minutes,
          sessionHint: r.sessionHint ?? session.label,
        };
      });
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
    const session = estimateGunplaSession();
    return dropPersonResults(results).map((r) => ({
      ...r,
      estimatedSessionMinutes: r.estimatedSessionMinutes ?? session.minutes,
      sessionHint: r.sessionHint ?? session.label,
    }));
  }

  // "Other" / custom: pull games + anime + wiki, but never lead with actors.
  const [wiki, anime, games] = await Promise.allSettled([
    searchWikipedia(q),
    searchAniList(q, "ANIME"),
    searchVideoGames(q),
  ]);
  const wikiHits = dropPersonResults(
    wiki.status === "fulfilled" ? wiki.value : [],
  ).filter((r) => !isJunkGameResult(r, q));
  return mergeGameLookups(q, [
    games.status === "fulfilled" ? games.value : [],
    anime.status === "fulfilled" ? anime.value : [],
    wikiHits,
  ]);
}

function dropPersonResults(results: LookupResult[]): LookupResult[] {
  return results.filter((r) => {
    const sub = `${r.subtitle || ""} ${r.description || ""}`.toLowerCase();
    if (/\(born\b/.test(sub)) return false;
    if (
      /\b(actor|actress|singer|radio personality|voice actor|musician|politician)\b/.test(
        sub,
      )
    ) {
      return false;
    }
    return true;
  });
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
