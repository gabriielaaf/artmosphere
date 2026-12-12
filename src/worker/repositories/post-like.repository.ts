import { POST_FROM, CAN_VIEW, POST_LIKE_FIELDS } from "./post.repository";
import type { PostLike, PostLikeState, PostLikeListResponse } from "../../shared/types/post.types";

interface LikeStateRow {
    likes_count: number;
    liked_by_me: number;
}

interface LikeRow {
    user_id: number;
    username: string;
    display_name: string;
    avatar_key: string | null;
    created_at: number;
}

// Publication like state query

const LIKE_STATE_QUERY = `
    SELECT ${POST_LIKE_FIELDS}

    ${POST_FROM}

    WHERE ${CAN_VIEW}
    AND p.id = ?2
`;

// Map publication like state

function mapLikeState(row: LikeStateRow): PostLikeState {
    return {
        likes_count: row.likes_count,
        liked_by_me: Boolean(row.liked_by_me),
    };
}

// Map publication like

function mapLike(row: LikeRow): PostLike {
    return {
        user: {
            user_id: row.user_id,
            username: row.username,
            display_name: row.display_name,

            avatar_url: row.avatar_key
                ? `/api/profile/users/${encodeURIComponent(row.username)}/avatar`
                : null,
        },

        created_at: row.created_at,
    };
}

// Like publication

export async function insertPostLike(
    database: D1Database,
    userId: number,
    postId: number
): Promise<PostLikeState | null> {
    const [, state] = await database.batch<LikeStateRow>([
        database.prepare(`
            INSERT INTO post_likes (
                post_id,
                user_id
            )

            SELECT p.id, ?1

            ${POST_FROM}

            WHERE ${CAN_VIEW}
            AND p.id = ?2

            ON CONFLICT(post_id, user_id)
            DO NOTHING
        `).bind(
            userId,
            postId
        ),

        database.prepare(
            LIKE_STATE_QUERY
        ).bind(
            userId,
            postId
        ),
    ]);

    const row = state.results[0];

    return row ? mapLikeState(row) : null;
}

// Unlike publication

export async function deletePostLike(
    database: D1Database,
    userId: number,
    postId: number
): Promise<PostLikeState | null> {
    const [, state] = await database.batch<LikeStateRow>([
        database.prepare(`
            DELETE FROM post_likes

            WHERE user_id = ?1
            AND post_id = ?2

            AND EXISTS (
                SELECT 1

                ${POST_FROM}

                WHERE ${CAN_VIEW}
                AND p.id = ?2
            )
        `).bind(
            userId,
            postId
        ),

        database.prepare(
            LIKE_STATE_QUERY
        ).bind(
            userId,
            postId
        ),
    ]);

    const row = state.results[0];

    return row ? mapLikeState(row) : null;
}

// Get paginated publication likes

export async function getPostLikes(
    database: D1Database,
    viewerId: number,
    postId: number,
    page: number,
    limit: number
): Promise<PostLikeListResponse | null> {
    const [state, likes] = await database.batch<
        LikeStateRow & LikeRow
    >([
        database.prepare(
            LIKE_STATE_QUERY
        ).bind(
            viewerId,
            postId
        ),

        database.prepare(`
            SELECT
                lu.id AS user_id,
                lu.username,

                COALESCE(
                    lp.display_name,
                    lu.username
                ) AS display_name,

                lp.avatar_key,
                l.created_at

            ${POST_FROM}

            JOIN post_likes l
                ON l.post_id = p.id

            JOIN users lu
                ON lu.id = l.user_id

            LEFT JOIN profiles lp
                ON lp.user_id = lu.id

            WHERE ${CAN_VIEW}
            AND p.id = ?2

            ORDER BY
                l.created_at DESC,
                l.user_id DESC

            LIMIT ?3 OFFSET ?4
        `).bind(
            viewerId,
            postId,
            limit,
            (page - 1) * limit
        ),
    ]);

    const row = state.results[0];

    if (!row) {
        return null;
    }

    const total = row.likes_count;

    return {
        page,
        total_pages: Math.ceil(total / limit),
        total_results: total,
        results: likes.results.map(mapLike),
    };
}