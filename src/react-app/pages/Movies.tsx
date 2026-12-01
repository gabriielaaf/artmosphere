import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import MovieCard from "../components/MovieCard";
import { getTrendingMovies, getPopularMovies, getTopRatedMovies, searchMovies, discoverMovies, getMovieGenres } from "../services/movies";
import type { MovieSummary, MovieGenre, MovieSortBy, MovieFilters, MovieListResponse } from "../services/movies";

interface MovieSectionProps {
    title: string;
    movies: MovieSummary[];
}

type MovieRequest =
    | { mode: "search"; query: string; page: number }
    | { mode: "discover"; filters: MovieFilters; page: number };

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
                    {movies.map((movie) => (
                        <MovieCard key={movie.id} movie={movie} />
                    ))}
                </div>
            )}
        </section>
    );
}

export default function Movies() {
    // Discovery sections.
    const [trending, setTrending] = useState<MovieSummary[]>([]);
    const [popular, setPopular] = useState<MovieSummary[]>([]);
    const [topRated, setTopRated] = useState<MovieSummary[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Search and filters.
    const [query, setQuery] = useState("");
    const [genres, setGenres] = useState<MovieGenre[]>([]);
    const [genreError, setGenreError] = useState("");
    const [genreId, setGenreId] = useState("");
    const [year, setYear] = useState("");
    const [sortBy, setSortBy] = useState<MovieSortBy>("popularity.desc");

    // Search and discovery results.
    const [request, setRequest] = useState<MovieRequest | null>(null);
    const [results, setResults] = useState<MovieListResponse | null>(null);
    const [resultsLoading, setResultsLoading] = useState(false);
    const [resultsError, setResultsError] = useState("");

    const isTitleSearch = query.trim().length > 0;

    // Load the initial discovery page.
    useEffect(() => {
        const controller = new AbortController();

        async function loadMovies() {
            try {
                const [trendingData, popularData, topRatedData] = await Promise.all([
                    getTrendingMovies(controller.signal),
                    getPopularMovies(controller.signal),
                    getTopRatedMovies(controller.signal),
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
                            : "Failed to load movies."
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void loadMovies();

        getMovieGenres(controller.signal)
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

    // Load search or filtered results.
    useEffect(() => {
        if (!request) {
            return;
        }

        const controller = new AbortController();

        async function loadResults(activeRequest: MovieRequest) {
            try {
                const response = activeRequest.mode === "search"
                    ? await searchMovies(
                        activeRequest.query,
                        activeRequest.page,
                        controller.signal
                    )
                    : await discoverMovies(
                        activeRequest.filters,
                        activeRequest.page,
                        controller.signal
                    );

                if (!controller.signal.aborted) {
                    setResults(response);
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setResultsError(
                        error instanceof Error
                            ? error.message
                            : "Failed to load results."
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setResultsLoading(false);
                }
            }
        }

        void loadResults(request);

        return () => controller.abort();
    }, [request]);

    function applyRequest(nextRequest: MovieRequest) {
        setResults(null);
        setResultsError("");
        setResultsLoading(true);
        setRequest(nextRequest);
    }

    function handleSearch(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (isTitleSearch) {
            applyRequest({
                mode: "search",
                query: query.trim(),
                page: 1,
            });

            return;
        }

        applyRequest({
            mode: "discover",
            filters: {
                genreId: genreId ? Number(genreId) : undefined,
                year: year ? Number(year) : undefined,
                sortBy,
            },
            page: 1,
        });
    }

    function handleClear() {
        setQuery("");
        setGenreId("");
        setYear("");
        setSortBy("popularity.desc");

        setRequest(null);
        setResults(null);
        setResultsError("");
        setResultsLoading(false);
    }

    function changePage(page: number) {
        if (!request || !results) {
            return;
        }

        if (page < 1 || page > results.total_pages) {
            return;
        }

        applyRequest({
            ...request,
            page,
        });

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

                <header className="mb-10 mt-10">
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
                <form onSubmit={handleSearch} className="mb-12 space-y-4">
                    <input
                        type="search"
                        aria-label="Search movies by title"
                        placeholder="Search movies..."
                        value={query}
                        maxLength={200}
                        onChange={(event) => setQuery(event.target.value)}
                        className={`${inputStyle} w-full`}
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <select
                            aria-label="Genre"
                            value={genreId}
                            onChange={(event) => setGenreId(event.target.value)}
                            disabled={isTitleSearch || genres.length === 0}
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
                            type="number"
                            aria-label="Release year"
                            placeholder="Release year"
                            value={year}
                            min={1}
                            max={9999}
                            step={1}
                            onChange={(event) => setYear(event.target.value)}
                            disabled={isTitleSearch}
                            className={inputStyle}
                        />

                        <select
                            aria-label="Sort movies"
                            value={sortBy}
                            onChange={(event) =>
                                setSortBy(event.target.value as MovieSortBy)
                            }
                            disabled={isTitleSearch}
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
                            Clear the search field to browse movies using filters.
                        </p>
                    )}

                    {genreError && (
                        <p className="text-xs text-neutral-400">
                            {genreError}
                        </p>
                    )}

                    <div className="flex gap-3">
                        <button
                            type="submit"
                            className="rounded-lg bg-orange-500 px-6 py-2 font-semibold text-black hover:bg-orange-600"
                        >
                            {isTitleSearch ? "Search" : "Apply filters"}
                        </button>

                        <button
                            type="button"
                            onClick={handleClear}
                            className="rounded-lg border border-neutral-700 px-6 py-2 text-neutral-300 hover:bg-neutral-800"
                        >
                            Clear
                        </button>
                    </div>
                </form>

                {/* Search and filtered results */}
                {request ? (
                    resultsLoading ? (
                        <p className="text-neutral-400">
                            Loading results...
                        </p>
                    ) : resultsError ? (
                        <p role="alert" className="text-red-400">
                            {resultsError}
                        </p>
                    ) : results && (
                        <>
                            <p className="mb-4 text-sm text-neutral-400">
                                {results.total_results} results found
                            </p>

                            <MovieSection
                                title={
                                    request.mode === "search"
                                        ? `Results for "${request.query}"`
                                        : "Discover Movies"
                                }
                                movies={results.results}
                            />

                            {results.total_pages > 1 && (
                                <div className="flex items-center justify-center gap-6 pb-10">
                                    <button
                                        onClick={() => changePage(results.page - 1)}
                                        disabled={results.page <= 1}
                                        className="rounded-lg border border-neutral-700 px-4 py-2 hover:bg-neutral-800 disabled:opacity-30"
                                    >
                                        Previous
                                    </button>

                                    <span className="text-sm text-neutral-400">
                                        Page {results.page} of {results.total_pages}
                                    </span>

                                    <button
                                        onClick={() => changePage(results.page + 1)}
                                        disabled={results.page >= results.total_pages}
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