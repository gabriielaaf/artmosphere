import type { TMDBGenre } from "../types/tmdb.types";
import type { TMDBSeriesDetails, TMDBSeriesSummary, TMDBSeriesCredits } from "../types/tmdb-series.types";
import type { SeriesDetails, SeriesSearchResult, SeriesContribution } from "../types/series.types";
import { buildImageUrl, mapTMDBPerson } from "./tmdb.mapper";

export function mapTMDBSeries(
    series: TMDBSeriesDetails
): SeriesDetails {
    return {
        type: "tv_show",
        title: series.name,
        description: series.overview || null,
        image_url: buildImageUrl(series.poster_path, "w500"),
        backdrop_url: buildImageUrl(series.backdrop_path, "w1280"),
        release_date: series.first_air_date || null,
        runtime: series.episode_run_time.find((runtime) => runtime > 0) ?? null,
        seasons: series.number_of_seasons ?? null,
        episodes: series.number_of_episodes ?? null,
        status: series.status || null,
        genres: series.genres.map((genre) => genre.name),
        external_reference: {
            external_id: String(series.id),
            external_type: "tv",
            source: "tmdb",
        },
    };
}

export function mapTMDBSeriesSummary(
    series: TMDBSeriesSummary,
    genres: TMDBGenre[]
): SeriesSearchResult {
    return {
        type: "tv_show",
        title: series.name,
        description: series.overview || null,
        image_url: buildImageUrl(series.poster_path, "w500"),
        backdrop_url: buildImageUrl(series.backdrop_path, "w1280"),
        release_date: series.first_air_date || null,
        genres: genres
            .filter((genre) => series.genre_ids.includes(genre.id))
            .map((genre) => genre.name),
        external_reference: {
            external_id: String(series.id),
            external_type: "tv",
            source: "tmdb",
        },
    };
}

export function mapTMDBSeriesCreators(
    series: TMDBSeriesDetails
): SeriesContribution[] {
    return series.created_by.map((creator) => ({
        contributor: mapTMDBPerson(creator),
        role: "creator",
        character: null,
    }));
}

export function mapTMDBSeriesCredits(
    credits: TMDBSeriesCredits
): SeriesContribution[] {
    const contributions: SeriesContribution[] = [];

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