import type { TMDBGenre } from "../types/tmdb.types";
import type { TMDBMovieDetails, TMDBMovieSummary, TMDBMovieCredits } from "../types/tmdb-movie.types";
import type { MovieDetails, MovieSearchResult, MovieContribution } from "../types/movie.types";
import { buildImageUrl, mapTMDBPerson } from "./tmdb.mapper";

export function mapTMDBMovie(movie: TMDBMovieDetails): MovieDetails {
    return {
        type: "movie",
        title: movie.title,
        description: movie.overview || null,
        image_url: buildImageUrl(movie.poster_path, "w500"),
        backdrop_url: buildImageUrl(movie.backdrop_path, "w1280"),
        release_date: movie.release_date || null,
        runtime: movie.runtime && movie.runtime > 0 ? movie.runtime : null,
        genres: movie.genres.map((genre) => genre.name),
        external_reference: {
            external_id: String(movie.id),
            external_type: "movie",
            source: "tmdb",
        },
    };
}

export function mapTMDBMovieSummary(
    movie: TMDBMovieSummary,
    genres: TMDBGenre[]
): MovieSearchResult {
    return {
        type: "movie",
        title: movie.title,
        description: movie.overview || null,
        image_url: buildImageUrl(movie.poster_path, "w500"),
        backdrop_url: buildImageUrl(movie.backdrop_path, "w1280"),
        release_date: movie.release_date || null,
        genres: genres
            .filter((genre) => movie.genre_ids.includes(genre.id))
            .map((genre) => genre.name),
        external_reference: {
            external_id: String(movie.id),
            external_type: "movie",
            source: "tmdb",
        },
    };
}

export function mapTMDBMovieCredits(
    credits: TMDBMovieCredits
): MovieContribution[] {
    const contributions: MovieContribution[] = [];

    const cast = [...credits.cast].sort(
        (a, b) => a.order - b.order
    );

    for (const actor of cast) {
        contributions.push({
            contributor: mapTMDBPerson(actor),
            role: "actor",
            character: actor.character || null,
        });
    }

    for (const member of credits.crew) {
        if (member.job === "Director") {
            contributions.push({
                contributor: mapTMDBPerson(member),
                role: "director",
                character: null,
            });
        }

        if (["Writer", "Screenplay", "Story", "Co-Writer"].includes(member.job)) {
            contributions.push({
                contributor: mapTMDBPerson(member),
                role: "writer",
                character: null,
            });
        }
    }

    return contributions;
}