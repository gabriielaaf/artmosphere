    // Common types

export interface OpenLibraryKey {
    key: string;
}

export type OpenLibraryText = string | {
    type?: string;
    value: string;
};

// Book search

export interface OpenLibraryBookSummary {
    key: string;
    title: string;
    subtitle?: string;
    author_key?: string[];
    author_name?: string[];
    cover_i?: number;
    first_publish_year?: number;
    edition_count?: number;
    language?: string[];
    subject?: string[];
    number_of_pages_median?: number;
}

export interface OpenLibrarySearchResponse {
    numFound?: number;
    num_found?: number;
    start: number;
    docs: OpenLibraryBookSummary[];
}

// Work details

export interface OpenLibraryWorkAuthor {
    author: OpenLibraryKey;
    type?: OpenLibraryKey;
}

export interface OpenLibraryWork {
    key: string;
    title: string;
    subtitle?: string;
    description?: OpenLibraryText;
    first_publish_date?: string;
    covers?: number[];
    subjects?: string[];
    authors?: OpenLibraryWorkAuthor[];
}

// Author details

export interface OpenLibraryAuthor {
    key: string;
    name: string;
    personal_name?: string;
    fuller_name?: string;
    alternate_names?: string[];
    birth_date?: string;
    death_date?: string;
    bio?: OpenLibraryText;
    photos?: number[];
}

// Author search

export interface OpenLibraryAuthorSummary {
    key: string;
    name: string;
    birth_date?: string;
    death_date?: string;
    top_work?: string;
    top_subjects?: string[];
    work_count?: number;
}

export interface OpenLibraryAuthorSearchResponse {
    numFound: number;
    start: number;
    docs: OpenLibraryAuthorSummary[];
}

// Author bibliography

export interface OpenLibraryAuthorWorksResponse {
    size: number;
    entries: OpenLibraryWork[];
}

// Subject discovery

export interface OpenLibrarySubjectAuthor {
    key: string;
    name: string;
}

export interface OpenLibrarySubjectWork {
    key: string;
    title: string;
    cover_id?: number;
    first_publish_year?: number;
    edition_count?: number;
    authors?: OpenLibrarySubjectAuthor[];
    subject?: string[];
}

export interface OpenLibrarySubjectResponse {
    key: string;
    name: string;
    subject_type: string;
    work_count: number;
    works: OpenLibrarySubjectWork[];
}