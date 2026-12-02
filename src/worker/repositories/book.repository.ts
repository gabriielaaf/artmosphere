import type { BookDetails, Book, StoredBook, BookContribution } from "../types/book.types";
import type { ExternalReference, ContributionInput } from "../types/cultural.types";
import { saveContributor } from "./contributor.repository";
import { saveContributions } from "./contribution.repository";

const BOOK_ID_QUERY = `
    SELECT cultural_item_id
    FROM external_references
    WHERE source = ?
        AND external_type = ?
        AND external_id = ?
`;

export async function saveBook(
    database: D1Database,
    book: BookDetails
): Promise<number> {
    const { source, external_type, external_id } = book.external_reference;
    const reference = [source, external_type, external_id] as const;

    const statements = [
        // Create the cultural item if it does not exist.
        database.prepare(`
            INSERT INTO cultural_items (
                type, title, description, image_url, release_date
            )
            SELECT 'book', ?, ?, ?, ?
            WHERE NOT EXISTS (${BOOK_ID_QUERY})
        `).bind(
            book.title,
            book.description,
            book.image_url,
            book.release_date,
            ...reference
        ),

        // Associate the external reference with the new item.
        database.prepare(`
            INSERT INTO external_references (
                source, external_type, external_id, cultural_item_id
            )
            SELECT ?, ?, ?, last_insert_rowid()
            WHERE NOT EXISTS (${BOOK_ID_QUERY})
        `).bind(...reference, ...reference),

        // Preserve existing metadata when the provider omits fields.
        database.prepare(`
            UPDATE cultural_items
            SET title = ?,
                description = COALESCE(?, description),
                image_url = COALESCE(?, image_url),
                release_date = COALESCE(?, release_date)
            WHERE id = (${BOOK_ID_QUERY})
        `).bind(
            book.title,
            book.description,
            book.image_url,
            book.release_date,
            ...reference
        ),

        // Create the book specialization.
        database.prepare(`
            INSERT INTO books (id)
            SELECT cultural_item_id
            FROM external_references
            WHERE source = ?
                AND external_type = ?
                AND external_id = ?
            ON CONFLICT(id) DO NOTHING
        `).bind(...reference),
    ];

    // Replace genres only when the provider returns genre information.
    if (book.genres.length > 0) {
        statements.push(
            database.prepare(`
                DELETE FROM cultural_item_genres
                WHERE cultural_item_id = (${BOOK_ID_QUERY})
            `).bind(...reference)
        );

        for (const genre of book.genres) {
            statements.push(
                database.prepare(`
                    INSERT INTO cultural_item_genres (
                        cultural_item_id, genre
                    )
                    VALUES ((${BOOK_ID_QUERY}), ?)
                    ON CONFLICT(cultural_item_id, genre) DO NOTHING
                `).bind(...reference, genre)
            );
        }
    }

    statements.push(
        database.prepare(BOOK_ID_QUERY).bind(...reference)
    );

    const results = await database.batch<{
        cultural_item_id: number;
    }>(statements);

    const result = results[results.length - 1].results[0];

    if (!result) {
        throw new Error("Failed to retrieve saved book ID");
    }

    return result.cultural_item_id;
}

export async function findBookIdByExternalReference(
    database: D1Database,
    reference: ExternalReference
): Promise<number | null> {
    const result = await database.prepare(`
        SELECT e.cultural_item_id
        FROM external_references e
        JOIN books b ON b.id = e.cultural_item_id
        WHERE e.source = ?
            AND e.external_type = ?
            AND e.external_id = ?
    `).bind(
        reference.source,
        reference.external_type,
        reference.external_id
    ).first<{ cultural_item_id: number }>();

    return result?.cultural_item_id ?? null;
}

export async function getBookById(
    database: D1Database,
    bookId: number
): Promise<StoredBook | null> {
    const book = await database.prepare(`
        SELECT
            c.id,
            c.type,
            c.title,
            c.description,
            c.image_url,
            c.release_date
        FROM cultural_items c
        JOIN books b ON b.id = c.id
        WHERE c.id = ?
            AND c.type = 'book'
    `).bind(bookId).first<Omit<Book, "genres"> & { id: number }>();

    if (!book) return null;

    const [genres, references] = await Promise.all([
        database.prepare(`
            SELECT genre
            FROM cultural_item_genres
            WHERE cultural_item_id = ?
            ORDER BY genre COLLATE NOCASE
        `).bind(bookId).all<{ genre: string }>(),

        database.prepare(`
            SELECT external_id, external_type, source
            FROM external_references
            WHERE cultural_item_id = ?
            ORDER BY source, external_type, external_id
        `).bind(bookId).all<ExternalReference>(),
    ]);

    return {
        ...book,
        genres: genres.results.map((item) => item.genre),
        external_references: references.results,
    };
}

export async function getBookByExternalReference(
    database: D1Database,
    reference: ExternalReference
): Promise<StoredBook | null> {
    const bookId = await findBookIdByExternalReference(
        database,
        reference
    );

    if (bookId === null) return null;

    return getBookById(database, bookId);
}

export async function saveBookContributions(
    database: D1Database,
    bookId: number,
    authors: BookContribution[]
): Promise<void> {
    const contributions: ContributionInput[] = [];

    for (const author of authors) {
        const contributorId = await saveContributor(
            database,
            author.contributor
        );

        contributions.push({
            contributor_id: contributorId,
            role: author.role,
        });
    }

    await saveContributions(
        database,
        bookId,
        contributions
    );
}