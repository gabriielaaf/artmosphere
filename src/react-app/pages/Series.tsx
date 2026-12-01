import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SeriesCard from "../components/SeriesCard";
import { getTrendingSeries, getPopularSeries, getTopRatedSeries, searchSeries, discoverSeries, getSeriesGenres } from "../services/series";
import type { SeriesSummary, SeriesGenre, SeriesSortBy, SeriesListResponse } from "../services/series";

interface SeriesSectionProps {
    title: string;
    series: SeriesSummary[];
}

interface SeriesResult {
    key: string;
    data: SeriesListResponse | null;
    error: string;
}

const inputStyle =
    "rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-white outline-none focus:border-orange-500 disabled:opacity-40";

function SeriesSection({ title, series }: SeriesSectionProps) {
    return (
        <section className="mb-12">
            <h2 className="mb-5 text-2xl font-semibold">
                {title}
            </h2>

            {series.length === 0 ? (
                <p className="text-neutral-400">
                    No series found.
                </p>
            ) : (
                <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                    {series.map((item) => (
                        <SeriesCard key={item.id} series={item} />
                    ))}
                </div>
            )}
        </section>
    );
}

export default function Series() {
    // Initial discovery sections.
    const [trending, setTrending] = useState<SeriesSummary[]>([]);
    const [popular, setPopular] = useState<SeriesSummary[]>([]);
    const [topRated, setTopRated] = useState<SeriesSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Search and filters.
    const [query, setQuery] = useState("");
    const [genres, setGenres] = useState<SeriesGenre[]>([]);
    const [genreError, setGenreError] = useState("");
    const [genreId, setGenreId] = useState("");
    const [year, setYear] = useState("");
    const [sortBy, setSortBy] = useState<SeriesSortBy>("popularity.desc");
    const [page, setPage] = useState(1);

    // Search results.
    const [result, setResult] = useState<SeriesResult | null>(null);

    const searchQuery = query.trim();
    const isTitleSearch = searchQuery.length > 0;

    const activeGenre = !isTitleSearch && genreId
        ? Number(genreId)
        : undefined;

    const activeYear = !isTitleSearch && /^\d{4}$/.test(year) && Number(year) > 0
        ? Number(year)
        : undefined;

    const activeSort = isTitleSearch
        ? "popularity.desc"
        : sortBy;

    const showResults =
        isTitleSearch ||
        activeGenre !== undefined ||
        activeYear !== undefined ||
        activeSort !== "popularity.desc";

    const requestKey = JSON.stringify([
        searchQuery,
        activeGenre,
        activeYear,
        activeSort,
        page,
    ]);

    const currentResult = result?.key === requestKey ? result : null;
    const results = currentResult?.data;

    // Load initial discovery sections.
    useEffect(() => {
        const controller = new AbortController();

        async function loadSeries() {
            try {
                const [trendingData, popularData, topRatedData] = await Promise.all([
                    getTrendingSeries(controller.signal),
                    getPopularSeries(controller.signal),
                    getTopRatedSeries(controller.signal),
                ]);

                if (controller.signal.aborted) {
                    return;
                }

                setTrending(trendingData.results.slice(0, 6));
                setPopular(popularData.results.slice(0, 6));
                setTopRated(topRatedData.results.slice(0, 6));
            } catch (error) {
                if (!controller.signal.aborted) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Failed to load series."
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void loadSeries();

        getSeriesGenres(controller.signal)
            .then((data) => {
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
    }, []);

    // Search and filter series automatically.
    useEffect(() => {
        if (!showResults) {
            return;
        }

        const controller = new AbortController();

        const timeout = setTimeout(async () => {
            try {
                const response = searchQuery
                    ? await searchSeries(
                        searchQuery,
                        page,
                        controller.signal
                    )
                    : await discoverSeries(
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
                            : "Failed to load series.",
                    });
                }
            }
        }, 350);

        return () => {
            clearTimeout(timeout);
            controller.abort();
        };
    }, [searchQuery, activeGenre, activeYear, activeSort, page, showResults, requestKey]);

    function handleClear() {
        setQuery("");
        setGenreId("");
        setYear("");
        setSortBy("popularity.desc");
        setPage(1);
        setResult(null);
    }

    function changePage(nextPage: number) {
        if (!results || nextPage < 1 || nextPage > results.total_pages) {
            return;
        }

        setPage(nextPage);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    }

    return (
        <main className="min-h-screen bg-neutral-950 px-6 py-8 text-white md:px-12">
            <div className="mx-auto max-w-7xl">

                <Link to="/" className="text-xl font-bold">
                    artmosphere<span className="text-orange-500">.</span>
                </Link>

                <header className="mb-8 mt-10">
                    <p className="mb-2 text-sm font-medium uppercase tracking-widest text-orange-500">
                        Discover
                    </p>

                    <h1 className="text-4xl font-bold md:text-5xl">
                        Series
                    </h1>

                    <p className="mt-3 text-neutral-400">
                        Discover new worlds and find your next favourite series.
                    </p>
                </header>

                {/* Search and filters */}
                <div className="mb-12 space-y-4">
                    <input
                        type="search"
                        aria-label="Search series by title"
                        placeholder="Search series..."
                        value={query}
                        maxLength={200}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setPage(1);
                        }}
                        className={`${inputStyle} w-full`}
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <select
                            aria-label="Genre"
                            value={genreId}
                            disabled={isTitleSearch || genres.length === 0}
                            onChange={(event) => {
                                setGenreId(event.target.value);
                                setPage(1);
                            }}
                            className={inputStyle}
                        >
                            <option value="">All genres</option>

                            {genres.map((genre) => (
                                <option key={genre.id} value={genre.id}>
                                    {genre.name}
                                </option>
                            ))}
                        </select>

                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            aria-label="First air year"
                            placeholder="First air year"
                            value={year}
                            disabled={isTitleSearch}
                            onChange={(event) => {
                                setYear(event.target.value.replace(/\D/g, ""));
                                setPage(1);
                            }}
                            className={inputStyle}
                        />

                        <select
                            aria-label="Sort series"
                            value={sortBy}
                            disabled={isTitleSearch}
                            onChange={(event) => {
                                setSortBy(event.target.value as SeriesSortBy);
                                setPage(1);
                            }}
                            className={inputStyle}
                        >
                            <option value="popularity.desc">
                                Most popular
                            </option>

                            <option value="vote_average.desc">
                                Top rated
                            </option>

                            <option value="first_air_date.desc">
                                First air date (newest first)
                            </option>
                        </select>
                    </div>

                    {isTitleSearch && (
                        <p className="text-sm text-neutral-400">
                            Clear the search field to browse using filters.
                        </p>
                    )}

                    {!isTitleSearch && year && activeYear === undefined && (
                        <p className="text-sm text-neutral-400">
                            Enter a valid four-digit year.
                        </p>
                    )}

                    {genreError && (
                        <p role="alert" className="text-sm text-red-400">
                            {genreError}
                        </p>
                    )}

                    <button
                        type="button"
                        onClick={handleClear}
                        className="rounded-lg border border-neutral-700 px-4 py-2 text-neutral-300 hover:bg-neutral-800"
                    >
                        Clear
                    </button>
                </div>

                {/* Search and filter results */}
                {showResults ? (
                    <>
                        {!currentResult ? (
                            <p className="text-neutral-400">
                                Loading results...
                            </p>
                        ) : currentResult.error ? (
                            <p role="alert" className="text-red-400">
                                {currentResult.error}
                            </p>
                        ) : results && (
                            <>
                                <p className="mb-5 text-sm text-neutral-400">
                                    {results.total_results} results found
                                </p>

                                <SeriesSection
                                    title={isTitleSearch
                                        ? `Results for "${searchQuery}"`
                                        : "Discover Series"}
                                    series={results.results}
                                />

                                {results.total_pages > 1 && (
                                    <div className="flex items-center justify-center gap-5">

                                        <button
                                            type="button"
                                            disabled={page <= 1}
                                            onClick={() => changePage(page - 1)}
                                            className="rounded bg-neutral-800 px-4 py-2 disabled:opacity-40"
                                        >
                                            Previous
                                        </button>

                                        <span className="text-sm text-neutral-400">
                                            Page {page} of {results.total_pages}
                                        </span>

                                        <button
                                            type="button"
                                            disabled={page >= results.total_pages}
                                            onClick={() => changePage(page + 1)}
                                            className="rounded bg-neutral-800 px-4 py-2 disabled:opacity-40"
                                        >
                                            Next
                                        </button>

                                    </div>
                                )}
                            </>
                        )}
                    </>
                ) : loading ? (
                    <p className="text-neutral-400">
                        Loading series...
                    </p>
                ) : error ? (
                    <p role="alert" className="text-red-400">
                        {error}
                    </p>
                ) : (
                    <>
                        <SeriesSection
                            title="Trending This Week"
                            series={trending}
                        />

                        <SeriesSection
                            title="Popular Series"
                            series={popular}
                        />

                        <SeriesSection
                            title="Top Rated Series"
                            series={topRated}
                        />
                    </>
                )}
            </div>
        </main>
    );
}