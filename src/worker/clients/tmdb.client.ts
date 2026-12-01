import type { TMDBMovieSearchResponse, TMDBGenreResponse, TMDBMovieDetails, TMDBMovieCredits, TMDBMovieListResponse, TMDBTrendingTimeWindow, TMDBMovieDiscoverFilters } from "../types/tmdb.types";
const TMDB_BASE_URL = "https://api.themoviedb.org/3";

export async function tmdbGet<T>(
    env: Env,
    path: string,
    params: Record<string, string> = {}
): Promise<T> {
    const url = new URL(`${TMDB_BASE_URL}${path}`);

    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
    }

    try {
        const response = await fetch(url.toString(), {
            method: "GET",
            headers: {
                Authorization: `Bearer ${env.TMDB_ACCESS_TOKEN}`,
                Accept: "application/json",
            },
        });

        if (!response.ok) {
            throw new TMDBRequestError(response.status);
        }

        return await response.json() as T;
    } catch (error) {
        if (error instanceof TMDBRequestError) {
            throw error;
        }

        throw new TMDBRequestError(null);
    }
}

export async function searchTMDBMovies(
    env: Env,
    query: string,
    page: number = 1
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
    return tmdbGet<TMDBMovieListResponse>(
        env,
        `/trending/movie/${timeWindow}`,
        {
            language: "en-US",
        }
    );
}

export async function getTMDBPopularMovies(
    env: Env,
    page: number = 1
): Promise<TMDBMovieListResponse> {
    return tmdbGet<TMDBMovieListResponse>(env, "/movie/popular", {
        language: "en-US",
        page: String(page),
    });
}

export async function getTMDBTopRatedMovies(
    env: Env,
    page: number = 1
): Promise<TMDBMovieListResponse> {
    return tmdbGet<TMDBMovieListResponse>(env, "/movie/top_rated", {
        language: "en-US",
        page: String(page),
    });
}

export async function discoverTMDBMovies(
    env: Env,
    filters: TMDBMovieDiscoverFilters = {},
    page: number = 1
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

    return tmdbGet<TMDBMovieListResponse>(
        env,
        "/discover/movie",
        params
    );
}

export class TMDBRequestError extends Error {
    constructor(public readonly status: number | null) {
        super(
            status === null
                ? "TMDB connection or response failure"
                : `TMDB request failed: ${status}`
        );

        this.name = "TMDBRequestError";
    }
}