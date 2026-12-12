import { getPostComments, insertPostComment, updateOwnedComment, deleteOwnedComment } from "../repositories/post-comment.repository";
import { PostError } from "./post.service";
import type { CreateCommentData, UpdateCommentData } from "../schemas/post-comment.schemas";
import type { PostCommentListResponse, PostCommentMutationResponse } from "../../shared/types/post.types";

// List publication comments

export async function listPostComments(
    env: Env,
    viewerId: number,
    postId: number,
    page: number,
    limit: number
): Promise<PostCommentListResponse> {
    const result = await getPostComments(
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

// Create comment

export async function createComment(
    env: Env,
    userId: number,
    postId: number,
    data: CreateCommentData
): Promise<PostCommentMutationResponse> {
    const result = await insertPostComment(
        env.database,
        userId,
        postId,
        data.content
    );

    if (!result) {
        throw new PostError(
            404,
            "Post not found"
        );
    }

    return result;
}

// Update comment

export async function updateComment(
    env: Env,
    userId: number,
    postId: number,
    commentId: number,
    data: UpdateCommentData
): Promise<PostCommentMutationResponse> {
    const result = await updateOwnedComment(
        env.database,
        userId,
        postId,
        commentId,
        data.content
    );

    if (!result) {
        throw new PostError(
            404,
            "Comment not found"
        );
    }

    return result;
}

// Delete comment

export async function deleteComment(
    env: Env,
    userId: number,
    postId: number,
    commentId: number
): Promise<PostCommentMutationResponse> {
    const result = await deleteOwnedComment(
        env.database,
        userId,
        postId,
        commentId
    );

    if (!result) {
        throw new PostError(
            404,
            "Comment not found"
        );
    }

    return result;
}