import type { CulturalItem, ExternalReference, Contributor, StoredContributor } from "./cultural.types";

export interface Movie extends CulturalItem {
    type: "movie";
    runtime: number | null;
    backdrop_url: string | null;
}

export interface MovieSearchResult extends Omit<Movie, "runtime"> {
    external_reference: ExternalReference;
}

export interface MovieDetails extends Movie {
    external_reference: ExternalReference;
}

export interface MovieContribution {
    contributor: Contributor;
    role: "actor" | "director" | "writer";
    character: string | null;
}

export interface StoredMovie extends Movie {
    id: number;
    external_references: ExternalReference[];
}

export interface StoredMovieContribution {
    contributor: StoredContributor;
    role: string;
}