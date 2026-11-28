import { Hono } from "hono";
import { requireAuth } from "../middleware/auth.middleware";
import { getProfileByUserId, updateProfile } from "../repositories/profile.repository";
import { updateProfileSchema } from "../schemas/profile.schema";

import publicProfiles from "./public-profile.routes";
import profileImages from "./profile-image.routes";

const profile = new Hono<{ Bindings: Env }>();

// Get personal profile
profile.get("/me", requireAuth, async (c) => {
    const user = c.get("user");

    const result = await getProfileByUserId(
        c.env.database,
        user.id
    );

    if (!result) {
        return c.json({ error: "Profile not found" }, 404);
    }

    return c.json({ profile: result });
});

// Update personal profile
profile.put("/me", requireAuth, async (c) => {
    const user = c.get("user");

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

    const validation = updateProfileSchema.safeParse(body);

    if (!validation.success) {
        return c.json({ error: "Invalid profile data" }, 400);
    }

    const { display_name, bio, is_public } = validation.data;

    const result = await updateProfile(
        c.env.database,
        user.id,
        display_name,
        bio,
        is_public
    );

    if (!result) {
        return c.json({ error: "Profile not found" }, 404);
    }

    return c.json({
        message: "Profile updated successfully",
        profile: result,
    });
});

// Profile image routes
profile.route("/me", profileImages);
profile.route("/users", publicProfiles);

export default profile;