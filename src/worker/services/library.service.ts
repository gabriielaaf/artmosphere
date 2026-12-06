import { getTMDBDetails } from "../clients/tmdb.client";
import { mapTMDBMovie } from "../mappers/tmdb-movie.mapper";
import { mapTMDBSeries } from "../mappers/tmdb-series.mapper";
import { findMovieIdByExternalReference, saveMovie } from "../repositories/movie.repository";
import { findSeriesIdByExternalReference, saveSeries } from "../repositories/series.repository";
import { mapHardcoverBookDetails } from "../mappers/hardcover.mapper";
import { findBookIdByExternalReference, saveBook } from "../repositories/book.repository";
import { getSpotifyAlbumDetails, getSpotifyTrackDetails, getSpotifyArtistDetails } from "../clients/spotify.client";
import { getHardcoverBook, getHardcoverAuthor } from "../clients/hardcover.client";
import { findMusicIdByExternalReference, saveMusicReference } from "../repositories/music.repository";
import { findContributorIdByExternalReference, saveContributorReference } from "../repositories/contributor.repository";

import type { LibraryItemType, LibraryContributorType } from "../../shared/types/library.types";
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
    type: LibraryItemType,
    id: number | string
): Promise<number | null> {
    const reference: ExternalReference = {
        source:
            type === "book"
                ? "hardcover"
                : type === "album" || type === "track"
                    ? "spotify"
                    : "tmdb",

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

        case "album":
        case "track":
            return findMusicIdByExternalReference(
                env.database,
                reference
            );
    }
}

export function ensureLibraryItem(
    env: Env,
    type: LibraryItemType,
    id: number | string
): Promise<number> {
    switch (type) {
        case "movie":
            return ensureMovie(env, Number(id));

        case "tv_show":
            return ensureSeries(env, Number(id));

        case "book":
            return ensureBook(env, Number(id));

        case "album":
        case "track":
            return ensureMusic(env, type, String(id));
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

// Music persistence

export async function ensureMusic(
    env: Env,
    type: "album" | "track",
    id: string
): Promise<number> {
    const reference: ExternalReference = {
        source: "spotify",
        external_type: type,
        external_id: id,
    };

    const existingId = await findMusicIdByExternalReference(
        env.database,
        reference
    );

    if (existingId !== null) {
        return existingId;
    }

    if (type === "album") {
        await getSpotifyAlbumDetails(env, id);
    } else {
        await getSpotifyTrackDetails(env, id);
    }

    return saveMusicReference(
        env.database,
        type,
        id
    );
}

// Contributor external reference

function getContributorReference(
    type: LibraryContributorType,
    id: string
): ExternalReference {
    return {
        source: type === "artist" ? "spotify" : "hardcover",
        external_type: type,
        external_id: id,
    };
}


// Find contributor

export function findLibraryContributorId(
    env: Env,
    type: LibraryContributorType,
    id: string
): Promise<number | null> {
    return findContributorIdByExternalReference(
        env.database,
        getContributorReference(type, id)
    );
}


// Ensure contributor persistence

export async function ensureLibraryContributor(
    env: Env,
    type: LibraryContributorType,
    id: string
): Promise<number> {
    const reference = getContributorReference(type, id);

    const existingId = await findContributorIdByExternalReference(
        env.database,
        reference
    );

    if (existingId !== null) {
        return existingId;
    }

    if (type === "artist") {
        await getSpotifyArtistDetails(env, id);
    } else {
        await getHardcoverAuthor(env, id);
    }

    return saveContributorReference(
        env.database,
        reference,
        type === "author" ? "person" : "other"
    );
}