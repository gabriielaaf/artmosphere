import { z } from "zod";
import { POST_MAX_COMMENT_LENGTH } from "../../shared/types/post.types";

const commentContentSchema = z.string()
    .trim()
    .min(1, "Comment cannot be empty")
    .max(
        POST_MAX_COMMENT_LENGTH,
        "Comment cannot exceed 1000 characters"
    );

// Create comment

export const createCommentSchema = z.object({
    content: commentContentSchema,
}).strict();

// Update comment

export const updateCommentSchema = z.object({
    content: commentContentSchema,
}).strict();

// Validated comment data

export type CreateCommentData = z.infer<typeof createCommentSchema>;
export type UpdateCommentData = z.infer<typeof updateCommentSchema>;