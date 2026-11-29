export type FollowStatus = "pending" | "accepted";

export type RelationshipStatus = FollowStatus | "none";

export interface FollowRequest {
    username: string;
    display_name: string;
    avatar_key: string | null;
    created_at: number;
}

export type ConnectionType = "followers" | "following";

export interface Connection {
    username: string;
    display_name: string;
    avatar_key: string | null;
    is_public: number;
}

// Get relationship status

export async function getFollowStatus(
    database: D1Database,
    followerId: number,
    followingId: number
): Promise<RelationshipStatus> {
    const result = await database
        .prepare(`
            SELECT status
            FROM follows
            WHERE follower_id = ?
            AND following_id = ?
        `)
        .bind(followerId, followingId)
        .first<{ status: FollowStatus }>();

    return result?.status ?? "none";
}

// Follow a user or send a follow request

export async function createFollow(
    database: D1Database,
    followerId: number,
    followingId: number
): Promise<RelationshipStatus> {
    await database
        .prepare(`
            INSERT INTO follows (
                follower_id,
                following_id,
                status
            )
            SELECT
                ?,
                users.id,
                CASE
                    WHEN COALESCE(profiles.is_public, 1) = 1
                    THEN 'accepted'
                    ELSE 'pending'
                END
            FROM users
            LEFT JOIN profiles
                ON profiles.user_id = users.id
            WHERE users.id = ?
            ON CONFLICT(follower_id, following_id) DO NOTHING
        `)
        .bind(followerId, followingId)
        .run();

    return getFollowStatus(
        database,
        followerId,
        followingId
    );
}

// Unfollow a user or cancel a follow request

export async function removeFollow(
    database: D1Database,
    followerId: number,
    followingId: number
): Promise<void> {
    await database
        .prepare(`
            DELETE FROM follows
            WHERE follower_id = ?
            AND following_id = ?
        `)
        .bind(followerId, followingId)
        .run();
}

export async function getFollowRequests(
    database: D1Database,
    userId: number
): Promise<FollowRequest[]> {
    const result = await database
        .prepare(`
            SELECT
                users.username,
                COALESCE(profiles.display_name, users.username) AS display_name,
                profiles.avatar_key,
                follows.created_at
            FROM follows
            JOIN users
                ON users.id = follows.follower_id
            LEFT JOIN profiles
                ON profiles.user_id = users.id
            WHERE follows.following_id = ?
            AND follows.status = 'pending'
            ORDER BY follows.created_at DESC, follows.follower_id DESC
        `)
        .bind(userId)
        .all<FollowRequest>();

    return result.results;
}

// Accept a follow request

export async function acceptFollowRequest(
    database: D1Database,
    followerId: number,
    followingId: number
): Promise<boolean> {
    const result = await database
        .prepare(`
            UPDATE follows
            SET status = 'accepted',
                updated_at = unixepoch()
            WHERE follower_id = ?
            AND following_id = ?
            AND status = 'pending'
        `)
        .bind(followerId, followingId)
        .run();

    return result.meta.changes > 0;
}

// Decline a follow request

export async function declineFollowRequest(
    database: D1Database,
    followerId: number,
    followingId: number
): Promise<boolean> {
    const result = await database
        .prepare(`
            DELETE FROM follows
            WHERE follower_id = ?
            AND following_id = ?
            AND status = 'pending'
        `)
        .bind(followerId, followingId)
        .run();

    return result.meta.changes > 0;
}

// Get followers or following

export async function getConnections(
    database: D1Database,
    userId: number,
    type: ConnectionType
): Promise<Connection[]> {
    const userColumn =
        type === "followers" ? "follower_id" : "following_id";

    const filterColumn =
        type === "followers" ? "following_id" : "follower_id";

    const result = await database
        .prepare(`
            SELECT
                users.username,
                COALESCE(profiles.display_name, users.username) AS display_name,
                profiles.avatar_key,
                COALESCE(profiles.is_public, 1) AS is_public
            FROM follows
            JOIN users
                ON users.id = follows.${userColumn}
            LEFT JOIN profiles
                ON profiles.user_id = users.id
            WHERE follows.${filterColumn} = ?
            AND follows.status = 'accepted'
            ORDER BY users.username ASC
        `)
        .bind(userId)
        .all<Connection>();

    return result.results;
}