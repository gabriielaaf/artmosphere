import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { postIdSchema, postListSchema } from "../schemas/post.schemas";
import { createCommentSchema, updateCommentSchema } from "../schemas/post-comment.schemas";
import { listPostComments, createComment, updateComment, deleteComment } from "../services/post-comment.service";

const comments = new Hono<{
    Bindings: Env;
    Variables: {
        user: {
            id: number;
            username: string;
            email: string;
        };
    };
}>();

// Comment request size limit

const commentBodyLimit = bodyLimit({
    maxSize: 16 * 1024,

    onError: (c) => {
        return c.json({
            error: "Comment request is too large",
        }, 413);
    },
});

// List publication comments

comments.get("/:id/comments", async (c) => {
    const id = postIdSchema.safeParse(
        c.req.param("id")
    );

    const pagination = postListSchema.safeParse(
        c.req.query()
    );

    if (!id.success || !pagination.success) {
        return c.json({
            error: "Invalid comment list parameters",
        }, 400);
    }

    const user = c.get("user");
    const { page, limit } = pagination.data;

    const result = await listPostComments(
        c.env,
        user.id,
        id.data,
        page,
        limit
    );

    return c.json(result);
});

// Create comment

comments.post("/:id/comments", commentBodyLimit, async (c) => {
    const id = postIdSchema.safeParse(
        c.req.param("id")
    );

    if (!id.success) {
        return c.json({
            error: "Invalid publication ID",
        }, 400);
    }

    const body = await c.req.json().catch(() => null);

    const validation = createCommentSchema.safeParse(body);

    if (!validation.success) {
        return c.json({
            error: validation.error.issues[0]?.message
                ?? "Invalid comment",
        }, 400);
    }

    const user = c.get("user");

    const result = await createComment(
        c.env,
        user.id,
        id.data,
        validation.data
    );

    return c.json(result, 201);
});

// Update comment

comments.patch("/:id/comments/:commentId", commentBodyLimit, async (c) => {
    const postId = postIdSchema.safeParse(
        c.req.param("id")
    );

    const commentId = postIdSchema.safeParse(
        c.req.param("commentId")
    );

    if (!postId.success || !commentId.success) {
        return c.json({
            error: "Invalid publication or comment ID",
        }, 400);
    }

    const body = await c.req.json().catch(() => null);

    const validation = updateCommentSchema.safeParse(body);

    if (!validation.success) {
        return c.json({
            error: validation.error.issues[0]?.message
                ?? "Invalid comment",
        }, 400);
    }

    const user = c.get("user");

    const result = await updateComment(
        c.env,
        user.id,
        postId.data,
        commentId.data,
        validation.data
    );

    return c.json(result);
});

// Delete comment

comments.delete("/:id/comments/:commentId", async (c) => {
    const postId = postIdSchema.safeParse(
        c.req.param("id")
    );

    const commentId = postIdSchema.safeParse(
        c.req.param("commentId")
    );

    if (!postId.success || !commentId.success) {
        return c.json({
            error: "Invalid publication or comment ID",
        }, 400);
    }

    const user = c.get("user");

    const result = await deleteComment(
        c.env,
        user.id,
        postId.data,
        commentId.data
    );

    return c.json(result);
});

export default comments;