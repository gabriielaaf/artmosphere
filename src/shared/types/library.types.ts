import type { MovieSummary, SeriesSummary, BookSummary, PaginatedResponse } from "./cultural.types";

export type LibraryMusicReference =
    | { id: string; type: "album" }
    | { id: string; type: "track" };

export type LibraryItemType =
    | "movie"
    | "tv_show"
    | "book"
    | "album"
    | "track";

export type LibraryStatus =
    | "planned"
    | "in_progress"
    | "completed"
    | "dropped";

export interface LibraryState {
    status: LibraryStatus | null;
    is_favorite: boolean;
}

export interface LibraryItem extends LibraryState {
    cultural_item_id: number;
    created_at: number;
    updated_at: number;
}

export type LibraryView = "all" | "favorites" | "tracked";

export type LibraryContributorReference =
    | { id: string; type: "artist" }
    | { id: string; type: "author" };

export type LibraryEntry =
    | (LibraryItem & {
        item: MovieSummary | SeriesSummary | BookSummary | LibraryMusicReference;
    })
    | {
        contributor_id: number;
        status: null;
        is_favorite: true;
        created_at: number;
        updated_at: number;
        item: LibraryContributorReference;
    };

export type LibraryResponse = PaginatedResponse<LibraryEntry>;

export type LibraryContributorType = "artist" | "author";

export interface ContributorFavoriteState {
    is_favorite: boolean;
}

export interface ContributorFavorite {
    id: string;
    type: LibraryContributorType;
    contributor_id: number;
    created_at: number;
}

export type LibraryCategory = "all" | LibraryItemType | LibraryContributorType;

export type LibraryStatusFilter = "all" | LibraryStatus;

export type LibrarySort =
    | "updated_desc"
    | "updated_asc"
    | "created_desc"
    | "created_asc";

export interface LibraryFilters {
    category: LibraryCategory;
    status: LibraryStatusFilter;
    sort: LibrarySort;
}

export interface ProfileFavoriteEntry {
    item: LibraryEntry["item"];
    status: null;
    is_favorite: true;
}

export type ProfileFavoritesResponse = PaginatedResponse<ProfileFavoriteEntry>;