import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MovieCard from "../components/MovieCard";
import { getTrendingMovies, getPopularMovies, getTopRatedMovies, searchMovies, discoverMovies, getMovieGenres } from "../services/movies";
import type { MovieSummary, MovieGenre, MovieSortBy, MovieListResponse } from "../services/movies";

interface MovieSectionProps {
    title: string;
    movies: MovieSummary[];
}

interface MovieResult {
    key: string;
    data: MovieListResponse | null;
    error: string;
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
                    {movies.map((movie) => (
                        <MovieCard key={movie.id} movie={movie} />
                    ))}
                </div>
            )}
        </section>
    );
}

export default function Movies() {
    // Initial discovery sections.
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
    const [page, setPage] = useState(1);

    // Search results.
    const [result, setResult] = useState<MovieResult | null>(null);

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

    // Search and filter movies automatically.
    useEffect(() => {
        if (!showResults) {
            return;
        }

        const controller = new AbortController();

        const timeout = setTimeout(async () => {
            try {
                const response = searchQuery
                    ? await searchMovies(
                        searchQuery,
                        page,
                        controller.signal
                    )
                    : await discoverMovies(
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
                            : "Failed to load movies.",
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
                            aria-label="Release year"
                            placeholder="Release year"
                            value={year}
                            disabled={isTitleSearch}
                            onChange={(event) => {
                                setYear(event.target.value.replace(/\D/g, ""));
                                setPage(1);
                            }}
                            className={inputStyle}
                        />

                        <select
                            aria-label="Sort movies"
                            value={sortBy}
                            disabled={isTitleSearch}
                            onChange={(event) => {
                                setSortBy(event.target.value as MovieSortBy);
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

                            {results.total_pages > 1 && (
                                <div className="flex items-center justify-center gap-6 pb-10">
                                    <button
                                        onClick={() => changePage(page - 1)}
                                        disabled={page <= 1}
                                        className="rounded-lg border border-neutral-700 px-4 py-2 hover:bg-neutral-800 disabled:opacity-30"
                                    >
                                        Previous
                                    </button>

                                    <span className="text-sm text-neutral-400">
                                        Page {page} of {results.total_pages}
                                    </span>

                                    <button
                                        onClick={() => changePage(page + 1)}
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