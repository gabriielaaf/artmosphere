import type { CulturalItem, ExternalReference, Contributor, StoredContributor } from "./cultural.types";

export interface Book extends CulturalItem {
    type: "book";
}

export interface BookAuthorReference {
    external_reference: ExternalReference | null;
    name: string | null;
}

export interface BookDetails extends Book {
    external_reference: ExternalReference;
    subtitle: string | null;
    authors: BookAuthorReference[];
    edition_count: number | null;
    languages: string[];
    number_of_pages_median: number | null;
}

export type BookSearchResult = BookDetails;

export interface AuthorSearchResult {
    external_reference: ExternalReference;
    name: string;
    image_url: string | null;
    birth_date: string | null;
    death_date: string | null;
    top_work: string | null;
    top_subjects: string[];
    work_count: number | null;
}

export interface AuthorDetails extends Contributor {
    birth_date: string | null;
    death_date: string | null;
    alternate_names: string[];
}

export interface BookContribution {
    contributor: Contributor;
    role: "author";
}

export interface StoredBook extends Book {
    id: number;
    external_references: ExternalReference[];
}

export interface StoredBookContribution {
    contributor: StoredContributor;
    role: string;
}