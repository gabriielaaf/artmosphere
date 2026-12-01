export type SpotifySearchType = "artist" | "album" | "track";

export interface SpotifyImage {
    url: string;
    height: number | null;
    width: number | null;
}

export interface SpotifyExternalUrls {
    spotify: string;
}

export interface SpotifyPaging<T> {
    items: T[];
    total: number;
    limit: number;
    offset: number;
    next: string | null;
    previous: string | null;
}

// Artists

export interface SpotifyArtistReference {
    id: string;
    name: string;
    type: "artist";
    external_urls: SpotifyExternalUrls;
}

export interface SpotifyArtist extends SpotifyArtistReference {
    images: SpotifyImage[];
    genres?: string[];
}

// Albums

export type SpotifyAlbumType =
    | "album"
    | "single"
    | "compilation";

export interface SpotifyAlbum {
    id: string;
    name: string;
    type: "album";
    album_type: SpotifyAlbumType;
    total_tracks: number;
    images: SpotifyImage[];
    release_date: string;
    release_date_precision: "year" | "month" | "day";
    artists: SpotifyArtistReference[];
    external_urls: SpotifyExternalUrls;
}

// Tracks

export interface SpotifyTrackReference {
    id: string;
    name: string;
    type: "track";
    duration_ms: number;
    explicit: boolean;
    disc_number: number;
    track_number: number;
    artists: SpotifyArtistReference[];
    external_urls: SpotifyExternalUrls;
}

export interface SpotifyTrack extends SpotifyTrackReference {
    album: SpotifyAlbum;
}

// Album details

export interface SpotifyAlbumDetails extends SpotifyAlbum {
    tracks: SpotifyPaging<SpotifyTrackReference>;
    genres?: string[];
}

// Search response

export interface SpotifySearchResponse {
    artists?: SpotifyPaging<SpotifyArtist>;
    albums?: SpotifyPaging<SpotifyAlbum>;
    tracks?: SpotifyPaging<SpotifyTrack>;
}