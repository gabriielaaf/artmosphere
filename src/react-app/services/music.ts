export type MusicCategory = "artists" | "albums" | "tracks";

export interface MusicArtistReference {
    id: string;
    name: string;
    type: "artist";
    spotify_url: string;
}

export interface ArtistSummary extends MusicArtistReference {
    image_url: string | null;
    genres: string[];
}

export interface AlbumSummary {
    id: string;
    type: "album";
    title: string;
    album_type: "album" | "single" | "compilation";
    image_url: string | null;
    release_date: string;
    release_date_precision: "year" | "month" | "day";
    total_tracks: number;
    artists: MusicArtistReference[];
    spotify_url: string;
}

export interface TrackAlbumReference {
    id: string;
    title: string;
    image_url: string | null;
    spotify_url: string;
}

export interface TrackSummary {
    id: string;
    type: "track";
    title: string;
    duration: number;
    explicit: boolean;
    disc_number: number;
    track_number: number;
    image_url: string | null;
    release_date: string;
    artists: MusicArtistReference[];
    album: TrackAlbumReference;
    spotify_url: string;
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

    if (response.status === 429) {
        throw new Error("Too many requests. Please try again later.");
    }

    if (response.status === 503) {
        throw new Error("Music service temporarily unavailable.");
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
    artists: MusicArtistReference[]
): string {
    return artists.map(artist => artist.name).join(", ");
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

// Artist details

export function getArtistDetails(
    id: string,
    signal?: AbortSignal
): Promise<ArtistSummary> {
    return fetchMusicData<ArtistSummary>(
        `/artists/${encodeURIComponent(id)}`,
        signal
    );
}

// Artist discography

export function getArtistAlbums(
    id: string,
    page = 1,
    signal?: AbortSignal
): Promise<MusicListResponse<AlbumSummary>> {
    const params = new URLSearchParams({
        page: String(page),
    });

    return fetchMusicData<MusicListResponse<AlbumSummary>>(
        `/artists/${encodeURIComponent(id)}/albums?${params}`,
        signal
    );
}

export type AlbumTrack = Omit<
    TrackSummary,
    "image_url" | "release_date" | "album"
>;

// Album details

export function getAlbumDetails(
    id: string,
    signal?: AbortSignal
): Promise<AlbumSummary> {
    return fetchMusicData<AlbumSummary>(
        `/albums/${encodeURIComponent(id)}`,
        signal
    );
}

// Album tracks

export function getAlbumTracks(
    id: string,
    page = 1,
    signal?: AbortSignal
): Promise<MusicListResponse<AlbumTrack>> {
    const params = new URLSearchParams({
        page: String(page),
    });

    return fetchMusicData<MusicListResponse<AlbumTrack>>(
        `/albums/${encodeURIComponent(id)}/tracks?${params}`,
        signal
    );
}

// Track details

export function getTrackDetails(
    id: string,
    signal?: AbortSignal
): Promise<TrackSummary> {
    return fetchMusicData<TrackSummary>(
        `/tracks/${encodeURIComponent(id)}`,
        signal
    );
}