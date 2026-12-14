import { ensureLibraryItem } from "./library.service";
import { getProfileByUsername } from "../repositories/profile.repository";
import { canViewProfileContent } from "../utils/profile-access";
import { validateImage, MAX_IMAGE_SIZE, getStoredImage } from "../utils/image";
import { insertPost, getVisiblePost, getUserPosts, getVisiblePostImage, getOwnedPostImage, isPostImageReferenced, updateOwnedPost, deleteOwnedPost, getFollowingPosts, getForYouPosts } from "../repositories/post.repository";
import type { CreatePostData, UpdatePostData, PostFeedQuery, ForYouFeedQuery } from "../schemas/post.schemas";
import type { Post, PostListResponse, PostFeedResponse } from "../../shared/types/post.types";

// Publication errors

export class PostError extends Error {
    constructor(
        public readonly status: 400 | 403 | 404 | 409 | 413,
        message: string
    ) {
        super(message);

        this.name = "PostError";
    }
}

// Store publication image in R2

async function storePostImage(
    env: Env,
    userId: number,
    file: File
): Promise<string> {
    if (file.size > MAX_IMAGE_SIZE) {
        throw new PostError(
            413,
            "Image is too large"
        );
    }

    const format = await validateImage(file);

    if (!format) {
        throw new PostError(
            400,
            "Invalid image format"
        );
    }

    const imageKey =
        `posts/${userId}/${crypto.randomUUID()}.${format.extension}`;

    const object = await env.media.put(
        imageKey,
        file,
        {
            httpMetadata: {
                contentType: format.contentType,
            },
        }
    );

    if (!object) {
        throw new Error("Unable to upload post image");
    }

    return imageKey;
}

// Remove image from R2

async function removeStoredPostImage(
    env: Env,
    imageKey: string | null
): Promise<void> {
    if (!imageKey) return;

    try {
        await env.media.delete(imageKey);

    } catch (error) {
        console.error(
            "Unable to delete post image",
            imageKey,
            error
        );
    }
}

// Clean up an unsuccessful upload

async function discardUnusedImage(
    env: Env,
    imageKey: string | null | undefined
): Promise<void> {
    if (!imageKey) return;

    try {
        const referenced = await isPostImageReferenced(
            env.database,
            imageKey
        );

        if (!referenced) {
            await removeStoredPostImage(
                env,
                imageKey
            );
        }

    } catch (error) {
        console.error(
            "Unable to verify uploaded image reference",
            imageKey,
            error
        );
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

// Get publication image

export async function getPostImage(
    env: Env,
    viewerId: number,
    postId: number
): Promise<Response> {
    const post = await getVisiblePostImage(
        env.database,
        viewerId,
        postId
    );

    if (!post?.image_key) {
        throw new PostError(
            404,
            "Post image not found"
        );
    }

    const image = await getStoredImage(
        env.media,
        post.image_key
    );

    if (!image) {
        throw new PostError(
            404,
            "Post image not found"
        );
    }

    return image;
}

// Create publication

export async function createPost(
    env: Env,
    userId: number,
    data: CreatePostData,
    image?: File
): Promise<Post> {
    if (
        !data.content &&
        !data.item &&
        !image
    ) {
        throw new PostError(
            400,
            "A post must contain text, a cultural item or an image"
        );
    }

    const itemId = data.item
        ? await ensureLibraryItem(
            env,
            data.item.type,
            data.item.id
        )
        : null;

    const imageKey = image
        ? await storePostImage(
            env,
            userId,
            image
        )
        : null;

    let postId: number;

    try {
        postId = await insertPost(
            env.database,
            userId,
            data.content,
            itemId,
            imageKey
        );

    } catch (error) {
        await discardUnusedImage(
            env,
            imageKey
        );

        throw error;
    }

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
    data: UpdatePostData,
    image?: File
): Promise<Post> {

    // Check publication ownership

    const currentPost = await getOwnedPostImage(
        env.database,
        userId,
        postId
    );

    if (!currentPost) {
        throw new PostError(
            404,
            "Post not found"
        );
    }

    // Validate requested changes

    if (
        data.content === undefined &&
        data.item === undefined &&
        !data.remove_image &&
        !image
    ) {
        throw new PostError(
            400,
            "At least one field must be provided"
        );
    }

    if (data.remove_image && image) {
        throw new PostError(
            400,
            "Cannot remove and replace an image at the same time"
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

    // Resolve image changes

    const previousImageKey = currentPost.image_key;

    let imageKey: string | null | undefined;

    if (image) {
        imageKey = await storePostImage(
            env,
            userId,
            image
        );

    } else if (data.remove_image) {
        imageKey = null;

    } else {
        imageKey = undefined;
    }

    // Update publication

    let updated: boolean;

    try {
        updated = await updateOwnedPost(
            env.database,
            userId,
            postId,
            data.content,
            itemId,
            imageKey,
            previousImageKey
        );

    } catch (error) {
        await discardUnusedImage(
            env,
            imageKey
        );

        throw error;
    }

    if (!updated) {
        await discardUnusedImage(
            env,
            imageKey
        );

        const latestPost = await getOwnedPostImage(
            env.database,
            userId,
            postId
        );

        if (!latestPost) {
            throw new PostError(
                404,
                "Post not found"
            );
        }

        if (
            imageKey !== undefined &&
            latestPost.image_key !== previousImageKey
        ) {
            throw new PostError(
                409,
                "Post image has changed. Please try again."
            );
        }

        throw new PostError(
            400,
            "A post cannot be empty"
        );
    }

    // Remove the previous image after updating D1

    if (
        imageKey !== undefined &&
        previousImageKey &&
        previousImageKey !== imageKey
    ) {
        await removeStoredPostImage(
            env,
            previousImageKey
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

    // Remove publication and retrieve its image reference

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

    // Remove the associated image from R2

    await removeStoredPostImage(
        env,
        deleted.image_key
    );
}

// Get following feed

export async function listFollowingFeed(
    env: Env,
    viewerId: number,
    query: PostFeedQuery
): Promise<PostFeedResponse> {
    return getFollowingPosts(
        env.database,
        viewerId,
        query.limit,
        query.cursor
    );
}

// Get personalized feed

export async function listForYouFeed(
    env: Env,
    viewerId: number,
    query: ForYouFeedQuery
): Promise<PostFeedResponse> {
    return getForYouPosts(
        env.database,
        viewerId,
        query.limit,
        query.cursor
    );
}