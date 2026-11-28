export interface Profile {
    user_id: number;
    username: string;
    display_name: string;
    bio: string;
    avatar_key: string | null;
    cover_key: string | null;
    is_public: number;
    created_at: number;
    updated_at: number;
}

export async function getProfileByUserId(
    database: D1Database,
    userId: number
): Promise<Profile | null> {
    return await database
        .prepare(`
            SELECT
                users.id AS user_id,
                users.username,
                COALESCE(profiles.display_name, users.username) AS display_name,
                COALESCE(profiles.bio, '') AS bio,
                profiles.avatar_key,
                profiles.cover_key,
                COALESCE(profiles.is_public, 1) AS is_public,
                users.created_at AS created_at,
                COALESCE(profiles.updated_at, users.updated_at) AS updated_at
            FROM users
            LEFT JOIN profiles ON profiles.user_id = users.id
            WHERE users.id = ?
        `)
        .bind(userId)
        .first<Profile>();
}

export async function updateProfile(
    database: D1Database,
    userId: number,
    displayName: string,
    bio: string
): Promise<Profile | null> {
    await database
        .prepare(`
            INSERT INTO profiles (
                user_id,
                display_name,
                bio
            )
            VALUES (?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                display_name = excluded.display_name,
                bio = excluded.bio,
                updated_at = unixepoch()
        `)
        .bind(userId, displayName, bio)
        .run();

    return getProfileByUserId(database, userId);
}

export const PROFILE_IMAGE_COLUMNS = {
    avatar: "avatar_key",
    cover: "cover_key",
} as const;

export type ProfileImageKind = keyof typeof PROFILE_IMAGE_COLUMNS;

export async function updateProfileImageKey(
    database: D1Database,
    userId: number,
    kind: ProfileImageKind,
    imageKey: string,
    previousKey: string | null
): Promise<boolean> {
    const column = PROFILE_IMAGE_COLUMNS[kind];

    const result = await database
        .prepare(`
            INSERT INTO profiles (
                user_id,
                display_name,
                ${column}
            )
            SELECT id, username, ?
            FROM users
            WHERE id = ?
            ON CONFLICT(user_id) DO UPDATE SET
                ${column} = excluded.${column},
                updated_at = unixepoch()
            WHERE profiles.${column} IS ?
        `)
        .bind(imageKey, userId, previousKey)
        .run();

    return result.meta.changes > 0;
}

export async function removeProfileImageKey(
    database: D1Database,
    userId: number,
    kind: ProfileImageKind,
    imageKey: string
): Promise<boolean> {
    const column = PROFILE_IMAGE_COLUMNS[kind];

    const result = await database
        .prepare(`
            UPDATE profiles
            SET
                ${column} = NULL,
                updated_at = unixepoch()
            WHERE user_id = ?
            AND ${column} = ?
        `)
        .bind(userId, imageKey)
        .run();

    return result.meta.changes > 0;
}