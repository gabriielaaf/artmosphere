import { randomBytes, createHash } from "node:crypto";

export const SESSION_COOKIE = "artmosphere_session";
export const SESSION_DURATION = 7 * 24 * 60 * 60;

export function generateSessionToken(): string {
    return randomBytes(32).toString("hex");
}

export function hashSessionToken(token: string): string {
    return createHash("sha256")
        .update(token)
        .digest("hex");
}