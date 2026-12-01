import type { TMDBGenre, TMDBPerson } from "./tmdb.types";

export interface TMDBSeriesDetails {
    id: number;
    name: string;
    overview: string | null;
    poster_path: string | null;
    backdrop_path: string | null;
    first_air_date: string | null;
    episode_run_time: number[];
    number_of_seasons: number;
    number_of_episodes: number;
    status: string | null;
    genres: TMDBGenre[];
    created_by: TMDBPerson[];
}

export interface TMDBSeriesSummary {
    id: number;
    name: string;
    overview: string | null;
    poster_path: string | null;
    backdrop_path: string | null;
    first_air_date: string | null;
    genre_ids: number[];
}

export interface TMDBSeriesListResponse {
    page: number;
    results: TMDBSeriesSummary[];
    total_pages: number;
    total_results: number;
}

export type TMDBSeriesSearchResponse = TMDBSeriesListResponse;

export interface TMDBSeriesCastRole {
    character: string;
    episode_count: number;
}

export interface TMDBSeriesCastMember extends TMDBPerson {
    roles: TMDBSeriesCastRole[];
    total_episode_count: number;
    order: number;
}

export interface TMDBSeriesCredits {
    id: number;
    cast: TMDBSeriesCastMember[];
}

export interface TMDBSeriesDiscoverFilters {
    genreId?: number;
    year?: number;
    sortBy?: "popularity.desc" | "vote_average.desc" | "first_air_date.desc";
}