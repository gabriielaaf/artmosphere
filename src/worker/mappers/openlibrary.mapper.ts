import type { OpenLibraryText, OpenLibraryBookSummary, OpenLibraryWork, OpenLibrarySubjectWork, OpenLibraryAuthor, OpenLibraryAuthorSummary } from "../types/openlibrary.types";
import type { BookDetails, BookSearchResult, BookAuthorReference, AuthorDetails, AuthorSearchResult } from "../types/book.types";
import type { ExternalReference } from "../types/cultural.types";

const COVER_BASE_URL = "https://covers.openlibrary.org";

// Shared helpers

function getReference(
    key: string | undefined,
    type: "work" | "author"
): ExternalReference | null {
    const pattern = type === "work"
        ? /^(?:\/works\/)?(OL[1-9]\d*W)$/
        : /^(?:\/authors\/)?(OL[1-9]\d*A)$/;

    const id = key?.trim().match(pattern)?.[1];

    return id ? {
        external_id: id,
        external_type: type,
        source: "openlibrary",
    } : null;
}

function normalizeText(text?: OpenLibraryText): string | null {
    const value = typeof text === "string" ? text : text?.value;

    return value?.trim() || null;
}

function normalizeList(values: string[] = []): string[] {
    const unique = new Map<string, string>();

    for (const value of values) {
        const text = value.trim();

        if (text && !unique.has(text.toLowerCase())) {
            unique.set(text.toLowerCase(), text);
        }
    }

    return [...unique.values()];
}

function positiveInteger(value?: number): number | null {
    return value !== undefined && Number.isSafeInteger(value) && value > 0
        ? value
        : null;
}

function nonNegativeInteger(value?: number): number | null {
    return value === 0 ? 0 : positiveInteger(value);
}

function formatYear(year?: number): string | null {
    return year !== undefined && Number.isInteger(year) && year >= 1 && year <= 9999
        ? String(year).padStart(4, "0")
        : null;
}

function normalizePublishDate(date?: string): string | null {
    const years = [...new Set(date?.match(/\b[1-9]\d{3}\b/g) ?? [])];

    return years.length === 1 ? years[0] : null;
}

function buildImageUrl(
    id: number | undefined,
    type: "b" | "a"
): string | null {
    return positiveInteger(id) !== null
        ? `${COVER_BASE_URL}/${type}/id/${id}-M.jpg?default=false`
        : null;
}

// Author references

function mapAuthorReference(
    key?: string,
    name?: string
): BookAuthorReference | null {
    const external_reference = getReference(key, "author");
    const authorName = normalizeText(name);

    if (!external_reference && !authorName) {
        return null;
    }

    return {
        external_reference,
        name: authorName,
    };
}

function mapSearchAuthors(
    book: OpenLibraryBookSummary
): BookAuthorReference[] {
    const keys = book.author_key ?? [];
    const names = book.author_name ?? [];

    // Do not guess which name belongs to which ID if the arrays differ.
    const authors = keys.length === names.length
        ? keys.map((key, index) => mapAuthorReference(key, names[index]))
        : [
            ...keys.map((key) => mapAuthorReference(key)),
            ...names.map((name) => mapAuthorReference(undefined, name)),
        ];

    return authors.filter(
        (author): author is BookAuthorReference => author !== null
    );
}

// Books

export function mapOpenLibraryBookSummary(
    book: OpenLibraryBookSummary
): BookSearchResult | null {
    const external_reference = getReference(book.key, "work");
    const title = normalizeText(book.title);

    if (!external_reference || !title) return null;

    return {
        type: "book",
        title,
        subtitle: normalizeText(book.subtitle),
        description: null,
        image_url: buildImageUrl(book.cover_i, "b"),
        release_date: formatYear(book.first_publish_year),
        genres: normalizeList(book.subject),
        authors: mapSearchAuthors(book),
        edition_count: nonNegativeInteger(book.edition_count),
        languages: normalizeList(book.language),
        number_of_pages_median: positiveInteger(book.number_of_pages_median),
        external_reference,
    };
}

export function mapOpenLibraryWork(
    work: OpenLibraryWork
): BookDetails | null {
    const external_reference = getReference(work.key, "work");
    const title = normalizeText(work.title);

    if (!external_reference || !title) return null;

    return {
        type: "book",
        title,
        subtitle: normalizeText(work.subtitle),
        description: normalizeText(work.description),
        image_url: buildImageUrl(
            work.covers?.find((id) => positiveInteger(id) !== null),
            "b"
        ),
        release_date: normalizePublishDate(work.first_publish_date),
        genres: normalizeList(work.subjects),
        authors: (work.authors ?? [])
            .map((entry) => mapAuthorReference(entry.author?.key))
            .filter((author): author is BookAuthorReference => author !== null),
        edition_count: null,
        languages: [],
        number_of_pages_median: null,
        external_reference,
    };
}

export function mapOpenLibrarySubjectWork(
    work: OpenLibrarySubjectWork
): BookSearchResult | null {
    const external_reference = getReference(work.key, "work");
    const title = normalizeText(work.title);

    if (!external_reference || !title) return null;

    return {
        type: "book",
        title,
        subtitle: null,
        description: null,
        image_url: buildImageUrl(work.cover_id, "b"),
        release_date: formatYear(work.first_publish_year),
        genres: normalizeList(work.subject),
        authors: (work.authors ?? [])
            .map((author) => mapAuthorReference(author.key, author.name))
            .filter((author): author is BookAuthorReference => author !== null),
        edition_count: nonNegativeInteger(work.edition_count),
        languages: [],
        number_of_pages_median: null,
        external_reference,
    };
}

// Authors

export function mapOpenLibraryAuthor(
    author: OpenLibraryAuthor
): AuthorDetails | null {
    const external_reference = getReference(author.key, "author");
    const name = normalizeText(author.name);

    if (!external_reference || !name) return null;

    return {
        name,
        description: normalizeText(author.bio),
        image_url: buildImageUrl(
            author.photos?.find((id) => positiveInteger(id) !== null),
            "a"
        ),
        type: normalizeText(author.personal_name) ? "person" : "other",
        birth_date: normalizeText(author.birth_date),
        death_date: normalizeText(author.death_date),
        alternate_names: normalizeList(author.alternate_names),
        external_reference,
    };
}

export function mapOpenLibraryAuthorSummary(
    author: OpenLibraryAuthorSummary
): AuthorSearchResult | null {
    const external_reference = getReference(author.key, "author");
    const name = normalizeText(author.name);

    if (!external_reference || !name) return null;

    return {
        name,
        birth_date: normalizeText(author.birth_date),
        death_date: normalizeText(author.death_date),
        top_work: normalizeText(author.top_work),
        top_subjects: normalizeList(author.top_subjects),
        work_count: nonNegativeInteger(author.work_count),
        external_reference,
    };
}

// Pagination

export function mapOpenLibraryPage<T, R>(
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