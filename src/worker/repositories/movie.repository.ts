import type { MovieDetails, Movie, StoredMovie } from "../types/movie.types";
import type { ExternalReference } from "../types/cultural.types";

const MOVIE_ID_QUERY = `
    SELECT cultural_item_id
    FROM external_references
    WHERE source = ?
        AND external_type = ?
        AND external_id = ?
`;

export async function saveMovie(
    database: D1Database,
    movie: MovieDetails
): Promise<number> {
    const { source, external_type, external_id } = movie.external_reference;
    const reference = [source, external_type, external_id] as const;

    const statements = [
        // Create the cultural item if it does not exist.
        database.prepare(`
            INSERT INTO cultural_items (
                type,
                title,
                description,
                image_url,
                release_date
            )
            SELECT 'movie', ?, ?, ?, ?
            WHERE NOT EXISTS (${MOVIE_ID_QUERY})
        `).bind(
            movie.title,
            movie.description,
            movie.image_url,
            movie.release_date,
            ...reference
        ),

        // Associate the external reference with the new item.
        database.prepare(`
            INSERT INTO external_references (
                source,
                external_type,
                external_id,
                cultural_item_id
            )
            SELECT ?, ?, ?, last_insert_rowid()
            WHERE NOT EXISTS (${MOVIE_ID_QUERY})
        `).bind(...reference, ...reference),

        // Update the cultural item metadata.
        database.prepare(`
            UPDATE cultural_items
            SET title = ?,
                description = ?,
                image_url = ?,
                release_date = ?
            WHERE id = (${MOVIE_ID_QUERY})
        `).bind(
            movie.title,
            movie.description,
            movie.image_url,
            movie.release_date,
            ...reference
        ),

        // Create or update the movie-specific information.
        database.prepare(`
            INSERT INTO movies (id, runtime, backdrop_url)
            SELECT cultural_item_id, ?, ?
            FROM external_references
            WHERE source = ?
                AND external_type = ?
                AND external_id = ?
            ON CONFLICT(id) DO UPDATE SET
                runtime = excluded.runtime,
                backdrop_url = excluded.backdrop_url
        `).bind(
            movie.runtime,
            movie.backdrop_url,
            ...reference
        ),

        // Remove the previous genres.
        database.prepare(`
            DELETE FROM cultural_item_genres
            WHERE cultural_item_id = (${MOVIE_ID_QUERY})
        `).bind(...reference),
    ];

    // Save the current genres.
    for (const genre of movie.genres) {
        statements.push(
            database.prepare(`
                INSERT INTO cultural_item_genres (
                    cultural_item_id,
                    genre
                )
                VALUES ((${MOVIE_ID_QUERY}), ?)
                ON CONFLICT(cultural_item_id, genre) DO NOTHING
            `).bind(...reference, genre)
        );
    }

    // Retrieve the internal movie identifier.
    statements.push(
        database.prepare(MOVIE_ID_QUERY).bind(...reference)
    );

    const results = await database.batch<{
        cultural_item_id: number;
    }>(statements);

    const result = results[results.length - 1].results[0];

    if (!result) {
        throw new Error("Failed to retrieve saved movie ID");
    }

    return result.cultural_item_id;
}

export async function findMovieIdByExternalReference(
    database: D1Database,
    reference: ExternalReference
): Promise<number | null> {
    const result = await database.prepare(`
        SELECT e.cultural_item_id
        FROM external_references e
        JOIN movies m ON m.id = e.cultural_item_id
        WHERE e.source = ?
            AND e.external_type = ?
            AND e.external_id = ?
    `).bind(
        reference.source,
        reference.external_type,
        reference.external_id
    ).first<{ cultural_item_id: number }>();

    return result?.cultural_item_id ?? null;
}

export async function getMovieById(
    database: D1Database,
    movieId: number
): Promise<StoredMovie | null> {
    const movie = await database.prepare(`
        SELECT
            c.id,
            c.type,
            c.title,
            c.description,
            c.image_url,
            c.release_date,
            m.runtime,
            m.backdrop_url
        FROM cultural_items c
        JOIN movies m ON m.id = c.id
        WHERE c.id = ?
            AND c.type = 'movie'
    `).bind(movieId).first<Omit<Movie, "genres"> & { id: number }>();

    if (!movie) {
        return null;
    }

    const [genres, references] = await Promise.all([
        database.prepare(`
            SELECT genre
            FROM cultural_item_genres
            WHERE cultural_item_id = ?
            ORDER BY genre COLLATE NOCASE
        `).bind(movieId).all<{ genre: string }>(),

        database.prepare(`
            SELECT
                external_id,
                external_type,
                source
            FROM external_references
            WHERE cultural_item_id = ?
            ORDER BY source, external_type, external_id
        `).bind(movieId).all<ExternalReference>(),
    ]);

    return {
        ...movie,
        genres: genres.results.map((item) => item.genre),
        external_references: references.results,
    };
}

export async function getMovieByExternalReference(
    database: D1Database,
    reference: ExternalReference
): Promise<StoredMovie | null> {
    const movieId = await findMovieIdByExternalReference(
        database,
        reference
    );

    if (movieId === null) {
        return null;
    }

    return getMovieById(database, movieId);
}