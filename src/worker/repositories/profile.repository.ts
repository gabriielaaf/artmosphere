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
                COALESCE(profiles.created_at, users.created_at) AS created_at,
                COALESCE(profiles.updated_at, users.updated_at) AS updated_at
            FROM users
            LEFT JOIN profiles ON profiles.user_id = users.id
            WHERE users.id = ?
        `)
        .bind(userId)
        .first<Profile>();
}