import { Hono } from "hono";
import { requireAuth } from "../middleware/auth.middleware";
import { getProfileByUserId } from "../repositories/profile.repository";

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

export default profile;