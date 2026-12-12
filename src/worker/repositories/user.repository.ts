export async function createUser(
    database: D1Database,
    username: string,
    email: string,
    passwordHash: string
) {
    const result = await database
        .prepare(`
            INSERT INTO users (username, email, password_hash)
            VALUES (?, ?, ?)
            ON CONFLICT DO NOTHING
        `)
        .bind(username, email, passwordHash)
        .run();

    if (result.meta.changes === 0) {
        return null;
    }

    return {
        id: result.meta.last_row_id,
        username,
        email,
    };
}

export interface User {
    id: number;
    username: string;
    email: string;
    password_hash: string;
}

export async function findUserByIdentifier(
    database: D1Database,
    identifier: string
) {
    return await database
        .prepare(`
            SELECT id, username, email, password_hash
            FROM users
            WHERE email = ?1 OR username = ?1
        `)
        .bind(identifier)
        .first<User>();
}