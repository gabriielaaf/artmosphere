import { z } from "zod";
import { passwordSchema } from "../../shared/schemas/password.schema";

const usernameSchema = z.string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(30)
    .regex(/^[a-z0-9_]+$/);

const emailSchema = z.string()
    .trim()
    .toLowerCase()
    .pipe(z.email().max(254));

const turnstileSchema = z.string()
    .min(1)
    .max(2048);

export const registerSchema = z.object({
    username: usernameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().max(128),
    turnstileToken: turnstileSchema,
}).refine(data => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
});

export const loginSchema = z.object({
    identifier: z.union([emailSchema, usernameSchema]),
    password: z.string().min(1).max(128),
    turnstileToken: turnstileSchema,
});