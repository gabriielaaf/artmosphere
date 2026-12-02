import type { OpenLibrarySearchResponse, OpenLibraryWork, OpenLibraryAuthor, OpenLibraryAuthorSearchResponse, OpenLibraryAuthorWorksResponse, OpenLibrarySubjectResponse } from "../types/openlibrary.types";

const OPEN_LIBRARY_BASE_URL = "https://openlibrary.org";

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

    const cacheKey = await getCacheKey(url);

    // Check the cultural cache.
    try {
        const cached = await env.CULTURAL_CACHE.get<T>(
            cacheKey,
            "json"
        );

        if (cached !== null) {
            return cached;
        }
    } catch (error) {
        console.warn("Open Library cache read failed", error);
    }

    // Use the shared rate limiter.
    const limiter = env.OPEN_LIBRARY_LIMITER.get(
        env.OPEN_LIBRARY_LIMITER.idFromName("global")
    );

    try {
        let response = await limiter.fetch(url.toString());

        const retryMs = Number(
            response.headers.get("X-Artmosphere-Retry-Ms")
        );

        // Retry once if a local request slot becomes available shortly.
        if (
            response.status === 429 &&
            retryMs > 0 &&
            retryMs <= 1200
        ) {
            await new Promise<void>((resolve) =>
                setTimeout(resolve, retryMs + 50)
            );

            response = await limiter.fetch(url.toString());
        }

        if (!response.ok) {
            throw new OpenLibraryRequestError(response.status);
        }

        const data = await response.json() as T;

        // Cache successful responses only.
        try {
            await env.CULTURAL_CACHE.put(
                cacheKey,
                JSON.stringify(data),
                {
                    expirationTtl: getCacheTTL(path),
                }
            );
        } catch (error) {
            console.warn("Open Library cache write failed", error);
        }

        return data;
    } catch (error) {
        if (error instanceof OpenLibraryRequestError) {
            throw error;
        }

        throw new OpenLibraryRequestError(null);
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

const SEARCH_CACHE_TTL = 15 * 60;
const SUBJECT_CACHE_TTL = 60 * 60;
const DETAILS_CACHE_TTL = 24 * 60 * 60;

function getCacheTTL(path: string): number {
    if (path.startsWith("/search")) {
        return SEARCH_CACHE_TTL;
    }

    if (path.startsWith("/subjects/")) {
        return SUBJECT_CACHE_TTL;
    }

    return DETAILS_CACHE_TTL;
}

async function getCacheKey(url: URL): Promise<string> {
    const normalized = new URL(url.toString());

    normalized.searchParams.sort();

    const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(normalized.toString())
    );

    const hash = Array.from(
        new Uint8Array(digest),
        (byte) => byte.toString(16).padStart(2, "0")
    ).join("");

    return `openlibrary:v1:${hash}`;
}