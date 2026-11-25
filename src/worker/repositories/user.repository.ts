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