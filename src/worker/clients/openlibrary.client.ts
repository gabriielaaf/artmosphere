import type { OpenLibrarySearchResponse, OpenLibraryWork, OpenLibraryAuthor, OpenLibraryAuthorSearchResponse, OpenLibraryAuthorWorksResponse, OpenLibrarySubjectResponse } from "../types/openlibrary.types";

const OPEN_LIBRARY_BASE_URL = "https://openlibrary.org";
const REQUEST_TIMEOUT = 8000;

export class OpenLibraryRequestError extends Error {
    constructor(public readonly status: number | null) {
        super(
            status === null
                ? "Open Library connection or response failure"
                : `Open Library request failed: ${status}`
        );

        this.name = "OpenLibraryRequestError";
    }
}

export async function openLibraryGet<T>(
    env: Env,
    path: string,
    params: Record<string, string> = {}
): Promise<T> {
    const url = new URL(`${OPEN_LIBRARY_BASE_URL}${path}`);

    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
    }

    const controller = new AbortController();

    const timeout = setTimeout(() => {
        controller.abort();
    }, REQUEST_TIMEOUT);

    try {
        const response = await fetch(url.toString(), {
            method: "GET",
            headers: {
                Accept: "application/json",
                "User-Agent": `Artmosphere (${env.OPEN_LIBRARY_CONTACT})`,
            },
            signal: controller.signal,
        });

        if (!response.ok) {
            throw new OpenLibraryRequestError(response.status);
        }

        return await response.json() as T;
    } catch (error) {
        if (error instanceof OpenLibraryRequestError) {
            throw error;
        }

        throw new OpenLibraryRequestError(null);
    } finally {
        clearTimeout(timeout);
    }
}

export const BOOK_PAGE_SIZE = 20;
export const BOOK_MAX_PAGES = 100;

const BOOK_SEARCH_FIELDS = [
    "key",
    "title",
    "subtitle",
    "author_key",
    "author_name",
    "cover_i",
    "first_publish_year",
    "edition_count",
    "language",
    "subject",
    "number_of_pages_median",
].join(",");

function getPaginationParams(
    page: number,
    limit = BOOK_PAGE_SIZE
): Record<string, string> {
    return {
        limit: String(limit),
        offset: String((page - 1) * limit),
    };
}

// Books

export function searchOpenLibraryBooks(
    env: Env,
    query: string,
    page = 1
): Promise<OpenLibrarySearchResponse> {
    return openLibraryGet<OpenLibrarySearchResponse>(
        env,
        "/search.json",
        {
            q: query,
            fields: BOOK_SEARCH_FIELDS,
            page: String(page),
            limit: String(BOOK_PAGE_SIZE),
        }
    );
}

export function getOpenLibraryWork(
    env: Env,
    id: string
): Promise<OpenLibraryWork> {
    return openLibraryGet<OpenLibraryWork>(
        env,
        `/works/${encodeURIComponent(id)}.json`
    );
}

// Subjects

export function getOpenLibrarySubject(
    env: Env,
    subject: string,
    page = 1
): Promise<OpenLibrarySubjectResponse> {
    return openLibraryGet<OpenLibrarySubjectResponse>(
        env,
        `/subjects/${encodeURIComponent(subject)}.json`,
        getPaginationParams(page)
    );
}

// Authors

export function searchOpenLibraryAuthors(
    env: Env,
    query: string,
    page = 1
): Promise<OpenLibraryAuthorSearchResponse> {
    return openLibraryGet<OpenLibraryAuthorSearchResponse>(
        env,
        "/search/authors.json",
        {
            q: query,
            ...getPaginationParams(page),
        }
    );
}

export function getOpenLibraryAuthor(
    env: Env,
    id: string
): Promise<OpenLibraryAuthor> {
    return openLibraryGet<OpenLibraryAuthor>(
        env,
        `/authors/${encodeURIComponent(id)}.json`
    );
}

export function getOpenLibraryAuthorWorks(
    env: Env,
    id: string,
    page = 1
): Promise<OpenLibraryAuthorWorksResponse> {
    return openLibraryGet<OpenLibraryAuthorWorksResponse>(
        env,
        `/authors/${encodeURIComponent(id)}/works.json`,
        getPaginationParams(page)
    );
}

// Batch author lookup

export function getOpenLibraryAuthorReferences(
    env: Env,
    ids: string[]
): Promise<OpenLibraryAuthorSearchResponse> {
    const keys = ids.map((id) => `/authors/${id}`);

    return openLibraryGet<OpenLibraryAuthorSearchResponse>(
        env,
        "/search/authors.json",
        {
            q: `key:(${keys.join(" OR ")})`,
            limit: String(ids.length),
        }
    );
}