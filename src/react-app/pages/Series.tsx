import CulturalCard from "../components/CulturalCard";
import Pagination from "../components/Pagination";
import useMediaDiscovery from "../hooks/useMediaDiscovery";
import { getTrendingSeries, getPopularSeries, getTopRatedSeries, searchSeries, discoverSeries, getSeriesGenres } from "../services/series";
import type { SeriesSummary, SeriesSortBy } from "../services/series";

interface SeriesSectionProps {
    title: string;
    series: SeriesSummary[];
}

const inputStyle =
    "h-10 w-full min-w-0 rounded-md border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary disabled:opacity-40";

function SeriesSection({ title, series }: SeriesSectionProps) {
    return (
        <section className="border-t border-border py-5">

            <h2 className="mb-4 text-lg font-semibold tracking-tight">
                {title}
            </h2>

            {series.length === 0 ? (

                <p className="text-sm text-muted">
                    No series found.
                </p>

            ) : (

                <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">

                    {series.map(item => (
                        <CulturalCard
                            key={item.id}
                            item={item}
                            compact
                        />
                    ))}

                </div>

            )}

        </section>
    );
}

export default function Series() {
    const {
        trending,
        popular,
        topRated,
        loading,
        error,
        query,
        genres,
        genreError,
        genreId,
        year,
        sortBy,
        page,
        searchQuery,
        isTitleSearch,
        activeYear,
        showResults,
        currentResult,
        results,
        changeQuery,
        changeGenre,
        changeYear,
        changeSort,
        handleClear,
        changePage,
    } = useMediaDiscovery<SeriesSummary, SeriesSortBy>({
        defaultSort: "popularity.desc",
        errorMessage: "Failed to load series.",
        getTrending: getTrendingSeries,
        getPopular: getPopularSeries,
        getTopRated: getTopRatedSeries,
        getGenres: getSeriesGenres,
        search: searchSeries,
        discover: discoverSeries,
    });

    function handlePageChange(nextPage: number) {
        changePage(nextPage);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    }

    return (
        <main className="bg-background px-4 py-6 text-foreground sm:px-6 sm:py-7">

            <div className="mx-auto w-full max-w-[1100px]">

                {/* Page header */}

                <header className="mb-5">

                    <h1 className="text-2xl font-semibold tracking-tight">
                        Series
                    </h1>

                </header>

                {/* Search and filters */}

                <div className="mb-6 space-y-3">

                    <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.4fr)_auto]">

                        {/* Search */}

                        <div className="relative min-w-0 sm:col-span-2 xl:col-span-1">

                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                                aria-hidden="true"
                            >
                                <circle cx="11" cy="11" r="7" />
                                <path d="m16 16 4 4" />
                            </svg>

                            <input
                                type="search"
                                aria-label="Search series by title"
                                placeholder="Search series..."
                                value={query}
                                maxLength={200}
                                onChange={event => changeQuery(event.target.value)}
                                className={`${inputStyle} pl-9`}
                            />

                        </div>

                        {/* Genre */}

                        <select
                            aria-label="Genre"
                            value={genreId}
                            disabled={isTitleSearch || genres.length === 0}
                            onChange={event => changeGenre(event.target.value)}
                            className={inputStyle}
                        >

                            <option value="">
                                All genres
                            </option>

                            {genres.map(genre => (
                                <option
                                    key={genre.id}
                                    value={genre.id}
                                >
                                    {genre.name}
                                </option>
                            ))}

                        </select>

                        {/* First air year */}

                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            aria-label="First air year"
                            placeholder="First air year"
                            value={year}
                            disabled={isTitleSearch}
                            onChange={event => changeYear(event.target.value)}
                            className={inputStyle}
                        />

                        {/* Sorting */}

                        <select
                            aria-label="Sort series"
                            value={sortBy}
                            disabled={isTitleSearch}
                            onChange={event => changeSort(event.target.value as SeriesSortBy)}
                            className={inputStyle}
                        >

                            <option value="popularity.desc">
                                Most popular
                            </option>

                            <option value="vote_average.desc">
                                Top rated
                            </option>

                            <option value="first_air_date.desc">
                                Newest first
                            </option>

                        </select>

                        {/* Clear filters */}

                        <button
                            type="button"
                            onClick={handleClear}
                            className="justify-self-start cursor-pointer px-2 py-2 text-sm text-muted transition-colors hover:text-primary"
                        >
                            Clear
                        </button>

                    </div>

                    {isTitleSearch && (
                        <p className="text-xs text-muted">
                            Clear the search field to browse using filters.
                        </p>
                    )}

                    {!isTitleSearch && year && activeYear === undefined && (
                        <p className="text-xs text-muted">
                            Enter a valid four-digit first air year.
                        </p>
                    )}

                    {genreError && (
                        <p
                            role="alert"
                            className="text-sm text-red-400"
                        >
                            {genreError}
                        </p>
                    )}

                </div>

                {/* Search results */}

                {showResults ? (

                    !currentResult ? (

                        <p
                            role="status"
                            className="text-sm text-muted"
                        >
                            Loading results...
                        </p>

                    ) : currentResult.error ? (

                        <p
                            role="alert"
                            className="text-red-400"
                        >
                            {currentResult.error}
                        </p>

                    ) : results && (

                        <>

                            <p className="mb-4 text-sm text-muted">
                                {results.total_results} results found
                            </p>

                            <SeriesSection
                                title={
                                    isTitleSearch
                                        ? `Results for "${searchQuery}"`
                                        : "Discover Series"
                                }
                                series={results.results}
                            />

                            <Pagination
                                page={page}
                                totalPages={results.total_pages}
                                onChange={handlePageChange}
                            />

                        </>

                    )

                ) : loading ? (

                    <p
                        role="status"
                        className="text-sm text-muted"
                    >
                        Loading series...
                    </p>

                ) : error ? (

                    <p
                        role="alert"
                        className="text-red-400"
                    >
                        {error}
                    </p>

                ) : (

                    <>

                        <SeriesSection
                            title="Trending this week"
                            series={trending}
                        />

                        <SeriesSection
                            title="Popular series"
                            series={popular}
                        />

                        <SeriesSection
                            title="Top rated series"
                            series={topRated}
                        />

                    </>

                )}

            </div>

        </main>
    );
}