import { Hono } from "hono";

import { requireAuth } from "../middleware/auth.middleware";
import { TMDBRequestError, searchTMDB, getTMDBGenres, getTMDBDetails, getTMDBCredits, getTMDBTrending, getTMDBPopular, getTMDBTopRated, discoverTMDB } from "../clients/tmdb.client";
import { toTMDBResponse, toTMDBContributionResponse, mapTMDBList } from "../mappers/tmdb.mapper";
import { mapTMDBMovie, mapTMDBMovieSummary, mapTMDBMovieCredits } from "../mappers/tmdb-movie.mapper";
import { tmdbIdSchema, tmdbSearchSchema, tmdbPaginationSchema, tmdbTrendingSchema, movieDiscoverSchema } from "../schemas/tmdb.schemas";
import { getMovieGenreArtwork } from "../services/movie-genres.service";
import type { TMDBMovieListResponse } from "../types/tmdb-movie.types";
import type { MovieListResponse, MovieDetails as MovieDetailsResponse, MovieCreditsResponse } from "../../shared/types/cultural.types";

const movies = new Hono<{
    Bindings: Env;
    Variables: {
        user: {
            id: number;
            username: string;
            email: string;
        };
    };
}>();

movies.use("*", requireAuth);

// Build a normalized paginated movie response.

async function buildMovieList(
    env: Env,
    request: Promise<TMDBMovieListResponse>,
    maxPages = 500
): Promise<MovieListResponse> {
    const [list, genres] = await Promise.all([
        request,
        getTMDBGenres(env, "movie"),
    ]);

    return mapTMDBList(
        list,
        genres.genres,
        mapTMDBMovieSummary,
        maxPages
    );
}

// Search movies.

movies.get("/search", async (c) => {
    const result = tmdbSearchSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid search parameters" }, 400);
    }

    const { query, page } = result.data;

    const response = await buildMovieList(
        c.env,
        searchTMDB(c.env, "movie", query, page)
    );

    return c.json(response);
});

// Get trending movies.

movies.get("/trending", async (c) => {
    const result = tmdbTrendingSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid trending parameters" }, 400);
    }

    const response = await buildMovieList(
        c.env,
        getTMDBTrending(c.env, "movie", result.data.timeWindow),
        1
    );

    return c.json(response);
});

// Get popular movies.

movies.get("/popular", async (c) => {
    const result = tmdbPaginationSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid page" }, 400);
    }

    const response = await buildMovieList(
        c.env,
        getTMDBPopular(c.env, "movie", result.data.page)
    );

    return c.json(response);
});

// Get top-rated movies.

movies.get("/top-rated", async (c) => {
    const result = tmdbPaginationSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid page" }, 400);
    }

    const response = await buildMovieList(
        c.env,
        getTMDBTopRated(c.env, "movie", result.data.page)
    );

    return c.json(response);
});

// Discover movies using filters.

movies.get("/discover", async (c) => {
    const result = movieDiscoverSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid discovery parameters" }, 400);
    }

    const { page, genreId, year, sortBy } = result.data;

    const response = await buildMovieList(
        c.env,
        discoverTMDB(
            c.env,
            "movie",
            { genreId, year, sortBy },
            page
        )
    );

    return c.json(response);
});

// Get available movie genres.

movies.get("/genres", async (c) => {
    const response = await getTMDBGenres(c.env, "movie");

    return c.json({
        genres: response.genres,
    });
});

// Get movie genres with representative artwork.

movies.get("/genres/artwork", async (c) => {
    const genres = await getMovieGenreArtwork(c.env);

    return c.json({ genres });
});

// Get movie details.

movies.get("/:id", async (c) => {
    const result = tmdbIdSchema.safeParse(c.req.param("id"));

    if (!result.success) {
        return c.json({ error: "Invalid movie ID" }, 400);
    }

    const response = await getTMDBDetails(
        c.env,
        "movie",
        result.data
    );

    return c.json(
        toTMDBResponse(
            mapTMDBMovie(response)
        ) satisfies MovieDetailsResponse
    );
});

// Get movie credits.

movies.get("/:id/credits", async (c) => {
    const result = tmdbIdSchema.safeParse(c.req.param("id"));

    if (!result.success) {
        return c.json({ error: "Invalid movie ID" }, 400);
    }

    const response = await getTMDBCredits(
        c.env,
        "movie",
        result.data
    );

    return c.json({
        id: result.data,
        contributions: mapTMDBMovieCredits(response)
            .map(toTMDBContributionResponse),
    } satisfies MovieCreditsResponse);
});

// Handle movie API errors.

movies.onError((error, c) => {
    console.error(error);

    if (error instanceof TMDBRequestError) {

        if (error.status === 404) {
            return c.json({ error: "Resource not found" }, 404);
        }

        if (error.status === 429) {
            return c.json({
                error: "Movie service temporarily unavailable",
            }, 503);
        }

        return c.json({
            error: "Failed to retrieve movie data",
        }, 502);
    }

    return c.json({ error: "Internal server error" }, 500);
});

export default movies;