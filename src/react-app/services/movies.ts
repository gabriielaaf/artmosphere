export interface MovieSummary {
    id: number;
    type: "movie";
    title: string;
    description: string | null;
    image_url: string | null;
    backdrop_url: string | null;
    release_date: string | null;
    genres: string[];
}

export interface MovieListResponse {
    page: number;
    total_pages: number;
    total_results: number;
    results: MovieSummary[];
}

async function fetchMovies(
    path: string,
    signal?: AbortSignal
): Promise<MovieListResponse> {
    const response = await fetch(`/api/movies${path}`, {
        credentials: "same-origin",
        signal,
    });

    if (response.status === 401) {
        throw new Error("Please log in to discover movies.");
    }

    if (!response.ok) {
        throw new Error("Failed to load movies.");
    }

    return response.json();
}

export function getTrendingMovies(signal?: AbortSignal) {
    return fetchMovies("/trending", signal);
}

export function getPopularMovies(signal?: AbortSignal) {
    return fetchMovies("/popular", signal);
}

export function getTopRatedMovies(signal?: AbortSignal) {
    return fetchMovies("/top-rated", signal);
}