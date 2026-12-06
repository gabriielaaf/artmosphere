import type { CulturalItem, Contributor, ExternalReference } from "./cultural.types";

// Artists

export interface Artist extends Contributor {
    country: string | null;
    disambiguation: string | null;
    genres: string[];
}

export interface MusicContribution {
    contributor: Contributor;
    role: "artist";
    credited_name: string;
    join_phrase: string;
}

// Albums

export type AlbumType = "album" | "single" | "ep" | "other";

export interface Album extends CulturalItem {
    type: "album";
    album_type: AlbumType | null;
}

export interface AlbumDetails extends Album {
    external_reference: ExternalReference;
    artists: MusicContribution[];
}

export type AlbumSearchResult = AlbumDetails;

export interface StoredAlbum extends Omit<Album, "title"> {
    id: number;
    title: string | null;
    external_references: ExternalReference[];
}

// Tracks

export interface Track extends CulturalItem {
    type: "track";
    duration: number | null;
    version: string | null;
}

export interface TrackAlbumReference {
    external_reference: ExternalReference;
    title: string;
    image_url: string | null;
}

export interface TrackDetails extends Track {
    external_reference: ExternalReference;
    artists: MusicContribution[];
    albums: TrackAlbumReference[];
}

export type TrackSearchResult = TrackDetails;

export interface StoredTrack extends Omit<Track, "title"> {
    id: number;
    title: string | null;
    external_references: ExternalReference[];
}

export interface AlbumTrack {
    release_track_id: string;
    external_reference: ExternalReference;
    title: string;
    duration: number | null;
    disc_number: number;
    position: number;
    number: string;
    artists: MusicContribution[];
}

export interface AlbumTracklist {
    release_id: string;
    tracks: AlbumTrack[];
}