import { Hono } from "hono";

const app = new Hono<{ Bindings: Env }>();

app.get("/api/", (c) => c.json({ name: "Cloudflare" }));

app.get("/api/health/database", async (c) => {
    const result = await c.env.database
        .prepare("SELECT 1 AS connected")
        .first();

    return c.json(result);
});

export default app;