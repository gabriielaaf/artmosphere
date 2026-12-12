import { z } from "zod";
import { libraryItemSchema } from "./library.schemas";
import { POST_MAX_CONTENT_LENGTH } from "../../shared/types/post.types";

// Publication content

const contentSchema = z.string()
    .trim()
    .max(POST_MAX_CONTENT_LENGTH);

// Publication ID

export const postIdSchema = z.string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(
        z.number()
            .int()
            .positive()
            .max(Number.MAX_SAFE_INTEGER)
    );

// Create publication

export const createPostSchema = z.object({
    content: contentSchema.default(""),
    item: libraryItemSchema.nullable().default(null),
}).strict().refine(
    ({ content, item }) =>
        content.length > 0 || item !== null,
    {
        message: "A post must contain text or a cultural item",
    }
);

// Update publication

export const updatePostSchema = z.object({
    content: contentSchema.optional(),
    item: libraryItemSchema.nullable().optional(),
}).strict().refine(
    ({ content, item }) =>
        content !== undefined || item !== undefined,
    {
        message: "At least one field must be provided",
    }
);

// Publication pagination

export const postListSchema = z.object({
    page: z.coerce.number()
        .int()
        .min(1)
        .max(100000)
        .default(1),

    limit: z.coerce.number()
        .int()
        .min(1)
        .max(50)
        .default(20),
}).strict();

// Validated publication data

export type CreatePostData = z.infer<typeof createPostSchema>;

export type UpdatePostData = z.infer<typeof updatePostSchema>;