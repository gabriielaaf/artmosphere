import { ensureLibraryItem } from "./library.service";
import { insertPost, getVisiblePost, getUserPosts, ownsPost, updateOwnedPost, deleteOwnedPost } from "../repositories/post.repository";
import { getProfileByUsername } from "../repositories/profile.repository";
import { canViewProfileContent } from "../utils/profile-access";
import type { CreatePostData, UpdatePostData } from "../schemas/post.schemas";
import type { Post, PostListResponse } from "../../shared/types/post.types";

// Publication errors

export class PostError extends Error {
    constructor(
        public readonly status: 400 | 403 | 404,
        message: string
    ) {
        super(message);

        this.name = "PostError";
    }
}

// Get publication

export async function getPost(
    env: Env,
    viewerId: number,
    postId: number
): Promise<Post> {
    const post = await getVisiblePost(
        env.database,
        viewerId,
        postId
    );

    if (!post) {
        throw new PostError(
            404,
            "Post not found"
        );
    }

    return post;
}

// Create publication

export async function createPost(
    env: Env,
    userId: number,
    data: CreatePostData
): Promise<Post> {
    const itemId = data.item
        ? await ensureLibraryItem(
            env,
            data.item.type,
            data.item.id
        )
        : null;

    const postId = await insertPost(
        env.database,
        userId,
        data.content,
        itemId
    );

    return getPost(
        env,
        userId,
        postId
    );
}

// Get publications from a profile

export async function listProfilePosts(
    env: Env,
    viewerId: number,
    username: string,
    page: number,
    limit: number
): Promise<PostListResponse> {
    const profile = await getProfileByUsername(
        env.database,
        username
    );

    if (!profile) {
        throw new PostError(
            404,
            "Profile not found"
        );
    }

    const canView = await canViewProfileContent(
        env.database,
        profile,
        viewerId
    );

    if (!canView) {
        throw new PostError(
            403,
            "This profile is private"
        );
    }

    return getUserPosts(
        env.database,
        viewerId,
        profile.user_id,
        page,
        limit
    );
}

// Update publication

export async function updatePost(
    env: Env,
    userId: number,
    postId: number,
    data: UpdatePostData
): Promise<Post> {

    // Check ownership before accessing external services

    const isOwner = await ownsPost(
        env.database,
        userId,
        postId
    );

    if (!isOwner) {
        throw new PostError(
            404,
            "Post not found"
        );
    }

    // Resolve the new cultural item

    const itemId = data.item === undefined
        ? undefined
        : data.item === null
            ? null
            : await ensureLibraryItem(
                env,
                data.item.type,
                data.item.id
            );

    // Update publication

    const updated = await updateOwnedPost(
        env.database,
        userId,
        postId,
        data.content,
        itemId
    );

    if (!updated) {
        const stillExists = await ownsPost(
            env.database,
            userId,
            postId
        );

        if (!stillExists) {
            throw new PostError(
                404,
                "Post not found"
            );
        }

        throw new PostError(
            400,
            "A post cannot be empty"
        );
    }

    return getPost(
        env,
        userId,
        postId
    );
}

// Delete publication

export async function deletePost(
    env: Env,
    userId: number,
    postId: number
): Promise<void> {
    const deleted = await deleteOwnedPost(
        env.database,
        userId,
        postId
    );

    if (!deleted) {
        throw new PostError(
            404,
            "Post not found"
        );
    }
}