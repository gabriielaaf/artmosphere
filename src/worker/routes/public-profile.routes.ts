import { Hono } from "hono";
import { requireAuth } from "../middleware/auth.middleware";

import { getProfileByUsername, PROFILE_IMAGE_COLUMNS } from "../repositories/profile.repository";

import type { Profile } from "../repositories/profile.repository";
import { getStoredImage } from "../utils/image";

const publicProfiles = new Hono<{ Bindings: Env }>();

// Check profile visibility
function canViewProfile(
    profile: Profile,
    viewerId: number
): boolean {
    return (
        profile.user_id === viewerId ||
        profile.is_public === 1
    );
}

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

    if (!canViewProfile(profile, viewer.id)) {
        return c.json({ error: "This profile is private" }, 403);
    }

    return c.json({
        profile: {
            username: profile.username,
            display_name: profile.display_name,
            bio: profile.bio,
            avatar_key: profile.avatar_key,
            cover_key: profile.cover_key,
            is_public: profile.is_public,
            created_at: profile.created_at,
        },
        is_owner: profile.user_id === viewer.id,
    });
});

// Get profile image by username
publicProfiles.get(
    "/:username/:kind",
    requireAuth,
    async (c) => {
        const viewer = c.get("user");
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

        if (!canViewProfile(profile, viewer.id)) {
            return c.json({ error: "This profile is private" }, 403);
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