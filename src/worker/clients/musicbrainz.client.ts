import type { MusicBrainzArtist, MusicBrainzArtistSearchResponse, MusicBrainzAlbumBrowseResponse, MusicBrainzTrackSearchResponse, MusicBrainzAlbumSearchResponse, MusicBrainzReleaseGroup, MusicBrainzReleaseDetails, MusicBrainzRecording } from "../types/musicbrainz.types";

const MUSICBRAINZ_BASE_URL = "https://musicbrainz.org/ws/2";
const DEFAULT_PAGE_SIZE = 20;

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

// Shared HTTP client

export async function musicbrainzGet<T>(
    env: Env,
    path: string,
    params: Record<string, string> = {}
): Promise<T> {
    const url = new URL(`${MUSICBRAINZ_BASE_URL}${path}`);

    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
    }

    url.searchParams.set("fmt", "json");

    try {
        const id = env.MUSICBRAINZ_LIMITER.idFromName(
            "musicbrainz-global"
        );

        const limiter = env.MUSICBRAINZ_LIMITER.get(id);

        const response = await limiter.fetch(url.toString(), {
            method: "GET",
        });

        if (!response.ok) {
            throw new MusicBrainzRequestError(response.status);
        }

        return await response.json() as T;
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
        }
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