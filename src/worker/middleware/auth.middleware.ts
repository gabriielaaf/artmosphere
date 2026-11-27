import { createMiddleware } from "hono/factory";
import { getCookie } from "hono/cookie";
import { findSessionUser } from "../repositories/session.repository";
import { SESSION_COOKIE } from "../utils/session";

export const requireAuth = createMiddleware<{
    Bindings: Env;
    Variables: {
        user: {
            id: number;
            username: string;
            email: string;
        };
    };
}>(async (c, next) => {
    c.header("Cache-Control", "no-store");

    const token = getCookie(c, SESSION_COOKIE);

    if (!token || !/^[a-f0-9]{64}$/.test(token)) {
        return c.json({ error: "Unauthorized" }, 401);
    }

    const user = await findSessionUser(c.env.database, token);

    if (!user) {
        return c.json({ error: "Unauthorized" }, 401);
    }

    c.set("user", user);

    await next();
});