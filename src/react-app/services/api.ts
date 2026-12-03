type CulturalCategory = "movies" | "series" | "music" | "books";

const resourceNames: Record<CulturalCategory, string> = {
    movies: "movie",
    series: "series",
    music: "music",
    books: "book",
};

export async function fetchCulturalData<T>(
    category: CulturalCategory,
    path: string,
    signal?: AbortSignal
): Promise<T> {
    const response = await fetch(`/api/${category}${path}`, {
        credentials: "same-origin",
        signal,
    });

    if (response.status === 401) {
        throw new Error(`Please log in to discover ${category}.`);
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
        throw new Error(`Failed to load ${resourceNames[category]} data.`);
    }

    return response.json();
}