export type RelationshipStatus = "none" | "pending" | "accepted";

async function followRequest(
    username: string,
    method: "GET" | "POST" | "DELETE",
    signal?: AbortSignal
): Promise<RelationshipStatus | null> {
    const response = await fetch(
        `/api/users/${encodeURIComponent(username)}/follow`,
        {
            method,
            signal,
            cache: "no-store",
        }
    );

    if (response.status === 401) {
        return null;
    }

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Unable to update relationship");
    }

    return result.status;
}

export async function getFollowStatus(
    username: string,
    signal?: AbortSignal
): Promise<RelationshipStatus | null> {
    return followRequest(username, "GET", signal);
}

export async function followUser(
    username: string
): Promise<RelationshipStatus | null> {
    return followRequest(username, "POST");
}

export async function unfollowUser(
    username: string
): Promise<RelationshipStatus | null> {
    return followRequest(username, "DELETE");
}