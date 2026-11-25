import { Hono } from "hono";
import { registerSchema } from "../schemas/auth.schema";
import { createUser } from "../repositories/user.repository";
import { hashPassword } from "../utils/password";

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

export default auth;