import { deleteExpiredSessions } from "../repositories/session.repository";

export async function cleanupExpiredSessions(env: Env): Promise<void> {
    const deletedSessions = await deleteExpiredSessions(env.database);

    console.log(`Deleted ${deletedSessions} expired sessions`);
}