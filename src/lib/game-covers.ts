/**
 * Game cover lookup for a static GitHub Pages app.
 *
 * Steam storesearch and SteamGridDB's public search omit CORS headers, so we
 * reach them through proxy.cors.dev (documented free browser CORS proxy).
 * Image CDN URLs themselves load fine in <img> without CORS.
 */

import type { LookupResult } from "./lookup";

const PROXY = "https://proxy.cors.dev/";

/**
 * Fetch JSON directly, else through the CORS proxy. Returns null when the
 * source can't be reached, or throws instead when `throwOnFail` is set, so a
 * search can tell "no matches" apart from "couldn't ask".
 */
async function proxiedJson<T>(
  url: string,
  { throwOnFail = false }: { throwOnFail?: boolean } = {},
): Promise<T | null> {
  try {
    const direct = await fetch(url);
    // Some endpoints work without a proxy in non-browser runtimes; prefer CORS
    // success in the browser, otherwise fall through to the proxy.
    if (direct.ok) {
      const cors = direct.headers.get("access-control-allow-origin");
      if (cors || typeof window === "undefined") {
        return (await direct.json()) as T;
      }
    }
  } catch {
    // try proxy
  }
  try {
    const res = await fetch(PROXY + url);
    if (!res.ok) throw new Error(`Cover search error ${res.status}`);
    return (await res.json()) as T;
  } catch (e) {
    if (throwOnFail) throw e;
    return null;
  }
}

export function steamCoverCandidates(appId: string): string[] {
  const bases = [
    `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}`,
    `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}`,
  ];
  const files = ["library_600x900.jpg", "library_600x900_2x.jpg", "header.jpg"];
  const urls: string[] = [];
  for (const file of files) {
    for (const base of bases) urls.push(`${base}/${file}`);
  }
  return urls;
}

/** Steam catalog search — best PC covers via CDN library art. */
export async function searchSteamCatalog(
  query: string,
): Promise<LookupResult[]> {
  const url = new URL("https://store.steampowered.com/api/storesearch/");
  url.searchParams.set("term", query);
  url.searchParams.set("l", "english");
  url.searchParams.set("cc", "US");

  const json = await proxiedJson<{
    items?: Array<{
      id: number;
      name: string;
      tiny_image?: string;
      type?: string;
    }>;
  }>(url.toString(), { throwOnFail: true });

  return (json?.items ?? [])
    .filter((item) => !item.type || item.type === "app")
    .filter((item) => titleScore(query, item.name) >= 40)
    .filter(
      (item) =>
        !/\b(soundtrack|ost)\b/i.test(item.name) ||
        /\b(soundtrack|ost)\b/i.test(query),
    )
    .sort((a, b) => titleScore(query, b.name) - titleScore(query, a.name))
    .slice(0, 8)
    .map((item) => {
      const covers = steamCoverCandidates(String(item.id));
      const tiny = item.tiny_image?.split("?")[0];
      const coverUrl = covers[0];
      const coverFallbacks = unique([
        ...covers.slice(1),
        tiny,
      ]).filter((u) => u !== coverUrl);
      return {
        id: String(item.id),
        title: item.name,
        subtitle: "Steam",
        coverUrl,
        coverFallbacks: coverFallbacks.length ? coverFallbacks : undefined,
        provider: "steam" as const,
        url: `https://store.steampowered.com/app/${item.id}`,
        estimatedSessionMinutes: 50,
        sessionHint: "Flexible sessions · ~50m",
      };
    });
}

type SgdbHit = {
  id: number;
  name: string;
  verified?: boolean;
  types?: string[];
  release_date?: number;
};

/** SteamGridDB — strong for console / non-Steam titles (Zelda, Mario, etc.). */
export async function searchSteamGridDb(
  query: string,
): Promise<LookupResult[]> {
  const url = new URL(
    "https://www.steamgriddb.com/api/public/search/autocomplete",
  );
  url.searchParams.set("term", query);

  const json = await proxiedJson<{ success?: boolean; data?: SgdbHit[] }>(
    url.toString(),
    { throwOnFail: true },
  );
  const hits = (json?.data ?? [])
    .filter((h) => h.verified !== false)
    // Autocomplete is greedy ("lost" for "lost judgment") — keep close titles only.
    .filter((h) => titleScore(query, h.name) >= 55)
    .sort((a, b) => titleScore(query, b.name) - titleScore(query, a.name))
    .slice(0, 8);

  const results = await Promise.all(
    hits.map(async (hit) => {
      const covers = await steamGridDbCovers(hit.id);
      const year = hit.release_date
        ? new Date(hit.release_date * 1000).getFullYear()
        : undefined;
      const platforms = (hit.types ?? []).filter(Boolean).join(", ");
      return {
        id: `sgdb-${hit.id}`,
        title: hit.name,
        subtitle: [year, platforms || "SteamGridDB"].filter(Boolean).join(" · "),
        coverUrl: covers[0],
        coverFallbacks: covers.length > 1 ? covers.slice(1) : undefined,
        provider: "steam" as const,
        url: `https://www.steamgriddb.com/game/${hit.id}`,
        estimatedSessionMinutes: 50,
        sessionHint: "Flexible sessions · ~50m",
      } satisfies LookupResult;
    }),
  );

  return results.filter((r) => r.coverUrl);
}

async function steamGridDbCovers(gameId: number): Promise<string[]> {
  const urls: string[] = [];
  // Public asset IDs often align with the game id for a default artwork.
  for (const type of ["grid", "hero"] as const) {
    const json = await proxiedJson<{
      success?: boolean;
      data?: {
        asset?: {
          url?: string;
          thumb?: string;
          width?: number;
          height?: number;
          nsfw?: boolean;
        } | null;
      };
    }>(`https://www.steamgriddb.com/api/public/asset/${type}/${gameId}`);
    const asset = json?.data?.asset;
    if (!asset || asset.nsfw) continue;
    if (asset.url) urls.push(asset.url);
    if (asset.thumb) urls.push(asset.thumb);
  }
  return unique(urls);
}

function unique(urls: Array<string | undefined>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const u of urls) {
    if (!u || seen.has(u)) continue;
    seen.add(u);
    out.push(u);
  }
  return out;
}

/** Merge Steam + SteamGridDB + Wikipedia hits; title match beats noisy wiki pages. */
export function mergeGameLookups(
  query: string,
  groups: LookupResult[][],
): LookupResult[] {
  const q = norm(query);
  const byKey = new Map<string, LookupResult>();

  for (const group of groups) {
    for (const item of group) {
      if (isJunkGameResult(item, query)) continue;
      if (titleScore(query, item.title) < 35) continue;
      const key = norm(item.title);
      const prev = byKey.get(key);
      if (!prev) {
        byKey.set(key, item);
        continue;
      }
      byKey.set(key, pickBetter(prev, item, query));
    }
  }

  return [...byKey.values()]
    .sort((a, b) => relevanceScore(q, b) - relevanceScore(q, a))
    .slice(0, 10);
}

/** Drop people, companies, franchises, and other non-game wiki noise. */
export function isJunkGameResult(item: LookupResult, query = ""): boolean {
  const title = item.title.toLowerCase();
  const sub = `${item.subtitle || ""} ${item.description || ""}`.toLowerCase();
  const q = query.toLowerCase();
  if (/^list of\b/.test(title)) return true;
  if (/\bdisambiguation\b/.test(title) || /\bdisambiguation\b/.test(sub)) return true;
  if (/\bcommunity\b/.test(title)) return true;
  if (/\b(franchise|media franchise)\b/.test(sub)) return true;
  if (/\bvideo game series\b/.test(sub)) return true;
  if (
    /\b(law|legal|contract law|defendant|topics referred)\b/.test(sub) &&
    !/\bvideo game\b/.test(sub)
  ) {
    return true;
  }
  if (/\b(video )?game (developer|publisher|company|designer)\b/.test(sub))
    return true;
  if (
    /\b(actor|actress|singer|composer|director|personality|radio personality|voice actor)\b/.test(
      sub,
    )
  ) {
    return true;
  }
  if (/\(born\b/.test(sub)) return true;
  if (/\bfictional character\b|\bcharacter in\b|\bcharacters of\b/.test(sub)) {
    return true;
  }
  if (/\b(album|film|award|community)\b/.test(sub)) {
    // Keep if it's clearly a specific game title page.
    if (!/\b\d{4} video game\b/.test(sub) && !/\(video game\)/.test(title)) {
      return true;
    }
  }
  // Steam OSTs / music DLC — only keep when the user asked for a soundtrack.
  if (/\b(soundtrack|ost)\b/i.test(item.title) && !/\b(soundtrack|ost)\b/i.test(q)) {
    return true;
  }
  return false;
}

function relevanceScore(query: string, item: LookupResult): number {
  let score = titleScore(query, item.title) * 4;
  const sub = (item.subtitle || "").toLowerCase();
  if (/\b\d{4} video game\b/.test(sub) || /\(video game\)/i.test(item.title)) {
    score += 20;
  }
  if (/store\.steampowered\.com/.test(item.url || "")) score += 18;
  if (/steamgriddb\.com/.test(item.url || "")) score += 10;
  if (item.coverUrl) score += 6;
  if (/\bvideo game series\b|\bfranchise\b|\bdeveloper\b/.test(sub)) score -= 40;
  // Prefer the compact main title over long DLC/expansion names when scores tie.
  score -= Math.min(12, Math.max(0, norm(item.title).length - norm(query).length) * 0.35);
  return score;
}

function pickBetter(
  a: LookupResult,
  b: LookupResult,
  query: string,
): LookupResult {
  const aScore = relevanceScore(query, a);
  const bScore = relevanceScore(query, b);
  if (bScore > aScore + 2) return mergeMeta(b, a);
  if (aScore > bScore + 2) return mergeMeta(a, b);

  const aSteam = /store\.steampowered/.test(a.url || "");
  const bSteam = /store\.steampowered/.test(b.url || "");
  const aPortrait = /library_600x900|\/grid\//.test(a.coverUrl || "");
  const bPortrait = /library_600x900|\/grid\//.test(b.coverUrl || "");

  if (a.coverUrl && !b.coverUrl) return mergeMeta(a, b);
  if (b.coverUrl && !a.coverUrl) return mergeMeta(b, a);
  if (bSteam && !aSteam) return mergeMeta(b, a);
  if (aSteam && !bSteam) return mergeMeta(a, b);
  if (bPortrait && !aPortrait) return mergeMeta(b, a);
  if (aPortrait && !bPortrait) return mergeMeta(a, b);

  // Combine fallbacks
  return {
    ...a,
    coverFallbacks: unique([
      ...(a.coverFallbacks ?? []),
      b.coverUrl,
      ...(b.coverFallbacks ?? []),
    ]).filter((u) => u !== a.coverUrl),
    description: a.description || b.description,
    sessionHint: a.sessionHint || b.sessionHint,
    estimatedSessionMinutes:
      a.estimatedSessionMinutes ?? b.estimatedSessionMinutes,
  };
}

function mergeMeta(primary: LookupResult, secondary: LookupResult): LookupResult {
  return {
    ...primary,
    coverFallbacks: unique([
      ...(primary.coverFallbacks ?? []),
      secondary.coverUrl,
      ...(secondary.coverFallbacks ?? []),
    ]).filter((u) => u !== primary.coverUrl),
    description: primary.description || secondary.description,
    subtitle: primary.subtitle || secondary.subtitle,
    sessionHint: primary.sessionHint || secondary.sessionHint,
    estimatedSessionMinutes:
      primary.estimatedSessionMinutes ?? secondary.estimatedSessionMinutes,
  };
}

function norm(value: string): string {
  return value
    .toLowerCase()
    .replace(/[:™®]/g, " ")
    .replace(/\s*\(video game\)\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function titleScore(query: string, title: string): number {
  const q = norm(query);
  const t = norm(title);
  if (!q || !t) return 0;
  if (t === q) return 100;

  const qTokens = q.split(" ").filter((tok) => tok.length > 1);
  const tTokens = t.split(" ").filter((tok) => tok.length > 1);

  // Title is the query plus a subtitle/DLC suffix.
  if (t.startsWith(`${q} `) || t.startsWith(q)) return 92;

  // Query starts with title — only strong when title covers most of the query
  // ("Lost Judgment" query must not rank bare "Lost" highly).
  if (q.startsWith(t) || q.startsWith(`${t} `)) {
    if (tTokens.length < qTokens.length) {
      return (tTokens.length / Math.max(qTokens.length, 1)) * 38;
    }
    return 85;
  }

  if (t.includes(q)) {
    return Math.max(55, 80 - Math.min(25, t.length - q.length));
  }
  if (!qTokens.length) return 0;
  const hits = qTokens.filter((tok) => t.includes(tok)).length;
  if (hits === qTokens.length) {
    return Math.max(
      55,
      72 - Math.min(20, Math.abs(tTokens.length - qTokens.length) * 4),
    );
  }
  return (hits / qTokens.length) * 42;
}
