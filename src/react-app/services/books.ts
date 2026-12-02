// Books

export interface BookAuthorReference {
    id: string | null;
    name: string | null;
}

export interface BookSummary {
    id: string;
    type: "book";
    title: string;
    subtitle: string | null;
    description: string | null;
    image_url: string | null;
    release_date: string | null;
    genres: string[];
    authors: BookAuthorReference[];
    edition_count: number | null;
    languages: string[];
    number_of_pages_median: number | null;
}

export type BookDetails = BookSummary;

// Authors

export interface AuthorSummary {
    id: string;
    name: string;
    birth_date: string | null;
    death_date: string | null;
    top_work: string | null;
    top_subjects: string[];
    work_count: number | null;
}

export interface AuthorDetails {
    id: string;
    name: string;
    description: string | null;
    image_url: string | null;
    type: "person" | "group" | "other";
    birth_date: string | null;
    death_date: string | null;
    alternate_names: string[];
}

// Pagination

export interface BookListResponse<T = BookSummary> {
    page: number;
    total_pages: number;
    total_results: number;
    results: T[];
}

export interface AuthorWorksResponse extends BookListResponse {
    id: string;
}

// Filters

export interface BookFilters {
    query?: string;
    author?: string;
    subject?: string;
    language?: string;
    year?: string;
}

// Shared HTTP service

async function fetchBookData<T>(
    path: string,
    signal?: AbortSignal
): Promise<T> {
    const response = await fetch(`/api/books${path}`, {
        credentials: "same-origin",
        signal,
    });

    if (response.status === 401) {
        throw new Error("Please log in to discover books.");
    }

    if (response.status === 404) {
        throw new Error("Resource not found.");
    }

    if (response.status === 429) {
        throw new Error("Too many requests. Please try again later.");
    }

    if (response.status === 503) {
        throw new Error("Book service temporarily unavailable.");
    }

    if (!response.ok) {
        throw new Error("Failed to load book data.");
    }

    return response.json();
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

    return fetchBookData<BookListResponse>(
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

    return fetchBookData<BookListResponse>(
        `/discover?${params}`,
        signal
    );
}

// Book details

export function getBookDetails(
    id: string,
    signal?: AbortSignal
): Promise<BookDetails> {
    return fetchBookData<BookDetails>(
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

    return fetchBookData<BookListResponse<AuthorSummary>>(
        `/authors/search?${params}`,
        signal
    );
}

// Author details

export function getAuthorDetails(
    id: string,
    signal?: AbortSignal
): Promise<AuthorDetails> {
    return fetchBookData<AuthorDetails>(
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

    return fetchBookData<AuthorWorksResponse>(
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