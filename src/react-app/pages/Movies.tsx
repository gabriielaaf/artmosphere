import { Link } from "react-router-dom";
import MovieCard from "../components/MovieCard";
import useMediaDiscovery from "../hooks/useMediaDiscovery";
import { getTrendingMovies, getPopularMovies, getTopRatedMovies, searchMovies, discoverMovies, getMovieGenres } from "../services/movies";
import type { MovieSummary, MovieSortBy } from "../services/movies";

interface MovieSectionProps {
    title: string;
    movies: MovieSummary[];
}

const inputStyle =
    "rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-white outline-none focus:border-orange-500 disabled:opacity-40";

function MovieSection({ title, movies }: MovieSectionProps) {
    return (
        <section className="mb-12">
            <h2 className="mb-5 text-2xl font-semibold">
                {title}
            </h2>

            {movies.length === 0 ? (
                <p className="text-neutral-400">
                    No movies found.
                </p>
            ) : (
                <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                    {movies.map(movie => (
                        <MovieCard key={movie.id} movie={movie} />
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
                        Movies
                    </h1>

                    <p className="mt-3 text-neutral-400">
                        Discover new stories and find your next favourite movie.
                    </p>
                </header>

                {/* Search and filters */}

                <div className="mb-12 space-y-4">
                    <input
                        type="search"
                        aria-label="Search movies by title"
                        placeholder="Search movies..."
                        value={query}
                        maxLength={200}
                        onChange={event => changeQuery(event.target.value)}
                        className={`${inputStyle} w-full`}
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                        <p className="text-xs text-neutral-500">
                            Clear the search field to browse using filters.
                        </p>
                    )}

                    {!isTitleSearch && year && activeYear === undefined && (
                        <p className="text-xs text-neutral-500">
                            Enter a valid four-digit release year.
                        </p>
                    )}

                    {genreError && (
                        <p className="text-sm text-neutral-400">
                            {genreError}
                        </p>
                    )}

                    <button
                        type="button"
                        onClick={handleClear}
                        className="rounded-lg border border-neutral-700 px-5 py-2 text-neutral-300 hover:bg-neutral-800"
                    >
                        Clear
                    </button>
                </div>

                {/* Search results */}

                {showResults ? (
                    !currentResult ? (
                        <p className="text-neutral-400" role="status">
                            Loading results...
                        </p>
                    ) : currentResult.error ? (
                        <p role="alert" className="text-red-400">
                            {currentResult.error}
                        </p>
                    ) : results && (
                        <>
                            <p className="mb-4 text-sm text-neutral-400">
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

                            {/* Pagination */}

                            {results.total_pages > 1 && (
                                <div className="flex items-center justify-center gap-6 pb-10">
                                    <button
                                        type="button"
                                        onClick={() => handlePageChange(page - 1)}
                                        disabled={page <= 1}
                                        className="rounded-lg border border-neutral-700 px-4 py-2 hover:bg-neutral-800 disabled:opacity-30"
                                    >
                                        Previous
                                    </button>

                                    <span className="text-sm text-neutral-400">
                                        Page {page} of {results.total_pages}
                                    </span>

                                    <button
                                        type="button"
                                        onClick={() => handlePageChange(page + 1)}
                                        disabled={page >= results.total_pages}
                                        className="rounded-lg border border-neutral-700 px-4 py-2 hover:bg-neutral-800 disabled:opacity-30"
                                    >
                                        Next
                                    </button>
                                </div>
                            )}
                        </>
                    )
                ) : (
                    /* Initial discovery sections */

                    loading ? (
                        <p className="text-neutral-400">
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
                    )
                )}
            </div>
        </main>
    );
}