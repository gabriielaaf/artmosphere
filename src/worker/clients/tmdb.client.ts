const TMDB_BASE_URL = "https://api.themoviedb.org/3";

export class TMDBRequestError extends Error {
    constructor(public readonly status: number | null) {
        super(
            status === null
                ? "TMDB connection or response failure"
                : `TMDB request failed: ${status}`
        );

        this.name = "TMDBRequestError";
    }
}

export async function tmdbGet<T>(
    env: Env,
    path: string,
    params: Record<string, string> = {}
): Promise<T> {
    const url = new URL(`${TMDB_BASE_URL}${path}`);

    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
    }

    try {
        const response = await fetch(url.toString(), {
            method: "GET",
            headers: {
                Authorization: `Bearer ${env.TMDB_ACCESS_TOKEN}`,
                Accept: "application/json",
            },
        });

        if (!response.ok) {
            throw new TMDBRequestError(response.status);
        }

        return await response.json() as T;
    } catch (error) {
        if (error instanceof TMDBRequestError) {
            throw error;
        }

        throw new TMDBRequestError(null);
    }
}