import type { MusicBrainzArtist, MusicBrainzArtistSearchResponse, MusicBrainzAlbumBrowseResponse, MusicBrainzTrackSearchResponse, MusicBrainzAlbumSearchResponse, MusicBrainzReleaseGroup, MusicBrainzReleaseDetails, MusicBrainzRecording } from "../types/musicbrainz.types";

const MUSICBRAINZ_BASE_URL = "https://musicbrainz.org/ws/2";

const MUSICBRAINZ_USER_AGENT =
    "Artmosphere/0.1.0 (https://github.com/gabriielaaf/artmosphere)";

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
    path: string,
    params: Record<string, string> = {}
): Promise<T> {
    const url = new URL(`${MUSICBRAINZ_BASE_URL}${path}`);

    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
    }

    url.searchParams.set("fmt", "json");

    try {
        const response = await fetch(url.toString(), {
            method: "GET",
            headers: {
                "User-Agent": MUSICBRAINZ_USER_AGENT,
                Accept: "application/json",
            },
            signal: AbortSignal.timeout(10000),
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
    query: string,
    page = 1,
    limit = DEFAULT_PAGE_SIZE
): Promise<MusicBrainzArtistSearchResponse> {
    return musicbrainzGet<MusicBrainzArtistSearchResponse>(
        "/artist",
        {
            query: escapeSearchQuery(query),
            ...getPaginationParams(page, limit),
        }
    );
}

export function getMusicBrainzArtistDetails(
    artistId: string
): Promise<MusicBrainzArtist> {
    return musicbrainzGet<MusicBrainzArtist>(
        `/artist/${encodeURIComponent(artistId)}`,
        {
            inc: "genres",
        }
    );
}

export function getMusicBrainzArtistAlbums(
    artistId: string,
    page = 1,
    limit = DEFAULT_PAGE_SIZE
): Promise<MusicBrainzAlbumBrowseResponse> {
    return musicbrainzGet<MusicBrainzAlbumBrowseResponse>(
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
    artistId: string,
    page = 1,
    limit = DEFAULT_PAGE_SIZE
): Promise<MusicBrainzTrackSearchResponse> {
    return musicbrainzGet<MusicBrainzTrackSearchResponse>(
        "/recording",
        {
            query: `arid:${escapeSearchQuery(artistId)} AND status:official`,
            ...getPaginationParams(page, limit),
        }
    );
}

// Albums

export function searchMusicBrainzAlbums(
    query: string,
    page = 1,
    limit = DEFAULT_PAGE_SIZE
): Promise<MusicBrainzAlbumSearchResponse> {
    return musicbrainzGet<MusicBrainzAlbumSearchResponse>(
        "/release-group",
        {
            query: `releasegroup:"${escapeSearchQuery(query)}" AND (primarytype:album OR primarytype:single OR primarytype:ep) AND status:official`,
            ...getPaginationParams(page, limit),
        }
    );
}

export function getMusicBrainzAlbumDetails(
    albumId: string
): Promise<MusicBrainzReleaseGroup> {
    return musicbrainzGet<MusicBrainzReleaseGroup>(
        `/release-group/${encodeURIComponent(albumId)}`,
        {
            inc: "artist-credits+genres+releases",
            status: "official",
        }
    );
}

export function getMusicBrainzReleaseDetails(
    releaseId: string
): Promise<MusicBrainzReleaseDetails> {
    return musicbrainzGet<MusicBrainzReleaseDetails>(
        `/release/${encodeURIComponent(releaseId)}`,
        {
            inc: "recordings+artist-credits",
        }
    );
}

// Tracks

export function searchMusicBrainzTracks(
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
        "/recording",
        {
            query: conditions.join(" AND "),
            ...getPaginationParams(page, limit),
        }
    );
}

export function getMusicBrainzTrackDetails(
    trackId: string
): Promise<MusicBrainzRecording> {
    return musicbrainzGet<MusicBrainzRecording>(
        `/recording/${encodeURIComponent(trackId)}`,
        {
            inc: "artist-credits+genres+releases+release-groups",
            status: "official",
        }
    );
}