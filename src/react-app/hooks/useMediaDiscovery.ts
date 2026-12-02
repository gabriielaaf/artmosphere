import { useEffect, useState } from "react";

const SEARCH_DEBOUNCE = 350;
const DISCOVERY_LIMIT = 6;

interface MediaGenre {
    id: number;
    name: string;
}

interface MediaListResponse<T> {
    page: number;
    total_pages: number;
    total_results: number;
    results: T[];
}

interface MediaFilters<S extends string> {
    genreId?: number;
    year?: number;
    sortBy?: S;
}

interface MediaDiscoveryConfig<T, S extends string> {
    defaultSort: S;
    errorMessage: string;
    getTrending: (signal?: AbortSignal) => Promise<MediaListResponse<T>>;
    getPopular: (signal?: AbortSignal) => Promise<MediaListResponse<T>>;
    getTopRated: (signal?: AbortSignal) => Promise<MediaListResponse<T>>;
    getGenres: (signal?: AbortSignal) => Promise<MediaGenre[]>;
    search: (query: string, page: number, signal?: AbortSignal) => Promise<MediaListResponse<T>>;
    discover: (filters: MediaFilters<S>, page: number, signal?: AbortSignal) => Promise<MediaListResponse<T>>;
}

interface MediaResult<T> {
    key: string;
    data: MediaListResponse<T> | null;
    error: string;
}

export default function useMediaDiscovery<T, S extends string>(
    config: MediaDiscoveryConfig<T, S>
) {
    const {
        defaultSort,
        errorMessage,
        getTrending,
        getPopular,
        getTopRated,
        getGenres,
        search,
        discover,
    } = config;

    // Discovery sections

    const [trending, setTrending] = useState<T[]>([]);
    const [popular, setPopular] = useState<T[]>([]);
    const [topRated, setTopRated] = useState<T[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Search and filters

    const [query, setQuery] = useState("");
    const [genres, setGenres] = useState<MediaGenre[]>([]);
    const [genreError, setGenreError] = useState("");
    const [genreId, setGenreId] = useState("");
    const [year, setYear] = useState("");
    const [sortBy, setSortBy] = useState<S>(defaultSort);
    const [page, setPage] = useState(1);
    const [result, setResult] = useState<MediaResult<T> | null>(null);

    const searchQuery = query.trim();
    const isTitleSearch = searchQuery.length > 0;

    const activeGenre = !isTitleSearch && genreId
        ? Number(genreId)
        : undefined;

    const activeYear = !isTitleSearch && /^\d{4}$/.test(year) && Number(year) > 0
        ? Number(year)
        : undefined;

    const activeSort = isTitleSearch
        ? defaultSort
        : sortBy;

    const showResults =
        isTitleSearch ||
        activeGenre !== undefined ||
        activeYear !== undefined ||
        activeSort !== defaultSort;

    const requestKey = JSON.stringify([
        searchQuery,
        activeGenre,
        activeYear,
        activeSort,
        page,
    ]);

    const currentResult =
        result?.key === requestKey ? result : null;

    const results = currentResult?.data;

    // Initial discovery sections

    useEffect(() => {
        const controller = new AbortController();

        async function loadDiscovery() {
            try {
                const [trendingData, popularData, topRatedData] = await Promise.all([
                    getTrending(controller.signal),
                    getPopular(controller.signal),
                    getTopRated(controller.signal),
                ]);

                if (controller.signal.aborted) return;

                setTrending(trendingData.results.slice(0, DISCOVERY_LIMIT));
                setPopular(popularData.results.slice(0, DISCOVERY_LIMIT));
                setTopRated(topRatedData.results.slice(0, DISCOVERY_LIMIT));
            } catch (error) {
                if (!controller.signal.aborted) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : errorMessage
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void loadDiscovery();

        getGenres(controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setGenres(data);
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setGenreError("Genre filters are unavailable.");
                }
            });

        return () => controller.abort();
    }, [
        getTrending,
        getPopular,
        getTopRated,
        getGenres,
        errorMessage,
    ]);

    // Live search and filters

    useEffect(() => {
        if (!showResults) return;

        const controller = new AbortController();

        const timeout = setTimeout(async () => {
            try {
                const response = searchQuery
                    ? await search(
                        searchQuery,
                        page,
                        controller.signal
                    )
                    : await discover(
                        {
                            genreId: activeGenre,
                            year: activeYear,
                            sortBy: activeSort,
                        },
                        page,
                        controller.signal
                    );

                if (!controller.signal.aborted) {
                    setResult({
                        key: requestKey,
                        data: response,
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
                            : errorMessage,
                    });
                }
            }
        }, SEARCH_DEBOUNCE);

        return () => {
            clearTimeout(timeout);
            controller.abort();
        };
    }, [
        searchQuery,
        activeGenre,
        activeYear,
        activeSort,
        page,
        showResults,
        requestKey,
        search,
        discover,
        errorMessage,
    ]);

    // Search actions

    function changeQuery(value: string) {
        setQuery(value);
        setPage(1);
    }

    function changeGenre(value: string) {
        setGenreId(value);
        setPage(1);
    }

    function changeYear(value: string) {
        setYear(value.replace(/\D/g, ""));
        setPage(1);
    }

    function changeSort(value: S) {
        setSortBy(value);
        setPage(1);
    }

    function handleClear() {
        setQuery("");
        setGenreId("");
        setYear("");
        setSortBy(defaultSort);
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

    return { trending, popular, topRated, loading, error, query, genres, genreError, genreId, year, sortBy, page, searchQuery, isTitleSearch, activeYear, showResults, currentResult, results, changeQuery, changeGenre, changeYear, changeSort, handleClear, changePage };
}