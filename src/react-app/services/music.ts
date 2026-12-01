export type MusicCategory = "artists" | "albums" | "tracks";

export interface MusicContributor {
    id: string;
    name: string;
    description: string | null;
    image_url: string | null;
    type: "person" | "group" | "other";
}

export interface MusicContribution {
    contributor: MusicContributor;
    role: "artist";
    credited_name: string;
    join_phrase: string;
}

export interface ArtistSummary extends MusicContributor {
    country: string | null;
    disambiguation: string | null;
    genres: string[];
    image_credit?: ArtistImageCredit | null;
}

export interface MusicItemSummary {
    id: string;
    title: string;
    description: string | null;
    image_url: string | null;
    release_date: string | null;
    genres: string[];
    artists: MusicContribution[];
}

export interface AlbumSummary extends MusicItemSummary {
    type: "album";
    album_type: "album" | "single" | "ep" | "other" | null;
}

export interface TrackAlbumReference {
    id: string;
    title: string;
    image_url: string | null;
}

export interface TrackSummary extends MusicItemSummary {
    type: "track";
    duration: number | null;
    version: string | null;
    albums: TrackAlbumReference[];
}

export type MusicSearchItem =
    | ArtistSummary
    | AlbumSummary
    | TrackSummary;

export interface MusicListResponse<T = MusicSearchItem> {
    page: number;
    total_pages: number;
    total_results: number;
    results: T[];
}

async function fetchMusicData<T>(
    path: string,
    signal?: AbortSignal
): Promise<T> {
    const response = await fetch(`/api/music${path}`, {
        credentials: "same-origin",
        signal,
    });

    if (response.status === 401) {
        throw new Error("Please log in to discover music.");
    }

    if (response.status === 503 || response.status === 429) {
        throw new Error(
            "Music service temporarily unavailable. Please try again."
        );
    }

    if (!response.ok) {
        throw new Error("Failed to load music data.");
    }

    return response.json();
}

// Search

export function searchMusic(
    category: MusicCategory,
    query: string,
    page = 1,
    signal?: AbortSignal
): Promise<MusicListResponse> {
    const params = new URLSearchParams({
        query,
        page: String(page),
    });

    return fetchMusicData<MusicListResponse>(
        `/${category}/search?${params}`,
        signal
    );
}

// Formatting helpers

export function formatArtists(
    artists: MusicContribution[]
): string {
    return artists
        .map(artist => artist.credited_name + artist.join_phrase)
        .join("")
        .trim();
}

export function formatTrackDuration(
    duration: number | null
): string {
    if (!duration || duration <= 0) {
        return "Unknown duration";
    }

    const totalSeconds = Math.floor(duration / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export interface ArtistImageCredit {
    url: string;
    credit: string;
    license: string;
    license_url: string;
    source_url: string;
}