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

async function fetchMovieData<T>(
    path: string,
    signal?: AbortSignal
): Promise<T> {
    const response = await fetch(`/api/movies${path}`, {
        credentials: "same-origin",
        signal,
    });

    if (response.status === 401) {
        throw new Error("Please log in to discover movies.");
    }

    if (!response.ok) {
        throw new Error("Failed to load movie data.");
    }

    return response.json();
}

export function getTrendingMovies(signal?: AbortSignal) {
    return fetchMovieData<MovieListResponse>("/trending", signal);
}

export function getPopularMovies(signal?: AbortSignal) {
    return fetchMovieData<MovieListResponse>("/popular", signal);
}

export function getTopRatedMovies(signal?: AbortSignal) {
    return fetchMovieData<MovieListResponse>("/top-rated", signal);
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

    return fetchMovieData<MovieListResponse>(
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

    return fetchMovieData<MovieListResponse>(
        `/discover?${params}`,
        signal
    );
}

export async function getMovieGenres(
    signal?: AbortSignal
): Promise<MovieGenre[]> {
    const response = await fetchMovieData<{
        genres: MovieGenre[];
    }>("/genres", signal);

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
    return fetchMovieData<MovieDetails>(
        `/${id}`,
        signal
    );
}

export function getMovieCredits(
    id: number,
    signal?: AbortSignal
) {
    return fetchMovieData<MovieCreditsResponse>(
        `/${id}/credits`,
        signal
    );
}