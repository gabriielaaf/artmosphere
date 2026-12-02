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