import type { PreferenceCategory, PreferencesState } from "../../shared/types/preferences.types";

async function requestPreferences(
    path: string,
    options: RequestInit = {}
): Promise<PreferencesState | null> {
    const response = await fetch(`/api/preferences${path}`, {
        ...options,
        credentials: "same-origin",
        cache: "no-store",
    });

    if (response.status === 401) {
        return null;
    }

    if (!response.ok) {
        const result = await response.json().catch(() => null);

        throw new Error(
            result?.error || "Unable to load preferences."
        );
    }

    return await response.json() as PreferencesState;
}

export function getPreferences(
    signal?: AbortSignal
): Promise<PreferencesState | null> {
    return requestPreferences("", { signal });
}

export function updatePreferences(
    category: PreferenceCategory,
    genres: string[]
): Promise<PreferencesState | null> {
    return requestPreferences(`/${category}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ genres }),
    });
}