export interface TMDBGenre {
    id: number;
    name: string;
}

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

export interface TMDBGenreResponse {
    genres: TMDBGenre[];
}

export interface TMDBPerson {
    id: number;
    name: string;
    profile_path: string | null;
}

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

export type TMDBTrendingTimeWindow = "day" | "week";

export interface TMDBMovieDiscoverFilters {
    genreId?: number;
    year?: number;
    sortBy?: "popularity.desc" | "vote_average.desc" | "primary_release_date.desc";
}