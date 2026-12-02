import { useEffect, useState } from "react";
import { searchBooks } from "../services/books";
import type { BookFilters, BookListResponse } from "../services/books";

const SEARCH_DEBOUNCE = 1200;

const emptyFilters: Required<BookFilters> = {
    query: "",
    author: "",
    subject: "",
    language: "",
    year: "",
};

interface SearchResult {
    key: string;
    data: BookListResponse | null;
    error: string;
}

export default function useBookSearch() {
    const [filters, setFilters] = useState(emptyFilters);
    const [page, setPage] = useState(1);
    const [result, setResult] = useState<SearchResult | null>(null);
    const [retry, setRetry] = useState(0);

    const query = filters.query.trim();
    const author = filters.author.trim();
    const subject = filters.subject;
    const language = filters.language;
    const year = filters.year;

    const validYear = !year || /^[1-9]\d{3}$/.test(year);

    const showResults = Boolean(
        query || author || subject || language || year
    );

    const canSearch = showResults && validYear;

    const requestKey = JSON.stringify([
        query,
        author,
        subject,
        language,
        year,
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
                const data = await searchBooks(
                    {
                        query,
                        author,
                        subject,
                        language,
                        year,
                    },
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
                            : "Failed to load books.",
                    });
                }
            }
        }, SEARCH_DEBOUNCE);

        return () => {
            clearTimeout(timeout);
            controller.abort();
        };
    }, [
        query,
        author,
        subject,
        language,
        year,
        page,
        canSearch,
        requestKey,
    ]);

    // Search actions

    function updateFilter(
        key: keyof BookFilters,
        value: string
    ) {
        setFilters(previous => ({
            ...previous,
            [key]: value,
        }));

        if (value.trim() !== filters[key].trim()) {
            setPage(1);
            setResult(null);
        }
    }

    function clearSearch() {
        setFilters(emptyFilters);
        setPage(1);
        setResult(null);
    }

    function selectSubject(subject: string) {
        setFilters({
            ...emptyFilters,
            subject,
        });

        setPage(1);
        setResult(null);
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
    }

    function retrySearch() {
        setRetry(value => value + 1);
    }

    return {
        filters,
        page,
        results,
        error,
        loading,
        validYear,
        showResults,
        updateFilter,
        clearSearch,
        selectSubject,
        changePage,
        retrySearch,
    };
}