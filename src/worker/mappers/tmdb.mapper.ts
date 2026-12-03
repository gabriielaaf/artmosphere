import type { TMDBPerson, TMDBGenre } from "../types/tmdb.types";
import type { Contributor, ExternalReference } from "../types/cultural.types";
import type { PaginatedResponse } from "../../shared/types/cultural.types";

const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p";

// Images

export function buildImageUrl(path: string | null, size: string): string | null {
    if (!path) {
        return null;
    }

    return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
}

// Contributors

export function mapTMDBPerson(person: TMDBPerson): Contributor {
    return {
        name: person.name,
        description: null,
        image_url: buildImageUrl(person.profile_path, "w185"),
        type: "person",
        external_reference: {
            external_id: String(person.id),
            external_type: "person",
            source: "tmdb",
        },
    };
}

// API responses

export function toTMDBResponse<T extends { external_reference: ExternalReference }>(item: T) {
    const { external_reference, ...data } = item;

    return {
        ...data,
        id: Number(external_reference.external_id),
    };
}

export function toTMDBContributionResponse<T extends { contributor: Contributor }>(contribution: T) {
    const { contributor, ...data } = contribution;

    return {
        ...data,
        contributor: toTMDBResponse(contributor),
    };
}

// Pagination

export function mapTMDBList<T, R extends { external_reference: ExternalReference }>(
    list: PaginatedResponse<T>,
    genres: TMDBGenre[],
    mapper: (item: T, genres: TMDBGenre[]) => R,
    maxPages = 500
) {
    return {
        page: list.page,
        total_pages: Math.min(list.total_pages, maxPages),
        total_results: list.total_results,
        results: list.results.map((item) =>
            toTMDBResponse(mapper(item, genres))
        ),
    };
}