import type { Post, PostListResponse, PostFeedResponse, CreatePostInput, UpdatePostInput, PostLikeState, PostLikeListResponse, PostCommentListResponse, PostCommentMutationResponse, CreateCommentInput, UpdateCommentInput } from "../../shared/types/post.types";

// Prepare publication request

function preparePostBody(
    data: CreatePostInput | UpdatePostInput,
    image?: File
): object | FormData {
    if (!image) return data;

    const formData = new FormData();

    formData.append("data", JSON.stringify(data));
    formData.append("image", image);

    return formData;
}

// Shared posts request

async function requestPosts<T>(
    path = "",
    method = "GET",
    body?: object | FormData,
    signal?: AbortSignal
): Promise<T> {
    const isFormData = body instanceof FormData;

    const response = await fetch(`/api/posts${path}`, {
        method,
        credentials: "same-origin",
        cache: "no-store",
        signal,
        ...(body !== undefined && (
            isFormData
                ? { body }
                : {
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(body),
                }
        )),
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

export function createPost(data: CreatePostInput, image?: File) {
    return requestPosts<Post>(
        "",
        "POST",
        preparePostBody(data, image)
    );
}

// Get post

export function getPost(id: number, signal?: AbortSignal) {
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

// Get following feed

export function getFollowingFeed(
    cursor: string | null = null,
    limit = 10,
    signal?: AbortSignal
) {
    const params = new URLSearchParams({
        limit: String(limit),
    });

    if (cursor !== null) {
        params.set("cursor", cursor);
    }

    return requestPosts<PostFeedResponse>(
        `/feed/following?${params}`,
        "GET",
        undefined,
        signal
    );
}

// Get personalized feed

export function getForYouFeed(
    cursor: string | null = null,
    limit = 10,
    signal?: AbortSignal
) {
    const params = new URLSearchParams({
        limit: String(limit),
    });

    if (cursor !== null) {
        params.set("cursor", cursor);
    }

    return requestPosts<PostFeedResponse>(
        `/feed/for-you?${params}`,
        "GET",
        undefined,
        signal
    );
}

// Update post

export function updatePost(
    id: number,
    data: UpdatePostInput,
    image?: File
) {
    return requestPosts<Post>(
        `/${id}`,
        "PATCH",
        preparePostBody(data, image)
    );
}

// Delete post

export function deletePost(id: number) {
    return requestPosts<void>(`/${id}`, "DELETE");
}

// Like post

export function likePost(id: number) {
    return requestPosts<PostLikeState>(`/${id}/like`, "PUT");
}

// Unlike post

export function unlikePost(id: number) {
    return requestPosts<PostLikeState>(`/${id}/like`, "DELETE");
}

// Get publication likes

export function getPostLikes(
    id: number,
    page = 1,
    limit = 20,
    signal?: AbortSignal
) {
    const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    });

    return requestPosts<PostLikeListResponse>(
        `/${id}/likes?${params}`,
        "GET",
        undefined,
        signal
    );
}

// Get publication comments

export function getPostComments(
    id: number,
    page = 1,
    limit = 20,
    signal?: AbortSignal
) {
    const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
    });

    return requestPosts<PostCommentListResponse>(
        `/${id}/comments?${params}`,
        "GET",
        undefined,
        signal
    );
}

// Create comment

export function createComment(
    postId: number,
    data: CreateCommentInput
) {
    return requestPosts<PostCommentMutationResponse>(
        `/${postId}/comments`,
        "POST",
        data
    );
}

// Update comment

export function updateComment(
    postId: number,
    commentId: number,
    data: UpdateCommentInput
) {
    return requestPosts<PostCommentMutationResponse>(
        `/${postId}/comments/${commentId}`,
        "PATCH",
        data
    );
}

// Delete comment

export function deleteComment(
    postId: number,
    commentId: number
) {
    return requestPosts<PostCommentMutationResponse>(
        `/${postId}/comments/${commentId}`,
        "DELETE"
    );
}