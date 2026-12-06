import { z } from "zod";
import { tmdbIdSchema } from "./tmdb.schemas";

export const libraryItemSchema = z.object({
    type: z.enum(["movie", "tv_show"]),
    id: tmdbIdSchema,
}).strict();

export const libraryFavoriteSchema = z.object({
    is_favorite: z.boolean(),
}).strict();

export const libraryStatusSchema = z.object({
    status: z.enum([
        "planned",
        "in_progress",
        "completed",
        "dropped",
    ]).nullable(),
}).strict();

export const libraryListSchema = z.object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    view: z.enum(["all", "favorites"]).default("all"),
}).strict();