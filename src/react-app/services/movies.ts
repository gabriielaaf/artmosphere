import { fetchCulturalData } from "./api";
import type { MovieListResponse, MovieGenre, MovieDetails, MovieCreditsResponse } from "../../shared/types/cultural.types";

export type { MovieSummary, MovieListResponse, MovieGenre, MovieDetails, MovieContributor, MovieContribution, MovieCreditsResponse } from "../../shared/types/cultural.types";

export type MovieSortBy =
    | "popularity.desc"
    | "vote_average.desc"
    | "primary_release_date.desc";

export interface MovieFilters {
    genreId?: number;
    year?: number;
    sortBy?: MovieSortBy;
}

export interface MovieGenreArtwork extends MovieGenre {
    image_url: string | null;
    movie_id: number | null;
    movie_title: string | null;
}

export function getTrendingMovies(signal?: AbortSignal) {
    return fetchCulturalData<MovieListResponse>(
        "movies",
        "/trending",
        signal
    );
}

export function getPopularMovies(signal?: AbortSignal) {
    return fetchCulturalData<MovieListResponse>(
        "movies",
        "/popular",
        signal
    );
}

export function getTopRatedMovies(signal?: AbortSignal) {
    return fetchCulturalData<MovieListResponse>(
        "movies",
        "/top-rated",
        signal
    );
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

// Get movie genres with popular movie artwork

export async function getMovieGenreArtwork(
    signal?: AbortSignal
): Promise<MovieGenreArtwork[]> {
    const response = await fetchCulturalData<{
        genres: MovieGenreArtwork[];
    }>("movies", "/genres/artwork", signal);

    return response.genres;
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