import { Hono } from "hono";
import auth from "./routes/auth.routes";
import { csrfProtection } from "./middleware/csrf.middleware";

const app = new Hono<{ Bindings: Env }>();

app.use("/api/*", csrfProtection);

app.get("/api/", (c) => {
    return c.json({ name: "Artmosphere" });
});

app.get("/api/health/database", async (c) => {
    const result = await c.env.database
        .prepare("SELECT 1 AS connected")
        .first();

    return c.json(result);
});

app.route("/api/auth", auth);

export default app;