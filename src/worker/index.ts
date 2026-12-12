import { Hono } from "hono";
import { csrfProtection } from "./middleware/csrf.middleware";
import { cleanupExpiredSessions } from "./jobs/session-cleanup.job";

import profile from "./routes/profile.routes";
import auth from "./routes/auth.routes";
import users from "./routes/user.routes";
import movies from "./routes/movie.routes";
import series from "./routes/series.routes";
import music from "./routes/music.routes";
import books from "./routes/book.routes";
import library from "./routes/library.routes";
import preferences from "./routes/preferences.routes";
import posts from "./routes/post.routes";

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
app.route("/api/library", library);
app.route("/api/preferences", preferences);
app.route("/api/posts", posts);

export default {
    fetch: app.fetch,

    async scheduled(controller, env) {
        if (controller.cron === "0 * * * *") {
            await cleanupExpiredSessions(env);
        }
    },
} satisfies ExportedHandler<Env>;