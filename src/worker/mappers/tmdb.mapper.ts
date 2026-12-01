import type { TMDBMovieDetails } from "../types/tmdb.types";
import type { Movie } from "../types/cultural.types";

const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p";

function buildImageUrl(path: string | null, size: string): string | null {
    if (!path) {
        return null;
    }

    return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
}

export function mapTMDBMovie(movie: TMDBMovieDetails): Movie {
    return {
        type: "movie",
        title: movie.title,
        description: movie.overview || null,
        image_url: buildImageUrl(movie.poster_path, "w500"),
        backdrop_url: buildImageUrl(movie.backdrop_path, "w1280"),
        release_date: movie.release_date || null,
        runtime: movie.runtime && movie.runtime > 0 ? movie.runtime : null,
        genres: movie.genres.map((genre) => genre.name),
    };
}