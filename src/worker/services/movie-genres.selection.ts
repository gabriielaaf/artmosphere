import type { TMDBGenre } from "../types/tmdb.types";

export interface MovieGenreArtwork extends TMDBGenre {
    image_url: string | null;
    movie_id: number | null;
    movie_title: string | null;
}

// Genres with approved artwork

export const APPROVED_GENRES = new Set<number>([
    12,     // Adventure
    10751,  // Family
    35,     // Comedy
    14,     // Fantasy
    80,     // Crime
    10402,  // Music
    878,    // Science Fiction
    27,     // Horror
]);

const PREVIOUS_CACHE_KEY = "tmdb:v2:movie-genre-artwork:en-US";
const SELECTION_CACHE_KEY = "tmdb:movie-genre-artwork:original-selection:en-US";

// Preserve the original genre artwork

export async function getPreviousMovieGenreArtwork(
    env: Env
): Promise<MovieGenreArtwork[]> {

    const saved = await env.CULTURAL_CACHE.get<MovieGenreArtwork[]>(
        SELECTION_CACHE_KEY,
        "json"
    );

    if (saved !== null) {
        return saved;
    }

    const previous = await env.CULTURAL_CACHE.get<MovieGenreArtwork[]>(
        PREVIOUS_CACHE_KEY,
        "json"
    );

    if (
        previous === null ||
        [...APPROVED_GENRES].some(id =>
            !previous.some(genre => genre.id === id && genre.image_url)
        )
    ) {
        throw new Error(
            "Original movie genre artwork is unavailable"
        );
    }

    await env.CULTURAL_CACHE.put(
        SELECTION_CACHE_KEY,
        JSON.stringify(previous)
    );

    return previous;
}