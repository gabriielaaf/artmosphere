import { z } from "zod";
import { BOOK_MAX_PAGES } from "../clients/openlibrary.client";

const pageSchema = z.string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.number().int().positive().max(BOOK_MAX_PAGES))
    .default(1);

export const bookIdSchema = z.string()
    .regex(/^OL[1-9]\d*W$/);

export const authorIdSchema = z.string()
    .regex(/^OL[1-9]\d*A$/);

export const bookPaginationSchema = z.object({
    page: pageSchema,
}).strict();

export const bookSearchSchema = z.object({
    query: z.string().trim().min(1).max(200).optional(),
    author: z.string().trim().min(1).max(100).optional(),
    subject: z.string().trim().min(1).max(100).optional(),
    language: z.string().regex(/^[a-z]{3}$/).optional(),
    year: z.string().regex(/^[1-9]\d{3}$/).optional(),
    page: pageSchema,
}).strict().refine(
    ({ query, author, subject, language, year }) =>
        Boolean(query || author || subject || language || year),
    {
        message: "At least one search parameter is required",
    }
);

export const bookDiscoverSchema = z.object({
    subject: z.string()
        .trim()
        .min(1)
        .max(100)
        .regex(/^[a-z0-9_-]+$/),
    page: pageSchema,
}).strict();

export const authorSearchSchema = z.object({
    query: z.string().trim().min(1).max(200),
    page: pageSchema,
}).strict();