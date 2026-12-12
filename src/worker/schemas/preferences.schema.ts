import { z } from "zod";
import { PREFERENCE_CATEGORIES } from "../../shared/types/preferences.types";

export const preferenceCategorySchema =
    z.enum(PREFERENCE_CATEGORIES);

export const updatePreferencesSchema = z.object({
    genres: z.array(
        z.string()
            .trim()
            .toLowerCase()
            .min(1)
            .max(100)
    )
        .max(30)
        .transform(genres => [...new Set(genres)]),
}).strict();