import type { OpenLibrarySearchResponse, OpenLibraryWork, OpenLibraryAuthor, OpenLibraryAuthorSearchResponse, OpenLibraryAuthorWorksResponse, OpenLibrarySubjectResponse } from "../types/openlibrary.types";

export interface CulturalRefreshJob {
    path: "/search.json" | "/search/authors.json";
    params: Record<string, string>;
}

interface CacheMetadata {
    freshUntil: number;
}

const SEARCH_FRESH_TTL = 15 * 60;
const SEARCH_STALE_TTL = 60 * 60;

function isSearchPath(
    path: string
): path is CulturalRefreshJob["path"] {
    return path === "/search.json" ||
        path === "/search/authors.json";
}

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
    params: Record<string, string> = {},
    ctx?: Pick<ExecutionContext, "waitUntil">,
    refresh = false
): Promise<T> {
    const url = new URL(`${OPEN_LIBRARY_BASE_URL}${path}`);

    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
    }

    const cacheKey = await getCacheKey(url);

    const refreshable = isSearchPath(path) &&
        (ctx !== undefined || refresh);

    // Check the cultural cache.

    try {
        const cached = await env.CULTURAL_CACHE.getWithMetadata<T, CacheMetadata>(
            cacheKey,
            "json"
        );

        if (cached.value !== null) {
            const stale = refreshable &&
                cached.metadata !== null &&
                cached.metadata.freshUntil <= Date.now();

            // Fresh data does not require an upstream request.

            if (!stale) {
                return cached.value;
            }

            // Return stale data and schedule a background refresh.

            if (!refresh && ctx && isSearchPath(path)) {
                const job: CulturalRefreshJob = {
                    path,
                    params,
                };

                ctx.waitUntil(
                    env.CULTURAL_REFRESH_QUEUE.send(job)
                        .then(() => {
                            console.info("Cultural refresh queued");
                        })
                        .catch(error => {
                            console.warn("Unable to queue cultural refresh", error);
                        })
                );

                return cached.value;
            }
        }
    } catch (error) {
        if (refresh) {
            throw error;
        }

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

        // Store the successful response.

        const cacheWrite = env.CULTURAL_CACHE.put(
            cacheKey,
            JSON.stringify(data),
            {
                expirationTtl: refreshable
                    ? SEARCH_STALE_TTL
                    : getCacheTTL(path),

                metadata: refreshable
                    ? {
                        freshUntil: Date.now() +
                            SEARCH_FRESH_TTL * 1000,
                    }
                    : undefined,
            }
        ).catch(error => {
            if (refresh) {
                throw error;
            }

            console.warn("Open Library cache write failed", error);
        });

        // Interactive requests do not need to wait for the cache write.

        if (ctx) {
            ctx.waitUntil(cacheWrite);
        } else {
            await cacheWrite;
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
    page = 1,
    ctx?: Pick<ExecutionContext, "waitUntil">
): Promise<OpenLibrarySearchResponse> {
    return openLibraryGet<OpenLibrarySearchResponse>(
        env,
        "/search.json",
        {
            q: query,
            fields: BOOK_SEARCH_FIELDS,
            page: String(page),
            limit: String(BOOK_PAGE_SIZE),
        },
        ctx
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
    page = 1,
    ctx?: Pick<ExecutionContext, "waitUntil">
): Promise<OpenLibraryAuthorSearchResponse> {
    return openLibraryGet<OpenLibraryAuthorSearchResponse>(
        env,
        "/search/authors.json",
        {
            q: query,
            ...getPaginationParams(page),
        },
        ctx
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

export async function refreshOpenLibrarySearch(
    env: Env,
    job: CulturalRefreshJob
): Promise<void> {
    if (!job || !isSearchPath(job.path)) {
        console.warn("Invalid cultural refresh job");
        return;
    }

    await openLibraryGet(
        env,
        job.path,
        job.params,
        undefined,
        true
    );
}