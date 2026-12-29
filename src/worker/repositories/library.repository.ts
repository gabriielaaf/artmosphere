import type { LibraryState, LibraryStatus, LibraryResponse, LibraryView, LibraryItemType, LibraryContributorType, ContributorFavoriteState, LibraryEntry, LibraryFilters } from "../../shared/types/library.types";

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


// Remove library item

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


// Get contributor favorite state

export async function getContributorFavoriteState(
    database: D1Database,
    userId: number,
    contributorId: number
): Promise<ContributorFavoriteState> {
    const result = await database.prepare(`
        SELECT 1 AS is_favorite
        FROM user_contributor_favorites
        WHERE user_id = ?
            AND contributor_id = ?
    `).bind(
        userId,
        contributorId
    ).first<{ is_favorite: number }>();

    return {
        is_favorite: result?.is_favorite === 1,
    };
}


// Set contributor favorite

export async function setContributorFavorite(
    database: D1Database,
    userId: number,
    contributorId: number,
    isFavorite: boolean
): Promise<ContributorFavoriteState> {
    if (isFavorite) {
        await database.prepare(`
            INSERT INTO user_contributor_favorites (
                user_id,
                contributor_id
            )
            VALUES (?, ?)
            ON CONFLICT(user_id, contributor_id)
            DO NOTHING
        `).bind(
            userId,
            contributorId
        ).run();
    } else {
        await database.prepare(`
            DELETE FROM user_contributor_favorites
            WHERE user_id = ?
                AND contributor_id = ?
        `).bind(
            userId,
            contributorId
        ).run();
    }

    return getContributorFavoriteState(
        database,
        userId,
        contributorId
    );
}


// Library listing

interface LibraryRow {
    internal_id: number;
    id: string;
    type: LibraryItemType | LibraryContributorType;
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
    WITH entries AS (
        SELECT
            l.cultural_item_id AS internal_id,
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
            ) AS genres_json,
            l.status,
            l.is_favorite,
            l.created_at,
            l.updated_at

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

        WHERE l.user_id = ?1
            AND (
                ?2 = 'all'
                OR (?2 = 'favorites' AND l.is_favorite = 1)
                OR (?2 = 'tracked' AND l.status IS NOT NULL)
            )

        UNION ALL

        SELECT
            f.contributor_id AS internal_id,
            e.external_id AS id,
            e.external_type AS type,
            NULL AS title,
            NULL AS description,
            NULL AS image_url,
            NULL AS release_date,
            '[]' AS genres_json,
            NULL AS status,
            1 AS is_favorite,
            f.created_at,
            f.created_at AS updated_at

        FROM user_contributor_favorites AS f

        JOIN contributor_external_references AS e
            ON e.id = (
                SELECT r.id
                FROM contributor_external_references AS r
                WHERE r.contributor_id = f.contributor_id
                    AND (
                        (r.source = 'spotify' AND r.external_type = 'artist')
                        OR
                        (r.source = 'hardcover' AND r.external_type = 'author')
                    )
                ORDER BY r.id
                LIMIT 1
            )

        WHERE f.user_id = ?1
            AND ?2 <> 'tracked'
    ),
    filtered_entries AS (
        SELECT *
        FROM entries
        WHERE (?3 = 'all' OR type = ?3)
            AND (?4 = 'all' OR status = ?4)
    )
`;


// Map library entries

function mapLibraryRow(row: LibraryRow): LibraryEntry {
    const timestamps = {
        created_at: row.created_at,
        updated_at: row.updated_at,
    };

    // Artists and authors

    if (row.type === "artist" || row.type === "author") {
        return {
            ...timestamps,
            contributor_id: row.internal_id,
            status: null,
            is_favorite: true,
            item: {
                id: row.id,
                type: row.type,
            },
        };
    }

    const entry = {
        ...timestamps,
        cultural_item_id: row.internal_id,
        status: row.status,
        is_favorite: row.is_favorite === 1,
    };

    // Albums and tracks

    if (row.type === "album" || row.type === "track") {
        return {
            ...entry,
            item: {
                id: row.id,
                type: row.type,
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
                type: "book",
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
}

export async function getUserLibrary(
    database: D1Database,
    userId: number,
    page = 1,
    view: LibraryView = "all",
    filters: LibraryFilters = {
        category: "all",
        status: "all",
        sort: "updated_desc",
    }
): Promise<LibraryResponse> {
    const offset = (page - 1) * LIBRARY_PAGE_SIZE;

    const sortColumn =
        filters.sort === "created_desc" ||
        filters.sort === "created_asc"
            ? "created_at"
            : "updated_at";

    const sortDirection =
        filters.sort === "created_asc" ||
        filters.sort === "updated_asc"
            ? "ASC"
            : "DESC";

    const params = [
        userId,
        view,
        filters.category,
        filters.status,
    ];

    const [data, count] = await Promise.all([
        database.prepare(`
            ${LIBRARY_QUERY}

            SELECT *
            FROM filtered_entries

            ORDER BY
                ${sortColumn} ${sortDirection},
                type,
                internal_id DESC

            LIMIT ?5 OFFSET ?6
        `).bind(
            ...params,
            LIBRARY_PAGE_SIZE,
            offset
        ).all<LibraryRow>(),

        database.prepare(`
            ${LIBRARY_QUERY}

            SELECT COUNT(*) AS total
            FROM filtered_entries
        `).bind(
            ...params
        ).first<{ total: number }>(),
    ]);

    const total = count?.total ?? 0;

    return {
        page,
        total_pages: Math.ceil(total / LIBRARY_PAGE_SIZE),
        total_results: total,
        results: data.results.map(mapLibraryRow),
    };
}