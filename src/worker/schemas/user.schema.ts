import { z } from "zod";

export const searchUsersSchema = z
    .string()
    .trim()
    .min(1)
    .max(50);