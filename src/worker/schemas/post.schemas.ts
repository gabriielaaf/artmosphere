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
}).strict();

// Update publication

export const updatePostSchema = z.object({
    content: contentSchema.optional(),
    item: libraryItemSchema.nullable().optional(),
    remove_image: z.literal(true).optional(),
}).strict();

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

// Feed cursor

const feedCursorSchema = z.string()
    .max(33)
    .regex(/^(0|[1-9]\d{0,15}):[1-9]\d{0,15}$/)
    .transform(value => {
        const [createdAt, id] = value.split(":").map(Number);

        return {
            created_at: createdAt,
            id,
        };
    })
    .pipe(
        z.object({
            created_at: z.number()
                .int()
                .nonnegative()
                .max(Number.MAX_SAFE_INTEGER),

            id: z.number()
                .int()
                .positive()
                .max(Number.MAX_SAFE_INTEGER),
        })
    );

// Feed pagination

export const postFeedSchema = z.object({
    limit: z.coerce.number()
        .int()
        .min(1)
        .max(50)
        .default(10),

    cursor: feedCursorSchema.optional(),
}).strict();

export type PostFeedQuery = z.infer<typeof postFeedSchema>;

// Personalized feed cursor

const forYouCursorSchema = z.string()
    .max(56)
    .regex(/^[1-9]\d{0,4}:(0|[1-9]\d{0,15}):[1-9]\d{0,15}:[1-9]\d{0,15}$/)
    .transform(value => {
        const [score, createdAt, id, asOf] = value.split(":").map(Number);

        return {
            score,
            created_at: createdAt,
            id,
            as_of: asOf,
        };
    })
    .pipe(
        z.object({
            score: z.number()
                .int()
                .min(1)
                .max(10000),

            created_at: z.number()
                .int()
                .nonnegative()
                .max(Number.MAX_SAFE_INTEGER),

            id: z.number()
                .int()
                .positive()
                .max(Number.MAX_SAFE_INTEGER),

            as_of: z.number()
                .int()
                .positive()
                .max(Number.MAX_SAFE_INTEGER),
        })
    );

// Personalized feed pagination

export const forYouFeedSchema = postFeedSchema.extend({
    cursor: forYouCursorSchema.optional(),
});

export type ForYouFeedQuery = z.infer<typeof forYouFeedSchema>;