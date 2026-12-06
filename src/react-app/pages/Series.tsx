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
    "min-w-0 rounded-md border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary disabled:opacity-40";

function SeriesSection({ title, series }: SeriesSectionProps) {
    return (
        <section className="mb-9">
            <h2 className="mb-5 text-xl font-semibold">
                {title}
            </h2>

            {series.length === 0 ? (
                <p className="text-sm text-muted">
                    No series found.
                </p>
            ) : (
                <div className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
                    {series.map(item => (
                        <CulturalCard key={item.id} item={item} />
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
        <main className="min-h-[calc(100dvh-72px)] bg-background px-5 py-7 text-foreground sm:px-6 lg:px-10">
            <div className="mx-auto w-full max-w-[1600px]">

                <header className="mb-6">
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Series
                    </h1>
                </header>

                {/* Search and filters */}

                <div className="mb-9 space-y-3">
                    <input
                        type="search"
                        aria-label="Search series by title"
                        placeholder="Search series..."
                        value={query}
                        maxLength={200}
                        onChange={event => changeQuery(event.target.value)}
                        className={`${inputStyle} w-full`}
                    />

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <select
                            aria-label="Genre"
                            value={genreId}
                            disabled={isTitleSearch || genres.length === 0}
                            onChange={event => changeGenre(event.target.value)}
                            className={inputStyle}
                        >
                            <option value="">All genres</option>

                            {genres.map(genre => (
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
                            onChange={event => changeYear(event.target.value)}
                            className={inputStyle}
                        />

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
                                First air date (newest first)
                            </option>
                        </select>
                    </div>

                    {isTitleSearch && (
                        <p className="text-sm text-muted">
                            Clear the search field to browse using filters.
                        </p>
                    )}

                    {!isTitleSearch && year && activeYear === undefined && (
                        <p className="text-sm text-muted">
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
                        className="cursor-pointer px-1 py-1 text-sm text-muted transition-colors hover:text-primary"
                    >
                        Clear
                    </button>
                </div>

                {/* Search and filter results */}

                {showResults ? (
                    !currentResult ? (
                        <p role="status" className="text-sm text-muted">
                            Loading results...
                        </p>
                    ) : currentResult.error ? (
                        <p role="alert" className="text-red-400">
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
                    <p role="status" className="text-sm text-muted">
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