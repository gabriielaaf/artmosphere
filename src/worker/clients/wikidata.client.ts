const WIKIDATA_URL = "https://query.wikidata.org/sparql";
const COMMONS_URL = "https://commons.wikimedia.org/w/api.php";

const USER_AGENT = "Artmosphere/0.1.0 (https://github.com/gabriielaaf/artmosphere)";

const IMAGE_CACHE_TTL = 7 * 24 * 60 * 60;
const MISSING_IMAGE_CACHE_TTL = 24 * 60 * 60;
const REQUEST_TIMEOUT = 6000;

export interface ArtistImage {
    url: string;
    credit: string;
    license: string;
    license_url: string;
    source_url: string;
}

interface WikidataResponse {
    results: {
        bindings: {
            mbid: { value: string };
            image: { value: string };
        }[];
    };
}

interface CommonsImageInfo {
    thumburl?: string;
    descriptionurl?: string;
    extmetadata?: Record<string, { value: string }>;
}

interface CommonsResponse {
    error?: unknown;
    query?: {
        pages: {
            title: string;
            imageinfo?: CommonsImageInfo[];
        }[];
    };
}

interface CachedArtistImage {
    image: ArtistImage | null;
}

function cacheKey(artistId: string): string {
    return `artist-image:v1:${artistId}`;
}

async function fetchJson<T>(url: URL): Promise<T> {
    const response = await fetch(url.toString(), {
        headers: {
            "User-Agent": USER_AGENT,
            Accept: "application/json",
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });

    if (!response.ok) {
        throw new Error(`Image provider request failed: ${response.status}`);
    }

    return response.json() as Promise<T>;
}

// Find images using MusicBrainz identifiers

async function findArtistImages(
    artistIds: string[]
): Promise<Map<string, string>> {
    const values = artistIds
        .map(id => JSON.stringify(id))
        .join(" ");

    const query = `
        PREFIX wdt: <http://www.wikidata.org/prop/direct/>

        SELECT DISTINCT ?mbid ?image WHERE {
            VALUES ?mbid { ${values} }

            ?artist wdt:P434 ?mbid;
                    wdt:P18 ?image.
        }
    `;

    const url = new URL(WIKIDATA_URL);

    url.searchParams.set("query", query);
    url.searchParams.set("format", "json");

    const data = await fetchJson<WikidataResponse>(url);
    const images = new Map<string, string>();

    for (const binding of data.results.bindings) {
        const imageUrl = new URL(binding.image.value);
        const filename = decodeURIComponent(
            imageUrl.pathname.split("/").pop() ?? ""
        );

        if (filename && !images.has(binding.mbid.value)) {
            images.set(binding.mbid.value, `File:${filename}`);
        }
    }

    return images;
}

// Convert attribution metadata to plain text

async function plainText(value: string): Promise<string> {
    let result = "";

    const rewriter = new HTMLRewriter().onDocument({
        text(chunk) {
            result += chunk.text;
        },
    });

    await rewriter.transform(
        new Response(value, {
            headers: { "Content-Type": "text/html" },
        })
    ).text();

    return result.trim();
}

function normalizeFilename(filename: string): string {
    return filename.replace(/_/g, " ").normalize("NFC");
}

// Retrieve thumbnails and licensing information

async function getCommonsImages(
    filenames: string[]
): Promise<Map<string, ArtistImage>> {
    const images = new Map<string, ArtistImage>();

    if (filenames.length === 0) {
        return images;
    }

    const url = new URL(COMMONS_URL);

    url.search = new URLSearchParams({
        action: "query",
        format: "json",
        formatversion: "2",
        titles: [...new Set(filenames)].join("|"),
        prop: "imageinfo",
        iiprop: "url|extmetadata",
        iiurlwidth: "500",
        iiextmetadatalanguage: "en",
        iiextmetadatafilter: "Artist|Attribution|LicenseShortName|LicenseUrl",
    }).toString();

    const data = await fetchJson<CommonsResponse>(url);

    if (data.error || !data.query) {
        throw new Error("Invalid Wikimedia Commons response");
    }

    for (const page of data.query.pages) {
        const info = page.imageinfo?.[0];
        const metadata = info?.extmetadata;

        const license = metadata?.LicenseShortName?.value;
        const licenseUrl = metadata?.LicenseUrl?.value;

        const attribution =
            metadata?.Attribution?.value ||
            metadata?.Artist?.value;

        if (
            !info?.thumburl ||
            !info.descriptionurl ||
            !license ||
            !licenseUrl ||
            !attribution
        ) {
            continue;
        }

        // Initially support Creative Commons attribution licenses
        if (!/^CC BY(?:-SA)? \d+(?:\.\d+)?$/i.test(license)) {
            continue;
        }

        const credit = await plainText(attribution);

        if (!credit) continue;

        images.set(normalizeFilename(page.title), {
            url: info.thumburl,
            credit,
            license,
            license_url: licenseUrl,
            source_url: info.descriptionurl,
        });
    }

    return images;
}

// Public client

export async function getArtistImages(
    env: Env,
    artistIds: string[]
): Promise<Map<string, ArtistImage>> {
    const ids = [...new Set(artistIds)].filter(
        id => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)
    );

    const images = new Map<string, ArtistImage>();
    const missingIds: string[] = [];

    if (ids.length === 0) {
        return images;
    }

    // Read cached images

    try {
        const cached = await env.CULTURAL_CACHE.get<CachedArtistImage>(
            ids.map(cacheKey),
            "json"
        );

        for (const id of ids) {
            const entry = cached.get(cacheKey(id));

            if (!entry) {
                missingIds.push(id);
            } else if (entry.image) {
                images.set(id, entry.image);
            }
        }
    } catch (error) {
        console.warn("Artist image cache read failed:", error);
        missingIds.push(...ids);
    }

    if (missingIds.length === 0) {
        return images;
    }

    // Retrieve missing images in batches

    try {
        const filenames = await findArtistImages(missingIds);

        const commonsImages = await getCommonsImages(
            [...filenames.values()]
        );

        const writes = missingIds.map(async id => {
            const filename = filenames.get(id);

            const image = filename
                ? commonsImages.get(normalizeFilename(filename)) ?? null
                : null;

            if (image) {
                images.set(id, image);
            }

            await env.CULTURAL_CACHE.put(
                cacheKey(id),
                JSON.stringify({ image }),
                {
                    expirationTtl: image
                        ? IMAGE_CACHE_TTL
                        : MISSING_IMAGE_CACHE_TTL,
                }
            );
        });

        await Promise.allSettled(writes);
    } catch (error) {
        console.warn("Artist image retrieval failed:", error);
    }

    return images;
}