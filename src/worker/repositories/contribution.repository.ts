import type { ContributionInput, StoredContributor } from "../types/cultural.types";
import type { StoredMovieContribution } from "../types/movie.types";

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

export async function getMovieContributions(
    database: D1Database,
    movieId: number
): Promise<StoredMovieContribution[]> {
    const result = await database.prepare(`
        SELECT
            c.id,
            c.name,
            c.description,
            c.image_url,
            c.type,
            co.role
        FROM contributions co
        JOIN contributors c
            ON c.id = co.contributor_id
        JOIN movies m
            ON m.id = co.cultural_item_id
        WHERE co.cultural_item_id = ?
        ORDER BY c.name COLLATE NOCASE, co.role
    `).bind(movieId).all<StoredContributor & { role: string }>();

    return result.results.map(({ role, ...contributor }) => ({
        contributor,
        role,
    }));
}