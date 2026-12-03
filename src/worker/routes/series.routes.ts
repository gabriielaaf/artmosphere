import { Hono } from "hono";

import { requireAuth } from "../middleware/auth.middleware";
import { TMDBRequestError } from "../clients/tmdb.client";
import { searchTMDBSeries, getTMDBSeriesGenres, getTMDBSeriesDetails, getTMDBSeriesCredits, getTMDBTrendingSeries, getTMDBPopularSeries, getTMDBTopRatedSeries, discoverTMDBSeries } from "../clients/tmdb-series.client";
import { mapTMDBSeries, mapTMDBSeriesSummary, mapTMDBSeriesCreators, mapTMDBSeriesCredits } from "../mappers/tmdb-series.mapper";
import { seriesIdSchema, seriesSearchSchema, seriesPaginationSchema, seriesTrendingSchema, seriesDiscoverSchema } from "../schemas/series.schemas";
import type { SeriesListResponse, SeriesDetails as SeriesDetailsResponse, SeriesContribution as SeriesContributionResponse, SeriesCreditsResponse } from "../../shared/types/cultural.types";
import type { SeriesDetails, SeriesSearchResult, SeriesContribution } from "../types/series.types";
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

function toSeriesResponse<T extends SeriesDetails | SeriesSearchResult>(
    series: T
) {
    const { external_reference, ...data } = series;

    return {
        ...data,
        id: Number(external_reference.external_id),
    };
}

function toContributionResponse(contribution: SeriesContribution): SeriesContributionResponse {
    const { external_reference, ...contributor } = contribution.contributor;

    return {
        ...contribution,
        contributor: {
            ...contributor,
            id: Number(external_reference.external_id),
        },
    };
}

async function buildSeriesList(
    env: Env,
    request: Promise<TMDBSeriesListResponse>,
    maxPages: number = 500
): Promise<SeriesListResponse> {
    
    const [list, genres] = await Promise.all([
        request,
        getTMDBSeriesGenres(env),
    ]);

    return {
        page: list.page,
        total_pages: Math.min(list.total_pages, maxPages),
        total_results: list.total_results,
        results: list.results.map((series) =>
            toSeriesResponse(
                mapTMDBSeriesSummary(series, genres.genres)
            )
        ),
    };
}


// Search

series.get("/search", async (c) => {
    const result = seriesSearchSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid search parameters" }, 400);
    }

    const { query, page } = result.data;

    return c.json(
        await buildSeriesList(
            c.env,
            searchTMDBSeries(c.env, query, page)
        )
    );
});


// Trending

series.get("/trending", async (c) => {
    const result = seriesTrendingSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid trending parameters" }, 400);
    }

    return c.json(
        await buildSeriesList(
            c.env,
            getTMDBTrendingSeries(c.env, result.data.timeWindow),
            1
        )
    );
});


// Popular

series.get("/popular", async (c) => {
    const result = seriesPaginationSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid page" }, 400);
    }

    return c.json(
        await buildSeriesList(
            c.env,
            getTMDBPopularSeries(c.env, result.data.page)
        )
    );
});


// Top rated

series.get("/top-rated", async (c) => {
    const result = seriesPaginationSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid page" }, 400);
    }

    return c.json(
        await buildSeriesList(
            c.env,
            getTMDBTopRatedSeries(c.env, result.data.page)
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
            discoverTMDBSeries(
                c.env,
                { genreId, year, sortBy },
                page
            )
        )
    );
});


// Genres

series.get("/genres", async (c) => {
    const response = await getTMDBSeriesGenres(c.env);

    return c.json({
        genres: response.genres,
    });
});


// Details

series.get("/:id", async (c) => {
    const result = seriesIdSchema.safeParse(c.req.param("id"));

    if (!result.success) {
        return c.json({ error: "Invalid series ID" }, 400);
    }

    const response = await getTMDBSeriesDetails(
        c.env,
        result.data
    );

    return c.json(
        toSeriesResponse(mapTMDBSeries(response)) satisfies SeriesDetailsResponse
    );
});


// Credits

series.get("/:id/credits", async (c) => {
    const result = seriesIdSchema.safeParse(c.req.param("id"));

    if (!result.success) {
        return c.json({ error: "Invalid series ID" }, 400);
    }

    const [details, credits] = await Promise.all([
        getTMDBSeriesDetails(c.env, result.data),
        getTMDBSeriesCredits(c.env, result.data),
    ]);

    const contributions = [
        ...mapTMDBSeriesCreators(details),
        ...mapTMDBSeriesCredits(credits),
    ];

    return c.json({
        id: result.data,
        contributions: contributions.map(toContributionResponse),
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