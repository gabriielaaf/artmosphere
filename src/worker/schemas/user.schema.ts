import { z } from "zod";

export const searchUsersSchema = z
    .string()
    .trim()
    .min(2)
    .max(50);