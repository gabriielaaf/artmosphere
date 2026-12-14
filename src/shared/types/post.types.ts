import type { LibraryItemType } from "./library.types";
import type { PaginatedResponse } from "./cultural.types";

export const POST_MAX_CONTENT_LENGTH = 2000;
export const POST_MAX_IMAGE_SIZE = 5 * 1024 * 1024;
export const POST_MAX_COMMENT_LENGTH = 1000;

// Cultural reference

export interface PostCulturalReference {
    type: LibraryItemType;
    id: string;
}

export interface PostCulturalItem extends PostCulturalReference {
    cultural_item_id: number;
    title: string | null;
    image_url: string | null;
}

// Publication author

export interface PostAuthor {
    user_id: number;
    username: string;
    display_name: string;
    avatar_url: string | null;
}

// Publication likes

export interface PostLikeState {
    likes_count: number;
    liked_by_me: boolean;
}

export interface PostLike {
    user: PostAuthor;
    created_at: number;
}

// Publication comments

export interface PostComment {
    id: number;
    post_id: number;
    author: PostAuthor;
    content: string;
    created_at: number;
    updated_at: number;
}

export interface PostCommentState {
    comments_count: number;
    latest_comment: PostComment | null;
}

export interface PostCommentMutationResponse extends PostCommentState {
    comment: PostComment | null;
}

// Publication

export interface Post extends PostLikeState, PostCommentState {
    id: number;
    author: PostAuthor;
    content: string;
    item: PostCulturalItem | null;
    image_url: string | null;
    created_at: number;
    updated_at: number;
}

// Create publication

export interface CreatePostInput {
    content?: string;
    item?: PostCulturalReference | null;
}

// Update publication

export interface UpdatePostInput {
    content?: string;
    item?: PostCulturalReference | null;
    remove_image?: true;
}

// Comment inputs

export interface CreateCommentInput {
    content: string;
}

export interface UpdateCommentInput {
    content: string;
}

// Paginated responses

export type PostListResponse = PaginatedResponse<Post>;
export type PostLikeListResponse = PaginatedResponse<PostLike>;
export type PostCommentListResponse = PaginatedResponse<PostComment>;

// Feed pagination

export interface PostFeedResponse {
    results: Post[];
    next_cursor: string | null;
}