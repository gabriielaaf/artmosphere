// Common types

export interface PaginatedResponse<T> {
    page: number;
    total_pages: number;
    total_results: number;
    results: T[];
}

export interface MediaGenre {
    id: number;
    name: string;
}

interface MediaSummary {
    id: number;
    title: string;
    description: string | null;
    image_url: string | null;
    backdrop_url: string | null;
    release_date: string | null;
    genres: string[];
}

interface MediaContributor {
    id: number;
    name: string;
    description: string | null;
    image_url: string | null;
    type: "person" | "group" | "other";
}

// Movies

export interface MovieSummary extends MediaSummary {
    type: "movie";
}

export interface MovieDetails extends MovieSummary {
    runtime: number | null;
}

export type MovieListResponse = PaginatedResponse<MovieSummary>;

export type MovieGenre = MediaGenre;

export type MovieContributor = MediaContributor;

export interface MovieContribution {
    contributor: MovieContributor;
    role: "actor" | "director" | "writer";
    character: string | null;
}

export interface MovieCreditsResponse {
    id: number;
    contributions: MovieContribution[];
}

// Series

export interface SeriesSummary extends MediaSummary {
    type: "tv_show";
}

export interface SeriesDetails extends SeriesSummary {
    runtime: number | null;
    seasons: number | null;
    episodes: number | null;
    status: string | null;
    creators: SeriesContributor[];
}

export type SeriesListResponse = PaginatedResponse<SeriesSummary>;

export type SeriesGenre = MediaGenre;

export type SeriesContributor = MediaContributor;

export interface SeriesContribution {
    contributor: SeriesContributor;
    role: "actor" | "creator";
    character: string | null;
}

export interface SeriesCreditsResponse {
    id: number;
    contributions: SeriesContribution[];
}

// Music

export type MusicCategory = "artists" | "albums" | "tracks";

export interface MusicArtistReference {
    id: string;
    name: string;
    type: "artist";
    spotify_url: string;
}

export interface ArtistSummary extends MusicArtistReference {
    image_url: string | null;
    genres: string[];
}

export interface ArtistBiography {
    description: string;
    source_url: string;
}

export interface AlbumSummary {
    id: string;
    type: "album";
    title: string;
    album_type: "album" | "single" | "compilation";
    image_url: string | null;
    release_date: string;
    release_date_precision: "year" | "month" | "day";
    total_tracks: number;
    artists: MusicArtistReference[];
    spotify_url: string;
}

export interface TrackAlbumReference {
    id: string;
    title: string;
    image_url: string | null;
    spotify_url: string;
}

export interface TrackSummary {
    id: string;
    type: "track";
    title: string;
    duration: number;
    explicit: boolean;
    disc_number: number;
    track_number: number;
    image_url: string | null;
    release_date: string;
    artists: MusicArtistReference[];
    album: TrackAlbumReference;
    spotify_url: string;
}

export type MusicSearchItem =
    | ArtistSummary
    | AlbumSummary
    | TrackSummary;

export type MusicListResponse<T = MusicSearchItem> = PaginatedResponse<T>;

export type AlbumTrack = Omit<
    TrackSummary,
    "image_url" | "release_date" | "album"
>;

// Books

export interface BookAuthorReference {
    id: string | null;
    name: string | null;
}

export interface BookSummary {
    id: string;
    type: "book";
    title: string;
    image_url: string | null;
    release_date: string | null;
    authors: BookAuthorReference[];
}

export interface BookDetails extends BookSummary {
    subtitle: string | null;
    description: string | null;
    genres: string[];
    edition_count: number | null;
    languages: string[];
    number_of_pages_median: number | null;
}

// Authors

export interface AuthorSummary {
    id: string;
    name: string;
    image_url: string | null;
    birth_date: string | null;
    death_date: string | null;
    top_work: string | null;
    work_count: number | null;
}

export interface AuthorDetails {
    id: string;
    name: string;
    description: string | null;
    image_url: string | null;
    type: "person" | "group" | "other";
    birth_date: string | null;
    death_date: string | null;
    alternate_names: string[];
}

export type BookListResponse<T = BookSummary> = PaginatedResponse<T>;

export interface AuthorWorksResponse extends BookListResponse {
    id: string;
}