import type { TMDBPerson } from "../types/tmdb.types";
import type { Contributor } from "../types/cultural.types";

const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p";

export function buildImageUrl(path: string | null, size: string): string | null {
    if (!path) {
        return null;
    }

    return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
}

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