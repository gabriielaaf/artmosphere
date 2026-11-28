import { Hono } from "hono";
import { requireAuth } from "../middleware/auth.middleware";
import { getProfileByUserId, updateProfile, updateAvatarKey, removeAvatarKey } from "../repositories/profile.repository";
import { updateProfileSchema } from "../schemas/profile.schema";
import { bodyLimit } from "hono/body-limit";
import { validateImage, MAX_IMAGE_SIZE } from "../utils/image";

const profile = new Hono<{ Bindings: Env }>();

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

    const { display_name, bio } = validation.data;

    const result = await updateProfile(
        c.env.database,
        user.id,
        display_name,
        bio
    );

    if (!result) {
        return c.json({ error: "Profile not found" }, 404);
    }

    return c.json({
        message: "Profile updated successfully",
        profile: result,
    });
});

profile.put(
    "/me/avatar",
    requireAuth,
    bodyLimit({
        maxSize: MAX_IMAGE_SIZE + 64 * 1024,
        onError: (c) => {
            return c.json({ error: "Image is too large" }, 413);
        },
    }),
    async (c) => {
        const user = c.get("user");

        let formData: FormData;

        try {
            formData = await c.req.formData();
        } catch {
            return c.json({ error: "Invalid form data" }, 400);
        }

        const file = formData.get("file");

        if (!(file instanceof File)) {
            return c.json({ error: "Image is required" }, 400);
        }

        if (file.size > MAX_IMAGE_SIZE) {
            return c.json({ error: "Image is too large" }, 413);
        }

        const format = await validateImage(file);

        if (!format) {
            return c.json({ error: "Invalid image format" }, 400);
        }

        const currentProfile = await getProfileByUserId(
            c.env.database,
            user.id
        );

        if (!currentProfile) {
            return c.json({ error: "Profile not found" }, 404);
        }

        const avatarKey =
            `avatars/${user.id}/${crypto.randomUUID()}.${format.extension}`;

        // Upload image to R2
        const object = await c.env.media.put(
            avatarKey,
            file,
            {
                httpMetadata: {
                    contentType: format.contentType,
                },
            }
        );

        if (!object) {
            return c.json({ error: "Unable to upload image" }, 500);
        }

        // Store the image reference in D1
        const updated = await updateAvatarKey(
            c.env.database,
            user.id,
            avatarKey
        );

        if (!updated) {
            await c.env.media.delete(avatarKey);

            return c.json({ error: "Unable to update avatar" }, 500);
        }

        // Remove the previous image
        if (currentProfile.avatar_key) {
            try {
                await c.env.media.delete(currentProfile.avatar_key);
            } catch (error) {
                console.error("Unable to delete previous avatar", error);
            }
        }

        return c.json({
            message: "Profile picture updated successfully",
            avatar_key: avatarKey,
        });
    }
);

profile.get("/me/avatar", requireAuth, async (c) => {
    const user = c.get("user");

    const currentProfile = await getProfileByUserId(
        c.env.database,
        user.id
    );

    if (!currentProfile?.avatar_key) {
        return c.json({ error: "Avatar not found" }, 404);
    }

    const object = await c.env.media.get(
        currentProfile.avatar_key
    );

    if (!object) {
        return c.json({ error: "Avatar not found" }, 404);
    }

    const headers = new Headers();

    object.writeHttpMetadata(headers);

    headers.set("Cache-Control", "private, no-store");
    headers.set("X-Content-Type-Options", "nosniff");

    return new Response(object.body, { headers });
});

profile.delete("/me/avatar", requireAuth, async (c) => {
    const user = c.get("user");

    const currentProfile = await getProfileByUserId(
        c.env.database,
        user.id
    );

    if (!currentProfile) {
        return c.json({ error: "Profile not found" }, 404);
    }

    if (!currentProfile.avatar_key) {
        return c.json({
            message: "No profile picture to remove",
        });
    }

    const removed = await removeAvatarKey(
        c.env.database,
        user.id,
        currentProfile.avatar_key
    );

    if (!removed) {
        return c.json({
            error: "Profile picture has changed. Please try again.",
        }, 409);
    }

    try {
        await c.env.media.delete(currentProfile.avatar_key);
    } catch (error) {
        console.error("Unable to delete avatar from R2", error);
    }

    return c.json({
        message: "Profile picture removed successfully",
    });
});

export default profile;