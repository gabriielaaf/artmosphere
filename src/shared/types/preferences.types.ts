export const PREFERENCE_CATEGORIES = [
    "movie",
    "tv_show",
    "music",
    "book",
] as const;

export type PreferenceCategory =
    typeof PREFERENCE_CATEGORIES[number];

export type CulturalPreferences =
    Record<PreferenceCategory, string[]>;

export interface PreferencesState {
    onboarding_step: number;
    preferences: CulturalPreferences;
}

export const MUSIC_PREFERENCE_GENRES = [
    "pop",
    "rock",
    "hip-hop",
    "rap",
    "indie",
    "jazz",
    "electronic",
    "classical",
    "metal",
    "r&b",
    "country",
    "latin",
    "reggae",
    "soul",
    "funk",
    "k-pop",
    "portuguese pop",
    "fado",
] as const;

export const BOOK_PREFERENCE_GENRES = [
    "fiction",
    "fantasy",
    "science_fiction",
    "romance",
    "mystery",
    "horror",
    "history",
    "biography",
    "adventure",
    "poetry",
    "thriller",
    "young_adult",
    "historical_fiction",
    "self_help",
    "psychology",
    "philosophy",
    "manga",
    "classics",
] as const;

export const CUSTOM_SERIES_GENRES = [
    {
        id: "anime",
        name: "Anime",
        keywordId: 210024,
    },
    {
        id: "romance",
        name: "Romance",
        keywordId: 9840,
    },
] as const;