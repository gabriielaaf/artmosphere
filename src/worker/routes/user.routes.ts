import { Hono } from "hono";
import { requireAuth } from "../middleware/auth.middleware";
import { searchUsers, getSuggestedUsers } from "../repositories/profile.repository";
import { searchUsersSchema } from "../schemas/user.schema";
import follows from "./follow.routes";

const users = new Hono<{ Bindings: Env }>();

// Search users

users.get("/search", requireAuth, async (c) => {
    const viewer = c.get("user");
    const query = c.req.query("q");

    const validation = searchUsersSchema.safeParse(query);

    if (!validation.success) {
        return c.json({
            error: "Search query must contain between 1 and 50 characters",
        }, 400);
    }

    const results = await searchUsers(
        c.env.database,
        validation.data,
        viewer.id
    );

    return c.json({
        users: results,
    });
});

// Personalized user suggestions

users.get("/suggestions", requireAuth, async (c) => {
    const viewer = c.get("user");

    const suggestions = await getSuggestedUsers(
        c.env.database,
        viewer.id
    );

    return c.json({ suggestions });
});

// Follow routes

users.route("/", follows);

export default users;