import { fetchCulturalData } from "./api";
import type { MusicCategory, MusicArtistReference, ArtistSummary, ArtistBiography, AlbumSummary, TrackSummary, MusicListResponse, AlbumTrack } from "../../shared/types/cultural.types";

export type { MusicCategory, MusicArtistReference, ArtistSummary, ArtistBiography, AlbumSummary, TrackAlbumReference, TrackSummary, MusicSearchItem, MusicListResponse, AlbumTrack } from "../../shared/types/cultural.types";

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

// Search results pagination

const SPOTIFY_PAGE_SIZE = 10;
const MUSIC_SEARCH_PAGE_SIZE = 15;
const SPOTIFY_SEARCH_LIMIT = 1000;

export async function searchMusicPage(
    category: MusicCategory,
    query: string,
    page = 1,
    signal?: AbortSignal
): Promise<MusicListResponse> {

    if (category === "tracks") {
        return searchMusic(
            category,
            query,
            page,
            signal
        );
    }

    const offset =
        (page - 1) * MUSIC_SEARCH_PAGE_SIZE;

    const sourcePage =
        Math.floor(offset / SPOTIFY_PAGE_SIZE) + 1;

    const start =
        offset % SPOTIFY_PAGE_SIZE;

    const first = await searchMusic(
        category,
        query,
        sourcePage,
        signal
    );

    const accessibleTotal = Math.min(
        first.total_results,
        SPOTIFY_SEARCH_LIMIT,
        first.total_pages * SPOTIFY_PAGE_SIZE
    );

    const totalPages =
        Math.ceil(accessibleTotal / MUSIC_SEARCH_PAGE_SIZE);

    const count = Math.min(
        MUSIC_SEARCH_PAGE_SIZE,
        Math.max(0, accessibleTotal - offset)
    );

    let results = first.results.slice(
        start,
        start + count
    );

    if (
        results.length < count &&
        sourcePage * SPOTIFY_PAGE_SIZE < accessibleTotal
    ) {
        const second = await searchMusic(
            category,
            query,
            sourcePage + 1,
            signal
        );

        results = [
            ...results,
            ...second.results.slice(
                0,
                count - results.length
            ),
        ];
    }

    return {
        ...first,
        page,
        total_pages: totalPages,
        results,
    };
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

// Artist biography

export async function getArtistBiography(
    id: string,
    signal?: AbortSignal
): Promise<ArtistBiography | null> {
    const response = await fetchCulturalData<{
        biography: ArtistBiography | null;
    }>(
        "music",
        `/artists/${encodeURIComponent(id)}/biography`,
        signal
    );

    return response.biography;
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