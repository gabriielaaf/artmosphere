import { getTMDBDetails } from "../clients/tmdb.client";
import { mapTMDBMovie } from "../mappers/tmdb-movie.mapper";
import { mapTMDBSeries } from "../mappers/tmdb-series.mapper";
import { findMovieIdByExternalReference, saveMovie } from "../repositories/movie.repository";
import { findSeriesIdByExternalReference, saveSeries } from "../repositories/series.repository";
import type { ExternalReference } from "../types/cultural.types";

// Movie persistence

export async function ensureMovie(
    env: Env,
    id: number
): Promise<number> {
    const reference: ExternalReference = {
        source: "tmdb",
        external_type: "movie",
        external_id: String(id),
    };

    const existingId = await findMovieIdByExternalReference(
        env.database,
        reference
    );

    if (existingId !== null) {
        return existingId;
    }

    const response = await getTMDBDetails(env, "movie", id);
    const movie = mapTMDBMovie(response);

    return saveMovie(env.database, movie);
}

// Series persistence

export async function ensureSeries(
    env: Env,
    id: number
): Promise<number> {
    const reference: ExternalReference = {
        source: "tmdb",
        external_type: "tv",
        external_id: String(id),
    };

    const existingId = await findSeriesIdByExternalReference(
        env.database,
        reference
    );

    if (existingId !== null) {
        return existingId;
    }

    const response = await getTMDBDetails(env, "tv", id);
    const series = mapTMDBSeries(response);

    return saveSeries(env.database, series);
}

export async function findLibraryItemId(
    env: Env,
    type: "movie" | "tv_show",
    id: number
): Promise<number | null> {
    const reference: ExternalReference = {
        source: "tmdb",
        external_type: type === "movie" ? "movie" : "tv",
        external_id: String(id),
    };

    return type === "movie"
        ? findMovieIdByExternalReference(env.database, reference)
        : findSeriesIdByExternalReference(env.database, reference);
}

export function ensureLibraryItem(
    env: Env,
    type: "movie" | "tv_show",
    id: number
): Promise<number> {
    return type === "movie"
        ? ensureMovie(env, id)
        : ensureSeries(env, id);
}