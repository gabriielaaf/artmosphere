import type { Post, PostListResponse, CreatePostInput, UpdatePostInput } from "../../shared/types/post.types";

// Shared posts request

async function requestPosts<T>(
    path = "",
    method = "GET",
    body?: object,
    signal?: AbortSignal
): Promise<T> {
    const response = await fetch(`/api/posts${path}`, {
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
        throw new Error("Please log in to manage posts.");
    }

    if (!response.ok) {
        const result = await response.json().catch(() => null);

        throw new Error(
            result?.error || "Unable to complete the request."
        );
    }

    if (response.status === 204) {
        return undefined as T;
    }

    return response.json();
}

// Create post

export function createPost(data: CreatePostInput) {
    return requestPosts<Post>("", "POST", data);
}

// Get post

export function getPost(
    id: number,
    signal?: AbortSignal
) {
    return requestPosts<Post>(
        `/${id}`,
        "GET",
        undefined,
        signal
    );
}

// Get profile posts

export function getProfilePosts(
    username: string,
    page = 1,
    limit = 20,
    signal?: AbortSignal
) {
    const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    });

    return requestPosts<PostListResponse>(
        `/user/${encodeURIComponent(username)}?${params}`,
        "GET",
        undefined,
        signal
    );
}

// Update post

export function updatePost(
    id: number,
    data: UpdatePostInput
) {
    return requestPosts<Post>(
        `/${id}`,
        "PATCH",
        data
    );
}

// Delete post

export function deletePost(id: number) {
    return requestPosts<void>(
        `/${id}`,
        "DELETE"
    );
}