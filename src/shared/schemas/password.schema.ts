
import { z } from "zod";

export const passwordSchema = z.string()
    .min(8, "Password must contain at least 8 characters")
    .max(128, "Password must contain at most 128 characters")
    .regex(/\p{L}/u, "Password must contain at least one letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[\p{P}\p{S}]/u, "Password must contain at least one special character");