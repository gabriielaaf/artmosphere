import type { LibraryItemType } from "./library.types";
import type { PaginatedResponse } from "./cultural.types";

export const POST_MAX_CONTENT_LENGTH = 2000;
export const POST_MAX_IMAGE_SIZE = 5 * 1024 * 1024;

// Cultural reference

export interface PostCulturalReference {
    type: LibraryItemType;
    id: string;
}

// Associated cultural item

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

// Publication like state

export interface PostLikeState {
    likes_count: number;
    liked_by_me: boolean;
}

// Publication like

export interface PostLike {
    user: PostAuthor;
    created_at: number;
}

// Publication

export interface Post extends PostLikeState {
    id: number;
    author: PostAuthor;
    content: string;
    item: PostCulturalItem | null;
    image_url: string | null;
    comments_count: number;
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

// Paginated responses

export type PostListResponse = PaginatedResponse<Post>;

export type PostLikeListResponse = PaginatedResponse<PostLike>;