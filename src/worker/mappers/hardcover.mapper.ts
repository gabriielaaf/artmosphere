import type { HardcoverBookDocument, HardcoverAuthorDocument, HardcoverImage, HardcoverBookRecord, HardcoverAuthorRecord } from "../types/hardcover.types";
import type { BookSearchResult, BookAuthorReference, AuthorSearchResult, BookDetails, AuthorDetails } from "../types/book.types";
import type { ExternalReference } from "../types/cultural.types";

// Shared helpers

function getReference(
    id: string | number,
    type: "book" | "author"
): ExternalReference | null {
    const externalId = String(id);

    if (!/^[1-9]\d*$/.test(externalId)) {
        return null;
    }

    return {
        external_id: externalId,
        external_type: type,
        source: "hardcover",
    };
}

function normalizeText(
    value?: string | null
): string | null {
    return value?.trim() || null;
}

function normalizeList(
    values?: string[] | null
): string[] {
    const unique = new Map<string, string>();

    for (const value of values ?? []) {
        const text = value.trim();

        if (text && !unique.has(text.toLowerCase())) {
            unique.set(text.toLowerCase(), text);
        }
    }

    return [...unique.values()];
}

function positiveInteger(
    value?: number | null
): number | null {
    return typeof value === "number" &&
        Number.isSafeInteger(value) &&
        value > 0
        ? value
        : null;
}

function getImageUrl(
    image?: HardcoverImage | null
): string | null {
    return normalizeText(image?.url);
}

function getReleaseDate(
    date?: string | null,
    year?: number | null
): string | null {
    return normalizeText(date) ??
        (positiveInteger(year) !== null
            ? String(year)
            : null);
}

// Author references

function mapBookAuthors(
    book: HardcoverBookDocument
): BookAuthorReference[] {
    const authors = new Map<string, BookAuthorReference>();

    for (const contribution of book.contributions ?? []) {
        const role = contribution.contributor_role_name ??
            contribution.contribution;

        if (role && role.toLowerCase() !== "author") {
            continue;
        }

        const author = contribution.author;

        if (!author) continue;

        const external_reference = getReference(
            author.id,
            "author"
        );

        const name = normalizeText(author.name);

        if (!external_reference || !name) continue;

        authors.set(external_reference.external_id, {
            external_reference,
            name,
        });
    }

    if (authors.size > 0 || book.contributions?.length) {
        return [...authors.values()];
    }

    return normalizeList(book.author_names).map(name => ({
        external_reference: null,
        name,
    }));
}

// Books

export function mapHardcoverBook(
    book: HardcoverBookDocument
): BookSearchResult | null {
    const external_reference = getReference(
        book.id,
        "book"
    );

    const title = normalizeText(book.title);

    if (!external_reference || !title) {
        return null;
    }

    return {
        type: "book",
        title,
        subtitle: normalizeText(book.subtitle),
        description: normalizeText(book.description),
        image_url: getImageUrl(book.image),
        release_date: getReleaseDate(
            book.release_date,
            book.release_year
        ),
        genres: normalizeList(book.genres),
        authors: mapBookAuthors(book),
        edition_count: null,
        languages: [],
        number_of_pages_median: positiveInteger(book.pages),
        external_reference,
    };
}

// Authors

export function mapHardcoverAuthorSummary(
    author: HardcoverAuthorDocument
): AuthorSearchResult | null {
    const external_reference = getReference(
        author.id,
        "author"
    );

    const name = normalizeText(author.name);

    if (!external_reference || !name) {
        return null;
    }

    return {
        name,
        image_url: getImageUrl(author.image),
        birth_date: null,
        death_date: null,
        top_work: null,
        top_subjects: [],
        work_count: author.books_count === 0
            ? 0
            : positiveInteger(author.books_count),
        external_reference,
    };
}

// Pagination

export function mapHardcoverPage<T, R>(
    items: T[],
    total: number,
    page: number,
    limit: number,
    mapper: (item: T) => R | null
) {
    return {
        page,
        total_pages: Math.ceil(total / limit),
        total_results: total,
        results: items
            .map(mapper)
            .filter((item): item is R => item !== null),
    };
}

// Genres

function mapCachedGenres(value: unknown): string[] {
    if (!value || typeof value !== "object") {
        return [];
    }

    const genres = (value as Record<string, unknown>).Genre;

    if (!Array.isArray(genres)) {
        return [];
    }

    return normalizeList(
        genres.flatMap((genre) => {
            if (typeof genre === "string") {
                return [genre];
            }

            if (genre && typeof genre === "object") {
                const name = genre.tag ?? genre.name;

                return typeof name === "string"
                    ? [name]
                    : [];
            }

            return [];
        })
    );
}

// Book details

export function mapHardcoverBookDetails(
    book: HardcoverBookRecord
): BookDetails | null {
    const mapped = mapHardcoverBook({
        ...book,
        id: String(book.id),
        slug: book.slug ?? "",
        title: book.title ?? "",
        genres: mapCachedGenres(book.cached_tags),
    });

    if (!mapped) {
        return null;
    }

    return {
        ...mapped,
        edition_count: book.editions_count === 0
            ? 0
            : positiveInteger(book.editions_count),
    };
}

// Author details

export function mapHardcoverAuthorDetails(
    author: HardcoverAuthorRecord
): AuthorDetails | null {
    const external_reference = getReference(
        author.id,
        "author"
    );

    const name = normalizeText(author.name);

    if (!external_reference || !name) {
        return null;
    }

    return {
        external_reference,
        name,
        type: "person",
        description: normalizeText(author.bio),
        image_url: getImageUrl(author.image),
        birth_date: getReleaseDate(
            author.born_date,
            author.born_year
        ),
        death_date: getReleaseDate(
            author.death_date,
            author.death_year
        ),
        alternate_names: normalizeList(
            author.alternate_names
        ),
    };
}