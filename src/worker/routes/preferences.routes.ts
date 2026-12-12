import { Hono } from "hono";
import { requireAuth } from "../middleware/auth.middleware";
import { getTMDBPreferenceGenres } from "../clients/tmdb.client";
import { getPreferences, savePreferences } from "../repositories/preferences.repository";
import { preferenceCategorySchema, updatePreferencesSchema } from "../schemas/preferences.schema";
import { PREFERENCE_CATEGORIES, MUSIC_PREFERENCE_GENRES, BOOK_PREFERENCE_GENRES } from "../../shared/types/preferences.types";
import type { PreferenceCategory } from "../../shared/types/preferences.types";

const preferences = new Hono<{
    Bindings: Env;
    Variables: {
        user: {
            id: number;
            username: string;
            email: string;
        };
    };
}>();

preferences.use("*", requireAuth);

// Get supported genres

async function getAllowedGenres(
    env: Env,
    category: PreferenceCategory
): Promise<Set<string>> {
    if (category === "music") {
        return new Set(MUSIC_PREFERENCE_GENRES);
    }

    if (category === "book") {
        return new Set(BOOK_PREFERENCE_GENRES);
    }

    const result = await getTMDBPreferenceGenres(
        env,
        category === "movie" ? "movie" : "tv"
    );

    return new Set(
        result.genres.map(genre => String(genre.id))
    );
}

// Get user preferences

preferences.get("/", async (c) => {
    const state = await getPreferences(
        c.env.database,
        c.get("user").id
    );

    if (!state) {
        return c.json({ error: "User not found" }, 404);
    }

    return c.json(state);
});

// Update category preferences

preferences.put("/:category", async (c) => {
    const categoryResult = preferenceCategorySchema.safeParse(
        c.req.param("category")
    );

    if (!categoryResult.success) {
        return c.json({
            error: "Invalid cultural category",
        }, 400);
    }

    const contentType = c.req.header("Content-Type")
        ?.split(";")[0]
        .trim()
        .toLowerCase();

    if (contentType !== "application/json") {
        return c.json({ error: "Expected JSON" }, 415);
    }

    let body: unknown;

    try {
        body = await c.req.json();
    } catch {
        return c.json({ error: "Invalid JSON" }, 400);
    }

    const validation = updatePreferencesSchema.safeParse(body);

    if (!validation.success) {
        return c.json({
            error: "Invalid preferences",
        }, 400);
    }

    const category = categoryResult.data;
    const { genres } = validation.data;
    const userId = c.get("user").id;
    const step = PREFERENCE_CATEGORIES.indexOf(category);

    // Check onboarding progress

    const current = await getPreferences(
        c.env.database,
        userId
    );

    if (!current) {
        return c.json({ error: "User not found" }, 404);
    }

    if (current.onboarding_step < step) {
        return c.json({
            error: "Complete the previous onboarding steps first",
        }, 409);
    }

    // Validate selected genres

    if (genres.length > 0) {
        let allowed: Set<string>;

        try {
            allowed = await getAllowedGenres(c.env, category);
        } catch {
            return c.json({
                error: "Unable to validate genres. Please try again.",
            }, 503);
        }

        if (genres.some(genre => !allowed.has(genre))) {
            return c.json({
                error: "Unsupported genre for this category",
            }, 400);
        }
    }

    // Save preferences and onboarding progress

    const state = await savePreferences(
        c.env.database,
        userId,
        category,
        genres
    );

    if (!state) {
        return c.json({ error: "User not found" }, 404);
    }

    if (state.onboarding_step <= step) {
        return c.json({
            error: "Complete the previous onboarding steps first",
        }, 409);
    }

    return c.json(state);
});

export default preferences;