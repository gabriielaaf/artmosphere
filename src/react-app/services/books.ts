import { fetchCulturalData } from "./api";
import type { BookAuthorReference, BookDetails, AuthorSummary, AuthorDetails, BookListResponse, AuthorWorksResponse } from "../../shared/types/cultural.types";

export type { BookAuthorReference, BookSummary, BookDetails, AuthorSummary, AuthorDetails, BookListResponse, AuthorWorksResponse } from "../../shared/types/cultural.types";

// Filters

export interface BookFilters {
    query?: string;
    author?: string;
    subject?: string;
    language?: string;
    year?: string;
}

// Book search

export function searchBooks(
    filters: BookFilters,
    page = 1,
    signal?: AbortSignal
): Promise<BookListResponse> {
    const params = new URLSearchParams({
        page: String(page),
    });

    for (const [key, value] of Object.entries(filters)) {
        const normalized = value?.trim();

        if (normalized) {
            params.set(key, normalized);
        }
    }

    return fetchCulturalData<BookListResponse>(
        "books",
        `/search?${params}`,
        signal
    );
}

// Book discovery

export function discoverBooks(
    subject: string,
    page = 1,
    signal?: AbortSignal
): Promise<BookListResponse> {
    const params = new URLSearchParams({
        subject,
        page: String(page),
    });

    return fetchCulturalData<BookListResponse>(
        "books",
        `/discover?${params}`,
        signal
    );
}

// Book details

export function getBookDetails(
    id: string,
    signal?: AbortSignal
): Promise<BookDetails> {
    return fetchCulturalData<BookDetails>(
        "books",
        `/${encodeURIComponent(id)}`,
        signal
    );
}

// Author search

export function searchAuthors(
    query: string,
    page = 1,
    signal?: AbortSignal
): Promise<BookListResponse<AuthorSummary>> {
    const params = new URLSearchParams({
        query: query.trim(),
        page: String(page),
    });

    return fetchCulturalData<BookListResponse<AuthorSummary>>(
        "books",
        `/authors/search?${params}`,
        signal
    );
}

// Author details

export function getAuthorDetails(
    id: string,
    signal?: AbortSignal
): Promise<AuthorDetails> {
    return fetchCulturalData<AuthorDetails>(
        "books",
        `/authors/${encodeURIComponent(id)}`,
        signal
    );
}

// Author bibliography

export function getAuthorWorks(
    id: string,
    page = 1,
    signal?: AbortSignal
): Promise<AuthorWorksResponse> {
    const params = new URLSearchParams({
        page: String(page),
    });

    return fetchCulturalData<AuthorWorksResponse>(
        "books",
        `/authors/${encodeURIComponent(id)}/works?${params}`,
        signal
    );
}

// Formatting helpers

export function formatAuthors(
    authors: BookAuthorReference[]
): string {
    const names = authors
        .map((author) => author.name)
        .filter((name): name is string => Boolean(name));

    return names.length > 0
        ? names.join(", ")
        : "Unknown author";
}

export interface BookGenreArtwork {
    id: string;
    image_url: string | null;
    book_id: string | null;
    book_title: string | null;
    author_name: string | null;
}

// Genre artwork

export async function getBookGenreArtwork(
    signal?: AbortSignal
): Promise<BookGenreArtwork[]> {
    const response = await fetchCulturalData<{
        genres: BookGenreArtwork[];
    }>("books", "/genres/artwork", signal);

    return response.genres;
}