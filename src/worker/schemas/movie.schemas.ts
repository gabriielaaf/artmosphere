import { z } from "zod";

const positiveIntegerSchema = z.string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.number().int().positive().max(Number.MAX_SAFE_INTEGER));

const pageSchema = positiveIntegerSchema
    .pipe(z.number().max(500))
    .default(1);

export const movieIdSchema = positiveIntegerSchema;

export const movieSearchSchema = z.object({
    query: z.string().trim().min(1).max(200),
    page: pageSchema,
}).strict();

export const moviePaginationSchema = z.object({
    page: pageSchema,
}).strict();

export const movieTrendingSchema = z.object({
    timeWindow: z.enum(["day", "week"]).default("week"),
}).strict();

export const movieDiscoverSchema = z.object({
    page: pageSchema,
    genreId: positiveIntegerSchema.optional(),
    year: positiveIntegerSchema.pipe(z.number().max(9999)).optional(),
    sortBy: z.enum([
        "popularity.desc",
        "vote_average.desc",
        "primary_release_date.desc",
    ]).default("popularity.desc"),
}).strict();