import type { CulturalItem, ExternalReference, Contributor, StoredContributor } from "./cultural.types";

export interface Series extends CulturalItem {
    type: "tv_show";
    runtime: number | null;
    seasons: number | null;
    episodes: number | null;
    status: string | null;
    backdrop_url: string | null;
}

export interface SeriesSearchResult extends Omit<Series, "runtime" | "seasons" | "episodes" | "status"> {
    external_reference: ExternalReference;
}

export interface SeriesDetails extends Series {
    external_reference: ExternalReference;
}

export interface SeriesContribution {
    contributor: Contributor;
    role: "actor" | "creator";
    character: string | null;
}

export interface StoredSeries extends Series {
    id: number;
    external_references: ExternalReference[];
}

export interface StoredSeriesContribution {
    contributor: StoredContributor;
    role: string;
}