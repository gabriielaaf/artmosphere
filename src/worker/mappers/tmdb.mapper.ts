import type { TMDBMovieDetails, TMDBMovieSummary, TMDBGenre, TMDBPerson, TMDBMovieCredits, TMDBTVShowDetails, TMDBTVShowSummary, TMDBTVShowCredits } from "../types/tmdb.types";
import type { MovieDetails, MovieSearchResult, Contributor, MovieContribution, TVShowDetails, TVShowSearchResult, TVShowContribution } from "../types/cultural.types";

const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p";


// Shared mappers

function buildImageUrl(path: string | null, size: string): string | null {
    if (!path) {
        return null;
    }

    return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
}

export function mapTMDBPerson(person: TMDBPerson): Contributor {
    return {
        name: person.name,
        description: null,
        image_url: buildImageUrl(person.profile_path, "w185"),
        type: "person",
        external_reference: {
            external_id: String(person.id),
            external_type: "person",
            source: "tmdb",
        },
    };
}


// Movies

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


// TV Shows

export function mapTMDBTVShow(
    tvShow: TMDBTVShowDetails
): TVShowDetails {
    return {
        type: "tv_show",
        title: tvShow.name,
        description: tvShow.overview || null,
        image_url: buildImageUrl(tvShow.poster_path, "w500"),
        backdrop_url: buildImageUrl(tvShow.backdrop_path, "w1280"),
        release_date: tvShow.first_air_date || null,
        runtime: tvShow.episode_run_time.find((runtime) => runtime > 0) ?? null,
        seasons: tvShow.number_of_seasons ?? null,
        episodes: tvShow.number_of_episodes ?? null,
        status: tvShow.status || null,
        genres: tvShow.genres.map((genre) => genre.name),
        external_reference: {
            external_id: String(tvShow.id),
            external_type: "tv",
            source: "tmdb",
        },
    };
}

export function mapTMDBTVShowSummary(
    tvShow: TMDBTVShowSummary,
    genres: TMDBGenre[]
): TVShowSearchResult {
    return {
        type: "tv_show",
        title: tvShow.name,
        description: tvShow.overview || null,
        image_url: buildImageUrl(tvShow.poster_path, "w500"),
        backdrop_url: buildImageUrl(tvShow.backdrop_path, "w1280"),
        release_date: tvShow.first_air_date || null,
        genres: genres
            .filter((genre) => tvShow.genre_ids.includes(genre.id))
            .map((genre) => genre.name),
        external_reference: {
            external_id: String(tvShow.id),
            external_type: "tv",
            source: "tmdb",
        },
    };
}

export function mapTMDBTVShowCreators(
    tvShow: TMDBTVShowDetails
): TVShowContribution[] {
    return tvShow.created_by.map((creator) => ({
        contributor: mapTMDBPerson(creator),
        role: "creator",
        character: null,
    }));
}

export function mapTMDBTVShowCredits(
    credits: TMDBTVShowCredits
): TVShowContribution[] {
    const contributions: TVShowContribution[] = [];

    const cast = [...credits.cast].sort(
        (a, b) => a.order - b.order
    );

    for (const actor of cast) {
        const contributor = mapTMDBPerson(actor);

        if (actor.roles.length === 0) {
            contributions.push({
                contributor,
                role: "actor",
                character: null,
            });

            continue;
        }

        for (const role of actor.roles) {
            contributions.push({
                contributor,
                role: "actor",
                character: role.character || null,
            });
        }
    }

    return contributions;
}