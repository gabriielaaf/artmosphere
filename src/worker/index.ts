import { Hono } from "hono";
import { csrfProtection } from "./middleware/csrf.middleware";
import { cleanupExpiredSessions } from "./jobs/session-cleanup.job";

import profile from "./routes/profile.routes";
import auth from "./routes/auth.routes";
import users from "./routes/user.routes";

import { getTMDBMovieDetails, getTMDBMovieCredits } from "./clients/tmdb.client";
import { mapTMDBMovie, mapTMDBMovieCredits } from "./mappers/tmdb.mapper";
import { saveMovie } from "./repositories/movie.repository";
import { saveContributor } from "./repositories/contributor.repository";
import { saveContributions } from "./repositories/contribution.repository";
import type { ContributionInput } from "./types/cultural.types";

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

app.post("/api/health/movie/:id/contributions/save", async (c) => {
    const id = Number(c.req.param("id"));
    const mode = c.req.query("mode") ?? "save";

    if (![157336, 272].includes(id)) {
        return c.json({ error: "Invalid test movie" }, 400);
    }

    if (!["save", "empty", "invalid-contributor", "invalid-movie", "invalid-role", "rollback"].includes(mode)) {
        return c.json({ error: "Invalid test mode" }, 400);
    }

    try {
        const [movieResponse, creditsResponse] = await Promise.all([
            getTMDBMovieDetails(c.env, id),
            getTMDBMovieCredits(c.env, id),
        ]);

        const movie = mapTMDBMovie(movieResponse);

        const selectedIds = ["525", "527", "10297"];

        const movieContributions = mapTMDBMovieCredits(creditsResponse)
            .filter((item) =>
                selectedIds.includes(
                    item.contributor.external_reference.external_id
                )
            );

        const movieId = await saveMovie(c.env.database, movie);

        const contributions: ContributionInput[] = [];

        for (const contribution of movieContributions) {
            const contributorId = await saveContributor(
                c.env.database,
                contribution.contributor
            );

            contributions.push({
                contributor_id: contributorId,
                role: contribution.role,
            });
        }

        if (contributions.length === 0) {
            throw new Error("Missing test contributors");
        }

        const validContributorId = contributions[0].contributor_id;

        switch (mode) {
            case "empty":
                await saveContributions(c.env.database, movieId, []);
                break;

            case "invalid-contributor":
                await saveContributions(c.env.database, movieId, [
                    { contributor_id: -1, role: "actor" },
                ]);
                break;

            case "invalid-movie":
                await saveContributions(c.env.database, -1, [
                    { contributor_id: validContributorId, role: "actor" },
                ]);
                break;

            case "invalid-role":
                await saveContributions(c.env.database, movieId, [
                    { contributor_id: validContributorId, role: "" },
                ]);
                break;

            case "rollback":
                await saveContributions(c.env.database, movieId, [
                    { contributor_id: validContributorId, role: "test-rollback" },
                    { contributor_id: -1, role: "actor" },
                ]);
                break;

            default:
                await saveContributions(
                    c.env.database,
                    movieId,
                    contributions
                );
        }

        return c.json({
            message: "Contributions saved successfully",
            movie_id: movieId,
            mode,
            contributions: mode === "empty" ? [] : contributions,
        });
    } catch (error) {
        console.error(error);

        return c.json({ error: "Contribution persistence failed" }, 500);
    }
});

app.route("/api/auth", auth);
app.route("/api/profile", profile);
app.route("/api/users", users);

export default {
    fetch: app.fetch,

    async scheduled(controller, env) {
        if (controller.cron === "0 * * * *") {
            await cleanupExpiredSessions(env);
        }
    },
} satisfies ExportedHandler<Env>;