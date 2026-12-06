import { Hono } from "hono";
import { requireAuth } from "../middleware/auth.middleware";
import { TMDBRequestError } from "../clients/tmdb.client";
import { HardcoverRequestError } from "../clients/hardcover.client";
import { SpotifyRequestError } from "../clients/spotify.client";
import { findLibraryItemId, ensureLibraryItem, findLibraryContributorId, ensureLibraryContributor } from "../services/library.service";
import { getLibraryState, setFavorite, setLibraryStatus, removeLibraryItem, getUserLibrary, getContributorFavoriteState, setContributorFavorite } from "../repositories/library.repository";
import { libraryItemSchema, libraryFavoriteSchema, libraryStatusSchema, libraryListSchema, libraryContributorSchema } from "../schemas/library.schemas";
import type { LibraryState, ContributorFavoriteState } from "../../shared/types/library.types";

const library = new Hono<{
    Bindings: Env;
    Variables: {
        user: {
            id: number;
            username: string;
            email: string;
        };
    };
}>();

library.use("*", requireAuth);

const EMPTY_STATE: LibraryState = {
    status: null,
    is_favorite: false,
};

const EMPTY_CONTRIBUTOR_STATE: ContributorFavoriteState = {
    is_favorite: false,
};

library.get("/", async (c) => {
    const validation = libraryListSchema.safeParse(c.req.query());

    if (!validation.success) {
        return c.json({
            error: "Invalid library parameters",
        }, 400);
    }

    const { page, view, category, status, sort } = validation.data;
    const user = c.get("user");

    const result = await getUserLibrary(
        c.env.database,
        user.id,
        page,
        view,
        {
            category,
            status,
            sort,
        }
    );

    return c.json(result);
});

// Get contributor favorite state

library.get("/contributors/:type/:id", async (c) => {
    const validation = libraryContributorSchema.safeParse(c.req.param());

    if (!validation.success) {
        return c.json({
            error: "Invalid contributor",
        }, 400);
    }

    const { type, id } = validation.data;
    const user = c.get("user");

    const contributorId = await findLibraryContributorId(
        c.env,
        type,
        id
    );

    if (contributorId === null) {
        return c.json(EMPTY_CONTRIBUTOR_STATE);
    }

    const state = await getContributorFavoriteState(
        c.env.database,
        user.id,
        contributorId
    );

    return c.json(state);
});


// Set contributor favorite

library.put("/contributors/:type/:id/favorite", async (c) => {
    const itemValidation = libraryContributorSchema.safeParse(c.req.param());
    const body = await c.req.json().catch(() => null);
    const bodyValidation = libraryFavoriteSchema.safeParse(body);

    if (!itemValidation.success || !bodyValidation.success) {
        return c.json({
            error: "Invalid contributor favorite parameters",
        }, 400);
    }

    const { type, id } = itemValidation.data;
    const { is_favorite } = bodyValidation.data;
    const user = c.get("user");

    const contributorId = is_favorite
        ? await ensureLibraryContributor(c.env, type, id)
        : await findLibraryContributorId(c.env, type, id);

    if (contributorId === null) {
        return c.json(EMPTY_CONTRIBUTOR_STATE);
    }

    const state = await setContributorFavorite(
        c.env.database,
        user.id,
        contributorId,
        is_favorite
    );

    return c.json(state);
});


// Get library state

library.get("/:type/:id", async (c) => {
    const validation = libraryItemSchema.safeParse(c.req.param());

    if (!validation.success) {
        return c.json({
            error: "Invalid library item",
        }, 400);
    }

    const { type, id } = validation.data;
    const user = c.get("user");

    const itemId = await findLibraryItemId(
        c.env,
        type,
        id
    );

    if (itemId === null) {
        return c.json(EMPTY_STATE);
    }

    const state = await getLibraryState(
        c.env.database,
        user.id,
        itemId
    );

    return c.json(state);
});


// Set favorite

library.put("/:type/:id/favorite", async (c) => {
    const itemValidation = libraryItemSchema.safeParse(c.req.param());
    const body = await c.req.json().catch(() => null);
    const bodyValidation = libraryFavoriteSchema.safeParse(body);

    if (!itemValidation.success || !bodyValidation.success) {
        return c.json({
            error: "Invalid favorite parameters",
        }, 400);
    }

    const { type, id } = itemValidation.data;
    const { is_favorite } = bodyValidation.data;
    const user = c.get("user");

    const itemId = is_favorite
        ? await ensureLibraryItem(c.env, type, id)
        : await findLibraryItemId(c.env, type, id);

    if (itemId === null) {
        return c.json(EMPTY_STATE);
    }

    const state = await setFavorite(
        c.env.database,
        user.id,
        itemId,
        is_favorite
    );

    return c.json(state);
});


// Set consumption status

library.put("/:type/:id/status", async (c) => {
    const itemValidation = libraryItemSchema.safeParse(c.req.param());
    const body = await c.req.json().catch(() => null);
    const bodyValidation = libraryStatusSchema.safeParse(body);

    if (!itemValidation.success || !bodyValidation.success) {
        return c.json({
            error: "Invalid library status parameters",
        }, 400);
    }

    const { type, id } = itemValidation.data;
    const { status } = bodyValidation.data;
    const user = c.get("user");

    if (
        type === "track" &&
        status !== null &&
        status !== "planned" &&
        status !== "completed"
    ) {
        return c.json({
            error: "Invalid track consumption status",
        }, 400);
    }

    const itemId = status !== null
        ? await ensureLibraryItem(c.env, type, id)
        : await findLibraryItemId(c.env, type, id);

    if (itemId === null) {
        return c.json(EMPTY_STATE);
    }

    const state = await setLibraryStatus(
        c.env.database,
        user.id,
        itemId,
        status
    );

    return c.json(state);
});


// Remove library item

library.delete("/:type/:id", async (c) => {
    const validation = libraryItemSchema.safeParse(c.req.param());

    if (!validation.success) {
        return c.json({
            error: "Invalid library item",
        }, 400);
    }

    const { type, id } = validation.data;
    const user = c.get("user");

    const itemId = await findLibraryItemId(
        c.env,
        type,
        id
    );

    if (itemId !== null) {
        await removeLibraryItem(
            c.env.database,
            user.id,
            itemId
        );
    }

    return c.json(EMPTY_STATE);
});


// Error handling

library.onError((error, c) => {
    console.error("Library API error:", error);

    if (
        error instanceof TMDBRequestError ||
        error instanceof HardcoverRequestError ||
        error instanceof SpotifyRequestError
    ) {
        if (error.status === 404) {
            return c.json({
                error: "Resource not found",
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

export default library;