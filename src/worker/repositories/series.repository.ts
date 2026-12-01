import type { SeriesDetails, Series, StoredSeries } from "../types/series.types";
import type { ExternalReference } from "../types/cultural.types";

const SERIES_ID_QUERY = `
    SELECT cultural_item_id
    FROM external_references
    WHERE source = ?
      AND external_type = ?
      AND external_id = ?
`;

export async function saveSeries(
    database: D1Database,
    series: SeriesDetails
): Promise<number> {
    const { source, external_type, external_id } = series.external_reference;

    const reference = [source, external_type, external_id] as const;

    const statements = [
        database.prepare(`
            INSERT INTO cultural_items (
                type,
                title,
                description,
                image_url,
                release_date
            )
            SELECT 'tv_show', ?, ?, ?, ?
            WHERE NOT EXISTS (${SERIES_ID_QUERY})
        `).bind(
            series.title,
            series.description,
            series.image_url,
            series.release_date,
            ...reference
        ),

        database.prepare(`
            INSERT INTO external_references (
                source,
                external_type,
                external_id,
                cultural_item_id
            )
            SELECT ?, ?, ?, last_insert_rowid()
            WHERE NOT EXISTS (${SERIES_ID_QUERY})
        `).bind(...reference, ...reference),

        database.prepare(`
            UPDATE cultural_items
            SET title = ?,
                description = ?,
                image_url = ?,
                release_date = ?
            WHERE id = (${SERIES_ID_QUERY})
        `).bind(
            series.title,
            series.description,
            series.image_url,
            series.release_date,
            ...reference
        ),

        database.prepare(`
            INSERT INTO tv_shows (
                id,
                runtime,
                seasons,
                episodes,
                status,
                backdrop_url
            )
            SELECT cultural_item_id, ?, ?, ?, ?, ?
            FROM external_references
            WHERE source = ?
              AND external_type = ?
              AND external_id = ?
            ON CONFLICT(id) DO UPDATE SET
                runtime = excluded.runtime,
                seasons = excluded.seasons,
                episodes = excluded.episodes,
                status = excluded.status,
                backdrop_url = excluded.backdrop_url
        `).bind(
            series.runtime,
            series.seasons,
            series.episodes,
            series.status,
            series.backdrop_url,
            ...reference
        ),

        database.prepare(`
            DELETE FROM cultural_item_genres
            WHERE cultural_item_id = (${SERIES_ID_QUERY})
        `).bind(...reference),
    ];

    for (const genre of series.genres) {
        statements.push(
            database.prepare(`
                INSERT INTO cultural_item_genres (
                    cultural_item_id,
                    genre
                )
                VALUES ((${SERIES_ID_QUERY}), ?)
                ON CONFLICT(cultural_item_id, genre) DO NOTHING
            `).bind(...reference, genre)
        );
    }

    statements.push(
        database.prepare(SERIES_ID_QUERY).bind(...reference)
    );

    const results = await database.batch<{ cultural_item_id: number }>(
        statements
    );

    const result = results[results.length - 1].results[0];

    if (!result) {
        throw new Error("Failed to retrieve saved series ID");
    }

    return result.cultural_item_id;
}

export async function findSeriesIdByExternalReference(
    database: D1Database,
    reference: ExternalReference
): Promise<number | null> {
    const result = await database.prepare(`
        SELECT e.cultural_item_id
        FROM external_references e
        JOIN tv_shows s ON s.id = e.cultural_item_id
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

export async function getSeriesById(
    database: D1Database,
    seriesId: number
): Promise<StoredSeries | null> {
    const series = await database.prepare(`
        SELECT
            c.id,
            c.type,
            c.title,
            c.description,
            c.image_url,
            c.release_date,
            s.runtime,
            s.seasons,
            s.episodes,
            s.status,
            s.backdrop_url
        FROM cultural_items c
        JOIN tv_shows s ON s.id = c.id
        WHERE c.id = ?
          AND c.type = 'tv_show'
    `).bind(seriesId).first<Omit<Series, "genres"> & { id: number }>();

    if (!series) {
        return null;
    }

    const [genres, references] = await Promise.all([
        database.prepare(`
            SELECT genre
            FROM cultural_item_genres
            WHERE cultural_item_id = ?
            ORDER BY genre COLLATE NOCASE
        `).bind(seriesId).all<{ genre: string }>(),

        database.prepare(`
            SELECT external_id, external_type, source
            FROM external_references
            WHERE cultural_item_id = ?
            ORDER BY source, external_type, external_id
        `).bind(seriesId).all<ExternalReference>(),
    ]);

    return {
        ...series,
        genres: genres.results.map((item) => item.genre),
        external_references: references.results,
    };
}

export async function getSeriesByExternalReference(
    database: D1Database,
    reference: ExternalReference
): Promise<StoredSeries | null> {
    const seriesId = await findSeriesIdByExternalReference(
        database,
        reference
    );

    if (seriesId === null) {
        return null;
    }

    return getSeriesById(database, seriesId);
}