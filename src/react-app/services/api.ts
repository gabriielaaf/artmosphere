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

const cache = new Map<string, CacheEntry>();

let cacheGeneration = 0;

// Cache management

export function clearCulturalCache(): void {
    cache.clear();
    cacheGeneration++;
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

// HTTP service

export async function fetchCulturalData<T>(
    category: CulturalCategory,
    path: string,
    signal?: AbortSignal
): Promise<T> {
    signal?.throwIfAborted();

    const cacheable = category !== "music";
    const key = getCacheKey(category, path);
    const generation = cacheGeneration;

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

    // Retrieve fresh data.

    const response = await fetch(key, {
        credentials: "same-origin",
        signal,
        cache: "no-store",
    });

    if (response.status === 401) {
        clearCulturalCache();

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

    const data = await response.json() as T;

    signal?.throwIfAborted();

    // Cache successful responses only.

    if (cacheable && generation === cacheGeneration) {
        setCache(key, data);
    }

    return data;
}