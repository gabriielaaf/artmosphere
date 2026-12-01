export interface CulturalItem {
    title: string;
    description: string | null;
    image_url: string | null;
    release_date: string | null;
    genres: string[];
}

export interface Movie extends CulturalItem {
    type: "movie";
    runtime: number | null;
    backdrop_url: string | null;
}