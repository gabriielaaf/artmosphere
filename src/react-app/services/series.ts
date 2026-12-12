import { fetchCulturalData } from "./api";

import type { SeriesListResponse, SeriesGenre, SeriesDetails, SeriesCreditsResponse } from "../../shared/types/cultural.types";
export type { SeriesSummary, SeriesListResponse, SeriesGenre, SeriesDetails, SeriesContributor, SeriesContribution, SeriesCreditsResponse } from "../../shared/types/cultural.types";

// Filters

export type SeriesSortBy =
    | "popularity.desc"
    | "vote_average.desc"
    | "first_air_date.desc";

export interface SeriesFilters {
    genreId?: number;
    year?: number;
    sortBy?: SeriesSortBy;
}

export interface SeriesGenreArtwork extends Omit<SeriesGenre, "id"> {
    id: number | string;
    image_url: string | null;
    series_id: number | null;
    series_title: string | null;
}

// Trending

export function getTrendingSeries(signal?: AbortSignal) {
    return fetchCulturalData<SeriesListResponse>(
        "series",
        "/trending",
        signal
    );
}

// Popular

export function getPopularSeries(signal?: AbortSignal) {
    return fetchCulturalData<SeriesListResponse>(
        "series",
        "/popular",
        signal
    );
}

// Top rated

export function getTopRatedSeries(signal?: AbortSignal) {
    return fetchCulturalData<SeriesListResponse>(
        "series",
        "/top-rated",
        signal
    );
}

// Search

export function searchSeries(
    query: string,
    page = 1,
    signal?: AbortSignal
) {
    const params = new URLSearchParams({
        query,
        page: String(page),
    });

    return fetchCulturalData<SeriesListResponse>(
        "series",
        `/search?${params}`,
        signal
    );
}

// Discover

export function discoverSeries(
    filters: SeriesFilters,
    page = 1,
    signal?: AbortSignal
) {
    const params = new URLSearchParams({
        page: String(page),
        sortBy: filters.sortBy ?? "popularity.desc",
    });

    if (filters.genreId !== undefined) {
        params.set("genreId", String(filters.genreId));
    }

    if (filters.year !== undefined) {
        params.set("year", String(filters.year));
    }

    return fetchCulturalData<SeriesListResponse>(
        "series",
        `/discover?${params}`,
        signal
    );
}

// Genres

export async function getSeriesGenres(
    signal?: AbortSignal
): Promise<SeriesGenre[]> {
    const response = await fetchCulturalData<{
        genres: SeriesGenre[];
    }>("series", "/genres", signal);

    return response.genres;
}

// Genre artwork

export async function getSeriesGenreArtwork(
    signal?: AbortSignal
): Promise<SeriesGenreArtwork[]> {
    const response = await fetchCulturalData<{
        genres: SeriesGenreArtwork[];
    }>("series", "/genres/artwork", signal);

    return response.genres;
}

// Details

export function getSeriesDetails(
    id: number,
    signal?: AbortSignal
) {
    return fetchCulturalData<SeriesDetails>(
        "series",
        `/${id}`,
        signal
    );
}

// Credits

export function getSeriesCredits(
    id: number,
    signal?: AbortSignal
) {
    return fetchCulturalData<SeriesCreditsResponse>(
        "series",
        `/${id}/credits`,
        signal
    );
}