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

export type LibraryView = "all" | "favorites";

export interface LibraryEntry extends LibraryItem {
    item: MovieSummary | SeriesSummary | BookSummary | LibraryMusicReference;
}

export type LibraryResponse = PaginatedResponse<LibraryEntry>;