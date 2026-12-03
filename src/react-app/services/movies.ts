import { fetchCulturalData } from "./api";

export interface MovieSummary {
    id: number;
    type: "movie";
    title: string;
    description: string | null;
    image_url: string | null;
    backdrop_url: string | null;
    release_date: string | null;
    genres: string[];
}

export interface MovieListResponse {
    page: number;
    total_pages: number;
    total_results: number;
    results: MovieSummary[];
}

export interface MovieGenre {
    id: number;
    name: string;
}

export type MovieSortBy =
    | "popularity.desc"
    | "vote_average.desc"
    | "primary_release_date.desc";

export interface MovieFilters {
    genreId?: number;
    year?: number;
    sortBy?: MovieSortBy;
}

export function getTrendingMovies(signal?: AbortSignal) {
    return fetchCulturalData<MovieListResponse>("movies", "/trending", signal);
}

export function getPopularMovies(signal?: AbortSignal) {
    return fetchCulturalData<MovieListResponse>("movies", "/popular", signal);
}

export function getTopRatedMovies(signal?: AbortSignal) {
    return fetchCulturalData<MovieListResponse>("movies", "/top-rated", signal);
}

export function searchMovies(
    query: string,
    page = 1,
    signal?: AbortSignal
) {
    const params = new URLSearchParams({
        query,
        page: String(page),
    });

    return fetchCulturalData<MovieListResponse>(
        "movies",
        `/search?${params}`,
        signal
    );
}

export function discoverMovies(
    filters: MovieFilters,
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

    return fetchCulturalData<MovieListResponse>(
        "movies",
        `/discover?${params}`,
        signal
    );
}

export async function getMovieGenres(
    signal?: AbortSignal
): Promise<MovieGenre[]> {
    const response = await fetchCulturalData<{
        genres: MovieGenre[];
    }>("movies", "/genres", signal);

    return response.genres;
}

export interface MovieDetails extends MovieSummary {
    runtime: number | null;
}

export interface MovieContributor {
    id: number;
    name: string;
    description: string | null;
    image_url: string | null;
    type: "person" | "group" | "other";
}

export interface MovieContribution {
    contributor: MovieContributor;
    role: "actor" | "director" | "writer";
    character: string | null;
}

export interface MovieCreditsResponse {
    id: number;
    contributions: MovieContribution[];
}

export function getMovieDetails(
    id: number,
    signal?: AbortSignal
) {
    return fetchCulturalData<MovieDetails>(
        "movies",
        `/${id}`,
        signal
    );
}

export function getMovieCredits(
    id: number,
    signal?: AbortSignal
) {
    return fetchCulturalData<MovieCreditsResponse>(
        "movies",
        `/${id}/credits`,
        signal
    );
}