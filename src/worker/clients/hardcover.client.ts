import type { HardcoverGraphQLResponse, HardcoverSearchResponse, HardcoverSearchResults, HardcoverSearchType, HardcoverBookDocument, HardcoverAuthorDocument, HardcoverBookDetailsResponse, HardcoverAuthorDetailsResponse, HardcoverAuthorWorksResponse } from "../types/hardcover.types";
const HARDCOVER_API_URL = "https://api.hardcover.app/v1/graphql";
const REQUEST_TIMEOUT = 8000;

export const HARDCOVER_PAGE_SIZE = 20;
export const BOOK_MAX_PAGES = 100;

export class HardcoverRequestError extends Error {
    constructor(
        public readonly status: number | null,
        message?: string
    ) {
        super(
            message ??
            (status === null
                ? "Hardcover connection or response failure"
                : `Hardcover request failed: ${status}`)
        );

        this.name = "HardcoverRequestError";
    }
}

// GraphQL client

export async function hardcoverQuery<T>(
    env: Env,
    query: string,
    variables: Record<string, unknown> = {}
): Promise<T> {
    try {
        const response = await fetch(HARDCOVER_API_URL, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${env.HARDCOVER_API_TOKEN}`,
                "Content-Type": "application/json",
                Accept: "application/json",
                "User-Agent": "Artmosphere",
            },
            body: JSON.stringify({
                query,
                variables,
            }),
            signal: AbortSignal.timeout(REQUEST_TIMEOUT),
        });

        if (!response.ok) {
            throw new HardcoverRequestError(response.status);
        }

        const result = await response.json() as HardcoverGraphQLResponse<T>;

        if (result.errors?.length) {
            throw new HardcoverRequestError(
                response.status,
                result.errors.map(error => error.message).join("; ")
            );
        }

        if (result.data === undefined || result.data === null) {
            throw new HardcoverRequestError(
                response.status,
                "Invalid Hardcover response"
            );
        }

        return result.data;
    } catch (error) {
        if (error instanceof HardcoverRequestError) {
            throw error;
        }

        console.error("Hardcover request failed:", error);

        throw new HardcoverRequestError(null);
    }
}

// Search

const SEARCH_QUERY = `
    query Search(
        $query: String!,
        $type: String!,
        $page: Int!,
        $limit: Int!,
        $filter: String,
        $sort: String
    ) {
        search(
            query: $query,
            query_type: $type,
            page: $page,
            per_page: $limit,
            filter_by: $filter,
            sort: $sort
        ) {
            ids
            results
            error
        }
    }
`;

const BOOK_GENRES = new Map([
    ["fiction", "Fiction"],
    ["fantasy", "Fantasy"],
    ["science fiction", "Science Fiction"],
    ["romance", "Romance"],
    ["mystery", "Mystery"],
    ["horror", "Horror"],
    ["history", "History"],
    ["biography", "Biography"],
    ["adventure", "Adventure"],
    ["poetry", "Poetry"],
]);

function getGenreFilter(subject: string): string {
    const normalized = subject
        .trim()
        .toLowerCase()
        .replace(/[_-]/g, " ");

    const genre = BOOK_GENRES.get(normalized);

    if (!genre) {
        throw new HardcoverRequestError(
            400,
            "Unsupported book genre"
        );
    }

    return `genres:=\`${genre}\``;
}

async function searchHardcover<T>(
    env: Env,
    query: string,
    type: HardcoverSearchType,
    page = 1,
    filter?: string,
    sort?: string
): Promise<HardcoverSearchResults<T>> {
    const data = await hardcoverQuery<HardcoverSearchResponse<T>>(
        env,
        SEARCH_QUERY,
        {
            query: query.trim() || "*",
            type,
            page,
            limit: HARDCOVER_PAGE_SIZE,
            filter,
            sort,
        }
    );

    if (data.search?.error) {
        throw new HardcoverRequestError(
            200,
            data.search.error
        );
    }

    const results = data.search?.results;

    if (!results || !Array.isArray(results.hits)) {
        throw new HardcoverRequestError(
            200,
            "Invalid Hardcover search response"
        );
    }

    return results;
}

// Books

export function searchHardcoverBooks(
    env: Env,
    query: string,
    page = 1,
    subject?: string
): Promise<HardcoverSearchResults<HardcoverBookDocument>> {
    return searchHardcover<HardcoverBookDocument>(
        env,
        query,
        "book",
        page,
        subject ? getGenreFilter(subject) : undefined,
        !query.trim() ? "users_count:desc" : undefined
    );
}

// Authors

export function searchHardcoverAuthors(
    env: Env,
    query: string,
    page = 1
): Promise<HardcoverSearchResults<HardcoverAuthorDocument>> {
    return searchHardcover<HardcoverAuthorDocument>(
        env,
        query,
        "author",
        page
    );
}

// Discovery

export function discoverHardcoverBooks(
    env: Env,
    subject: string,
    page = 1
): Promise<HardcoverSearchResults<HardcoverBookDocument>> {
    return searchHardcoverBooks(
        env,
        "",
        page,
        subject
    );
}

// Book fields

const BOOK_FIELDS = `
    id
    slug
    title
    subtitle
    description
    release_date
    release_year
    pages
    editions_count
    image: cached_image
    cached_tags
    contributions {
        contribution
        author {
            id
            name
            slug
        }
    }
`;

// Book details

const BOOK_DETAILS_QUERY = `
    query BookDetails($id: Int!) {
        books_by_pk(id: $id) {
            ${BOOK_FIELDS}
        }
    }
`;

export async function getHardcoverBook(
    env: Env,
    id: string
) {
    const data = await hardcoverQuery<HardcoverBookDetailsResponse>(
        env,
        BOOK_DETAILS_QUERY,
        { id: Number(id) }
    );

    if (!data.books_by_pk) {
        throw new HardcoverRequestError(404);
    }

    return data.books_by_pk;
}

// Author details

const AUTHOR_DETAILS_QUERY = `
    query AuthorDetails($id: Int!) {
        authors_by_pk(id: $id) {
            id
            name
            slug
            bio
            image: cached_image
            born_date
            born_year
            death_date
            death_year
            alternate_names
            books_count
        }
    }
`;

export async function getHardcoverAuthor(
    env: Env,
    id: string
) {
    const data = await hardcoverQuery<HardcoverAuthorDetailsResponse>(
        env,
        AUTHOR_DETAILS_QUERY,
        { id: Number(id) }
    );

    if (!data.authors_by_pk) {
        throw new HardcoverRequestError(404);
    }

    return data.authors_by_pk;
}

// Author bibliography

const AUTHOR_WORKS_QUERY = `
    query AuthorWorks(
        $id: Int!,
        $limit: Int!,
        $offset: Int!
    ) {
        books(
            where: {
                contributions: {
                    author_id: { _eq: $id }
                }
            },
            order_by: [
                { users_count: desc },
                { id: asc }
            ],
            limit: $limit,
            offset: $offset
        ) {
            ${BOOK_FIELDS}
        }

        books_aggregate(
            where: {
                contributions: {
                    author_id: { _eq: $id }
                }
            }
        ) {
            aggregate {
                count
            }
        }
    }
`;

export function getHardcoverAuthorWorks(
    env: Env,
    id: string,
    page = 1
) {
    return hardcoverQuery<HardcoverAuthorWorksResponse>(
        env,
        AUTHOR_WORKS_QUERY,
        {
            id: Number(id),
            limit: HARDCOVER_PAGE_SIZE,
            offset: (page - 1) * HARDCOVER_PAGE_SIZE,
        }
    );
}