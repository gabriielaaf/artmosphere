import type { TMDBMovieSearchResponse, TMDBGenreResponse, TMDBMovieDetails, TMDBMovieCredits } from "../types/tmdb.types";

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

    const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
            Authorization: `Bearer ${env.TMDB_ACCESS_TOKEN}`,
            Accept: "application/json",
        },
    });

    if (!response.ok) {
        throw new Error(`TMDB request failed: ${response.status}`);
    }

    return await response.json() as T;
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