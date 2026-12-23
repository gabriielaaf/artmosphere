import type { ArtistBiography } from "../../shared/types/cultural.types";

const USER_AGENT = "Artmosphere/1.0 (https://github.com/gabriielaaf/artmosphere)";

const CACHE_TTL = 7 * 24 * 60 * 60;
const EMPTY_CACHE_TTL = 24 * 60 * 60;

interface WikidataResponse {
    results: {
        bindings: {
            artist: { value: string };
            title: { value: string };
        }[];
    };
}

interface WikipediaResponse {
    error?: unknown;

    query?: {
        pages: {
            pageid?: number;
            missing?: boolean;
            extract?: string;

            pageprops?: {
                wikibase_item?: string;
                disambiguation?: string;
            };
        }[];
    };
}

interface BiographyResponse {
    biography: ArtistBiography | null;
}

// HTTP requests

async function fetchJson<T>(url: URL): Promise<T> {
    const response = await fetch(url.toString(), {
        headers: {
            "User-Agent": USER_AGENT,
            Accept: "application/json",
        },
        signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
        throw new Error(
            `Wikimedia request failed: ${response.status}`
        );
    }

    return await response.json() as T;
}

// Retrieve artist biography

async function fetchBiography(
    artistId: string
): Promise<ArtistBiography | null> {

    // Match the exact Spotify ID using Wikidata

    const wikidataUrl = new URL(
        "https://query.wikidata.org/sparql"
    );

    wikidataUrl.searchParams.set("format", "json");

    wikidataUrl.searchParams.set("query", `
        PREFIX wdt: <http://www.wikidata.org/prop/direct/>
        PREFIX schema: <http://schema.org/>

        SELECT DISTINCT ?artist ?title WHERE {
            ?artist wdt:P1902 "${artistId}" .

            ?article schema:about ?artist ;
                     schema:isPartOf <https://en.wikipedia.org/> ;
                     schema:name ?title .
        }
        LIMIT 2
    `);

    const data = await fetchJson<WikidataResponse>(
        wikidataUrl
    );

    const matches = data.results.bindings;

    if (matches.length !== 1) {
        return null;
    }

    const match = matches[0];

    const wikidataId = match.artist.value
        .split("/")
        .pop();

    // Retrieve Wikipedia extract

    const wikipediaUrl = new URL(
        "https://en.wikipedia.org/w/api.php"
    );

    wikipediaUrl.search = new URLSearchParams({
        action: "query",
        prop: "extracts|pageprops",
        exintro: "1",
        explaintext: "1",
        exchars: "650",
        redirects: "1",
        titles: match.title.value,
        format: "json",
        formatversion: "2",
    }).toString();

    const article = await fetchJson<WikipediaResponse>(
        wikipediaUrl
    );

    if (article.error || !article.query) {
        throw new Error("Invalid Wikipedia response.");
    }

    const page = article.query.pages[0];
    const description = page?.extract?.trim();

    // Validate the matched article

    if (
        !page ||
        page.missing ||
        !page.pageid ||
        !description ||
        !wikidataId ||
        page.pageprops?.wikibase_item !== wikidataId ||
        page.pageprops.disambiguation !== undefined
    ) {
        return null;
    }

    return {
        description,
        source_url: `https://en.wikipedia.org/?curid=${page.pageid}`,
    };
}

// Cached artist biography

export async function getArtistBiography(
    env: Env,
    artistId: string
): Promise<ArtistBiography | null> {

    if (!/^[a-zA-Z0-9]{22}$/.test(artistId)) {
        throw new Error("Invalid artist identifier.");
    }

    const key = `artist-biography:en:v1:${artistId}`;

    // Read cache

    try {
        const cached = await env.CULTURAL_CACHE.get<BiographyResponse>(
            key,
            "json"
        );

        if (cached !== null) {
            return cached.biography;
        }

    } catch (error) {
        console.warn(
            "Artist biography cache read failed",
            error
        );
    }

    // Retrieve biography

    const biography = await fetchBiography(artistId);

    // Cache successful responses

    try {
        await env.CULTURAL_CACHE.put(
            key,
            JSON.stringify({ biography }),
            {
                expirationTtl: biography
                    ? CACHE_TTL
                    : EMPTY_CACHE_TTL,
            }
        );

    } catch (error) {
        console.warn(
            "Artist biography cache write failed",
            error
        );
    }

    return biography;
}