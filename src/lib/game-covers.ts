/**
 * Game cover lookup for a static GitHub Pages app.
 *
 * Steam storesearch and SteamGridDB's public search omit CORS headers, so we
 * reach them through proxy.cors.dev (documented free browser CORS proxy).
 * Image CDN URLs themselves load fine in <img> without CORS.
 */

import type { LookupResult } from "./lookup";

const PROXY = "https://proxy.cors.dev/";

async function proxiedJson<T>(url: string): Promise<T | null> {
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
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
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
  }>(url.toString());

  return (json?.items ?? [])
    .filter((item) => !item.type || item.type === "app")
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
  );
  const hits = (json?.data ?? [])
    .filter((h) => h.verified !== false)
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

/** Merge Steam + SteamGridDB + Wikipedia hits; prefer rows that already have art. */
export function mergeGameLookups(
  query: string,
  groups: LookupResult[][],
): LookupResult[] {
  const q = norm(query);
  const byKey = new Map<string, LookupResult>();

  for (const group of groups) {
    for (const item of group) {
      const key = norm(item.title);
      const prev = byKey.get(key);
      if (!prev) {
        byKey.set(key, item);
        continue;
      }
      byKey.set(key, pickBetter(prev, item));
    }
  }

  return [...byKey.values()]
    .sort((a, b) => {
      const cover = Number(Boolean(b.coverUrl)) - Number(Boolean(a.coverUrl));
      if (cover) return cover;
      return titleScore(q, b.title) - titleScore(q, a.title);
    })
    .slice(0, 10);
}

function pickBetter(a: LookupResult, b: LookupResult): LookupResult {
  const aSteam = a.provider === "steam" && /store\.steampowered/.test(a.url || "");
  const bSteam = b.provider === "steam" && /store\.steampowered/.test(b.url || "");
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
  if (t === q) return 100;
  if (t.startsWith(q) || q.startsWith(t)) return 88;
  if (t.includes(q)) return Math.max(55, 78 - Math.min(25, t.length - q.length));
  const qTokens = q.split(" ").filter((tok) => tok.length > 1);
  if (!qTokens.length) return 0;
  return (qTokens.filter((tok) => t.includes(tok)).length / qTokens.length) * 50;
}
