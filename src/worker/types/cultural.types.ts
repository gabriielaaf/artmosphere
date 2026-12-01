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

export interface ExternalReference {
    external_id: string;
    external_type: string;
    source: string;
}

export interface MovieSearchResult extends Omit<Movie, "runtime"> {
    external_reference: ExternalReference;
}

export interface MovieDetails extends Movie {
    external_reference: ExternalReference;
}

export interface Contributor {
    name: string;
    description: string | null;
    image_url: string | null;
    type: "person" | "group" | "other";
    external_reference: ExternalReference;
}

export interface MovieContribution {
    contributor: Contributor;
    role: "actor" | "director" | "writer";
    character: string | null;
}

export interface ContributionInput {
    contributor_id: number;
    role: string;
}

export interface StoredMovie extends Movie {
    id: number;
    external_references: ExternalReference[];
}

export interface StoredContributor extends Omit<Contributor, "external_reference"> {
    id: number;
}

export interface StoredMovieContribution {
    contributor: StoredContributor;
    role: string;
}