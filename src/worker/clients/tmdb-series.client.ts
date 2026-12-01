import { tmdbGet } from "./tmdb.client";
import type { TMDBGenreResponse, TMDBTrendingTimeWindow } from "../types/tmdb.types";
import type { TMDBSeriesSearchResponse, TMDBSeriesDetails, TMDBSeriesCredits, TMDBSeriesListResponse, TMDBSeriesDiscoverFilters } from "../types/tmdb-series.types";

export async function searchTMDBSeries(
    env: Env,
    query: string,
    page = 1
): Promise<TMDBSeriesSearchResponse> {
    return tmdbGet<TMDBSeriesSearchResponse>(env, "/search/tv", {
        query,
        page: String(page),
        language: "en-US",
        include_adult: "false",
    });
}

export async function getTMDBSeriesGenres(
    env: Env
): Promise<TMDBGenreResponse> {
    return tmdbGet<TMDBGenreResponse>(env, "/genre/tv/list", {
        language: "en-US",
    });
}

export async function getTMDBSeriesDetails(
    env: Env,
    id: number
): Promise<TMDBSeriesDetails> {
    return tmdbGet<TMDBSeriesDetails>(env, `/tv/${id}`, {
        language: "en-US",
    });
}

export async function getTMDBSeriesCredits(
    env: Env,
    id: number
): Promise<TMDBSeriesCredits> {
    return tmdbGet<TMDBSeriesCredits>(env, `/tv/${id}/aggregate_credits`, {
        language: "en-US",
    });
}

export async function getTMDBTrendingSeries(
    env: Env,
    timeWindow: TMDBTrendingTimeWindow = "week"
): Promise<TMDBSeriesListResponse> {
    return tmdbGet<TMDBSeriesListResponse>(env, `/trending/tv/${timeWindow}`, {
        language: "en-US",
    });
}

export async function getTMDBPopularSeries(
    env: Env,
    page = 1
): Promise<TMDBSeriesListResponse> {
    return tmdbGet<TMDBSeriesListResponse>(env, "/tv/popular", {
        language: "en-US",
        page: String(page),
    });
}

export async function getTMDBTopRatedSeries(
    env: Env,
    page = 1
): Promise<TMDBSeriesListResponse> {
    return tmdbGet<TMDBSeriesListResponse>(env, "/tv/top_rated", {
        language: "en-US",
        page: String(page),
    });
}

export async function discoverTMDBSeries(
    env: Env,
    filters: TMDBSeriesDiscoverFilters = {},
    page = 1
): Promise<TMDBSeriesListResponse> {
    const params: Record<string, string> = {
        language: "en-US",
        include_adult: "false",
        page: String(page),
        sort_by: filters.sortBy ?? "popularity.desc",
    };

    if (filters.genreId !== undefined) {
        params.with_genres = String(filters.genreId);
    }

    if (filters.year !== undefined) {
        const year = String(filters.year).padStart(4, "0");

        params["first_air_date.gte"] = `${year}-01-01`;
        params["first_air_date.lte"] = `${year}-12-31`;
    }

    if (filters.sortBy === "vote_average.desc") {
        params["vote_count.gte"] = "200";
    }

    return tmdbGet<TMDBSeriesListResponse>(env, "/discover/tv", params);
}