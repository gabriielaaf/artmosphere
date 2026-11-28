import { createMiddleware } from "hono/factory";

export const csrfProtection = createMiddleware<{ Bindings: Env }>(
    async (c, next) => {
        const method = c.req.method;

        if (["GET", "HEAD", "OPTIONS"].includes(method)) {
            await next();
            return;
        }

        const origin = c.req.header("Origin");
        const expectedOrigin = new URL(c.req.url).origin;

        if (origin !== expectedOrigin) {
            return c.json({ error: "Forbidden origin" }, 403);
        }

        await next();
    }
);