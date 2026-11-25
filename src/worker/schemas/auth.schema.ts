import { z } from "zod";

export const registerSchema = z.object({
    username: z.string()
        .trim()
        .toLowerCase()
        .min(3)
        .max(30)
        .regex(/^[a-z0-9_]+$/),

    email: z.string()
        .trim()
        .toLowerCase()
        .pipe(z.email().max(254)),

    password: z.string()
        .min(15)
        .max(128),
});