import { z } from "zod";

export const passwordRequirements = [
    {
        label: "At least 8 characters",
        message: "Password must contain at least 8 characters",
        validate: (password: string) => password.length >= 8,
    },
    {
        label: "At least one letter",
        message: "Password must contain at least one letter",
        validate: (password: string) => /\p{L}/u.test(password),
    },
    {
        label: "At least one number",
        message: "Password must contain at least one number",
        validate: (password: string) => /[0-9]/.test(password),
    },
    {
        label: "At least one special character",
        message: "Password must contain at least one special character",
        validate: (password: string) => /[\p{P}\p{S}]/u.test(password),
    },
];

export const passwordSchema = z.string()
    .max(128, "Password must contain at most 128 characters")
    .superRefine((password, context) => {
        for (const requirement of passwordRequirements) {
            if (!requirement.validate(password)) {
                context.addIssue({
                    code: "custom",
                    message: requirement.message,
                });
            }
        }
    });