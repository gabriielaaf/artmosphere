import type { LibraryState, LibraryStatus, LibraryResponse, LibraryView } from "../../shared/types/library.types";

// Get library state

export async function getLibraryState(
    database: D1Database,
    userId: number,
    culturalItemId: number
): Promise<LibraryState> {
    const result = await database.prepare(`
        SELECT status, is_favorite
        FROM user_library_items
        WHERE user_id = ?
            AND cultural_item_id = ?
    `).bind(
        userId,
        culturalItemId
    ).first<{
        status: LibraryStatus | null;
        is_favorite: number;
    }>();   

    return {
        status: result?.status ?? null,
        is_favorite: result?.is_favorite === 1,
    };
}

// Set favorite

export async function setFavorite(
    database: D1Database,
    userId: number,
    culturalItemId: number,
    isFavorite: boolean
): Promise<LibraryState> {
    if (isFavorite) {
        await database.prepare(`
            INSERT INTO user_library_items (
                user_id,
                cultural_item_id,
                is_favorite
            )
            VALUES (?, ?, 1)
            ON CONFLICT(user_id, cultural_item_id)
            DO UPDATE SET
                is_favorite = 1,
                updated_at = unixepoch()
        `).bind(
            userId,
            culturalItemId
        ).run();
    } else {
        await database.batch([
            database.prepare(`
                DELETE FROM user_library_items
                WHERE user_id = ?
                    AND cultural_item_id = ?
                    AND status IS NULL
            `).bind(userId, culturalItemId),

            database.prepare(`
                UPDATE user_library_items
                SET is_favorite = 0,
                    updated_at = unixepoch()
                WHERE user_id = ?
                    AND cultural_item_id = ?
                    AND status IS NOT NULL
            `).bind(userId, culturalItemId),
        ]);
    }

    return getLibraryState(
        database,
        userId,
        culturalItemId
    );
}

// Set consumption status

export async function setLibraryStatus(
    database: D1Database,
    userId: number,
    culturalItemId: number,
    status: LibraryStatus | null
): Promise<LibraryState> {
    if (status !== null) {
        await database.prepare(`
            INSERT INTO user_library_items (
                user_id,
                cultural_item_id,
                status
            )
            VALUES (?, ?, ?)
            ON CONFLICT(user_id, cultural_item_id)
            DO UPDATE SET
                status = excluded.status,
                updated_at = unixepoch()
        `).bind(
            userId,
            culturalItemId,
            status
        ).run();
    } else {
        await database.batch([
            database.prepare(`
                DELETE FROM user_library_items
                WHERE user_id = ?
                    AND cultural_item_id = ?
                    AND is_favorite = 0
            `).bind(userId, culturalItemId),

            database.prepare(`
                UPDATE user_library_items
                SET status = NULL,
                    updated_at = unixepoch()
                WHERE user_id = ?
                    AND cultural_item_id = ?
                    AND is_favorite = 1
            `).bind(userId, culturalItemId),
        ]);
    }

    return getLibraryState(
        database,
        userId,
        culturalItemId
    );
}

// Remove item from library

export async function removeLibraryItem(
    database: D1Database,
    userId: number,
    culturalItemId: number
): Promise<void> {
    await database.prepare(`
        DELETE FROM user_library_items
        WHERE user_id = ?
            AND cultural_item_id = ?
    `).bind(
        userId,
        culturalItemId
    ).run();
}

interface LibraryRow {
    cultural_item_id: number;
    id: string;
    type: "movie" | "tv_show" | "book" | "album" | "track";
    title: string | null;
    description: string | null;
    image_url: string | null;
    release_date: string | null;
    genres_json: string;
    status: LibraryStatus | null;
    is_favorite: number;
    created_at: number;
    updated_at: number;
}

const LIBRARY_PAGE_SIZE = 24;

const LIBRARY_QUERY = `
    FROM user_library_items AS l

    JOIN cultural_items AS c
        ON c.id = l.cultural_item_id

    JOIN external_references AS e
        ON e.id = (
            SELECT r.id
            FROM external_references AS r
            WHERE r.cultural_item_id = c.id
                AND r.source = CASE c.type
                    WHEN 'book' THEN 'hardcover'
                    WHEN 'album' THEN 'spotify'
                    WHEN 'track' THEN 'spotify'
                    ELSE 'tmdb'
                END
                AND r.external_type = CASE c.type
                    WHEN 'tv_show' THEN 'tv'
                    ELSE c.type
                END
            ORDER BY r.id
            LIMIT 1
        )

    WHERE l.user_id = ?
        AND c.type IN ('movie', 'tv_show', 'book', 'album', 'track')
        AND (? = 'all' OR l.is_favorite = 1)
`;

export async function getUserLibrary(
    database: D1Database,
    userId: number,
    page = 1,
    view: LibraryView = "all"
): Promise<LibraryResponse> {
    const offset = (page - 1) * LIBRARY_PAGE_SIZE;

    const [data, count] = await Promise.all([
        database.prepare(`
            SELECT
                l.cultural_item_id,
                l.status,
                l.is_favorite,
                l.created_at,
                l.updated_at,
                e.external_id AS id,
                c.type,
                c.title,
                c.description,
                c.image_url,
                c.release_date,
                (
                    SELECT json_group_array(g.genre)
                    FROM cultural_item_genres AS g
                    WHERE g.cultural_item_id = c.id
                ) AS genres_json

            ${LIBRARY_QUERY}

            ORDER BY
                l.updated_at DESC,
                l.cultural_item_id DESC

            LIMIT ? OFFSET ?
        `).bind(
            userId,
            view,
            LIBRARY_PAGE_SIZE,
            offset
        ).all<LibraryRow>(),

        database.prepare(`
            SELECT COUNT(*) AS total
            ${LIBRARY_QUERY}
        `).bind(
            userId,
            view
        ).first<{ total: number }>(),
    ]);

    const total = count?.total ?? 0;

    return {
        page,
        total_pages: Math.ceil(total / LIBRARY_PAGE_SIZE),
        total_results: total,

        results: data.results.map(row => {
            const entry = {
                cultural_item_id: row.cultural_item_id,
                status: row.status,
                is_favorite: row.is_favorite === 1,
                created_at: row.created_at,
                updated_at: row.updated_at,
            };

            // Music references

            if (row.type === "album") {
                return {
                    ...entry,
                    item: {
                        id: row.id,
                        type: "album" as const,
                    },
                };
            }

            if (row.type === "track") {
                return {
                    ...entry,
                    item: {
                        id: row.id,
                        type: "track" as const,
                    },
                };
            }

            if (row.title === null) {
                throw new Error("Missing cultural item title");
            }

            const common = {
                title: row.title,
                image_url: row.image_url,
                release_date: row.release_date,
            };

            // Books

            if (row.type === "book") {
                return {
                    ...entry,
                    item: {
                        ...common,
                        id: row.id,
                        type: "book" as const,
                        authors: [],
                    },
                };
            }

            // Movies and series

            return {
                ...entry,
                item: {
                    ...common,
                    id: Number(row.id),
                    type: row.type,
                    description: row.description,
                    backdrop_url: null,
                    genres: JSON.parse(row.genres_json) as string[],
                },
            };
        }),
    };
}