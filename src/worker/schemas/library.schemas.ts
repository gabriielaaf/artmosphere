import { z } from "zod";
import { tmdbIdSchema } from "./tmdb.schemas";
import { musicIdSchema } from "./music.schemas";
import { authorIdSchema } from "./book.schemas";

export const libraryItemSchema = z.union([
    z.object({
        type: z.enum(["movie", "tv_show", "book"]),
        id: tmdbIdSchema,
    }).strict().refine(
        ({ type, id }) => type !== "book" || id <= 2147483647,
        {
            message: "Invalid cultural item ID",
        }
    ),

    z.object({
        type: z.enum(["album", "track"]),
        id: musicIdSchema,
    }).strict(),
]);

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

    view: z.enum([
        "all",
        "favorites",
        "tracked",
    ]).default("all"),

    category: z.enum([
        "all",
        "movie",
        "tv_show",
        "book",
        "album",
        "track",
        "artist",
        "author",
    ]).default("all"),

    status: z.enum([
        "all",
        "planned",
        "in_progress",
        "completed",
        "dropped",
    ]).default("all"),

    sort: z.enum([
        "updated_desc",
        "updated_asc",
        "created_desc",
        "created_asc",
    ]).default("updated_desc"),
});

export const libraryContributorSchema = z.discriminatedUnion("type", [
    z.object({
        type: z.literal("artist"),
        id: musicIdSchema,
    }).strict(),

    z.object({
        type: z.literal("author"),
        id: authorIdSchema,
    }).strict(),
]);

export const profileFavoritesSchema = libraryListSchema.pick({
    page: true,
    category: true,
}).strict();