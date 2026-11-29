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