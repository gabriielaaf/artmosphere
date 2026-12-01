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