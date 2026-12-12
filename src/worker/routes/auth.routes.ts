import { Hono } from "hono";
import type { Context } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { registerSchema, loginSchema } from "../schemas/auth.schema";
import { availabilitySchema } from "../../shared/schemas/registration.schema";
import { verifyTurnstile } from "../utils/turnstile";
import { requireAuth } from "../middleware/auth.middleware";
import { rateLimit } from "../middleware/rate-limit.middleware";
import { createUser, findUserByIdentifier, isRegistrationFieldAvailable } from "../repositories/user.repository";
import { hashPassword, verifyPassword } from "../utils/password";
import { createSession, deleteSession } from "../repositories/session.repository";
import { SESSION_COOKIE, SESSION_DURATION } from "../utils/session";

const auth = new Hono<{ Bindings: Env }>();

// Start authenticated session

async function startSession(
    c: Context<{ Bindings: Env }>,
    userId: number
) {
    const token = await createSession(c.env.database, userId);

    setCookie(c, SESSION_COOKIE, token, {
        httpOnly: true,
        secure: new URL(c.req.url).protocol === "https:",
        sameSite: "Lax",
        path: "/",
        maxAge: SESSION_DURATION,
    });
}

// Check registration field availability

auth.post("/check-availability", rateLimit("AVAILABILITY_RATE_LIMITER"), async (c) => {
    c.header("Cache-Control", "no-store");

    if (!c.req.header("Content-Type")?.includes("application/json")) {
        return c.json({ error: "Expected JSON" }, 415);
    }

    let body: unknown;

    try {
        body = await c.req.json();
    } catch {
        return c.json({ error: "Invalid JSON" }, 400);
    }

    const validation = availabilitySchema.safeParse(body);

    if (!validation.success) {
        return c.json({
            error: "Invalid registration field",
        }, 400);
    }

    const { field, value } = validation.data;

    const available = await isRegistrationFieldAvailable(
        c.env.database,
        field,
        value
    );

    return c.json({ available });
});

// Register

auth.post("/register", rateLimit("REGISTER_RATE_LIMITER"), async (c) => {
    c.header("Cache-Control", "no-store");

    if (!c.req.header("Content-Type")?.includes("application/json")) {
        return c.json({ error: "Expected JSON" }, 415);
    }

    let body: unknown;

    try {
        body = await c.req.json();
    } catch {
        return c.json({ error: "Invalid JSON" }, 400);
    }

    const validation = registerSchema.safeParse(body);

    if (!validation.success) {
        return c.json({
            error: validation.error.issues[0]?.message
                ?? "Invalid registration data",
        }, 400);
    }

    const {
        username,
        email,
        password,
        turnstileToken,
    } = validation.data;

    // Verify Turnstile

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
            error: "Username or email is already in use",
        }, 409);
    }

    await startSession(c, user.id);

    return c.json({
        message: "User registered successfully",
        user,
    }, 201);
});

// Dummy hash for timing-safe authentication

const DUMMY_HASH = `scrypt$v1$${"0".repeat(32)}$${"0".repeat(64)}`;

// Login

auth.post("/login", rateLimit("LOGIN_RATE_LIMITER"), async (c) => {
    c.header("Cache-Control", "no-store");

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

    const {
        identifier,
        password,
        turnstileToken,
    } = validation.data;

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

    const user = await findUserByIdentifier(
        c.env.database,
        identifier
    );

    const validPassword = await verifyPassword(
        password,
        user?.password_hash ?? DUMMY_HASH
    );

    if (!user || !validPassword) {
        return c.json({
            error: "Invalid email, username or password",
        }, 401);
    }

    await startSession(c, user.id);

    return c.json({
        message: "Login successful",
        user: {
            id: user.id,
            username: user.username,
            email: user.email,
        },
    });
});

// Current authenticated user

auth.get("/me", requireAuth, (c) => {
    return c.json({
        user: c.get("user"),
    });
});

// Logout

auth.post("/logout", async (c) => {
    c.header("Cache-Control", "no-store");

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