import type { Post, PostListResponse, PostComment, PostCommentState, PostFeedResponse } from "../../shared/types/post.types";
import type { LibraryItemType } from "../../shared/types/library.types";

// Comment database row

export interface CommentRow {
    id: number;
    post_id: number;
    user_id: number;
    username: string;
    display_name: string;
    avatar_key: string | null;
    content: string;
    created_at: number;
    updated_at: number;
}

export interface CommentStateRow {
    comments_count: number;
    latest_comment_json: string | null;
}

// Publication database row

interface PostRow extends CommentStateRow {
    id: number;
    user_id: number;
    username: string;
    display_name: string;
    avatar_key: string | null;
    content: string;
    cultural_item_id: number | null;
    item_type: LibraryItemType | null;
    external_id: string | null;
    item_title: string | null;
    item_image_url: string | null;
    image_key: string | null;
    likes_count: number;
    liked_by_me: number;
    created_at: number;
    updated_at: number;
}

interface PostImageRow {
    image_key: string | null;
}

// Common publication query

export const POST_FROM = `
    FROM posts p
    JOIN users u ON u.id = p.user_id
    LEFT JOIN profiles pr ON pr.user_id = u.id
`;

// Publication like fields

export const POST_LIKE_FIELDS = `
    (
        SELECT COUNT(*)
        FROM post_likes l
        WHERE l.post_id = p.id
    ) AS likes_count,

    EXISTS (
        SELECT 1
        FROM post_likes l
        WHERE l.post_id = p.id
        AND l.user_id = ?1
    ) AS liked_by_me
`;

// Publication comment fields

export const POST_COMMENT_FIELDS = `
    (
        SELECT COUNT(*)
        FROM post_comments pc
        WHERE pc.post_id = p.id
    ) AS comments_count,

    (
        SELECT json_object(
            'id', pc.id,
            'post_id', pc.post_id,
            'user_id', pc.user_id,
            'username', cu.username,
            'display_name', COALESCE(cp.display_name, cu.username),
            'avatar_key', cp.avatar_key,
            'content', pc.content,
            'created_at', pc.created_at,
            'updated_at', pc.updated_at
        )

        FROM post_comments pc

        JOIN users cu
            ON cu.id = pc.user_id

        LEFT JOIN profiles cp
            ON cp.user_id = cu.id

        WHERE pc.post_id = p.id

        ORDER BY pc.created_at DESC, pc.id DESC

        LIMIT 1

    ) AS latest_comment_json
`;

// Common publication select

const POST_SELECT = `
    SELECT
        p.id,
        p.user_id,
        u.username,
        COALESCE(pr.display_name, u.username) AS display_name,
        pr.avatar_key,
        p.content,
        p.cultural_item_id,
        ci.type AS item_type,
        er.external_id,
        ci.title AS item_title,
        ci.image_url AS item_image_url,
        p.image_key,

        ${POST_LIKE_FIELDS},

        ${POST_COMMENT_FIELDS},

        p.created_at,
        p.updated_at

    ${POST_FROM}

    LEFT JOIN cultural_items ci
        ON ci.id = p.cultural_item_id

    LEFT JOIN external_references er ON er.id = (
        SELECT r.id
        FROM external_references r
        WHERE r.cultural_item_id = ci.id
        AND r.source = CASE ci.type
            WHEN 'book' THEN 'hardcover'
            WHEN 'album' THEN 'spotify'
            WHEN 'track' THEN 'spotify'
            ELSE 'tmdb'
        END
        AND r.external_type = CASE ci.type
            WHEN 'tv_show' THEN 'tv'
            ELSE ci.type
        END
        ORDER BY r.id
        LIMIT 1
    )
`;

// Publication visibility

export const CAN_VIEW = `(
    p.user_id = ?1
    OR COALESCE(pr.is_public, 1) = 1
    OR EXISTS (
        SELECT 1
        FROM follows f
        WHERE f.follower_id = ?1
        AND f.following_id = p.user_id
        AND f.status = 'accepted'
    )
)`;

// Map comment database row

export function mapComment(row: CommentRow): PostComment {
    return {
        id: row.id,
        post_id: row.post_id,

        author: {
            user_id: row.user_id,
            username: row.username,
            display_name: row.display_name,

            avatar_url: row.avatar_key
                ? `/api/profile/users/${encodeURIComponent(row.username)}/avatar`
                : null,
        },

        content: row.content,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}

// Map publication comment state

export function mapCommentState(
    row: CommentStateRow
): PostCommentState {
    return {
        comments_count: row.comments_count,

        latest_comment: row.latest_comment_json
            ? mapComment(
                JSON.parse(row.latest_comment_json) as CommentRow
            )
            : null,
    };
}

// Map publication database row

function mapPost(row: PostRow): Post {
    return {
        id: row.id,

        author: {
            user_id: row.user_id,
            username: row.username,
            display_name: row.display_name,

            avatar_url: row.avatar_key
                ? `/api/profile/users/${encodeURIComponent(row.username)}/avatar`
                : null,
        },

        content: row.content,

        item: row.cultural_item_id !== null &&
            row.item_type &&
            row.external_id
            ? {
                cultural_item_id: row.cultural_item_id,
                type: row.item_type,
                id: row.external_id,
                title: row.item_title,
                image_url: row.item_image_url,
            }
            : null,

        image_url: row.image_key
            ? `/api/posts/${row.id}/image?v=${encodeURIComponent(
                row.image_key.split("/").pop() ?? ""
            )}`
            : null,

        likes_count: row.likes_count,
        liked_by_me: Boolean(row.liked_by_me),

        ...mapCommentState(row),

        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}

// Create publication

export async function insertPost(
    database: D1Database,
    userId: number,
    content: string,
    culturalItemId: number | null,
    imageKey: string | null = null
): Promise<number> {
    const row = await database.prepare(`
        INSERT INTO posts (
            user_id,
            content,
            cultural_item_id,
            image_key
        )
        VALUES (?, ?, ?, ?)
        RETURNING id
    `).bind(
        userId,
        content,
        culturalItemId,
        imageKey
    ).first<{ id: number }>();

    if (!row) {
        throw new Error("Failed to create post");
    }

    return row.id;
}

// Get a visible publication

export async function getVisiblePost(
    database: D1Database,
    viewerId: number,
    postId: number
): Promise<Post | null> {
    const row = await database.prepare(`
        ${POST_SELECT}
        WHERE ${CAN_VIEW}
        AND p.id = ?2
    `).bind(
        viewerId,
        postId
    ).first<PostRow>();

    return row ? mapPost(row) : null;
}

// Get a visible publication image

export async function getVisiblePostImage(
    database: D1Database,
    viewerId: number,
    postId: number
): Promise<PostImageRow | null> {
    return database.prepare(`
        SELECT p.image_key

        ${POST_FROM}

        WHERE ${CAN_VIEW}
        AND p.id = ?2
        AND p.image_key IS NOT NULL
    `).bind(
        viewerId,
        postId
    ).first<PostImageRow>();
}

// Get paginated publications from a user

export async function getUserPosts(
    database: D1Database,
    viewerId: number,
    authorId: number,
    page: number,
    limit: number
): Promise<PostListResponse> {
    const where = `
        WHERE ${CAN_VIEW}
        AND p.user_id = ?2
    `;

    const [count, rows] = await database.batch<PostRow & {
        total: number;
    }>([
        database.prepare(`
            SELECT COUNT(*) AS total
            ${POST_FROM}
            ${where}
        `).bind(
            viewerId,
            authorId
        ),

        database.prepare(`
            ${POST_SELECT}
            ${where}
            ORDER BY p.created_at DESC, p.id DESC
            LIMIT ?3 OFFSET ?4
        `).bind(
            viewerId,
            authorId,
            limit,
            (page - 1) * limit
        ),
    ]);

    const total = count.results[0]?.total ?? 0;

    return {
        page,
        total_pages: Math.ceil(total / limit),
        total_results: total,
        results: rows.results.map(mapPost),
    };
}

// Check publication ownership

export async function ownsPost(
    database: D1Database,
    userId: number,
    postId: number
): Promise<boolean> {
    const row = await database.prepare(`
        SELECT id
        FROM posts
        WHERE user_id = ?
        AND id = ?
    `).bind(
        userId,
        postId
    ).first<{ id: number }>();

    return row !== null;
}

// Get an owned publication image reference

export async function getOwnedPostImage(
    database: D1Database,
    userId: number,
    postId: number
): Promise<PostImageRow | null> {
    return database.prepare(`
        SELECT image_key
        FROM posts
        WHERE user_id = ?
        AND id = ?
    `).bind(
        userId,
        postId
    ).first<PostImageRow>();
}

// Check whether an image is referenced

export async function isPostImageReferenced(
    database: D1Database,
    imageKey: string
): Promise<boolean> {
    const row = await database.prepare(`
        SELECT id
        FROM posts
        WHERE image_key = ?
    `).bind(
        imageKey
    ).first<{ id: number }>();

    return row !== null;
}

// Update an owned publication

export async function updateOwnedPost(
    database: D1Database,
    userId: number,
    postId: number,
    content: string | undefined,
    culturalItemId: number | null | undefined,
    imageKey: string | null | undefined,
    previousImageKey: string | null
): Promise<boolean> {
    const result = await database.prepare(`
        UPDATE posts

        SET content = COALESCE(?1, content),

            cultural_item_id = CASE
                WHEN ?2 = 1 THEN ?3
                ELSE cultural_item_id
            END,

            image_key = CASE
                WHEN ?6 = 1 THEN ?7
                ELSE image_key
            END,

            updated_at = unixepoch()

        WHERE user_id = ?4
        AND id = ?5

        AND (
            ?6 = 0
            OR image_key IS ?8
        )

        AND (
            length(trim(
                COALESCE(?1, content),
                char(9) || char(10) || char(11) ||
                char(12) || char(13) || ' '
            )) > 0

            OR (
                CASE
                    WHEN ?2 = 1 THEN ?3
                    ELSE cultural_item_id
                END
            ) IS NOT NULL

            OR (
                CASE
                    WHEN ?6 = 1 THEN ?7
                    ELSE image_key
                END
            ) IS NOT NULL
        )
    `).bind(
        content ?? null,
        culturalItemId === undefined ? 0 : 1,
        culturalItemId ?? null,
        userId,
        postId,
        imageKey === undefined ? 0 : 1,
        imageKey ?? null,
        previousImageKey
    ).run();

    return result.meta.changes > 0;
}

// Delete an owned publication

export async function deleteOwnedPost(
    database: D1Database,
    userId: number,
    postId: number
): Promise<PostImageRow | null> {
    return database.prepare(`
        DELETE FROM posts
        WHERE user_id = ?
        AND id = ?
        RETURNING image_key
    `).bind(
        userId,
        postId
    ).first<PostImageRow>();
}

// Get publications from followed users

export async function getFollowingPosts(
    database: D1Database,
    viewerId: number,
    limit: number,
    cursor?: {
        created_at: number;
        id: number;
    }
): Promise<PostFeedResponse> {

    const cursorCondition = cursor
        ? "AND (p.created_at, p.id) < (?3, ?4)"
        : "";

    const statement = database.prepare(`
        ${POST_SELECT}

        WHERE p.user_id IN (
            SELECT following_id
            FROM follows
            WHERE follower_id = ?1
            AND status = 'accepted'
        )

        ${cursorCondition}

        ORDER BY p.created_at DESC, p.id DESC

        LIMIT ?2
    `);

    const query = cursor
        ? statement.bind(
            viewerId,
            limit + 1,
            cursor.created_at,
            cursor.id
        )
        : statement.bind(
            viewerId,
            limit + 1
        );

    const { results } = await query.all<PostRow>();

    const hasMore = results.length > limit;

    const posts = results.slice(0, limit);

    const lastPost = posts[posts.length - 1];

    return {
        results: posts.map(mapPost),

        next_cursor: hasMore && lastPost
            ? `${lastPost.created_at}:${lastPost.id}`
            : null,
    };
}

// Get personalized publications

export async function getForYouPosts(
    database: D1Database,
    viewerId: number,
    limit: number,
    cursor?: {
        score: number;
        created_at: number;
        id: number;
        as_of: number;
    }
): Promise<PostFeedResponse> {

    const asOf = cursor?.as_of ?? Math.floor(Date.now() / 1000);

    const cursorCondition = cursor
        ? "WHERE (score, created_at, id) < (?4, ?5, ?6)"
        : "";

    const statement = database.prepare(`
        WITH viewer_preferences AS (
            SELECT category, genre
            FROM user_genre_preferences
            WHERE user_id = ?1
        ),

        viewer_library AS (
            SELECT
                cultural_item_id,

                CASE
                    WHEN is_favorite = 1 THEN 10000

                    WHEN status IN (
                        'completed',
                        'in_progress'
                    ) THEN 8000

                    ELSE 4000

                END AS library_score

            FROM user_library_items

            WHERE user_id = ?1
                AND created_at <= ?3
                AND (status IS NULL OR status <> 'dropped')

                AND (
                    is_favorite = 1
                    OR status IN (
                        'completed',
                        'in_progress',
                        'planned'
                    )
                )
        ),

        liked_authors AS (
            SELECT DISTINCT p.user_id

            FROM post_likes l

            JOIN posts p
                ON p.id = l.post_id

            LEFT JOIN profiles pr
                ON pr.user_id = p.user_id

            WHERE l.user_id = ?1
                AND l.created_at <= ?3
                AND p.user_id <> ?1
                AND COALESCE(pr.is_public, 1) = 1
        ),

        learned_preferences AS (
            SELECT DISTINCT
                gp.category,
                gp.genre

            FROM liked_authors a

            JOIN user_genre_preferences gp
                ON gp.user_id = a.user_id
        ),

        interest_signals AS (
            SELECT
                category,
                genre,
                0 AS learned

            FROM viewer_preferences

            UNION ALL

            SELECT
                category,
                genre,
                1 AS learned

            FROM learned_preferences
        ),

        matching_authors AS (
            SELECT
                other.user_id,

                SUM(
                    CASE WHEN mine.learned = 0 THEN 1 ELSE 0 END
                ) AS explicit_count,

                SUM(
                    CASE WHEN mine.learned = 1 THEN 1 ELSE 0 END
                ) AS learned_count

            FROM interest_signals mine

            JOIN user_genre_preferences other
                ON other.category = mine.category
                AND other.genre = mine.genre

            LEFT JOIN profiles profile
                ON profile.user_id = other.user_id

            WHERE other.user_id <> ?1
                AND COALESCE(profile.is_public, 1) = 1

            GROUP BY other.user_id
        ),

        preference_counts AS (
            SELECT
                (
                    SELECT COUNT(*)
                    FROM viewer_preferences
                ) AS explicit_total,

                (
                    SELECT COUNT(*)
                    FROM learned_preferences
                ) AS learned_total
        ),

        author_counts AS (
            SELECT
                m.*,

                (
                    SELECT COUNT(*)
                    FROM user_genre_preferences gp
                    WHERE gp.user_id = m.user_id
                ) AS total_genres

            FROM matching_authors m
        ),

        affinities AS (
            SELECT
                a.user_id,

                CAST(
                    10000 * a.explicit_count / (
                        t.explicit_total
                        + a.total_genres
                        - a.explicit_count
                    )
                    AS INTEGER
                ) AS affinity_score,

                CAST(
                    10000 * a.learned_count / (
                        t.learned_total
                        + a.total_genres
                        - a.learned_count
                    )
                    AS INTEGER
                ) AS learned_score,

                t.learned_total > 0 AS has_learned_preferences

            FROM author_counts a

            CROSS JOIN preference_counts t
        ),

        candidate_posts AS (
            SELECT p.id

            FROM affinities a

            JOIN posts p
                ON p.user_id = a.user_id

            UNION

            SELECT p.id

            FROM viewer_library vl

            JOIN posts p
                ON p.cultural_item_id = vl.cultural_item_id
        ),

        post_scores AS (
            SELECT
                p.id,
                p.user_id,
                p.created_at,

                COALESCE(a.affinity_score, 0)
                    AS affinity_score,

                COALESCE(a.learned_score, 0)
                    AS learned_score,

                COALESCE(a.has_learned_preferences, 0)
                    AS has_learned_preferences,

                COALESCE(vl.library_score, 0)
                    AS library_score,

                10000 * MAX(
                    0,
                    2592000 - MAX(0, ?3 - p.created_at)
                ) / 2592000 AS recency_score,

                MIN(
                    10000,
                    500 * (
                        SELECT COUNT(*)
                        FROM post_likes l
                        WHERE l.post_id = p.id
                    )
                ) AS popularity_score

            FROM candidate_posts c

            JOIN posts p
                ON p.id = c.id

            LEFT JOIN affinities a
                ON a.user_id = p.user_id

            LEFT JOIN viewer_library vl
                ON vl.cultural_item_id = p.cultural_item_id

            LEFT JOIN profiles pr
                ON pr.user_id = p.user_id

            WHERE p.user_id <> ?1
                AND COALESCE(pr.is_public, 1) = 1
                AND p.created_at <= ?3
        ),

        base_scores AS (
            SELECT
                id,
                user_id,
                created_at,
                library_score,

                CAST(
                    (
                        CASE
                            WHEN has_learned_preferences THEN
                                55 * affinity_score
                                + 20 * learned_score

                            ELSE
                                75 * affinity_score
                        END

                        + 20 * recency_score
                        + 5 * popularity_score
                    ) / 100

                    AS INTEGER
                ) AS base_score

            FROM post_scores
        ),

        scored AS (
            SELECT
                id,
                user_id,
                created_at,

                CAST(
                    base_score
                    + (10000 - base_score) * library_score / 40000

                    AS INTEGER
                ) AS score

            FROM base_scores
        ),

        author_ranked AS (
            SELECT
                id,
                created_at,
                score,

                ROW_NUMBER() OVER (
                    PARTITION BY user_id

                    ORDER BY
                        score DESC,
                        created_at DESC,
                        id DESC

                ) AS author_position

            FROM scored
        ),

        diversified AS (
            SELECT
                id,
                created_at,

                MAX(
                    1,

                    CAST(
                        score * 100 / (
                            100 + 25 * (author_position - 1)
                        )

                        AS INTEGER
                    )
                ) AS score

            FROM author_ranked
        ),

        ranked AS (
            SELECT
                id,
                created_at,
                score

            FROM diversified

            ${cursorCondition}

            ORDER BY
                score DESC,
                created_at DESC,
                id DESC

            LIMIT ?2
        )

        SELECT
            feed.*,
            ranked.score

        FROM ranked

        JOIN (
            ${POST_SELECT}
        ) feed ON feed.id = ranked.id

        ORDER BY
            ranked.score DESC,
            ranked.created_at DESC,
            ranked.id DESC
    `);

    const query = cursor
        ? statement.bind(
            viewerId,
            limit + 1,
            asOf,
            cursor.score,
            cursor.created_at,
            cursor.id
        )
        : statement.bind(
            viewerId,
            limit + 1,
            asOf
        );

    const { results } = await query.all<
        PostRow & { score: number }
    >();

    const hasMore = results.length > limit;

    const posts = results.slice(0, limit);

    const lastPost = posts[posts.length - 1];

    return {
        results: posts.map(mapPost),

        next_cursor: hasMore && lastPost
            ? `${lastPost.score}:${lastPost.created_at}:${lastPost.id}:${asOf}`
            : null,
    };
}