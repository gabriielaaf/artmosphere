import { fetchCulturalData } from "./api";
import type { MusicCategory, MusicArtistReference, ArtistSummary, AlbumSummary, TrackSummary, MusicListResponse, AlbumTrack } from "../../shared/types/cultural.types";

export type { MusicCategory, MusicArtistReference, ArtistSummary, AlbumSummary, TrackAlbumReference, TrackSummary, MusicSearchItem, MusicListResponse, AlbumTrack } from "../../shared/types/cultural.types";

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

    return fetchCulturalData<MusicListResponse>(
        "music",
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
    return fetchCulturalData<ArtistSummary>(
        "music",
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

    return fetchCulturalData<MusicListResponse<AlbumSummary>>(
        "music",
        `/artists/${encodeURIComponent(id)}/albums?${params}`,
        signal
    );
}

// Album details

export function getAlbumDetails(
    id: string,
    signal?: AbortSignal
): Promise<AlbumSummary> {
    return fetchCulturalData<AlbumSummary>(
        "music",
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

    return fetchCulturalData<MusicListResponse<AlbumTrack>>(
        "music",
        `/albums/${encodeURIComponent(id)}/tracks?${params}`,
        signal
    );
}

// Track details

export function getTrackDetails(
    id: string,
    signal?: AbortSignal
): Promise<TrackSummary> {
    return fetchCulturalData<TrackSummary>(
        "music",
        `/tracks/${encodeURIComponent(id)}`,
        signal
    );
}

export interface MusicGenreArtwork {
    id: string;
    image_url: string | null;
    artist_id: string | null;
    artist_name: string | null;
    spotify_url: string | null;
}

// Genre artwork

export async function getMusicGenreArtwork(
    signal?: AbortSignal
): Promise<MusicGenreArtwork[]> {
    const response = await fetchCulturalData<{
        genres: MusicGenreArtwork[];
    }>("music", "/genres/artwork", signal);

    return response.genres;
}