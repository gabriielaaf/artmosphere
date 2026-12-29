export interface UserSearchResult {
    username: string;
    display_name: string | null;
    avatar_key: string | null;
    is_public: number;
}

export async function searchUsers(
    query: string,
    signal?: AbortSignal
): Promise<UserSearchResult[] | null> {
    const response = await fetch(
        `/api/users/search?q=${encodeURIComponent(query)}`,
        {
            signal,
            cache: "no-store",
        }
    );

    if (response.status === 401) {
        return null;
    }

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.error || "Unable to search users"
        );
    }

    return result.users;
}

export interface SuggestedUser {
    username: string;
    display_name: string;
    avatar_key: string | null;
    shared_interests: number;
    shared_genre: string;
}

export async function getSuggestedUsers(
    signal?: AbortSignal
): Promise<SuggestedUser[]> {
    const response = await fetch("/api/users/suggestions", {
        signal,
        cache: "no-store",
    });

    if (!response.ok) {
        throw new Error("Unable to load suggestions");
    }

    const result: { suggestions: SuggestedUser[] } =
        await response.json();

    return result.suggestions;
}