import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { requireAuth } from "../middleware/auth.middleware";
import { validateImage, MAX_IMAGE_SIZE, getStoredImage } from "../utils/image";
import { getProfileByUserId, updateProfileImageKey, removeProfileImageKey, PROFILE_IMAGE_COLUMNS } from "../repositories/profile.repository";

const profileImages = new Hono<{ Bindings: Env }>();

const imageKinds = ["avatar", "cover"] as const;

for (const kind of imageKinds) {
    const path = `/${kind}`;
    const column = PROFILE_IMAGE_COLUMNS[kind];

    const label = kind === "avatar"
        ? "Profile picture"
        : "Cover image";

    // Upload or replace image

    profileImages.put(
        path,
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

            const previousKey = currentProfile[column];

            const imageKey =
                `${kind}s/${user.id}/${crypto.randomUUID()}.${format.extension}`;

            // Store image in R2

            const object = await c.env.media.put(
                imageKey,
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

            // Update image reference in D1

            const updated = await updateProfileImageKey(
                c.env.database,
                user.id,
                kind,
                imageKey,
                previousKey
            );

            if (!updated) {
                await c.env.media.delete(imageKey);

                return c.json({
                    error: "Profile image has changed. Please try again.",
                }, 409);
            }

            // Remove previous image

            if (previousKey) {
                try {
                    await c.env.media.delete(previousKey);
                } catch (error) {
                    console.error(
                        "Unable to delete previous image",
                        error
                    );
                }
            }

            return c.json({
                message: `${label} updated successfully`,
                [column]: imageKey,
            });
        }
    );

    // Retrieve image

    profileImages.get(path, requireAuth, async (c) => {
        const user = c.get("user");

        const currentProfile = await getProfileByUserId(
            c.env.database,
            user.id
        );

        const imageKey = currentProfile?.[column];

        if (!imageKey) {
            return c.json({ error: `${label} not found` }, 404);
        }

        const image = await getStoredImage(
            c.env.media,
            imageKey
        );

        if (!image) {
            return c.json({ error: `${label} not found` }, 404);
        }

        return image;
    });

    // Remove image

    profileImages.delete(path, requireAuth, async (c) => {
        const user = c.get("user");

        const currentProfile = await getProfileByUserId(
            c.env.database,
            user.id
        );

        if (!currentProfile) {
            return c.json({ error: "Profile not found" }, 404);
        }

        const imageKey = currentProfile[column];

        if (!imageKey) {
            return c.json({
                message: `No ${label.toLowerCase()} to remove`,
            });
        }

        // Remove image reference from D1

        const removed = await removeProfileImageKey(
            c.env.database,
            user.id,
            kind,
            imageKey
        );

        if (!removed) {
            return c.json({
                error: "Profile image has changed. Please try again.",
            }, 409);
        }

        // Remove image from R2

        try {
            await c.env.media.delete(imageKey);
        } catch (error) {
            console.error(
                "Unable to delete image from R2",
                error
            );
        }

        return c.json({
            message: `${label} removed successfully`,
        });
    });
}

export default profileImages;