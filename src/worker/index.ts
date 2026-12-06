import { Hono } from "hono";
import { csrfProtection } from "./middleware/csrf.middleware";
import { cleanupExpiredSessions } from "./jobs/session-cleanup.job";
import { refreshOpenLibrarySearch } from "./clients/openlibrary.client";
import type { CulturalRefreshJob } from "./clients/openlibrary.client";

export { OpenLibraryLimiter } from "./durable-objects/openlibrary-limiter";

import profile from "./routes/profile.routes";
import auth from "./routes/auth.routes";
import users from "./routes/user.routes";
import movies from "./routes/movie.routes";
import series from "./routes/series.routes";
import music from "./routes/music.routes";
import books from "./routes/book.routes";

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
app.route("/api/profile", profile);
app.route("/api/users", users);
app.route("/api/movies", movies);
app.route("/api/series", series);
app.route("/api/music", music);
app.route("/api/books", books);

export default {
    fetch: app.fetch,

    async scheduled(controller, env) {
        if (controller.cron === "0 * * * *") {
            await cleanupExpiredSessions(env);
        }
    },

    async queue(batch, env) {
        for (const message of batch.messages) {
            try {
                await refreshOpenLibrarySearch(
                    env,
                    message.body
                );

                console.info("Cultural refresh processed");

                message.ack();
            } catch (error) {
                console.error("Cultural refresh failed", error);

                message.retry({
                    delaySeconds: 10,
                });
            }
        }
    },
} satisfies ExportedHandler<Env, CulturalRefreshJob>;