type CulturalCategory = "movies" | "series" | "music" | "books";

const resourceNames: Record<CulturalCategory, string> = {
    movies: "movie",
    series: "series",
    music: "music",
    books: "book",
};

const CACHE_TTL = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;

interface CacheEntry {
    data: unknown;
    expiresAt: number;
}

interface PendingRequest {
    controller: AbortController;
    promise: Promise<unknown>;
    subscribers: number;
    abortTimer?: ReturnType<typeof setTimeout>;
}

const cache = new Map<string, CacheEntry>();
const pendingRequests = new Map<string, PendingRequest>();

let cacheGeneration = 0;

// Cache management

export function clearCulturalCache(): void {
    cache.clear();
    cacheGeneration++;

    for (const request of pendingRequests.values()) {
        clearTimeout(request.abortTimer);
        request.controller.abort();
    }

    pendingRequests.clear();
}

function getCacheKey(
    category: CulturalCategory,
    path: string
): string {
    const url = new URL(
        `/api/${category}${path}`,
        window.location.origin
    );

    url.searchParams.sort();

    return url.pathname + url.search;
}

function setCache(key: string, data: unknown): void {
    cache.delete(key);

    cache.set(key, {
        data,
        expiresAt: Date.now() + CACHE_TTL,
    });

    while (cache.size > MAX_CACHE_ENTRIES) {
        const oldestKey = cache.keys().next().value;

        if (oldestKey === undefined) break;

        cache.delete(oldestKey);
    }
}

// HTTP requests

async function requestData(
    category: CulturalCategory,
    key: string,
    signal: AbortSignal,
    generation: number
): Promise<unknown> {
    const response = await fetch(key, {
        credentials: "same-origin",
        signal,
        cache: "no-store",
    });

    if (response.status === 401) {
        if (generation === cacheGeneration) {
            clearCulturalCache();
        }

        throw new Error(
            `Please log in to discover ${category}.`
        );
    }

    if (response.status === 404) {
        throw new Error("Resource not found.");
    }

    if (response.status === 429) {
        throw new Error("Too many requests. Please try again later.");
    }

    if (response.status === 503) {
        throw new Error("Service temporarily unavailable.");
    }

    if (!response.ok) {
        throw new Error(
            `Failed to load ${resourceNames[category]} data.`
        );
    }

    const data: unknown = await response.json();

    signal.throwIfAborted();

    if (category !== "music" && generation === cacheGeneration) {
        setCache(key, data);
    }

    return data;
}

// Request subscriptions

function subscribe<T>(
    request: PendingRequest,
    signal?: AbortSignal
): Promise<T> {
    clearTimeout(request.abortTimer);

    request.subscribers++;

    return new Promise<T>((resolve, reject) => {
        let finished = false;

        function cleanup(): boolean {
            if (finished) return false;

            finished = true;

            signal?.removeEventListener("abort", onAbort);

            request.subscribers--;

            return true;
        }

        function onAbort(): void {
            if (!cleanup()) return;

            reject(
                signal?.reason ??
                new DOMException("Aborted", "AbortError")
            );

            if (request.subscribers === 0) {
                request.abortTimer = setTimeout(() => {
                    if (request.subscribers === 0) {
                        request.controller.abort();
                    }
                }, 0);
            }
        }

        signal?.addEventListener("abort", onAbort, {
            once: true,
        });

        request.promise.then(
            data => {
                if (cleanup()) {
                    resolve(data as T);
                }
            },
            error => {
                if (cleanup()) {
                    reject(error);
                }
            }
        );

        if (signal?.aborted) {
            onAbort();
        }
    });
}

// Public HTTP service

export async function fetchCulturalData<T>(
    category: CulturalCategory,
    path: string,
    signal?: AbortSignal
): Promise<T> {
    signal?.throwIfAborted();

    const cacheable = category !== "music";
    const key = getCacheKey(category, path);

    // Return cached data when available.

    if (cacheable) {
        const entry = cache.get(key);

        if (entry && entry.expiresAt > Date.now()) {
            cache.delete(key);
            cache.set(key, entry);

            return entry.data as T;
        }

        cache.delete(key);
    }

    // Reuse an existing request when available.

    let request = pendingRequests.get(key);

    if (!request || request.controller.signal.aborted) {
        const controller = new AbortController();

        const promise = requestData(
            category,
            key,
            controller.signal,
            cacheGeneration
        );

        const pending: PendingRequest = {
            controller,
            promise,
            subscribers: 0,
        };

        pendingRequests.set(key, pending);

        function cleanup(): void {
            clearTimeout(pending.abortTimer);

            if (pendingRequests.get(key) === pending) {
                pendingRequests.delete(key);
            }
        }

        void promise.then(cleanup, cleanup);

        request = pending;
    }

    return subscribe<T>(request, signal);
}