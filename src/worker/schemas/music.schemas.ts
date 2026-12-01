import { z } from "zod";

export const musicIdSchema = z.string()
    .regex(/^[a-zA-Z0-9]{22}$/);

export const musicCategorySchema = z.enum([
    "artists",
    "albums",
    "tracks",
]);

const pageSchema = z.string()
    .regex(/^[1-9]\d*$/)
    .optional()
    .transform(value => Number(value ?? "1"))
    .pipe(z.number().int().min(1).max(101));

export const musicPaginationSchema = z.object({
    page: pageSchema,
}).strict();

export const musicSearchSchema = z.object({
    query: z.string().trim().min(1).max(200),
    page: pageSchema,
}).strict();