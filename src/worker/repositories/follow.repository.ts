export type FollowStatus = "pending" | "accepted";

export type RelationshipStatus = FollowStatus | "none";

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