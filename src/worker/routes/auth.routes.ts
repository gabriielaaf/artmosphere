import { Hono } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { registerSchema, loginSchema } from "../schemas/auth.schema";
import { verifyTurnstile } from "../utils/turnstile";
import { requireAuth } from "../middleware/auth.middleware";
import { rateLimit } from "../middleware/rate-limit.middleware";

import {
    createUser,
    findUserByEmail,
} from "../repositories/user.repository";
import {
    hashPassword,
    verifyPassword,
} from "../utils/password";
import {
    createSession,
    deleteSession,
} from "../repositories/session.repository";
import {
    SESSION_COOKIE,
    SESSION_DURATION,
} from "../utils/session";


const auth = new Hono<{ Bindings: Env }>();

auth.post("/register", rateLimit("REGISTER_RATE_LIMITER"), async (c) => {
    let body: unknown;

    try {
        body = await c.req.json();
    } catch {
        return c.json({ error: "Invalid JSON" }, 400);
    }

    const validation = registerSchema.safeParse(body);

    if (!validation.success) {
        return c.json({ error: "Invalid registration data" }, 400);
    }

    const {
        username,
        email,
        password,
        turnstileToken,
    } = validation.data;

    // Verify Turnstile token
    let verified: boolean;

    try {
        verified = await verifyTurnstile(
            turnstileToken,
            c.env.TURNSTILE_SECRET_KEY
        );
    } catch {
        return c.json({
            error: "Verification service unavailable",
        }, 503);
    }

    if (!verified) {
        return c.json({
            error: "Security verification failed",
        }, 403);
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user
    const user = await createUser(
        c.env.database,
        username,
        email,
        passwordHash
    );

    if (!user) {
        return c.json({
            error: "Unable to register with these details",
        }, 409);
    }

    return c.json({
        message: "User registered successfully",
        user,
    }, 201);
});

const DUMMY_HASH = `scrypt$v1$${"0".repeat(32)}$${"0".repeat(64)}`;

auth.post("/login", rateLimit("LOGIN_RATE_LIMITER"), async (c) => {
    c.header("Cache-Control", "no-store");

    const origin = c.req.header("Origin");

    if (origin && origin !== new URL(c.req.url).origin) {
        return c.json({ error: "Forbidden origin" }, 403);
    }

    if (!c.req.header("Content-Type")?.includes("application/json")) {
        return c.json({ error: "Expected JSON" }, 415);
    }

    let body: unknown;

    try {
        body = await c.req.json();
    } catch {
        return c.json({ error: "Invalid JSON" }, 400);
    }

    const validation = loginSchema.safeParse(body);

    if (!validation.success) {
        return c.json({ error: "Invalid login data" }, 400);
    }

    const { email, password, turnstileToken } = validation.data;

    let verified: boolean;

    try {
        verified = await verifyTurnstile(
            turnstileToken,
            c.env.TURNSTILE_SECRET_KEY
        );
    } catch {
        return c.json({
            error: "Verification service unavailable",
        }, 503);
    }

    if (!verified) {
        return c.json({
            error: "Security verification failed",
        }, 403);
    }

    const user = await findUserByEmail(c.env.database, email);

    const validPassword = await verifyPassword(
        password,
        user?.password_hash ?? DUMMY_HASH
    );

    if (!user || !validPassword) {
        return c.json({
            error: "Invalid email or password",
        }, 401);
    }

    const token = await createSession(
        c.env.database,
        user.id
    );

    setCookie(c, SESSION_COOKIE, token, {
        httpOnly: true,
        secure: new URL(c.req.url).protocol === "https:",
        sameSite: "Lax",
        path: "/",
        maxAge: SESSION_DURATION,
    });

    return c.json({
        message: "Login successful",
        user: {
            id: user.id,
            username: user.username,
            email: user.email,
        },
    });
});

auth.get("/me", requireAuth, (c) => {
    return c.json({
        user: c.get("user"),
    });
});

auth.post("/logout", async (c) => {
    c.header("Cache-Control", "no-store");

    const origin = c.req.header("Origin");

    if (origin !== new URL(c.req.url).origin) {
        return c.json({ error: "Forbidden origin" }, 403);
    }

    const token = getCookie(c, SESSION_COOKIE);

    if (token) {
        await deleteSession(c.env.database, token);
    }

    deleteCookie(c, SESSION_COOKIE, {
        path: "/",
        secure: new URL(c.req.url).protocol === "https:",
    });

    return c.json({
        message: "Logout successful",
    });
});

export default auth;