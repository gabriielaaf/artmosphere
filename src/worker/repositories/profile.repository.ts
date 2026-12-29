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
    followers_count: number;
    following_count: number;
}

// Profile image types

export const PROFILE_IMAGE_COLUMNS = {
    avatar: "avatar_key",
    cover: "cover_key",
} as const;

export type ProfileImageKind = keyof typeof PROFILE_IMAGE_COLUMNS;

// Reusable profile query

const PROFILE_SELECT = `
    SELECT
        users.id AS user_id,
        users.username,
        COALESCE(profiles.display_name, users.username) AS display_name,
        COALESCE(profiles.bio, '') AS bio,
        profiles.avatar_key,
        profiles.cover_key,
        COALESCE(profiles.is_public, 1) AS is_public,

        (
            SELECT COUNT(*)
            FROM follows
            WHERE follows.following_id = users.id
            AND follows.status = 'accepted'
        ) AS followers_count,

        (
            SELECT COUNT(*)
            FROM follows
            WHERE follows.follower_id = users.id
            AND follows.status = 'accepted'
        ) AS following_count,

        users.created_at AS created_at,
        COALESCE(profiles.updated_at, users.updated_at) AS updated_at
    FROM users
    LEFT JOIN profiles
        ON profiles.user_id = users.id
`;

// Get profile by user ID

export async function getProfileByUserId(
    database: D1Database,
    userId: number
): Promise<Profile | null> {
    return await database
        .prepare(`
            ${PROFILE_SELECT}
            WHERE users.id = ?
        `)
        .bind(userId)
        .first<Profile>();
}

// Get profile by username

export async function getProfileByUsername(
    database: D1Database,
    username: string
): Promise<Profile | null> {
    return await database
        .prepare(`
            ${PROFILE_SELECT}
            WHERE users.username = ?
        `)
        .bind(username)
        .first<Profile>();
}

// Update profile information

export async function updateProfile(
    database: D1Database,
    userId: number,
    displayName: string,
    bio: string,
    isPublic: boolean
): Promise<Profile | null> {
    const updateProfileStatement = database
        .prepare(`
            INSERT INTO profiles (
                user_id,
                display_name,
                bio,
                is_public
            )
            VALUES (?, ?, ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                display_name = excluded.display_name,
                bio = excluded.bio,
                is_public = excluded.is_public,
                updated_at = unixepoch()
        `)
        .bind(userId, displayName, bio, isPublic ? 1 : 0);

    if (isPublic) {
        const acceptRequestsStatement = database
            .prepare(`
                UPDATE follows
                SET status = 'accepted',
                    updated_at = unixepoch()
                WHERE following_id = ?
                AND status = 'pending'
            `)
            .bind(userId);

        await database.batch([
            updateProfileStatement,
            acceptRequestsStatement,
        ]);
    } else {
        await updateProfileStatement.run();
    }

    return getProfileByUserId(database, userId);
}

// Update profile image reference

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

// Remove profile image reference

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

export interface UserSearchResult {
    username: string;
    display_name: string;
    avatar_key: string | null;
    is_public: number;
}

export async function searchUsers(
    database: D1Database,
    query: string,
    viewerId: number
): Promise<UserSearchResult[]> {
    const result = await database
        .prepare(`
            SELECT
                users.username,
                COALESCE(profiles.display_name, users.username) AS display_name,
                profiles.avatar_key,
                COALESCE(profiles.is_public, 1) AS is_public

            FROM users
            LEFT JOIN profiles
                ON profiles.user_id = users.id

            WHERE users.id != ?2
            AND (
                INSTR(LOWER(users.username), LOWER(?1)) > 0
                OR INSTR(
                    LOWER(COALESCE(profiles.display_name, users.username)),
                    LOWER(?1)
                ) > 0
            )

            ORDER BY
                CASE
                    WHEN INSTR(LOWER(users.username), LOWER(?1)) = 1
                    THEN 0
                    ELSE 1
                END,
                users.username ASC

            LIMIT 20
        `)
        .bind(query, viewerId)
        .all<UserSearchResult>();

    return result.results;
}

export interface SuggestedUser {
    username: string;
    display_name: string;
    avatar_key: string | null;
    shared_interests: number;
    shared_genre: string;
}

export async function getSuggestedUsers(
    database: D1Database,
    viewerId: number
): Promise<SuggestedUser[]> {
    const result = await database.prepare(`
        SELECT
            u.username,
            COALESCE(p.display_name, u.username) AS display_name,
            p.avatar_key,
            COUNT(*) AS shared_interests,
            MIN(candidate.genre) AS shared_genre

        FROM user_genre_preferences AS mine

        JOIN user_genre_preferences AS candidate
            ON candidate.category = mine.category
            AND candidate.genre = mine.genre COLLATE NOCASE

        JOIN users AS u
            ON u.id = candidate.user_id

        LEFT JOIN profiles AS p
            ON p.user_id = u.id

        WHERE mine.user_id = ?
            AND candidate.user_id != ?
            AND NOT EXISTS (
                SELECT 1
                FROM follows AS f
                WHERE f.follower_id = ?
                    AND f.following_id = candidate.user_id
            )

        GROUP BY u.id

        ORDER BY
            shared_interests DESC,
            u.username ASC

        LIMIT 5
    `)
        .bind(viewerId, viewerId, viewerId)
        .all<SuggestedUser>();

    return result.results;
}