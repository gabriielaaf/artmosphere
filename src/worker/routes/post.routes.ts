import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.middleware";
import { createPostSchema, updatePostSchema, postIdSchema, postListSchema, postFeedSchema, forYouFeedSchema } from "../schemas/post.schemas";
import { PostError, createPost, getPost, getPostImage, listProfilePosts, updatePost, deletePost, listFollowingFeed, listForYouFeed } from "../services/post.service";
import { TMDBRequestError } from "../clients/tmdb.client";
import { SpotifyRequestError } from "../clients/spotify.client";
import { HardcoverRequestError } from "../clients/hardcover.client";
import { MAX_IMAGE_SIZE } from "../utils/image";
import { likePost, unlikePost, listPostLikes } from "../services/post-like.service";
import comments from "./post-comment.routes";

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

posts.use("*", async (c, next) => {
    c.header("Cache-Control", "private, no-store");

    await next();
});

const usernameSchema = z.string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(30)
    .regex(/^[a-z0-9_]+$/);

// Publication request size limit

const postBodyLimit = bodyLimit({
    maxSize: MAX_IMAGE_SIZE + 64 * 1024,

    onError: (c) => {
        return c.json({
            error: "Publication request is too large",
        }, 413);
    },
});

// Parse JSON or multipart publication data

async function parsePostBody(
    request: Request
): Promise<{
    data: unknown;
    image?: File;
}> {
    const contentType =
        request.headers.get("Content-Type") ?? "";

    if (
        !contentType.toLowerCase().startsWith(
            "multipart/form-data"
        )
    ) {
        return {
            data: await request.json().catch(() => null),
        };
    }

    let formData: FormData;

    try {
        formData = await request.formData();

    } catch {
        throw new PostError(
            400,
            "Invalid form data"
        );
    }

    const rawData = formData.get("data");
    const image = formData.get("image");

    if (
        typeof rawData !== "string" ||
        formData.getAll("data").length !== 1 ||
        formData.getAll("image").length > 1
    ) {
        throw new PostError(
            400,
            "Invalid publication data"
        );
    }

    if (
        image !== null &&
        !(image instanceof File)
    ) {
        throw new PostError(
            400,
            "Invalid image file"
        );
    }

    let data: unknown;

    try {
        data = JSON.parse(rawData);

    } catch {
        throw new PostError(
            400,
            "Invalid publication data"
        );
    }

    return {
        data,
        image: image instanceof File
            ? image
            : undefined,
    };
}

// Create publication

posts.post("/", postBodyLimit, async (c) => {
    const { data, image } = await parsePostBody(
        c.req.raw
    );

    const validation = createPostSchema.safeParse(data);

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
        validation.data,
        image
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

// Get following feed

posts.get("/feed/following", async (c) => {
    const validation = postFeedSchema.safeParse(
        c.req.query()
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid feed parameters",
        }, 400);
    }

    const user = c.get("user");

    const result = await listFollowingFeed(
        c.env,
        user.id,
        validation.data
    );

    return c.json(result);
});

// Get personalized feed

posts.get("/feed/for-you", async (c) => {
    const validation = forYouFeedSchema.safeParse(
        c.req.query()
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid feed parameters",
        }, 400);
    }

    const user = c.get("user");

    const result = await listForYouFeed(
        c.env,
        user.id,
        validation.data
    );

    return c.json(result);
});

// Get publication image

posts.get("/:id/image", async (c) => {
    const validation = postIdSchema.safeParse(
        c.req.param("id")
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid publication ID",
        }, 400);
    }

    const user = c.get("user");

    return getPostImage(
        c.env,
        user.id,
        validation.data
    );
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

posts.patch("/:id", postBodyLimit, async (c) => {
    const id = postIdSchema.safeParse(
        c.req.param("id")
    );

    if (!id.success) {
        return c.json({
            error: "Invalid publication ID",
        }, 400);
    }

    const { data, image } = await parsePostBody(
        c.req.raw
    );

    const validation = updatePostSchema.safeParse(data);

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
        validation.data,
        image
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

// Like publication

posts.put("/:id/like", async (c) => {
    const validation = postIdSchema.safeParse(
        c.req.param("id")
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid publication ID",
        }, 400);
    }

    const user = c.get("user");

    const result = await likePost(
        c.env,
        user.id,
        validation.data
    );

    return c.json(result);
});

// Unlike publication

posts.delete("/:id/like", async (c) => {
    const validation = postIdSchema.safeParse(
        c.req.param("id")
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid publication ID",
        }, 400);
    }

    const user = c.get("user");

    const result = await unlikePost(
        c.env,
        user.id,
        validation.data
    );

    return c.json(result);
});

// List publication likes

posts.get("/:id/likes", async (c) => {
    const id = postIdSchema.safeParse(
        c.req.param("id")
    );

    const pagination = postListSchema.safeParse(
        c.req.query()
    );

    if (!id.success || !pagination.success) {
        return c.json({
            error: "Invalid publication likes parameters",
        }, 400);
    }

    const user = c.get("user");
    const { page, limit } = pagination.data;

    const result = await listPostLikes(
        c.env,
        user.id,
        id.data,
        page,
        limit
    );

    return c.json(result);
});

// Publication comments

posts.route("/", comments);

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