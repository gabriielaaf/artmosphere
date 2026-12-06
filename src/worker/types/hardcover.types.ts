export type HardcoverSearchType = "book" | "author";

export interface HardcoverImage {
    id?: number;
    url?: string | null;
    width?: number;
    height?: number;
}

export interface HardcoverAuthorReference {
    id: number;
    name: string;
    slug: string;
    image?: HardcoverImage | null;
}

export interface HardcoverContribution {
    author: HardcoverAuthorReference | null;
    contribution?: string | null;
    contributor_role_name?: string | null;
    primary?: boolean;
}

export interface HardcoverBookDocument {
    id: string;
    slug: string;
    title: string;
    subtitle?: string | null;
    description?: string | null;
    image?: HardcoverImage | null;
    author_names?: string[];
    contributions?: HardcoverContribution[];
    release_date?: string | null;
    release_year?: number | null;
    pages?: number | null;
    genres?: string[];
    rating?: number | null;
    ratings_count?: number;
    users_count?: number;
    alternative_titles?: string[];
    isbns?: string[];
}

export interface HardcoverAuthorDocument {
    id: string;
    slug: string;
    name: string;
    image?: HardcoverImage | null;
    books_count?: number;
    alternate_names?: string[];
}

export interface HardcoverSearchHit<T> {
    document: T;
}

export interface HardcoverSearchResults<T> {
    found: number;
    page: number;
    hits: HardcoverSearchHit<T>[];
    search_time_ms?: number;
    search_cutoff?: boolean;
}

export interface HardcoverSearchResponse<T> {
    search: {
        ids: number[] | null;
        results: HardcoverSearchResults<T> | null;
        error?: string | null;
    } | null;
}

export interface HardcoverGraphQLError {
    message: string;
    extensions?: {
        code?: string;
    };
}

export interface HardcoverGraphQLResponse<T> {
    data?: T | null;
    errors?: HardcoverGraphQLError[];
}

export interface HardcoverBookRecord extends Omit<HardcoverBookDocument, "id" | "title" | "slug"> {
    id: number;
    title: string | null;
    slug: string | null;
    editions_count: number;
    cached_tags?: unknown;
}

export interface HardcoverAuthorRecord {
    id: number;
    name: string;
    slug: string | null;
    bio: string | null;
    image: HardcoverImage | null;
    born_date: string | null;
    born_year: number | null;
    death_date: string | null;
    death_year: number | null;
    alternate_names: string[] | null;
    books_count: number;
}

export interface HardcoverBookDetailsResponse {
    books_by_pk: HardcoverBookRecord | null;
}

export interface HardcoverAuthorDetailsResponse {
    authors_by_pk: HardcoverAuthorRecord | null;
}

export interface HardcoverAuthorWorksResponse {
    books: HardcoverBookRecord[];
    books_aggregate: {
        aggregate: {
            count: number;
        } | null;
    };
}