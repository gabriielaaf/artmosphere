// Shared types

export interface TMDBGenre {
    id: number;
    name: string;
}

export interface TMDBGenreResponse {
    genres: TMDBGenre[];
}

export interface TMDBPerson {
    id: number;
    name: string;
    profile_path: string | null;
}

export type TMDBTrendingTimeWindow = "day" | "week";


// Movies

export interface TMDBMovieDetails {
    id: number;
    title: string;
    overview: string | null;
    poster_path: string | null;
    backdrop_path: string | null;
    release_date: string | null;
    runtime: number | null;
    genres: TMDBGenre[];
}

export interface TMDBMovieSummary {
    id: number;
    title: string;
    overview: string | null;
    poster_path: string | null;
    backdrop_path: string | null;
    release_date: string | null;
    genre_ids: number[];
}

export interface TMDBMovieListResponse {
    page: number;
    results: TMDBMovieSummary[];
    total_pages: number;
    total_results: number;
}

export type TMDBMovieSearchResponse = TMDBMovieListResponse;

export interface TMDBCastMember extends TMDBPerson {
    character: string;
    order: number;
}

export interface TMDBCrewMember extends TMDBPerson {
    department: string;
    job: string;
}

export interface TMDBMovieCredits {
    id: number;
    cast: TMDBCastMember[];
    crew: TMDBCrewMember[];
}

export interface TMDBMovieDiscoverFilters {
    genreId?: number;
    year?: number;
    sortBy?: "popularity.desc" | "vote_average.desc" | "primary_release_date.desc";
}


// TV Shows

export interface TMDBTVShowDetails {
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

export interface TMDBTVShowSummary {
    id: number;
    name: string;
    overview: string | null;
    poster_path: string | null;
    backdrop_path: string | null;
    first_air_date: string | null;
    genre_ids: number[];
}

export interface TMDBTVShowListResponse {
    page: number;
    results: TMDBTVShowSummary[];
    total_pages: number;
    total_results: number;
}

export type TMDBTVShowSearchResponse = TMDBTVShowListResponse;

export interface TMDBTVShowCastRole {
    character: string;
    episode_count: number;
}

export interface TMDBTVShowCastMember extends TMDBPerson {
    roles: TMDBTVShowCastRole[];
    total_episode_count: number;
    order: number;
}

export interface TMDBTVShowCredits {
    id: number;
    cast: TMDBTVShowCastMember[];
}

export interface TMDBTVShowDiscoverFilters {
    genreId?: number;
    year?: number;
    sortBy?: "popularity.desc" | "vote_average.desc" | "first_air_date.desc";
}