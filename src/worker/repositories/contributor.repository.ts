import type { Contributor, ExternalReference } from "../types/cultural.types";

const CONTRIBUTOR_ID_QUERY = `
    SELECT contributor_id
    FROM contributor_external_references
    WHERE source = ?
        AND external_type = ?
        AND external_id = ?
`;

export async function saveContributor(
    database: D1Database,
    contributor: Contributor
): Promise<number> {
    const { source, external_type, external_id } = contributor.external_reference;
    const reference = [source, external_type, external_id] as const;

    const statements = [
        // Create the contributor if it does not exist.
        database.prepare(`
            INSERT INTO contributors (
                name,
                description,
                image_url,
                type
            )
            SELECT ?, ?, ?, ?
            WHERE NOT EXISTS (${CONTRIBUTOR_ID_QUERY})
        `).bind(
            contributor.name,
            contributor.description,
            contributor.image_url,
            contributor.type,
            ...reference
        ),

        // Associate the external reference with the new contributor.
        database.prepare(`
            INSERT INTO contributor_external_references (
                source,
                external_type,
                external_id,
                contributor_id
            )
            SELECT ?, ?, ?, last_insert_rowid()
            WHERE NOT EXISTS (${CONTRIBUTOR_ID_QUERY})
        `).bind(...reference, ...reference),

        // Update the contributor metadata.
        database.prepare(`
            UPDATE contributors
            SET name = ?,
                description = COALESCE(?, description),
                image_url = COALESCE(?, image_url),
                type = ?
            WHERE id = (${CONTRIBUTOR_ID_QUERY})
        `).bind(
            contributor.name,
            contributor.description,
            contributor.image_url,
            contributor.type,
            ...reference
        ),

        // Retrieve the internal contributor identifier.
        database.prepare(CONTRIBUTOR_ID_QUERY).bind(...reference),
    ];

    const results = await database.batch<{
        contributor_id: number;
    }>(statements);

    const result = results[results.length - 1].results[0];

    if (!result) {
        throw new Error("Failed to retrieve saved contributor ID");
    }

    return result.contributor_id;
}

// Find contributor by external reference

export async function findContributorIdByExternalReference(
    database: D1Database,
    reference: ExternalReference
): Promise<number | null> {
    const { source, external_type, external_id } = reference;

    const result = await database.prepare(CONTRIBUTOR_ID_QUERY)
        .bind(source, external_type, external_id)
        .first<{ contributor_id: number }>();

    return result?.contributor_id ?? null;
}


// Save contributor reference

export async function saveContributorReference(
    database: D1Database,
    reference: ExternalReference,
    type: Contributor["type"]
): Promise<number> {
    const { source, external_type, external_id } = reference;
    const params = [source, external_type, external_id] as const;

    const results = await database.batch<{
        contributor_id: number;
    }>([
        database.prepare(`
            INSERT INTO contributors (type)
            SELECT ?
            WHERE NOT EXISTS (${CONTRIBUTOR_ID_QUERY})
        `).bind(type, ...params),

        database.prepare(`
            INSERT INTO contributor_external_references (
                source,
                external_type,
                external_id,
                contributor_id
            )
            SELECT ?, ?, ?, last_insert_rowid()
            WHERE NOT EXISTS (${CONTRIBUTOR_ID_QUERY})
        `).bind(...params, ...params),

        database.prepare(CONTRIBUTOR_ID_QUERY)
            .bind(...params),
    ]);

    const result = results[results.length - 1].results[0];

    if (!result) {
        throw new Error("Failed to save contributor reference");
    }

    return result.contributor_id;
}