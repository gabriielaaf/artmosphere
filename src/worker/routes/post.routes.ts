import { Hono } from "hono";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.middleware";
import { createPostSchema, updatePostSchema, postIdSchema, postListSchema } from "../schemas/post.schemas";
import { PostError, createPost, getPost, listProfilePosts, updatePost, deletePost } from "../services/post.service";
import { TMDBRequestError } from "../clients/tmdb.client";
import { SpotifyRequestError } from "../clients/spotify.client";
import { HardcoverRequestError } from "../clients/hardcover.client";

const posts = new Hono<{
    Bindings: Env;
    Variables: {
        user: {
            id: number;
            username: string;
            email: string;
        };
    };
}>();

posts.use("*", requireAuth);

const usernameSchema = z.string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(30)
    .regex(/^[a-z0-9_]+$/);

// Create publication

posts.post("/", async (c) => {
    const body = await c.req.json().catch(() => null);
    const validation = createPostSchema.safeParse(body);

    if (!validation.success) {
        return c.json({
            error: validation.error.issues[0]?.message
                ?? "Invalid publication data",
        }, 400);
    }

    const user = c.get("user");

    const post = await createPost(
        c.env,
        user.id,
        validation.data
    );

    return c.json(post, 201);
});

// List publications from a profile

posts.get("/user/:username", async (c) => {
    const username = usernameSchema.safeParse(
        c.req.param("username")
    );

    const pagination = postListSchema.safeParse(
        c.req.query()
    );

    if (!username.success || !pagination.success) {
        return c.json({
            error: "Invalid publication list parameters",
        }, 400);
    }

    const user = c.get("user");
    const { page, limit } = pagination.data;

    const result = await listProfilePosts(
        c.env,
        user.id,
        username.data,
        page,
        limit
    );

    return c.json(result);
});

// Get publication

posts.get("/:id", async (c) => {
    const validation = postIdSchema.safeParse(
        c.req.param("id")
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid publication ID",
        }, 400);
    }

    const user = c.get("user");

    const post = await getPost(
        c.env,
        user.id,
        validation.data
    );

    return c.json(post);
});

// Update publication

posts.patch("/:id", async (c) => {
    const id = postIdSchema.safeParse(
        c.req.param("id")
    );

    const body = await c.req.json().catch(() => null);
    const validation = updatePostSchema.safeParse(body);

    if (!id.success) {
        return c.json({
            error: "Invalid publication ID",
        }, 400);
    }

    if (!validation.success) {
        return c.json({
            error: validation.error.issues[0]?.message
                ?? "Invalid publication data",
        }, 400);
    }

    const user = c.get("user");

    const post = await updatePost(
        c.env,
        user.id,
        id.data,
        validation.data
    );

    return c.json(post);
});

// Delete publication

posts.delete("/:id", async (c) => {
    const validation = postIdSchema.safeParse(
        c.req.param("id")
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid publication ID",
        }, 400);
    }

    const user = c.get("user");

    await deletePost(
        c.env,
        user.id,
        validation.data
    );

    return c.body(null, 204);
});

// Error handling

posts.onError((error, c) => {

    if (error instanceof PostError) {
        return c.json({
            error: error.message,
        }, error.status);
    }

    console.error("Posts API error:", error);

    if (
        error instanceof TMDBRequestError ||
        error instanceof SpotifyRequestError ||
        error instanceof HardcoverRequestError
    ) {
        if (error.status === 404) {
            return c.json({
                error: "Cultural item not found",
            }, 404);
        }

        if (error.status === 429) {
            return c.json({
                error: "Too many requests. Please try again later",
            }, 429);
        }

        if (error.status === 503 || error.status === null) {
            return c.json({
                error: "Cultural service temporarily unavailable",
            }, 503);
        }

        return c.json({
            error: "Failed to retrieve cultural item",
        }, 502);
    }

    return c.json({
        error: "Internal server error",
    }, 500);
});

export default posts;