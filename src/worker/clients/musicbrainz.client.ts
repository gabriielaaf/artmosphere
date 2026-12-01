const MUSICBRAINZ_BASE_URL = "https://musicbrainz.org/ws/2";

const MUSICBRAINZ_USER_AGENT =
    "Artmosphere/0.1.0 (https://github.com/gabriielaaf/artmosphere)";

export class MusicBrainzRequestError extends Error {
    constructor(public readonly status: number | null) {
        super(
            status === null
                ? "MusicBrainz connection or response failure"
                : `MusicBrainz request failed: ${status}`
        );

        this.name = "MusicBrainzRequestError";
    }
}

export async function musicbrainzGet<T>(
    path: string,
    params: Record<string, string> = {}
): Promise<T> {
    const url = new URL(`${MUSICBRAINZ_BASE_URL}${path}`);

    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
    }

    url.searchParams.set("fmt", "json");

    try {
        const response = await fetch(url.toString(), {
            method: "GET",
            headers: {
                "User-Agent": MUSICBRAINZ_USER_AGENT,
                Accept: "application/json",
            },
            signal: AbortSignal.timeout(10000),
        });

        if (!response.ok) {
            throw new MusicBrainzRequestError(response.status);
        }

        return await response.json() as T;
    } catch (error) {
        if (error instanceof MusicBrainzRequestError) {
            throw error;
        }

        throw new MusicBrainzRequestError(null);
    }
}