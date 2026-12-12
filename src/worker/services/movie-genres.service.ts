import { discoverTMDBMovieArtwork, getTMDBGenres } from "../clients/tmdb.client";
import { buildImageUrl } from "../mappers/tmdb.mapper";
import { APPROVED_GENRES, getPreviousMovieGenreArtwork } from "./movie-genres.selection";
import type { MovieGenreArtwork } from "./movie-genres.selection";
import type { TMDBMovieSummary } from "../types/tmdb-movie.types";

const CACHE_KEY = "tmdb:v4:movie-genre-artwork:en-US";
const CACHE_TTL = 24 * 60 * 60;
const RETRY_TTL = 5 * 60;

// Find a replacement movie

async function getReplacement(
    env: Env,
    genreId: number,
    usedMovieIds: Set<number>,
    usedImages: Set<string>
): Promise<TMDBMovieSummary | undefined> {

    function findCandidate(movies: TMDBMovieSummary[]) {
        return movies.find(movie => {
            const imageUrl = buildImageUrl(
                movie.backdrop_path,
                "w780"
            );

            return (
                imageUrl !== null &&
                !usedMovieIds.has(movie.id) &&
                !usedImages.has(imageUrl)
            );
        });
    }

    // Search popular and well-rated movies

    const primary = await discoverTMDBMovieArtwork(
        env,
        genreId
    );

    const candidate = findCandidate(primary.results);

    if (candidate) {
        return candidate;
    }

    // Relax criteria for less popular genres

    const fallback = await discoverTMDBMovieArtwork(
        env,
        genreId,
        100,
        6.5
    );

    return findCandidate(fallback.results);
}

// Get movie genre artwork

export async function getMovieGenreArtwork(
    env: Env
): Promise<MovieGenreArtwork[]> {

    // Check cached artwork

    const cached = await env.CULTURAL_CACHE.get<MovieGenreArtwork[]>(
        CACHE_KEY,
        "json"
    );

    if (cached !== null) {
        return cached;
    }

    // Recover previous artwork

    const baseline = await getPreviousMovieGenreArtwork(env);

    // Get available movie genres

    const { genres } = await getTMDBGenres(
        env,
        "movie"
    );

    const previous = new Map(
        baseline.map(item => [item.id, item])
    );

    const usedMovieIds = new Set<number>();
    const usedImages = new Set<string>();

    // Reserve all previous movies and images

    for (const item of baseline) {
        if (item.movie_id !== null) {
            usedMovieIds.add(item.movie_id);
        }

        if (item.image_url !== null) {
            usedImages.add(item.image_url);
        }
    }

    const artwork: MovieGenreArtwork[] = [];

    let incomplete = false;

    // Select artwork for each genre

    for (const genre of genres) {
        const old = previous.get(genre.id);

        // Preserve approved artwork

        if (APPROVED_GENRES.has(genre.id) && old) {
            artwork.push({
                ...old,
                ...genre,
            });

            continue;
        }

        // Find replacement artwork

        let movie: TMDBMovieSummary | undefined;

        try {
            movie = await getReplacement(
                env,
                genre.id,
                usedMovieIds,
                usedImages
            );

        } catch (error) {
            console.warn(
                "Movie genre artwork replacement failed",
                genre.id,
                error
            );
        }

        // Preserve previous artwork if no replacement exists

        if (!movie) {
            incomplete = true;

            artwork.push({
                ...genre,
                image_url: old?.image_url ?? null,
                movie_id: old?.movie_id ?? null,
                movie_title: old?.movie_title ?? null,
            });

            continue;
        }

        // Build replacement image URL

        const imageUrl = buildImageUrl(
            movie.backdrop_path,
            "w780"
        );

        // Prevent duplicate movies and images

        usedMovieIds.add(movie.id);

        if (imageUrl !== null) {
            usedImages.add(imageUrl);
        }

        // Save replacement artwork

        artwork.push({
            ...genre,
            image_url: imageUrl,
            movie_id: movie.id,
            movie_title: movie.title,
        });
    }

    // Cache updated artwork

    try {
        await env.CULTURAL_CACHE.put(
            CACHE_KEY,
            JSON.stringify(artwork),
            {
                expirationTtl: incomplete
                    ? RETRY_TTL
                    : CACHE_TTL,
            }
        );

    } catch (error) {
        console.warn(
            "Movie genre artwork cache write failed",
            error
        );
    }

    return artwork;
}