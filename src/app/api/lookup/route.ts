import { NextResponse } from "next/server";

export type LookupResult = {
  id: string;
  title: string;
  subtitle?: string;
  coverUrl?: string;
  description?: string;
  episodes?: number;
  provider: "anilist" | "wikipedia" | "steam";
  url?: string;
  estimatedSessionMinutes?: number;
};

type Body = {
  query: string;
  category?: string;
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
              format
              averageScore
            }
          }
        }
      `,
      variables: { search: query, type },
    }),
    next: { revalidate: 0 },
  });

  if (!res.ok) {
    throw new Error(`AniList error ${res.status}`);
  }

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

async function searchWikipedia(query: string): Promise<LookupResult[]> {
  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.searchParams.set("action", "query");
  url.searchParams.set("generator", "search");
  url.searchParams.set("gsrsearch", query);
  url.searchParams.set("gsrlimit", "8");
  url.searchParams.set("prop", "pageimages|description|info");
  url.searchParams.set("inprop", "url");
  url.searchParams.set("piprop", "thumbnail");
  url.searchParams.set("pithumbsize", "600");
  url.searchParams.set("format", "json");
  url.searchParams.set("origin", "*");

  const res = await fetch(url.toString(), {
    headers: {
      "Api-User-Agent": "ShumiHobbyApp/1.0 (personal hobby manager; cover lookup)",
    },
    next: { revalidate: 0 },
  });
  if (!res.ok) throw new Error(`Wikipedia error ${res.status}`);
  const json = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          pageid: number;
          title: string;
          description?: string;
          fullurl?: string;
          thumbnail?: { source?: string };
        }
      >;
    };
  };

  return Object.values(json.query?.pages ?? {})
    .sort((a, b) => a.pageid - b.pageid)
    .map((p) => ({
      id: String(p.pageid),
      title: p.title,
      subtitle: p.description,
      coverUrl: cleanWikiUrl(p.thumbnail?.source),
      description: p.description,
      provider: "wikipedia" as const,
      url: p.fullurl,
    }));
}

async function searchSteam(query: string): Promise<LookupResult[]> {
  const url = new URL("https://store.steampowered.com/api/storesearch/");
  url.searchParams.set("term", query);
  url.searchParams.set("l", "english");
  url.searchParams.set("cc", "US");

  const res = await fetch(url.toString(), { next: { revalidate: 0 } });
  if (!res.ok) throw new Error(`Steam error ${res.status}`);
  const json = (await res.json()) as {
    items?: Array<{ id: number; name: string; tiny_image?: string }>;
  };

  return (json.items ?? []).slice(0, 8).map((item) => ({
    id: String(item.id),
    title: item.name,
    coverUrl: `https://cdn.cloudflare.steamstatic.com/steam/apps/${item.id}/library_600x900.jpg`,
    provider: "steam" as const,
    url: `https://store.steampowered.com/app/${item.id}`,
    estimatedSessionMinutes: 60,
  }));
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

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const query = body.query?.trim();
    if (!query || query.length < 2) {
      return NextResponse.json(
        { error: "Enter at least 2 characters" },
        { status: 400 },
      );
    }

    const category = body.category ?? "other";
    let results: LookupResult[] = [];

    if (category === "anime") {
      results = await searchAniList(query, "ANIME");
    } else if (category === "video-games") {
      const [steam, wiki] = await Promise.allSettled([
        searchSteam(query),
        searchWikipedia(query),
      ]);
      const steamHits = steam.status === "fulfilled" ? steam.value : [];
      const wikiHits = wiki.status === "fulfilled" ? wiki.value : [];
      // Prefer Steam covers when available; fill with Wikipedia
      const seen = new Set(steamHits.map((r) => r.title.toLowerCase()));
      results = [
        ...steamHits,
        ...wikiHits.filter((w) => !seen.has(w.title.toLowerCase())),
      ].slice(0, 10);
    } else if (category === "gunpla") {
      results = await searchWikipedia(`${query} Gunpla OR Gundam model`);
      if (results.length < 3) {
        const more = await searchWikipedia(query);
        results = [...results, ...more].slice(0, 10);
      }
    } else {
      const [wiki, anime] = await Promise.allSettled([
        searchWikipedia(query),
        searchAniList(query, "ANIME"),
      ]);
      results = [
        ...(wiki.status === "fulfilled" ? wiki.value : []),
        ...(anime.status === "fulfilled" ? anime.value : []),
      ].slice(0, 10);
    }

    return NextResponse.json({ results });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lookup failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
