import type { TMDBGenreResponse, TMDBTrendingTimeWindow } from "../types/tmdb.types";
import type { TMDBMovieDetails, TMDBMovieCredits, TMDBMovieListResponse, TMDBMovieDiscoverFilters } from "../types/tmdb-movie.types";
import type { TMDBSeriesDetails, TMDBSeriesCredits, TMDBSeriesListResponse, TMDBSeriesDiscoverFilters } from "../types/tmdb-series.types";
import { CUSTOM_SERIES_GENRES } from "../../shared/types/preferences.types";

const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const GENRES_CACHE_TTL = 24 * 60 * 60;

type TMDBMediaType = "movie" | "tv";

interface TMDBMediaTypes {
    movie: {
        details: TMDBMovieDetails;
        credits: TMDBMovieCredits;
        list: TMDBMovieListResponse;
        filters: TMDBMovieDiscoverFilters;
    };
    tv: {
        details: TMDBSeriesDetails;
        credits: TMDBSeriesCredits;
        list: TMDBSeriesListResponse;
        filters: TMDBSeriesDiscoverFilters;
    };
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

// HTTP requests

async function tmdbGet<T>(
    env: Env,
    path: string,
    params: Record<string, string> = {}
): Promise<T> {
    const url = new URL(`${TMDB_BASE_URL}${path}`);

    url.searchParams.set("language", "en-US");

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

// Search

export function searchTMDB<T extends TMDBMediaType>(
    env: Env,
    media: T,
    query: string,
    page = 1
): Promise<TMDBMediaTypes[T]["list"]> {
    return tmdbGet(env, `/search/${media}`, {
        query,
        page: String(page),
        include_adult: "false",
    });
}

// Genres

export async function getTMDBGenres(
    env: Env,
    media: TMDBMediaType
): Promise<TMDBGenreResponse> {
    const cacheKey = `tmdb:v1:genres:${media}:en-US`;

    try {
        const cached = await env.CULTURAL_CACHE.get<TMDBGenreResponse>(
            cacheKey,
            "json"
        );

        if (cached !== null) {
            return cached;
        }
    } catch (error) {
        console.warn("TMDB genres cache read failed", error);
    }

    const genres = await tmdbGet<TMDBGenreResponse>(
        env,
        `/genre/${media}/list`
    );

    try {
        await env.CULTURAL_CACHE.put(
            cacheKey,
            JSON.stringify(genres),
            {
                expirationTtl: GENRES_CACHE_TTL,
            }
        );
    } catch (error) {
        console.warn("TMDB genres cache write failed", error);
    }

    return genres;
}

// Details

export function getTMDBDetails<T extends TMDBMediaType>(
    env: Env,
    media: T,
    id: number
): Promise<TMDBMediaTypes[T]["details"]> {
    return tmdbGet(env, `/${media}/${id}`);
}

// Credits

export function getTMDBCredits<T extends TMDBMediaType>(
    env: Env,
    media: T,
    id: number
): Promise<TMDBMediaTypes[T]["credits"]> {
    const endpoint = media === "movie"
        ? "credits"
        : "aggregate_credits";

    return tmdbGet(env, `/${media}/${id}/${endpoint}`);
}

// Trending

export function getTMDBTrending<T extends TMDBMediaType>(
    env: Env,
    media: T,
    timeWindow: TMDBTrendingTimeWindow = "week"
): Promise<TMDBMediaTypes[T]["list"]> {
    return tmdbGet(env, `/trending/${media}/${timeWindow}`);
}

// Popular

export function getTMDBPopular<T extends TMDBMediaType>(
    env: Env,
    media: T,
    page = 1
): Promise<TMDBMediaTypes[T]["list"]> {
    return tmdbGet(env, `/${media}/popular`, {
        page: String(page),
    });
}

// Top rated

export function getTMDBTopRated<T extends TMDBMediaType>(
    env: Env,
    media: T,
    page = 1
): Promise<TMDBMediaTypes[T]["list"]> {
    return tmdbGet(env, `/${media}/top_rated`, {
        page: String(page),
    });
}

// Discover

export function discoverTMDB<T extends TMDBMediaType>(
    env: Env,
    media: T,
    filters: TMDBMediaTypes[T]["filters"] = {},
    page = 1
): Promise<TMDBMediaTypes[T]["list"]> {
    const params: Record<string, string> = {
        include_adult: "false",
        page: String(page),
        sort_by: filters.sortBy ?? "popularity.desc",
    };

    if (media === "movie") {
        params.include_video = "false";
    }

    if (filters.genreId !== undefined) {
        params.with_genres = String(filters.genreId);
    }

    if (filters.year !== undefined) {
        if (media === "movie") {
            params.primary_release_year = String(filters.year);
        } else {
            const year = String(filters.year).padStart(4, "0");

            params["first_air_date.gte"] = `${year}-01-01`;
            params["first_air_date.lte"] = `${year}-12-31`;
        }
    }

    if (filters.sortBy === "vote_average.desc") {
        params["vote_count.gte"] = "200";
    }

    return tmdbGet(env, `/discover/${media}`, params);
}

// Discover movies for genre artwork

export function discoverTMDBMovieArtwork(
    env: Env,
    genreId: number,
    minVotes = 1000,
    minRating = 7
): Promise<TMDBMovieListResponse> {
    return tmdbGet(env, "/discover/movie", {
        include_adult: "false",
        include_video: "false",
        page: "1",
        sort_by: "popularity.desc",
        with_genres: String(genreId),
        "primary_release_date.lte": new Date().toISOString().slice(0, 10),
        "vote_count.gte": String(minVotes),
        "vote_average.gte": String(minRating),
    });
}

// Discover series for genre artwork

export function discoverTMDBSeriesArtwork(
    env: Env,
    genreId: number | string,
    minVotes = 1000,
    minRating = 7
): Promise<TMDBSeriesListResponse> {
    const params: Record<string, string> = {
        include_adult: "false",
        include_null_first_air_dates: "false",
        page: "1",
        sort_by: "popularity.desc",
        "first_air_date.lte": new Date().toISOString().slice(0, 10),
        "vote_count.gte": String(minVotes),
        "vote_average.gte": String(minRating),
    };

    if (typeof genreId === "number") {
        params.with_genres = String(genreId);
    } else {
        const custom = CUSTOM_SERIES_GENRES.find(
            genre => genre.id === genreId
        );

        if (!custom) {
            throw new Error("Invalid custom series genre");
        }

        params.with_keywords = String(custom.keywordId);
    }

    return tmdbGet(env, "/discover/tv", params);
}

export async function getTMDBPreferenceGenres(
    env: Env,
    media: TMDBMediaType
) {
    const { genres } = await getTMDBGenres(env, media);

    return {
        genres: media === "tv"
            ? [
                ...genres,
                ...CUSTOM_SERIES_GENRES.map(({ id, name }) => ({
                    id,
                    name,
                })),
            ]
            : genres,
    };
}