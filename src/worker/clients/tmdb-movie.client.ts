import { tmdbGet } from "./tmdb.client";
import type { TMDBGenreResponse, TMDBTrendingTimeWindow } from "../types/tmdb.types";
import type { TMDBMovieSearchResponse, TMDBMovieDetails, TMDBMovieCredits, TMDBMovieListResponse, TMDBMovieDiscoverFilters } from "../types/tmdb-movie.types";

export async function searchTMDBMovies(
    env: Env,
    query: string,
    page = 1
): Promise<TMDBMovieSearchResponse> {
    return tmdbGet<TMDBMovieSearchResponse>(env, "/search/movie", {
        query,
        page: String(page),
        language: "en-US",
        include_adult: "false",
    });
}

export async function getTMDBMovieGenres(
    env: Env
): Promise<TMDBGenreResponse> {
    return tmdbGet<TMDBGenreResponse>(env, "/genre/movie/list", {
        language: "en-US",
    });
}

export async function getTMDBMovieDetails(
    env: Env,
    id: number
): Promise<TMDBMovieDetails> {
    return tmdbGet<TMDBMovieDetails>(env, `/movie/${id}`, {
        language: "en-US",
    });
}

export async function getTMDBMovieCredits(
    env: Env,
    id: number
): Promise<TMDBMovieCredits> {
    return tmdbGet<TMDBMovieCredits>(env, `/movie/${id}/credits`, {
        language: "en-US",
    });
}

export async function getTMDBTrendingMovies(
    env: Env,
    timeWindow: TMDBTrendingTimeWindow = "week"
): Promise<TMDBMovieListResponse> {
    return tmdbGet<TMDBMovieListResponse>(env, `/trending/movie/${timeWindow}`, {
        language: "en-US",
    });
}

export async function getTMDBPopularMovies(
    env: Env,
    page = 1
): Promise<TMDBMovieListResponse> {
    return tmdbGet<TMDBMovieListResponse>(env, "/movie/popular", {
        language: "en-US",
        page: String(page),
    });
}

export async function getTMDBTopRatedMovies(
    env: Env,
    page = 1
): Promise<TMDBMovieListResponse> {
    return tmdbGet<TMDBMovieListResponse>(env, "/movie/top_rated", {
        language: "en-US",
        page: String(page),
    });
}

export async function discoverTMDBMovies(
    env: Env,
    filters: TMDBMovieDiscoverFilters = {},
    page = 1
): Promise<TMDBMovieListResponse> {
    const params: Record<string, string> = {
        language: "en-US",
        include_adult: "false",
        include_video: "false",
        page: String(page),
        sort_by: filters.sortBy ?? "popularity.desc",
    };

    if (filters.genreId !== undefined) {
        params.with_genres = String(filters.genreId);
    }

    if (filters.year !== undefined) {
        params.primary_release_year = String(filters.year);
    }

    if (filters.sortBy === "vote_average.desc") {
        params["vote_count.gte"] = "200";
    }

    return tmdbGet<TMDBMovieListResponse>(env, "/discover/movie", params);
}