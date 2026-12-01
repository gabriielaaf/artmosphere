const TMDB_BASE_URL = "https://api.themoviedb.org/3";

export async function tmdbGet<T>(
    env: Env,
    path: string,
    params: Record<string, string> = {}
): Promise<T> {
    const url = new URL(`${TMDB_BASE_URL}${path}`);

    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
    }

    const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
            Authorization: `Bearer ${env.TMDB_ACCESS_TOKEN}`,
            Accept: "application/json",
        },
    });

    if (!response.ok) {
        throw new Error(`TMDB request failed: ${response.status}`);
    }

    return await response.json() as T;
}