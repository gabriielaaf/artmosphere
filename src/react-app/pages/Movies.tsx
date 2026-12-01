import { useEffect, useState } from "react";
import MovieCard from "../components/MovieCard";
import { getTrendingMovies, getPopularMovies, getTopRatedMovies } from "../services/movies";
import type { MovieSummary } from "../services/movies";

interface MovieSectionProps {
    title: string;
    movies: MovieSummary[];
}

function MovieSection({ title, movies }: MovieSectionProps) {
    return (
        <section className="mb-12">
            <h2 className="mb-5 text-2xl font-semibold">
                {title}
            </h2>

            {movies.length === 0 ? (
                <p className="text-neutral-400">
                    No movies available.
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
    const [trending, setTrending] = useState<MovieSummary[]>([]);
    const [popular, setPopular] = useState<MovieSummary[]>([]);
    const [topRated, setTopRated] = useState<MovieSummary[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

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
                            : "Something went wrong."
                    );
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void loadMovies();

        return () => controller.abort();
    }, []);

    return (
        <main className="min-h-screen bg-neutral-950 px-6 py-8 text-white md:px-12">
            <div className="mx-auto max-w-7xl">
                <a
                    href="/"
                    className="text-xl font-bold"
                >
                    artmosphere<span className="text-orange-500">.</span>
                </a>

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

                {loading ? (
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
                )}
            </div>
        </main>
    );
}