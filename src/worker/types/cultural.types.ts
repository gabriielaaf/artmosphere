export interface CulturalItem {
    title: string;
    description: string | null;
    image_url: string | null;
    release_date: string | null;
    genres: string[];
}

export interface ExternalReference {
    external_id: string;
    external_type: string;
    source: string;
}

export interface Contributor {
    name: string;
    description: string | null;
    image_url: string | null;
    type: "person" | "group" | "other";
    external_reference: ExternalReference;
}

export interface ContributionInput {
    contributor_id: number;
    role: string;
}

export interface StoredContributor extends Omit<Contributor, "external_reference"> {
    id: number;
}