import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getMovieDetails, getMovieCredits } from "../services/movies";
import type { MovieDetails as MovieDetailsData, MovieContribution } from "../services/movies";

import LibraryActions from "../components/LibraryActions";

function formatRuntime(runtime: number | null) {
    if (!runtime) {
        return "Unknown duration";
    }

    const hours = Math.floor(runtime / 60);
    const minutes = runtime % 60;

    return hours > 0
        ? `${hours}h ${minutes}m`
        : `${minutes}m`;
}

function ContributorCard({ contribution }: {
    contribution: MovieContribution;
}) {
    const { contributor, character, role } = contribution;

    return (
        <article className="min-w-0">
            <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-neutral-800">
                <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
                    No image
                </div>

                {contributor.image_url && (
                    <img
                        src={contributor.image_url}
                        alt={contributor.name}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                        onError={(event) => {
                            event.currentTarget.style.display = "none";
                        }}
                    />
                )}
            </div>

            <h3 className="mt-3 font-semibold text-white">
                {contributor.name}
            </h3>

            <p className="mt-1 text-sm capitalize text-neutral-400">
                {character || role}
            </p>
        </article>
    );
}

function MovieDetailsContent({ movieId }: { movieId: number }) {
    const [movie, setMovie] = useState<MovieDetailsData | null>(null);
    const [contributions, setContributions] = useState<MovieContribution[]>([]);
    const [creditsLoading, setCreditsLoading] = useState(true);
    const [showFullCast, setShowFullCast] = useState(false);
    const [error, setError] = useState("");
    const [creditsError, setCreditsError] = useState("");

    useEffect(() => {
        const controller = new AbortController();

        window.scrollTo(0, 0);

        getMovieDetails(movieId, controller.signal)
            .then((data) => {
                if (!controller.signal.aborted) {
                    setMovie(data);
                }
            })
            .catch((error) => {
                if (!controller.signal.aborted) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Failed to load movie."
                    );
                }
            });

        getMovieCredits(movieId, controller.signal)
            .then((data) => {
                if (!controller.signal.aborted) {
                    setContributions(data.contributions);
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setCreditsError("Failed to load movie credits.");
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setCreditsLoading(false);
                }
            });

        return () => controller.abort();
    }, [movieId]);

    const directors = [...new Map(
        contributions
            .filter((item) => item.role === "director")
            .map((item) => [item.contributor.id, item.contributor])
    ).values()];

    const writers = [...new Map(
        contributions
            .filter((item) => item.role === "writer")
            .map((item) => [item.contributor.id, item.contributor])
    ).values()];

    const cast = contributions.filter(
        (item) => item.role === "actor"
    );

    const visibleCast = showFullCast
        ? cast
        : cast.slice(0, 12);

    return (
        <main className="min-h-screen bg-neutral-950 text-white">
            <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
                <Link to="/" className="text-xl font-bold">
                    artmosphere<span className="text-orange-500">.</span>
                </Link>

                <Link
                    to="/discover/movies"
                    className="text-sm text-orange-500 hover:text-orange-400"
                >
                    ← Back to Movies
                </Link>
            </nav>

            {error ? (
                <p role="alert" className="p-6 text-red-400">
                    {error}
                </p>
            ) : !movie ? (
                <p role="status" className="p-6 text-neutral-400">
                    Loading movie...
                </p>
            ) : (
                <>
                    {/* Movie hero */}
                    <section className="relative overflow-hidden">
                        {movie.backdrop_url && (
                            <img
                                src={movie.backdrop_url}
                                alt=""
                                className="absolute inset-0 h-full w-full object-cover object-center opacity-30"
                                onError={(event) => {
                                    event.currentTarget.style.display = "none";
                                }}
                            />
                        )}

                        <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-950/60 to-neutral-950/20" />

                        <div className="relative mx-auto flex max-w-7xl flex-col gap-10 px-6 py-14 md:flex-row md:items-end">
                            {/* Poster */}
                            <div className="relative mx-auto aspect-[2/3] w-48 shrink-0 overflow-hidden rounded-xl bg-neutral-800 shadow-2xl md:mx-0 md:w-64">
                                <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
                                    No poster available
                                </div>

                                {movie.image_url && (
                                    <img
                                        src={movie.image_url}
                                        alt={movie.title}
                                        className="absolute inset-0 h-full w-full object-cover"
                                        onError={(event) => {
                                            event.currentTarget.style.display = "none";
                                        }}
                                    />
                                )}
                            </div>

                            {/* Movie information */}
                            <div className="flex-1">
                                <p className="mb-3 text-sm font-medium uppercase tracking-widest text-orange-500">
                                    Movie
                                </p>

                                <h1 className="text-4xl font-bold md:text-6xl">
                                    {movie.title}
                                </h1>

                                <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-neutral-300">
                                    <span>
                                        {movie.release_date?.slice(0, 4) ?? "Unknown year"}
                                    </span>

                                    <span>•</span>

                                    <span>
                                        {formatRuntime(movie.runtime)}
                                    </span>
                                </div>

                                {/* Genres */}
                                <div className="mt-5 flex flex-wrap gap-2">
                                    {movie.genres.map((genre) => (
                                        <span
                                            key={genre}
                                            className="rounded-full border border-neutral-600 bg-neutral-900/70 px-4 py-1 text-sm"
                                        >
                                            {genre}
                                        </span>
                                    ))}
                                </div>

                                <LibraryActions
                                    key={`movie-${movieId}`}
                                    type="movie"
                                    id={movieId}
                                />

                                {/* Synopsis */}
                                <h2 className="mb-3 mt-8 text-xl font-semibold">
                                    Overview
                                </h2>

                                <p className="max-w-3xl leading-relaxed text-neutral-300">
                                    {movie.description || "No description available."}
                                </p>

                                {/* Directors and writers */}
                                {!creditsError && !creditsLoading && (
                                    <div className="mt-8 flex flex-wrap gap-10">
                                        {directors.length > 0 && (
                                            <div>
                                                <h3 className="text-sm text-neutral-400">
                                                    {directors.length === 1 ? "Director" : "Directors"}
                                                </h3>

                                                <p className="mt-1 font-semibold">
                                                    {directors.map((person) => person.name).join(", ")}
                                                </p>
                                            </div>
                                        )}

                                        {writers.length > 0 && (
                                            <div>
                                                <h3 className="text-sm text-neutral-400">
                                                    {writers.length === 1 ? "Writer" : "Writers"}
                                                </h3>

                                                <p className="mt-1 font-semibold">
                                                    {writers.map((person) => person.name).join(", ")}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>

                    {/* Cast */}
                    <section className="mx-auto max-w-7xl px-6 py-10">
                        <div className="mb-6 flex items-center justify-between gap-4">
                            <h2 className="text-2xl font-semibold">
                                Cast
                            </h2>

                            {cast.length > 12 && (
                                <button
                                    type="button"
                                    onClick={() => setShowFullCast(!showFullCast)}
                                    className="text-sm text-orange-500 hover:text-orange-400"
                                >
                                    {showFullCast ? "Show less" : "View full cast"}
                                </button>
                            )}
                        </div>

                        {creditsLoading ? (
                            <p role="status" className="text-neutral-400">
                                Loading cast...
                            </p>
                        ) : creditsError ? (
                            <p role="alert" className="text-red-400">
                                {creditsError}
                            </p>
                        ) : cast.length === 0 ? (
                            <p className="text-neutral-400">
                                No cast information available.
                            </p>
                        ) : (
                            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                                {visibleCast.map((contribution, index) => (
                                    <ContributorCard
                                        key={`${contribution.contributor.id}-${index}`}
                                        contribution={contribution}
                                    />
                                ))}
                            </div>
                        )}
                    </section>
                </>
            )}
        </main>
    );
}

export default function MovieDetails() {
    const { id } = useParams();
    const movieId = Number(id);

    if (!id || !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(movieId)) {
        return (
            <main className="min-h-screen bg-neutral-950 p-8 text-white">
                <p>Invalid movie ID.</p>

                <Link
                    to="/discover/movies"
                    className="mt-4 inline-block text-orange-500"
                >
                    ← Back to Movies
                </Link>
            </main>
        );
    }

    return (
        <MovieDetailsContent
            key={movieId}
            movieId={movieId}
        />
    );
}