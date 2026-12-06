import { getTMDBDetails } from "../clients/tmdb.client";
import { mapTMDBMovie } from "../mappers/tmdb-movie.mapper";
import { mapTMDBSeries } from "../mappers/tmdb-series.mapper";
import { findMovieIdByExternalReference, saveMovie } from "../repositories/movie.repository";
import { findSeriesIdByExternalReference, saveSeries } from "../repositories/series.repository";

import { getHardcoverBook } from "../clients/hardcover.client";
import { mapHardcoverBookDetails } from "../mappers/hardcover.mapper";
import { findBookIdByExternalReference, saveBook } from "../repositories/book.repository";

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
    type: "movie" | "tv_show" | "book",
    id: number
): Promise<number | null> {
    const reference: ExternalReference = {
        source: type === "book" ? "hardcover" : "tmdb",
        external_type: type === "tv_show" ? "tv" : type,
        external_id: String(id),
    };

    switch (type) {
        case "movie":
            return findMovieIdByExternalReference(
                env.database,
                reference
            );

        case "tv_show":
            return findSeriesIdByExternalReference(
                env.database,
                reference
            );

        case "book":
            return findBookIdByExternalReference(
                env.database,
                reference
            );
    }
}

export function ensureLibraryItem(
    env: Env,
    type: "movie" | "tv_show" | "book",
    id: number
): Promise<number> {
    switch (type) {
        case "movie":
            return ensureMovie(env, id);

        case "tv_show":
            return ensureSeries(env, id);

        case "book":
            return ensureBook(env, id);
    }
}

export async function ensureBook(
    env: Env,
    id: number
): Promise<number> {
    const reference: ExternalReference = {
        source: "hardcover",
        external_type: "book",
        external_id: String(id),
    };

    const existingId = await findBookIdByExternalReference(
        env.database,
        reference
    );

    if (existingId !== null) {
        return existingId;
    }

    const response = await getHardcoverBook(env, String(id));
    const book = mapHardcoverBookDetails(response);

    if (!book) {
        throw new Error("Invalid book data");
    }

    return saveBook(env.database, {
        ...book,
        description: null,
        genres: [],
    });
}