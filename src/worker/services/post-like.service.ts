import { insertPostLike, deletePostLike, getPostLikes } from "../repositories/post-like.repository";
import { PostError } from "./post.service";
import type { PostLikeState, PostLikeListResponse } from "../../shared/types/post.types";

// Like publication

export async function likePost(
    env: Env,
    userId: number,
    postId: number
): Promise<PostLikeState> {
    const result = await insertPostLike(
        env.database,
        userId,
        postId
    );

    if (!result) {
        throw new PostError(
            404,
            "Post not found"
        );
    }

    return result;
}

// Unlike publication

export async function unlikePost(
    env: Env,
    userId: number,
    postId: number
): Promise<PostLikeState> {
    const result = await deletePostLike(
        env.database,
        userId,
        postId
    );

    if (!result) {
        throw new PostError(
            404,
            "Post not found"
        );
    }

    return result;
}

// List publication likes

export async function listPostLikes(
    env: Env,
    viewerId: number,
    postId: number,
    page: number,
    limit: number
): Promise<PostLikeListResponse> {
    const result = await getPostLikes(
        env.database,
        viewerId,
        postId,
        page,
        limit
    );

    if (!result) {
        throw new PostError(
            404,
            "Post not found"
        );
    }

    return result;
}