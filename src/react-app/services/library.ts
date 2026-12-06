import type { LibraryItemType, LibraryContributorType, LibraryState, LibraryStatus, LibraryResponse, LibraryView, ContributorFavoriteState } from "../../shared/types/library.types";
import type { LibraryFilters } from "../../shared/types/library.types";

export type { LibraryState, LibraryStatus, LibraryResponse, LibraryView } from "../../shared/types/library.types";

export type SupportedLibraryType = LibraryItemType;

export type LibraryActionType = SupportedLibraryType | LibraryContributorType;


// Contributor type

export function isContributorType(
    type: LibraryActionType
): type is LibraryContributorType {
    return type === "artist" || type === "author";
}


// Shared library request

async function requestLibrary(
    type: LibraryActionType,
    id: number | string,
    path = "",
    method = "GET",
    body?: object,
    signal?: AbortSignal
): Promise<LibraryState> {
    const prefix = isContributorType(type)
        ? "/api/library/contributors"
        : "/api/library";

    const response = await fetch(
        `${prefix}/${type}/${encodeURIComponent(String(id))}${path}`,
        {
            method,
            credentials: "same-origin",
            cache: "no-store",
            signal,
            ...(body !== undefined && {
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(body),
            }),
        }
    );

    if (response.status === 401) {
        throw new Error("Please log in to manage your library.");
    }

    if (!response.ok) {
        const result = await response.json().catch(() => null);

        throw new Error(
            result?.error || "Failed to update library."
        );
    }

    if (isContributorType(type)) {
        const result = await response.json() as ContributorFavoriteState;

        return {
            status: null,
            is_favorite: result.is_favorite,
        };
    }

    return response.json();
}


// Get library state

export function getLibraryState(
    type: LibraryActionType,
    id: number | string,
    signal?: AbortSignal
) {
    return requestLibrary(type, id, "", "GET", undefined, signal);
}


// Set favorite

export function setFavorite(
    type: LibraryActionType,
    id: number | string,
    isFavorite: boolean
) {
    return requestLibrary(type, id, "/favorite", "PUT", {
        is_favorite: isFavorite,
    });
}


// Set consumption status

export function setLibraryStatus(
    type: SupportedLibraryType,
    id: number | string,
    status: LibraryStatus | null
) {
    return requestLibrary(type, id, "/status", "PUT", {
        status,
    });
}


// Remove library item

export function removeLibraryItem(
    type: SupportedLibraryType,
    id: number | string
) {
    return requestLibrary(type, id, "", "DELETE");
}

export async function getMyLibrary(
    page = 1,
    view: LibraryView = "all",
    signal?: AbortSignal,
    filters?: LibraryFilters
): Promise<LibraryResponse | null> {
    const params = new URLSearchParams({
        page: String(page),
        view,
    });

    if (filters) {
        params.set("category", filters.category);
        params.set("status", filters.status);
        params.set("sort", filters.sort);
    }

    const response = await fetch(`/api/library?${params}`, {
        credentials: "same-origin",
        cache: "no-store",
        signal,
    });

    if (response.status === 401) {
        return null;
    }
    if (!response.ok) {
        throw new Error("Unable to load your library.");
    }

    return response.json();
}