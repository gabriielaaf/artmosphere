import { Hono } from "hono";

import { requireAuth } from "../middleware/auth.middleware";
import { getProfileByUsername, getProfileByUserId } from "../repositories/profile.repository";
import { getFollowStatus, createFollow, removeFollow, getFollowRequests, acceptFollowRequest, declineFollowRequest, getConnections } from "../repositories/follow.repository";
import { canViewProfileContent } from "../utils/profile-access";

const follows = new Hono<{ Bindings: Env }>();

// Get received follow requests

follows.get("/follow-requests", requireAuth, async (c) => {
    const viewer = c.get("user");

    const profile = await getProfileByUserId(
        c.env.database,
        viewer.id
    );

    if (!profile) {
        return c.json({ error: "Profile not found" }, 404);
    }

    if (profile.is_public === 1) {
        return c.json({
            error: "Follow requests are only available for private profiles",
        }, 403);
    }

    const requests = await getFollowRequests(
        c.env.database,
        viewer.id
    );

    return c.json({ requests });
});

// Accept a follow request

follows.patch("/follow-requests/:username", requireAuth, async (c) => {
    const viewer = c.get("user");
    const username = c.req.param("username");

    const requester = await getProfileByUsername(
        c.env.database,
        username
    );

    if (!requester) {
        return c.json({ error: "User not found" }, 404);
    }

    const accepted = await acceptFollowRequest(
        c.env.database,
        requester.user_id,
        viewer.id
    );

    if (!accepted) {
        return c.json({
            error: "Follow request not found",
        }, 404);
    }

    return c.json({
        message: "Follow request accepted",
    });
});

// Decline a follow request

follows.delete("/follow-requests/:username", requireAuth, async (c) => {
    const viewer = c.get("user");
    const username = c.req.param("username");

    const requester = await getProfileByUsername(
        c.env.database,
        username
    );

    if (!requester) {
        return c.json({ error: "User not found" }, 404);
    }

    const declined = await declineFollowRequest(
        c.env.database,
        requester.user_id,
        viewer.id
    );

    if (!declined) {
        return c.json({
            error: "Follow request not found",
        }, 404);
    }

    return c.json({
        message: "Follow request declined",
    });
});

// Get relationship status

follows.get("/:username/follow", requireAuth, async (c) => {
    const viewer = c.get("user");
    const username = c.req.param("username");

    const target = await getProfileByUsername(
        c.env.database,
        username
    );

    if (!target) {
        return c.json({ error: "User not found" }, 404);
    }

    if (viewer.id === target.user_id) {
        return c.json({
            error: "You cannot follow yourself",
        }, 400);
    }

    const status = await getFollowStatus(
        c.env.database,
        viewer.id,
        target.user_id
    );

    return c.json({ status });
});

// Follow a user or send a follow request

follows.post("/:username/follow", requireAuth, async (c) => {
    const viewer = c.get("user");
    const username = c.req.param("username");

    const target = await getProfileByUsername(
        c.env.database,
        username
    );

    if (!target) {
        return c.json({ error: "User not found" }, 404);
    }

    if (viewer.id === target.user_id) {
        return c.json({
            error: "You cannot follow yourself",
        }, 400);
    }

    const status = await createFollow(
        c.env.database,
        viewer.id,
        target.user_id
    );

    if (status === "none") {
        return c.json({
            error: "Unable to establish relationship. Please try again.",
        }, 409);
    }

    return c.json({ status });
});

// Unfollow a user or cancel a follow request

follows.delete("/:username/follow", requireAuth, async (c) => {
    const viewer = c.get("user");
    const username = c.req.param("username");

    const target = await getProfileByUsername(
        c.env.database,
        username
    );

    if (!target) {
        return c.json({ error: "User not found" }, 404);
    }

    if (viewer.id === target.user_id) {
        return c.json({
            error: "You cannot follow yourself",
        }, 400);
    }

    await removeFollow(
        c.env.database,
        viewer.id,
        target.user_id
    );

    return c.json({
        status: "none",
    });
});

// Get followers and following

for (const type of ["followers", "following"] as const) {
    follows.get(`/:username/${type}`, requireAuth, async (c) => {
        const viewer = c.get("user");
        const username = c.req.param("username");

        const profile = await getProfileByUsername(
            c.env.database,
            username
        );

        if (!profile) {
            return c.json({ error: "User not found" }, 404);
        }

        const allowed = await canViewProfileContent(
            c.env.database,
            profile,
            viewer.id
        );

        if (!allowed) {
            return c.json({
                error: "This profile is private",
            }, 403);
        }

        const connections = await getConnections(
            c.env.database,
            profile.user_id,
            type
        );

        return c.json({ connections });
    });
}

export default follows;