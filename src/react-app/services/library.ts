import type { LibraryItemType, LibraryState, LibraryStatus, LibraryResponse, LibraryView } from "../../shared/types/library.types";

export type { LibraryState, LibraryStatus, LibraryResponse, LibraryView } from "../../shared/types/library.types";
export type SupportedLibraryType = Extract<LibraryItemType, "movie" | "tv_show" | "book">;

async function requestLibrary(
    type: SupportedLibraryType,
    id: number | string,
    path = "",
    method = "GET",
    body?: object,
    signal?: AbortSignal
): Promise<LibraryState> {
    const response = await fetch(`/api/library/${type}/${id}${path}`, {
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
    });

    if (response.status === 401) {
        throw new Error("Please log in to manage your library.");
    }

    if (!response.ok) {
        const result = await response.json().catch(() => null);

        throw new Error(
            result?.error || "Failed to update library."
        );
    }

    return response.json();
}

// Get library state

export function getLibraryState(
    type: SupportedLibraryType,
    id: number | string,
    signal?: AbortSignal
) {
    return requestLibrary(type, id, "", "GET", undefined, signal);
}

// Set favorite

export function setFavorite(
    type: SupportedLibraryType,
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
    id: number
) {
    return requestLibrary(type, id, "", "DELETE");
}

// Get personal library

export async function getMyLibrary(
    page = 1,
    view: LibraryView = "all",
    signal?: AbortSignal
): Promise<LibraryResponse | null> {
    const params = new URLSearchParams({
        page: String(page),
        view,
    });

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