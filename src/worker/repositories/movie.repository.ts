import type { MovieDetails } from "../types/cultural.types";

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