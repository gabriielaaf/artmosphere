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

export interface FollowRequest {
    username: string;
    display_name: string;
    avatar_key: string | null;
    created_at: number;
}

export async function getFollowRequests(
    signal?: AbortSignal
): Promise<FollowRequest[] | null | "public-profile"> {
    const response = await fetch("/api/users/follow-requests", {
        signal,
        cache: "no-store",
    });

    if (response.status === 401) {
        return null;
    }

    if (response.status === 403) {
        return "public-profile";
    }

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Unable to load follow requests");
    }

    return result.requests;
}

type FollowRequestResult = "success" | "not-found" | "unauthenticated";

async function manageFollowRequest(
    username: string,
    method: "PATCH" | "DELETE"
): Promise<FollowRequestResult> {
    const response = await fetch(
        `/api/users/follow-requests/${encodeURIComponent(username)}`,
        { method }
    );

    if (response.status === 401) {
        return "unauthenticated";
    }

    if (response.status === 404) {
        return "not-found";
    }

    if (!response.ok) {
        const result = await response.json();

        throw new Error(
            result.error || "Unable to manage follow request"
        );
    }

    return "success";
}

export async function acceptFollowRequest(
    username: string
): Promise<FollowRequestResult> {
    return manageFollowRequest(username, "PATCH");
}

export async function declineFollowRequest(
    username: string
): Promise<FollowRequestResult> {
    return manageFollowRequest(username, "DELETE");
}

export type ConnectionType = "followers" | "following";

export interface Connection {
    username: string;
    display_name: string;
    avatar_key: string | null;
    is_public: number;
}

export type ConnectionsResult =
    | { status: "ok"; connections: Connection[] }
    | { status: "unauthenticated" }
    | { status: "private" }
    | { status: "not-found" };

export async function getConnections(
    username: string,
    type: ConnectionType,
    signal?: AbortSignal
): Promise<ConnectionsResult> {
    const response = await fetch(
        `/api/users/${encodeURIComponent(username)}/${type}`,
        {
            signal,
            cache: "no-store",
        }
    );

    if (response.status === 401) {
        return { status: "unauthenticated" };
    }

    if (response.status === 403) {
        return { status: "private" };
    }

    if (response.status === 404) {
        return { status: "not-found" };
    }

    if (!response.ok) {
        throw new Error("Unable to load connections");
    }

    const result = await response.json();

    return {
        status: "ok",
        connections: result.connections,
    };
}