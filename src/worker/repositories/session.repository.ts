import {
    generateSessionToken,
    hashSessionToken,
    SESSION_DURATION,
} from "../utils/session";

export async function createSession(
    database: D1Database,
    userId: number
) {
    const token = generateSessionToken();
    const tokenHash = hashSessionToken(token);

    const createdAt = Math.floor(Date.now() / 1000);
    const expiresAt = createdAt + SESSION_DURATION;

    await database
        .prepare(`
            INSERT INTO sessions (
                token_hash,
                user_id,
                created_at,
                expires_at
            )
            VALUES (?, ?, ?, ?)
        `)
        .bind(tokenHash, userId, createdAt, expiresAt)
        .run();

    return token;
}

export async function findSessionUser(
    database: D1Database,
    token: string
) {
    const tokenHash = hashSessionToken(token);

    return await database
        .prepare(`
            SELECT users.id, users.username, users.email
            FROM sessions
            JOIN users ON users.id = sessions.user_id
            WHERE sessions.token_hash = ?
            AND sessions.expires_at > unixepoch()
        `)
        .bind(tokenHash)
        .first<{
            id: number;
            username: string;
            email: string;
        }>();
}

export async function deleteSession(
    database: D1Database,
    token: string
) {
    const tokenHash = hashSessionToken(token);

    await database
        .prepare(`
            DELETE FROM sessions
            WHERE token_hash = ?
        `)
        .bind(tokenHash)
        .run();
}

export async function deleteExpiredSessions(
    database: D1Database
): Promise<number> {
    const result = await database
        .prepare(`
            DELETE FROM sessions
            WHERE expires_at <= unixepoch()
        `)
        .run();

    return result.meta.changes;
}