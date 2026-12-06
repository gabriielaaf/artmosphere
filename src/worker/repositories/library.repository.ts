import type { LibraryState, LibraryStatus } from "../../shared/types/library.types";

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