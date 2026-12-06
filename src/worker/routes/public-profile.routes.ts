import { Hono } from "hono";
import { requireAuth } from "../middleware/auth.middleware";
import { getProfileByUsername, PROFILE_IMAGE_COLUMNS } from "../repositories/profile.repository";
import { getStoredImage } from "../utils/image";
import { canViewProfileContent } from "../utils/profile-access";
import { getUserLibrary } from "../repositories/library.repository";
import { profileFavoritesSchema } from "../schemas/library.schemas";
import type { ProfileFavoritesResponse } from "../../shared/types/library.types";

const publicProfiles = new Hono<{ Bindings: Env }>();


// Get profile by username

publicProfiles.get("/:username", requireAuth, async (c) => {
    const viewer = c.get("user");
    const username = c.req.param("username");

    const profile = await getProfileByUsername(
        c.env.database,
        username
    );

    if (!profile) {
        return c.json({ error: "Profile not found" }, 404);
    }

    return c.json({
        profile: {
            username: profile.username,
            display_name: profile.display_name,
            bio: profile.bio,
            avatar_key: profile.avatar_key,
            cover_key: profile.cover_key,
            is_public: profile.is_public,
            followers_count: profile.followers_count,
            following_count: profile.following_count,
            created_at: profile.created_at,
        },
        is_owner: profile.user_id === viewer.id,
        can_view_content: await canViewProfileContent(
            c.env.database,
            profile,
            viewer.id
        ),
    });
});


// Get profile favorites

publicProfiles.get("/:username/favorites", requireAuth, async (c) => {
    const viewer = c.get("user");
    const username = c.req.param("username");

    const validation = profileFavoritesSchema.safeParse(
        c.req.query()
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid favorites parameters",
        }, 400);
    }

    const profile = await getProfileByUsername(
        c.env.database,
        username
    );

    if (!profile) {
        return c.json({
            error: "Profile not found",
        }, 404);
    }

    const canView = await canViewProfileContent(
        c.env.database,
        profile,
        viewer.id
    );

    if (!canView) {
        return c.json({
            error: "This profile is private",
        }, 403);
    }

    const { page, category } = validation.data;

    const library = await getUserLibrary(
        c.env.database,
        profile.user_id,
        page,
        "favorites",
        {
            category,
            status: "all",
            sort: "created_desc",
        }
    );

    const result: ProfileFavoritesResponse = {
        page: library.page,
        total_pages: library.total_pages,
        total_results: library.total_results,

        results: library.results.map(entry => ({
            item: entry.item,
            status: null,
            is_favorite: true,
        })),
    };

    return c.json(result);
});


// Get profile image by username

publicProfiles.get(
    "/:username/:kind",
    requireAuth,
    async (c) => {
        const username = c.req.param("username");
        const kind = c.req.param("kind");

        if (kind !== "avatar" && kind !== "cover") {
            return c.json({ error: "Invalid image type" }, 404);
        }

        const profile = await getProfileByUsername(
            c.env.database,
            username
        );

        if (!profile) {
            return c.json({ error: "Profile not found" }, 404);
        }

        const column = PROFILE_IMAGE_COLUMNS[kind];
        const imageKey = profile[column];

        if (!imageKey) {
            return c.json({ error: "Image not found" }, 404);
        }

        const image = await getStoredImage(
            c.env.media,
            imageKey
        );

        if (!image) {
            return c.json({ error: "Image not found" }, 404);
        }

        return image;
    }
);

export default publicProfiles;