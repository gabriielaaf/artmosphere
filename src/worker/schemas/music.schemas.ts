import { z } from "zod";

const positiveIntegerSchema = z.string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(
        z.number()
            .int()
            .positive()
            .max(Number.MAX_SAFE_INTEGER)
    );

const pageSchema = positiveIntegerSchema
    .pipe(z.number().max(500))
    .default(1);

const searchQuerySchema = z.string()
    .trim()
    .min(1)
    .max(200);

export const musicIdSchema = z.string()
    .uuid()
    .transform((value) => value.toLowerCase());

export const musicPaginationSchema = z.object({
    page: pageSchema,
}).strict();

export const musicSearchSchema = z.object({
    query: searchQuerySchema,
    page: pageSchema,
}).strict();

export const trackSearchSchema = musicSearchSchema.extend({
    artist: searchQuerySchema.optional(),
});