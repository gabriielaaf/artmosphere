import { Hono } from "hono";

import { requireAuth } from "../middleware/auth.middleware";
import { TMDBRequestError } from "../clients/tmdb.client";
import { searchTMDBMovies, getTMDBMovieGenres, getTMDBMovieDetails, getTMDBMovieCredits, getTMDBTrendingMovies, getTMDBPopularMovies, getTMDBTopRatedMovies, discoverTMDBMovies } from "../clients/tmdb-movie.client";
import { mapTMDBMovie, mapTMDBMovieSummary, mapTMDBMovieCredits } from "../mappers/tmdb-movie.mapper";
import { movieIdSchema, movieSearchSchema, moviePaginationSchema, movieTrendingSchema, movieDiscoverSchema } from "../schemas/movie.schemas";
import type { MovieDetails, MovieSearchResult, MovieContribution } from "../types/movie.types";
import type { TMDBMovieListResponse } from "../types/tmdb-movie.types";
import type { MovieListResponse, MovieDetails as MovieDetailsResponse, MovieContribution as MovieContributionResponse, MovieCreditsResponse } from "../../shared/types/cultural.types";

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

// Remove provider-specific metadata from movie responses.
function toMovieResponse<T extends MovieDetails | MovieSearchResult>(movie: T) {
    const { external_reference, ...data } = movie;

    return {
        ...data,
        id: Number(external_reference.external_id),
    };
}

// Remove provider-specific metadata from contributor responses.
function toContributionResponse(contribution: MovieContribution): MovieContributionResponse {
    const { external_reference, ...contributor } = contribution.contributor;

    return {
        ...contribution,
        contributor: {
            ...contributor,
            id: Number(external_reference.external_id),
        },
    };
}

// Build a normalized paginated movie response.
async function buildMovieList(
    env: Env,
    request: Promise<TMDBMovieListResponse>,
    maxPages: number = 500
): Promise<MovieListResponse> {

    const [list, genres] = await Promise.all([
        request,
        getTMDBMovieGenres(env),
    ]);

    return {
        page: list.page,
        total_pages: Math.min(list.total_pages, maxPages),
        total_results: list.total_results,
        results: list.results.map((movie) =>
            toMovieResponse(
                mapTMDBMovieSummary(movie, genres.genres)
            )
        ),
    };
}

// Search movies.
movies.get("/search", async (c) => {
    const result = movieSearchSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid search parameters" }, 400);
    }

    const { query, page } = result.data;

    const response = await buildMovieList(
        c.env,
        searchTMDBMovies(c.env, query, page)
    );

    return c.json(response);
});

// Get trending movies.
movies.get("/trending", async (c) => {
    const result = movieTrendingSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid trending parameters" }, 400);
    }

    const response = await buildMovieList(
        c.env,
        getTMDBTrendingMovies(c.env, result.data.timeWindow),
        1
    );

    return c.json(response);
});

// Get popular movies.
movies.get("/popular", async (c) => {
    const result = moviePaginationSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid page" }, 400);
    }

    const response = await buildMovieList(
        c.env,
        getTMDBPopularMovies(c.env, result.data.page)
    );

    return c.json(response);
});

// Get top-rated movies.
movies.get("/top-rated", async (c) => {
    const result = moviePaginationSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid page" }, 400);
    }

    const response = await buildMovieList(
        c.env,
        getTMDBTopRatedMovies(c.env, result.data.page)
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
        discoverTMDBMovies(
            c.env,
            { genreId, year, sortBy },
            page
        )
    );

    return c.json(response);
});

// Get available movie genres.
movies.get("/genres", async (c) => {
    const response = await getTMDBMovieGenres(c.env);

    return c.json({
        genres: response.genres,
    });
});

// Get movie details.
movies.get("/:id", async (c) => {
    const result = movieIdSchema.safeParse(c.req.param("id"));

    if (!result.success) {
        return c.json({ error: "Invalid movie ID" }, 400);
    }

    const response = await getTMDBMovieDetails(
        c.env,
        result.data
    );

    return c.json(
        toMovieResponse(mapTMDBMovie(response)) satisfies MovieDetailsResponse
    );
});

// Get movie credits.
movies.get("/:id/credits", async (c) => {
    const result = movieIdSchema.safeParse(c.req.param("id"));

    if (!result.success) {
        return c.json({ error: "Invalid movie ID" }, 400);
    }

    const response = await getTMDBMovieCredits(
        c.env,
        result.data
    );

    return c.json({
        id: result.data,
        contributions: mapTMDBMovieCredits(response)
            .map(toContributionResponse),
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
            return c.json({ error: "Movie service temporarily unavailable" }, 503);
        }

        return c.json({ error: "Failed to retrieve movie data" }, 502);
    }

    return c.json({ error: "Internal server error" }, 500);
});

export default movies;