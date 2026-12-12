import { z } from "zod";

export const usernameSchema = z.string()
    .trim()
    .toLowerCase()
    .min(3, "Username must contain at least 3 characters")
    .max(30, "Username must contain at most 30 characters")
    .regex(
        /^[a-z0-9_]+$/,
        "Username can only contain letters, numbers and underscores"
    );

export const emailSchema = z.string()
    .trim()
    .toLowerCase()
    .pipe(
        z.email("Enter a valid email address").max(254)
    );

export const availabilitySchema = z.discriminatedUnion("field", [
    z.object({
        field: z.literal("username"),
        value: usernameSchema,
    }),
    z.object({
        field: z.literal("email"),
        value: emailSchema,
    }),
]);

export type RegistrationField = "username" | "email";