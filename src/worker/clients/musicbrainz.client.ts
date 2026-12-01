import type { MusicBrainzArtist, MusicBrainzArtistSearchResponse, MusicBrainzAlbumBrowseResponse, MusicBrainzTrackSearchResponse, MusicBrainzAlbumSearchResponse, MusicBrainzReleaseGroup, MusicBrainzReleaseDetails, MusicBrainzRecording } from "../types/musicbrainz.types";

const MUSICBRAINZ_BASE_URL = "https://musicbrainz.org/ws/2";
const DEFAULT_PAGE_SIZE = 20;
const SEARCH_CACHE_TTL = 15 * 60;
const DETAILS_CACHE_TTL = 24 * 60 * 60;
const CACHE_VERSION = "v1";

const MAX_RETRIES = 1;
const MIN_RETRY_DELAY = 5500;
const MAX_RETRY_DELAY = 10000;

export class MusicBrainzRequestError extends Error {
    constructor(public readonly status: number | null) {
        super(
            status === null
                ? "MusicBrainz connection or response failure"
                : `MusicBrainz request failed: ${status}`
        );

        this.name = "MusicBrainzRequestError";
    }
}

async function buildCacheKey(url: URL): Promise<string> {
    const encoded = new TextEncoder().encode(url.toString());
    const hash = await crypto.subtle.digest("SHA-256", encoded);

    const hex = Array.from(new Uint8Array(hash))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");

    return `musicbrainz:${CACHE_VERSION}:${hex}`;
}

async function fetchWithRetry(
    env: Env,
    url: URL
): Promise<Response> {
    const id = env.MUSICBRAINZ_LIMITER.idFromName("musicbrainz-global");
    const limiter = env.MUSICBRAINZ_LIMITER.get(id);

    for (let attempt = 0; ; attempt++) {
        const response = await limiter.fetch(url.toString(), {
            method: "GET",
        });

        const retryable =
            response.status === 429 ||
            response.status === 503;

        if (!retryable || attempt >= MAX_RETRIES) {
            return response;
        }

        const retryAfter = response.headers.get("Retry-After");

        let delay = MIN_RETRY_DELAY;

        if (retryAfter) {
            const retryTime = /^\d+$/.test(retryAfter)
                ? Number(retryAfter) * 1000
                : Date.parse(retryAfter) - Date.now();

            if (Number.isFinite(retryTime)) {
                delay = Math.max(delay, retryTime);
            }
        }

        if (delay > MAX_RETRY_DELAY) {
            return response;
        }

        console.warn("Retrying MusicBrainz request", {
            status: response.status,
            delay,
            path: url.pathname,
        });

        await response.body?.cancel();

        await new Promise<void>((resolve) => {
            setTimeout(resolve, delay);
        });
    }
}

// Shared HTTP client

export async function musicbrainzGet<T>(
    env: Env,
    path: string,
    params: Record<string, string> = {},
    cacheTtl?: number
): Promise<T> {
    const url = new URL(`${MUSICBRAINZ_BASE_URL}${path}`);

    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
    }

    url.searchParams.set("fmt", "json");
    url.searchParams.sort();

    const cacheKey = await buildCacheKey(url);

    const ttl = cacheTtl ?? (
        url.searchParams.has("query")
            ? SEARCH_CACHE_TTL
            : DETAILS_CACHE_TTL
    );

    // Read from cache
    try {
        const cached = await env.CULTURAL_CACHE.get<T>(
            cacheKey,
            "json"
        );

        if (cached !== null) {
            console.log("MusicBrainz cache HIT:", path);
            return cached;
        }

        console.log("MusicBrainz cache MISS:", path);
    } catch (error) {
        console.warn("MusicBrainz cache read failed:", error);
    }

    // Request external data through the Durable Object
    try {
        const response = await fetchWithRetry(env, url);
        
        if (!response.ok) {
            throw new MusicBrainzRequestError(response.status);
        }

        const data = await response.json() as T;

        // Cache successful responses
        try {
            await env.CULTURAL_CACHE.put(
                cacheKey,
                JSON.stringify(data),
                {
                    expirationTtl: ttl,
                }
            );
        } catch (error) {
            console.warn("MusicBrainz cache write failed:", error);
        }

        return data;
    } catch (error) {
        if (error instanceof MusicBrainzRequestError) {
            throw error;
        }

        throw new MusicBrainzRequestError(null);
    }
}

// Shared helpers

function getPaginationParams(
    page: number,
    limit: number
): Record<string, string> {
    return {
        limit: String(limit),
        offset: String((page - 1) * limit),
    };
}

function escapeSearchQuery(query: string): string {
    return query.trim().replace(
        /[+\-&|!(){}\[\]^"~*?:\\/]/g,
        "\\$&"
    );
}

// Artists

export function searchMusicBrainzArtists(
    env: Env,
    query: string,
    page = 1,
    limit = DEFAULT_PAGE_SIZE
): Promise<MusicBrainzArtistSearchResponse> {
    return musicbrainzGet<MusicBrainzArtistSearchResponse>(
        env,
        "/artist",
        {
            query: escapeSearchQuery(query),
            ...getPaginationParams(page, limit),
        }
    );
}

export function getMusicBrainzArtistDetails(
    env: Env,
    artistId: string
): Promise<MusicBrainzArtist> {
    return musicbrainzGet<MusicBrainzArtist>(
        env,
        `/artist/${encodeURIComponent(artistId)}`,
        {
            inc: "genres",
        }
    );
}

export function getMusicBrainzArtistAlbums(
    env: Env,
    artistId: string,
    page = 1,
    limit = DEFAULT_PAGE_SIZE
): Promise<MusicBrainzAlbumBrowseResponse> {
    return musicbrainzGet<MusicBrainzAlbumBrowseResponse>(
        env,
        "/release-group",
        {
            artist: artistId,
            type: "album|single|ep",
            inc: "artist-credits+genres",
            ...getPaginationParams(page, limit),
        }
    );
}

export function getMusicBrainzArtistTracks(
    env: Env,
    artistId: string,
    page = 1,
    limit = DEFAULT_PAGE_SIZE
): Promise<MusicBrainzTrackSearchResponse> {
    return musicbrainzGet<MusicBrainzTrackSearchResponse>(
        env,
        "/recording",
        {
            query: `arid:${escapeSearchQuery(artistId)} AND status:official`,
            ...getPaginationParams(page, limit),
        },
        DETAILS_CACHE_TTL
    );
}

// Albums

export function searchMusicBrainzAlbums(
    env: Env,
    query: string,
    page = 1,
    limit = DEFAULT_PAGE_SIZE
): Promise<MusicBrainzAlbumSearchResponse> {
    return musicbrainzGet<MusicBrainzAlbumSearchResponse>(
        env,
        "/release-group",
        {
            query: `releasegroup:"${escapeSearchQuery(query)}" AND (primarytype:album OR primarytype:single OR primarytype:ep) AND status:official`,
            ...getPaginationParams(page, limit),
        }
    );
}

export function getMusicBrainzAlbumDetails(
    env: Env,
    albumId: string
): Promise<MusicBrainzReleaseGroup> {
    return musicbrainzGet<MusicBrainzReleaseGroup>(
        env,
        `/release-group/${encodeURIComponent(albumId)}`,
        {
            inc: "artist-credits+genres+releases",
            status: "official",
        }
    );
}

export function getMusicBrainzReleaseDetails(
    env: Env,
    releaseId: string
): Promise<MusicBrainzReleaseDetails> {
    return musicbrainzGet<MusicBrainzReleaseDetails>(
        env,
        `/release/${encodeURIComponent(releaseId)}`,
        {
            inc: "recordings+artist-credits",
        }
    );
}

// Tracks

export function searchMusicBrainzTracks(
    env: Env,
    query: string,
    page = 1,
    limit = DEFAULT_PAGE_SIZE,
    artist?: string
): Promise<MusicBrainzTrackSearchResponse> {
    const conditions = [
        `recording:"${escapeSearchQuery(query)}"`,
        "status:official",
        "video:false",
    ];

    if (artist?.trim()) {
        conditions.push(
            `artist:"${escapeSearchQuery(artist)}"`
        );
    }

    return musicbrainzGet<MusicBrainzTrackSearchResponse>(
        env,
        "/recording",
        {
            query: conditions.join(" AND "),
            ...getPaginationParams(page, limit),
        }
    );
}

export function getMusicBrainzTrackDetails(
    env: Env,
    trackId: string
): Promise<MusicBrainzRecording> {
    return musicbrainzGet<MusicBrainzRecording>(
        env,
        `/recording/${encodeURIComponent(trackId)}`,
        {
            inc: "artist-credits+genres+releases+release-groups",
            status: "official",
        }
    );
}