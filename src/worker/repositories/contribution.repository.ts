import type { ContributionInput } from "../types/cultural.types";

export async function saveContributions(
    database: D1Database,
    culturalItemId: number,
    contributions: ContributionInput[]
): Promise<void> {
    if (contributions.length === 0) {
        return;
    }

    const statements = contributions.map((contribution) =>
        database.prepare(`
            INSERT INTO contributions (
                cultural_item_id,
                contributor_id,
                role
            )
            VALUES (?, ?, ?)
            ON CONFLICT(cultural_item_id, contributor_id, role)
            DO NOTHING
        `).bind(
            culturalItemId,
            contribution.contributor_id,
            contribution.role
        )
    );

    await database.batch(statements);
}