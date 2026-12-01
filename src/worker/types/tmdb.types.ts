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