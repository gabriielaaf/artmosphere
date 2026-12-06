import CulturalCard from "../components/CulturalCard";
import Pagination from "../components/Pagination";
import useMediaDiscovery from "../hooks/useMediaDiscovery";
import { getTrendingMovies, getPopularMovies, getTopRatedMovies, searchMovies, discoverMovies, getMovieGenres } from "../services/movies";
import type { MovieSummary, MovieSortBy } from "../services/movies";

interface MovieSectionProps {
    title: string;
    movies: MovieSummary[];
}

const inputStyle =
    "min-w-0 rounded-md border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary disabled:opacity-40";

function MovieSection({ title, movies }: MovieSectionProps) {
    return (
        <section className="mb-9">
            <h2 className="mb-5 text-xl font-semibold">
                {title}
            </h2>

            {movies.length === 0 ? (
                <p className="text-sm text-muted">
                    No movies found.
                </p>
            ) : (
                <div className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
                    {movies.map(movie => (
                        <CulturalCard key={movie.id} item={movie} />
                    ))}
                </div>
            )}
        </section>
    );
}

export default function Movies() {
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
    } = useMediaDiscovery<MovieSummary, MovieSortBy>({
        defaultSort: "popularity.desc",
        errorMessage: "Failed to load movies.",
        getTrending: getTrendingMovies,
        getPopular: getPopularMovies,
        getTopRated: getTopRatedMovies,
        getGenres: getMovieGenres,
        search: searchMovies,
        discover: discoverMovies,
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
                        Movies
                    </h1>
                </header>

                {/* Search and filters */}

                <div className="mb-9 space-y-3">
                    <input
                        type="search"
                        aria-label="Search movies by title"
                        placeholder="Search movies..."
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
                            aria-label="Release year"
                            placeholder="Release year"
                            value={year}
                            disabled={isTitleSearch}
                            onChange={event => changeYear(event.target.value)}
                            className={inputStyle}
                        />

                        <select
                            aria-label="Sort movies"
                            value={sortBy}
                            disabled={isTitleSearch}
                            onChange={event => changeSort(event.target.value as MovieSortBy)}
                            className={inputStyle}
                        >
                            <option value="popularity.desc">
                                Most popular
                            </option>

                            <option value="vote_average.desc">
                                Top rated
                            </option>

                            <option value="primary_release_date.desc">
                                Release date (newest first)
                            </option>
                        </select>
                    </div>

                    {isTitleSearch && (
                        <p className="text-xs text-muted">
                            Clear the search field to browse using filters.
                        </p>
                    )}

                    {!isTitleSearch && year && activeYear === undefined && (
                        <p className="text-xs text-muted">
                            Enter a valid four-digit release year.
                        </p>
                    )}

                    {genreError && (
                        <p className="text-sm text-muted">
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

                {/* Search results */}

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

                            <MovieSection
                                title={
                                    isTitleSearch
                                        ? `Results for "${searchQuery}"`
                                        : "Discover Movies"
                                }
                                movies={results.results}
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
                        Loading movies...
                    </p>
                ) : error ? (
                    <p role="alert" className="text-red-400">
                        {error}
                    </p>
                ) : (
                    <>
                        <MovieSection
                            title="Trending This Week"
                            movies={trending}
                        />

                        <MovieSection
                            title="Popular Movies"
                            movies={popular}
                        />

                        <MovieSection
                            title="Top Rated Movies"
                            movies={topRated}
                        />
                    </>
                )}
            </div>
        </main>
    );
}