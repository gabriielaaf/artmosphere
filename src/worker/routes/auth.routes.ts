import { Hono } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { registerSchema, loginSchema } from "../schemas/auth.schema";
import { requireAuth } from "../middleware/auth.middleware";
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
    findSessionUser,
    deleteSession,
} from "../repositories/session.repository";
import {
SESSION_COOKIE,
    SESSION_DURATION,
} from "../utils/session";


const auth = new Hono<{ Bindings: Env }>();

auth.post("/register", async (c) => {
    let body: unknown;

    try {
        body = await c.req.json();
    } catch {
        return c.json({ error: "Invalid JSON" }, 400);
    }

    const validation = registerSchema.safeParse(body);

    if (!validation.success) {
        return c.json({
            error: "Invalid registration data",
        }, 400);
    }

    const { username, email, password } = validation.data;

    const passwordHash = await hashPassword(password);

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

auth.post("/login", async (c) => {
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

    const { email, password } = validation.data;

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