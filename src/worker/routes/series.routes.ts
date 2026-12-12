import { Hono } from "hono";

import { requireAuth } from "../middleware/auth.middleware";
import { TMDBRequestError, searchTMDB, getTMDBGenres, getTMDBDetails, getTMDBCredits, getTMDBTrending, getTMDBPopular, getTMDBTopRated, discoverTMDB } from "../clients/tmdb.client";
import { toTMDBResponse, toTMDBContributionResponse, mapTMDBList } from "../mappers/tmdb.mapper";
import { mapTMDBSeries, mapTMDBSeriesSummary, mapTMDBSeriesCreators, mapTMDBSeriesCredits } from "../mappers/tmdb-series.mapper";
import { tmdbIdSchema, tmdbSearchSchema, tmdbPaginationSchema, tmdbTrendingSchema, seriesDiscoverSchema } from "../schemas/tmdb.schemas";
import { getSeriesGenreArtwork } from "../services/series-genres.service";
import type { SeriesListResponse, SeriesDetails as SeriesDetailsResponse, SeriesCreditsResponse } from "../../shared/types/cultural.types";
import type { TMDBSeriesListResponse } from "../types/tmdb-series.types";

const series = new Hono<{
    Bindings: Env;
    Variables: {
        user: {
            id: number;
            username: string;
            email: string;
        };
    };
}>();

series.use("*", requireAuth);

async function buildSeriesList(
    env: Env,
    request: Promise<TMDBSeriesListResponse>,
    maxPages = 500
): Promise<SeriesListResponse> {
    const [list, genres] = await Promise.all([
        request,
        getTMDBGenres(env, "tv"),
    ]);

    return mapTMDBList(
        list,
        genres.genres,
        mapTMDBSeriesSummary,
        maxPages
    );
}

// Search

series.get("/search", async (c) => {
    const result = tmdbSearchSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid search parameters" }, 400);
    }

    const { query, page } = result.data;

    return c.json(
        await buildSeriesList(
            c.env,
            searchTMDB(c.env, "tv", query, page)
        )
    );
});

// Trending

series.get("/trending", async (c) => {
    const result = tmdbTrendingSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid trending parameters" }, 400);
    }

    return c.json(
        await buildSeriesList(
            c.env,
            getTMDBTrending(c.env, "tv", result.data.timeWindow),
            1
        )
    );
});

// Popular

series.get("/popular", async (c) => {
    const result = tmdbPaginationSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid page" }, 400);
    }

    return c.json(
        await buildSeriesList(
            c.env,
            getTMDBPopular(c.env, "tv", result.data.page)
        )
    );
});

// Top rated

series.get("/top-rated", async (c) => {
    const result = tmdbPaginationSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid page" }, 400);
    }

    return c.json(
        await buildSeriesList(
            c.env,
            getTMDBTopRated(c.env, "tv", result.data.page)
        )
    );
});

// Discover

series.get("/discover", async (c) => {
    const result = seriesDiscoverSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid discovery parameters" }, 400);
    }

    const { page, genreId, year, sortBy } = result.data;

    return c.json(
        await buildSeriesList(
            c.env,
            discoverTMDB(
                c.env,
                "tv",
                { genreId, year, sortBy },
                page
            )
        )
    );
});

// Genres

series.get("/genres", async (c) => {
    const response = await getTMDBGenres(c.env, "tv");

    return c.json({
        genres: response.genres,
    });
});

// Genre artwork

series.get("/genres/artwork", async (c) => {
    const genres = await getSeriesGenreArtwork(c.env);

    return c.json({ genres });
});

// Details

series.get("/:id", async (c) => {
    const result = tmdbIdSchema.safeParse(c.req.param("id"));

    if (!result.success) {
        return c.json({ error: "Invalid series ID" }, 400);
    }

    const response = await getTMDBDetails(
        c.env,
        "tv",
        result.data
    );

    return c.json({
        ...toTMDBResponse(mapTMDBSeries(response)),
        creators: mapTMDBSeriesCreators(response)
            .map((contribution) => toTMDBResponse(contribution.contributor)),
    } satisfies SeriesDetailsResponse);
});

// Credits

series.get("/:id/credits", async (c) => {
    const result = tmdbIdSchema.safeParse(c.req.param("id"));

    if (!result.success) {
        return c.json({ error: "Invalid series ID" }, 400);
    }

    const response = await getTMDBCredits(
        c.env,
        "tv",
        result.data
    );

    return c.json({
        id: result.data,
        contributions: mapTMDBSeriesCredits(response)
            .map(toTMDBContributionResponse),
    } satisfies SeriesCreditsResponse);
});

// Error handling

series.onError((error, c) => {
    console.error(error);

    if (error instanceof TMDBRequestError) {
        if (error.status === 404) {
            return c.json({ error: "Resource not found" }, 404);
        }

        if (error.status === 429) {
            return c.json({
                error: "Series service temporarily unavailable",
            }, 503);
        }

        return c.json({
            error: "Failed to retrieve series data",
        }, 502);
    }

    return c.json({ error: "Internal server error" }, 500);
});

export default series;