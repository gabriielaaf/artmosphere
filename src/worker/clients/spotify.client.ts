import type { SpotifySearchType, SpotifySearchResponse, SpotifyArtist, SpotifyAlbum, SpotifyAlbumDetails, SpotifyTrack, SpotifyTrackReference, SpotifyPaging } from "../types/spotify.types";

const SPOTIFY_BASE_URL = "https://api.spotify.com/v1";
const SPOTIFY_TOKEN_URL = "https://accounts.spotify.com/api/token";

const REQUEST_TIMEOUT = 5000;
const TOKEN_EXPIRATION_BUFFER = 60 * 1000;

const DEFAULT_PAGE_SIZE = 10;
const DEFAULT_MARKET = "PT";

interface SpotifyTokenResponse {
    access_token: string;
    token_type: string;
    expires_in: number;
}

interface CachedToken {
    value: string;
    expiresAt: number;
}

let cachedToken: CachedToken | null = null;

export class SpotifyRequestError extends Error {
    constructor(public readonly status: number | null) {
        super(
            status === null
                ? "Spotify connection or response failure"
                : `Spotify request failed: ${status}`
        );

        this.name = "SpotifyRequestError";
    }
}


// Authentication

async function getSpotifyAccessToken(env: Env): Promise<string> {
    if (cachedToken && Date.now() < cachedToken.expiresAt) {
        return cachedToken.value;
    }

    const credentials = btoa(
        `${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`
    );

    const response = await fetch(SPOTIFY_TOKEN_URL, {
        method: "POST",
        headers: {
            Authorization: `Basic ${credentials}`,
            "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
            grant_type: "client_credentials",
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });

    if (!response.ok) {
        throw new SpotifyRequestError(response.status);
    }

    const data = await response.json() as SpotifyTokenResponse;

    cachedToken = {
        value: data.access_token,
        expiresAt:
            Date.now() +
            data.expires_in * 1000 -
            TOKEN_EXPIRATION_BUFFER,
    };

    return cachedToken.value;
}


// Shared HTTP client

export async function spotifyGet<T>(
    env: Env,
    path: string,
    params: Record<string, string> = {}
): Promise<T> {
    const url = new URL(`${SPOTIFY_BASE_URL}${path}`);

    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
    }

    try {
        const token = await getSpotifyAccessToken(env);

        const response = await fetch(url.toString(), {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/json",
            },
            signal: AbortSignal.timeout(REQUEST_TIMEOUT),
        });

        if (!response.ok) {
            if (response.status === 401) {
                cachedToken = null;
            }

            throw new SpotifyRequestError(response.status);
        }

        return await response.json() as T;

    } catch (error) {
        if (error instanceof SpotifyRequestError) {
            throw error;
        }

        console.error("Spotify upstream error:", {
            path,
            name: error instanceof Error
                ? error.name
                : "Unknown",
            message: error instanceof Error
                ? error.message
                : String(error),
        });

        throw new SpotifyRequestError(null);
    }
}


// Pagination

function getPaginationParams(
    page: number,
    limit = DEFAULT_PAGE_SIZE
): Record<string, string> {
    return {
        limit: String(limit),
        offset: String((page - 1) * limit),
    };
}


// Search

export function searchSpotify(
    env: Env,
    query: string,
    type: SpotifySearchType,
    page = 1
): Promise<SpotifySearchResponse> {
    return spotifyGet<SpotifySearchResponse>(
        env,
        "/search",
        {
            q: query.trim(),
            type,
            market: DEFAULT_MARKET,
            ...getPaginationParams(page),
        }
    );
}


// Artist details

export function getSpotifyArtistDetails(
    env: Env,
    artistId: string
): Promise<SpotifyArtist> {
    return spotifyGet<SpotifyArtist>(
        env,
        `/artists/${encodeURIComponent(artistId)}`
    );
}


// Artist albums

export function getSpotifyArtistAlbums(
    env: Env,
    artistId: string,
    page = 1
): Promise<SpotifyPaging<SpotifyAlbum>> {
    return spotifyGet<SpotifyPaging<SpotifyAlbum>>(
        env,
        `/artists/${encodeURIComponent(artistId)}/albums`,
        {
            include_groups: "album,single",
            market: DEFAULT_MARKET,
            ...getPaginationParams(page),
        }
    );
}


// Album details

export function getSpotifyAlbumDetails(
    env: Env,
    albumId: string
): Promise<SpotifyAlbumDetails> {
    return spotifyGet<SpotifyAlbumDetails>(
        env,
        `/albums/${encodeURIComponent(albumId)}`,
        {
            market: DEFAULT_MARKET,
        }
    );
}


// Album tracks

export function getSpotifyAlbumTracks(
    env: Env,
    albumId: string,
    page = 1
): Promise<SpotifyPaging<SpotifyTrackReference>> {
    return spotifyGet<SpotifyPaging<SpotifyTrackReference>>(
        env,
        `/albums/${encodeURIComponent(albumId)}/tracks`,
        {
            market: DEFAULT_MARKET,
            ...getPaginationParams(page),
        }
    );
}


// Track details

export function getSpotifyTrackDetails(
    env: Env,
    trackId: string
): Promise<SpotifyTrack> {
    return spotifyGet<SpotifyTrack>(
        env,
        `/tracks/${encodeURIComponent(trackId)}`,
        {
            market: DEFAULT_MARKET,
        }
    );
}