import { z } from "zod";

export const tmdbIdSchema = z.string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.number().int().positive().max(Number.MAX_SAFE_INTEGER));

const pageSchema = tmdbIdSchema
    .pipe(z.number().max(500))
    .default(1);

export const tmdbSearchSchema = z.object({
    query: z.string().trim().min(1).max(200),
    page: pageSchema,
}).strict();

export const tmdbPaginationSchema = z.object({
    page: pageSchema,
}).strict();

export const tmdbTrendingSchema = z.object({
    timeWindow: z.enum(["day", "week"]).default("week"),
}).strict();

const discoverFields = {
    page: pageSchema,
    genreId: tmdbIdSchema.optional(),
    year: tmdbIdSchema.pipe(z.number().max(9999)).optional(),
};

export const movieDiscoverSchema = z.object({
    ...discoverFields,
    sortBy: z.enum([
        "popularity.desc",
        "vote_average.desc",
        "primary_release_date.desc",
    ]).default("popularity.desc"),
}).strict();

export const seriesDiscoverSchema = z.object({
    ...discoverFields,
    sortBy: z.enum([
        "popularity.desc",
        "vote_average.desc",
        "first_air_date.desc",
    ]).default("popularity.desc"),
}).strict();