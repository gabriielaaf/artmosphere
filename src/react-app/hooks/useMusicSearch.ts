import { useEffect, useState } from "react";
import { searchMusicPage } from "../services/music";
import type { MusicCategory, MusicListResponse } from "../services/music";

const SEARCH_DEBOUNCE = 500;

export interface MusicFilters {
    genre: string;
    releasePeriod: string;
    artist: string;
}

export interface MusicSectionConfig {
    title: string;
    genre?: string;
    releasePeriod?: string;
}

interface SearchResult {
    key: string;
    data: MusicListResponse | null;
    error: string;
}

export const emptyFilters: MusicFilters = {
    genre: "",
    releasePeriod: "",
    artist: "",
};

export function normalizeArtist(value: string): string {
    return value.replace(/"/g, " ").trim();
}

export function buildMusicQuery(
    query: string,
    filters: MusicFilters
): string {
    const parts = [query.trim()];

    if (filters.genre) {
        parts.push(`genre:"${filters.genre}"`);
    }

    const artist = normalizeArtist(filters.artist);

    if (artist) {
        parts.push(`artist:"${artist}"`);
    }

    if (filters.releasePeriod === "new") {
        parts.push("tag:new");
    } else if (filters.releasePeriod) {
        parts.push(`year:${filters.releasePeriod}`);
    }

    return parts.filter(Boolean).join(" ");
}

export function getSectionFilters(
    section: MusicSectionConfig
): MusicFilters {
    return {
        ...emptyFilters,
        genre: section.genre ?? "",
        releasePeriod: section.releasePeriod ?? "",
    };
}

export default function useMusicSearch(category: MusicCategory) {
    const [query, setQuery] = useState("");
    const [filters, setFilters] = useState<MusicFilters>(emptyFilters);
    const [page, setPage] = useState(1);
    const [result, setResult] = useState<SearchResult | null>(null);
    const [retry, setRetry] = useState(0);

    const queryText = query.trim();
    const searchQuery = buildMusicQuery(queryText, filters);
    const canSearch = searchQuery.length > 0;

    const requestKey = JSON.stringify([
        category,
        searchQuery,
        page,
        retry,
    ]);

    const currentResult =
        result?.key === requestKey ? result : null;

    const results = currentResult?.data ?? null;
    const error = currentResult?.error ?? "";
    const loading = canSearch && !currentResult;

    // Live search

    useEffect(() => {
        if (!canSearch) return;

        const controller = new AbortController();

        const timeout = setTimeout(async () => {
            try {
                const data = await searchMusicPage(
                    category,
                    searchQuery,
                    page,
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setResult({
                        key: requestKey,
                        data,
                        error: "",
                    });
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setResult({
                        key: requestKey,
                        data: null,
                        error: error instanceof Error
                            ? error.message
                            : "Failed to load music.",
                    });
                }
            }
        }, SEARCH_DEBOUNCE);

        return () => {
            clearTimeout(timeout);
            controller.abort();
        };
    }, [category, searchQuery, page, canSearch, requestKey]);

    // Search actions

    function resetResults() {
        setPage(1);
        setResult(null);
    }

    function changeQuery(value: string) {
        setQuery(value);

        if (value.trim() !== queryText) {
            resetResults();
        }
    }

    function updateFilter(
        key: keyof MusicFilters,
        value: string
    ) {
        const previousValue = filters[key];

        if (value === previousValue) return;

        setFilters(previous => ({
            ...previous,
            [key]: value,
        }));

        if (
            key !== "artist" ||
            normalizeArtist(value) !== normalizeArtist(previousValue)
        ) {
            resetResults();
        }
    }

    function clearSearch() {
        setQuery("");
        setFilters(emptyFilters);
        resetResults();
    }

    function selectSection(section: MusicSectionConfig) {
        setQuery("");
        setFilters(getSectionFilters(section));
        resetResults();
    }

    function changePage(nextPage: number) {
        if (
            !results ||
            nextPage === page ||
            nextPage < 1 ||
            nextPage > results.total_pages
        ) {
            return;
        }

        setPage(nextPage);
        setResult(null);
    }

    function retrySearch() {
        setRetry(value => value + 1);
    }

    return {
        query,
        queryText,
        filters,
        page,
        results,
        error,
        loading,
        canSearch,
        changeQuery,
        updateFilter,
        clearSearch,
        selectSection,
        changePage,
        retrySearch,
    };
}