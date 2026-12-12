import { POST_FROM, CAN_VIEW, POST_COMMENT_FIELDS, mapComment, mapCommentState } from "./post.repository";
import type { CommentRow, CommentStateRow } from "./post.repository";
import type { PostCommentListResponse, PostCommentMutationResponse } from "../../shared/types/post.types";

// Publication comment state

const COMMENT_STATE_QUERY = `
    SELECT ${POST_COMMENT_FIELDS}

    ${POST_FROM}

    WHERE ${CAN_VIEW}
    AND p.id = ?2
`;

// Comment return fields

const COMMENT_RETURNING = `
    id,
    post_id,
    user_id,
    content,
    created_at,
    updated_at,

    (
        SELECT username
        FROM users
        WHERE id = post_comments.user_id
    ) AS username,

    COALESCE(
        (
            SELECT display_name
            FROM profiles
            WHERE user_id = post_comments.user_id
        ),
        (
            SELECT username
            FROM users
            WHERE id = post_comments.user_id
        )
    ) AS display_name,

    (
        SELECT avatar_key
        FROM profiles
        WHERE user_id = post_comments.user_id
    ) AS avatar_key
`;

// Execute comment mutation and retrieve updated state

async function mutateComment(
    database: D1Database,
    statement: D1PreparedStatement,
    viewerId: number,
    postId: number,
    includeComment = true
): Promise<PostCommentMutationResponse | null> {
    const [mutation, state] = await database.batch<
        CommentRow & CommentStateRow
    >([
        statement,

        database.prepare(
            COMMENT_STATE_QUERY
        ).bind(
            viewerId,
            postId
        ),
    ]);

    const comment = mutation.results[0];
    const currentState = state.results[0];

    if (!comment || !currentState) {
        return null;
    }

    return {
        ...mapCommentState(currentState),

        comment: includeComment
            ? mapComment(comment)
            : null,
    };
}

// Get paginated publication comments

export async function getPostComments(
    database: D1Database,
    viewerId: number,
    postId: number,
    page: number,
    limit: number
): Promise<PostCommentListResponse | null> {
    const [state, comments] = await database.batch<
        CommentStateRow & CommentRow
    >([
        database.prepare(
            COMMENT_STATE_QUERY
        ).bind(
            viewerId,
            postId
        ),

        database.prepare(`
            SELECT
                pc.id,
                pc.post_id,
                pc.user_id,
                cu.username,

                COALESCE(
                    cp.display_name,
                    cu.username
                ) AS display_name,

                cp.avatar_key,
                pc.content,
                pc.created_at,
                pc.updated_at

            ${POST_FROM}

            JOIN post_comments pc
                ON pc.post_id = p.id

            JOIN users cu
                ON cu.id = pc.user_id

            LEFT JOIN profiles cp
                ON cp.user_id = cu.id

            WHERE ${CAN_VIEW}
            AND p.id = ?2

            ORDER BY
                pc.created_at DESC,
                pc.id DESC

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

    const total = row.comments_count;

    return {
        page,
        total_pages: Math.ceil(total / limit),
        total_results: total,
        results: comments.results.map(mapComment),
    };
}

// Create comment

export async function insertPostComment(
    database: D1Database,
    userId: number,
    postId: number,
    content: string
): Promise<PostCommentMutationResponse | null> {
    const statement = database.prepare(`
        INSERT INTO post_comments (
            post_id,
            user_id,
            content
        )

        SELECT
            p.id,
            ?1,
            ?3

        ${POST_FROM}

        WHERE ${CAN_VIEW}
        AND p.id = ?2

        RETURNING ${COMMENT_RETURNING}
    `).bind(
        userId,
        postId,
        content
    );

    return mutateComment(
        database,
        statement,
        userId,
        postId
    );
}

// Update an owned comment

export async function updateOwnedComment(
    database: D1Database,
    userId: number,
    postId: number,
    commentId: number,
    content: string
): Promise<PostCommentMutationResponse | null> {
    const statement = database.prepare(`
        UPDATE post_comments

        SET content = ?4,
            updated_at = unixepoch()

        WHERE user_id = ?1
        AND post_id = ?2
        AND id = ?3

        AND EXISTS (
            SELECT 1

            ${POST_FROM}

            WHERE ${CAN_VIEW}
            AND p.id = ?2
        )

        RETURNING ${COMMENT_RETURNING}
    `).bind(
        userId,
        postId,
        commentId,
        content
    );

    return mutateComment(
        database,
        statement,
        userId,
        postId
    );
}

// Delete an owned comment

export async function deleteOwnedComment(
    database: D1Database,
    userId: number,
    postId: number,
    commentId: number
): Promise<PostCommentMutationResponse | null> {
    const statement = database.prepare(`
        DELETE FROM post_comments

        WHERE user_id = ?1
        AND post_id = ?2
        AND id = ?3

        AND EXISTS (
            SELECT 1

            ${POST_FROM}

            WHERE ${CAN_VIEW}
            AND p.id = ?2
        )

        RETURNING ${COMMENT_RETURNING}
    `).bind(
        userId,
        postId,
        commentId
    );

    return mutateComment(
        database,
        statement,
        userId,
        postId,
        false
    );
}