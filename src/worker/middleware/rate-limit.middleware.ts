import { createMiddleware } from "hono/factory";

type RateLimiter =
    | "REGISTER_RATE_LIMITER"
    | "LOGIN_RATE_LIMITER"
    | "AVAILABILITY_RATE_LIMITER";

export function rateLimit(limiter: RateLimiter) {
    return createMiddleware<{ Bindings: Env }>(
        async (c, next) => {
            const ip =
                c.req.header("CF-Connecting-IP") ?? "unknown";

            const { success } = await c.env[limiter].limit({
                key: ip,
            });

            if (!success) {
                return c.json({
                    error: "Too many requests. Please try again later.",
                }, 429);
            }

            await next();
        }
    );
}