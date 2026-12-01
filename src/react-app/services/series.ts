export interface SeriesSummary {
    id: number;
    type: "tv_show";
    title: string;
    description: string | null;
    image_url: string | null;
    backdrop_url: string | null;
    release_date: string | null;
    genres: string[];
}

export interface SeriesListResponse {
    page: number;
    total_pages: number;
    total_results: number;
    results: SeriesSummary[];
}

export interface SeriesGenre {
    id: number;
    name: string;
}

export type SeriesSortBy =
    | "popularity.desc"
    | "vote_average.desc"
    | "first_air_date.desc";

export interface SeriesFilters {
    genreId?: number;
    year?: number;
    sortBy?: SeriesSortBy;
}

export interface SeriesDetails extends SeriesSummary {
    runtime: number | null;
    seasons: number | null;
    episodes: number | null;
    status: string | null;
}

export interface SeriesContributor {
    id: number;
    name: string;
    description: string | null;
    image_url: string | null;
    type: "person" | "group" | "other";
}

export interface SeriesContribution {
    contributor: SeriesContributor;
    role: "actor" | "creator";
    character: string | null;
}

export interface SeriesCreditsResponse {
    id: number;
    contributions: SeriesContribution[];
}

async function fetchSeriesData<T>(
    path: string,
    signal?: AbortSignal
): Promise<T> {
    const response = await fetch(`/api/series${path}`, {
        credentials: "same-origin",
        signal,
    });

    if (response.status === 401) {
        throw new Error("Please log in to discover series.");
    }

    if (!response.ok) {
        throw new Error("Failed to load series data.");
    }

    return response.json();
}

export function getTrendingSeries(signal?: AbortSignal) {
    return fetchSeriesData<SeriesListResponse>("/trending", signal);
}

export function getPopularSeries(signal?: AbortSignal) {
    return fetchSeriesData<SeriesListResponse>("/popular", signal);
}

export function getTopRatedSeries(signal?: AbortSignal) {
    return fetchSeriesData<SeriesListResponse>("/top-rated", signal);
}

export function searchSeries(
    query: string,
    page = 1,
    signal?: AbortSignal
) {
    const params = new URLSearchParams({
        query,
        page: String(page),
    });

    return fetchSeriesData<SeriesListResponse>(
        `/search?${params}`,
        signal
    );
}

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

    return fetchSeriesData<SeriesListResponse>(
        `/discover?${params}`,
        signal
    );
}

export async function getSeriesGenres(
    signal?: AbortSignal
): Promise<SeriesGenre[]> {
    const response = await fetchSeriesData<{
        genres: SeriesGenre[];
    }>("/genres", signal);

    return response.genres;
}

export function getSeriesDetails(
    id: number,
    signal?: AbortSignal
) {
    return fetchSeriesData<SeriesDetails>(
        `/${id}`,
        signal
    );
}

export function getSeriesCredits(
    id: number,
    signal?: AbortSignal
) {
    return fetchSeriesData<SeriesCreditsResponse>(
        `/${id}/credits`,
        signal
    );
}