import { getTMDBDetails } from "../clients/tmdb.client";
import { buildImageUrl } from "../mappers/tmdb.mapper";

interface SeriesGenreArtwork {
    id: number | string;
    name: string;
    image_url: string | null;
    series_id: number | null;
    series_title: string | null;
}

const CACHE_KEY = "tmdb:v5:series-genre-artwork:en-US";
const PREVIOUS_CACHE_KEY = "tmdb:v4:series-genre-artwork:en-US";
const SELECTION_CACHE_KEY = "tmdb:series-genre-artwork:third-selection:en-US";

const CACHE_TTL = 24 * 60 * 60;
const RETRY_TTL = 5 * 60;

// Curated series for selected genres

const CURATED_SERIES = new Map<number | string, number[]>([
    [
        10759,
        [
            44217, // Vikings
            2288,  // Prison Break
        ],
    ],
    [
        "romance",
        [
            194766, // The Summer I Turned Pretty
            124834, // Heartstopper
        ],
    ],
]);

// Preserve previous artwork

async function getPreviousArtwork(
    env: Env
): Promise<SeriesGenreArtwork[]> {

    const saved = await env.CULTURAL_CACHE.get<SeriesGenreArtwork[]>(
        SELECTION_CACHE_KEY,
        "json"
    );

    if (saved !== null) {
        return saved;
    }

    const previous = await env.CULTURAL_CACHE.get<SeriesGenreArtwork[]>(
        PREVIOUS_CACHE_KEY,
        "json"
    );

    if (previous === null) {
        throw new Error(
            "Previous series genre artwork is unavailable"
        );
    }

    await env.CULTURAL_CACHE.put(
        SELECTION_CACHE_KEY,
        JSON.stringify(previous)
    );

    return previous;
}

// Get curated artwork

async function getCuratedArtwork(
    env: Env,
    genre: SeriesGenreArtwork,
    seriesIds: number[],
    usedSeriesIds: Set<number>,
    usedImages: Set<string>
): Promise<SeriesGenreArtwork | null> {

    for (const seriesId of seriesIds) {

        if (usedSeriesIds.has(seriesId)) {
            continue;
        }

        try {
            const series = await getTMDBDetails(
                env,
                "tv",
                seriesId
            );

            const imageUrl = buildImageUrl(
                series.backdrop_path,
                "w780"
            );

            if (
                !imageUrl ||
                usedImages.has(imageUrl)
            ) {
                continue;
            }

            return {
                ...genre,
                image_url: imageUrl,
                series_id: series.id,
                series_title: series.name,
            };

        } catch (error) {
            console.warn(
                "Curated series artwork failed",
                seriesId,
                error
            );
        }
    }

    return null;
}

// Get series genre artwork

export async function getSeriesGenreArtwork(
    env: Env
): Promise<SeriesGenreArtwork[]> {

    // Check cached artwork

    try {
        const cached = await env.CULTURAL_CACHE.get<SeriesGenreArtwork[]>(
            CACHE_KEY,
            "json"
        );

        if (cached !== null) {
            return cached;
        }

    } catch (error) {
        console.warn(
            "Series genre artwork cache read failed",
            error
        );
    }

    // Recover previous artwork

    const previous = await getPreviousArtwork(env);

    const usedSeriesIds = new Set<number>();
    const usedImages = new Set<string>();

    // Reserve all current series and images

    for (const genre of previous) {

        if (genre.series_id !== null) {
            usedSeriesIds.add(genre.series_id);
        }

        if (genre.image_url !== null) {
            usedImages.add(genre.image_url);
        }
    }

    const artwork: SeriesGenreArtwork[] = [];

    let incomplete = false;

    // Preserve approved genres and replace selected ones

    for (const genre of previous) {

        const seriesIds = CURATED_SERIES.get(genre.id);

        // Keep approved artwork unchanged

        if (!seriesIds) {
            artwork.push(genre);
            continue;
        }

        // Get curated artwork

        const replacement = await getCuratedArtwork(
            env,
            genre,
            seriesIds,
            usedSeriesIds,
            usedImages
        );

        if (!replacement) {
            incomplete = true;
            artwork.push(genre);
            continue;
        }

        // Reserve new artwork

        if (replacement.series_id !== null) {
            usedSeriesIds.add(replacement.series_id);
        }

        if (replacement.image_url !== null) {
            usedImages.add(replacement.image_url);
        }

        artwork.push(replacement);
    }

    // Sort alphabetically

    const result = artwork.sort(
        (a, b) => a.name.localeCompare(b.name, "en")
    );

    // Cache artwork

    try {
        await env.CULTURAL_CACHE.put(
            CACHE_KEY,
            JSON.stringify(result),
            {
                expirationTtl: incomplete
                    ? RETRY_TTL
                    : CACHE_TTL,
            }
        );

    } catch (error) {
        console.warn(
            "Series genre artwork cache write failed",
            error
        );
    }

    return result;
}