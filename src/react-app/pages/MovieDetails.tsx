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

function ContributorCard({
    contribution,
}: {
    contribution: MovieContribution;
}) {
    const { contributor, character, role } = contribution;

    return (
        <article className="min-w-0">

            <div className="relative aspect-[2/3] overflow-hidden rounded-md bg-surface-hover">

                <div className="absolute inset-0 flex items-center justify-center text-sm text-muted">
                    No image
                </div>

                {contributor.image_url && (
                    <img
                        src={contributor.image_url}
                        alt={contributor.name}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                        onError={event => {
                            event.currentTarget.style.display = "none";
                        }}
                    />
                )}

            </div>

            <h3 className="mt-2 text-sm font-semibold text-foreground">
                {contributor.name}
            </h3>

            <p className="mt-1 text-xs capitalize text-muted">
                {character || role}
            </p>

        </article>
    );
}

function MovieDetailsContent({
    movieId,
}: {
    movieId: number;
}) {
    const [movie, setMovie] = useState<MovieDetailsData | null>(null);
    const [contributions, setContributions] = useState<MovieContribution[]>([]);
    const [creditsLoading, setCreditsLoading] = useState(true);
    const [showFullCast, setShowFullCast] = useState(false);
    const [error, setError] = useState("");
    const [creditsError, setCreditsError] = useState("");

    // Load movie details and credits

    useEffect(() => {
        const controller = new AbortController();

        window.scrollTo(0, 0);

        getMovieDetails(movieId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setMovie(data);
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Failed to load movie."
                    );
                }
            });

        getMovieCredits(movieId, controller.signal)
            .then(data => {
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
            .filter(item => item.role === "director")
            .map(item => [item.contributor.id, item.contributor])
    ).values()];

    const writers = [...new Map(
        contributions
            .filter(item => item.role === "writer")
            .map(item => [item.contributor.id, item.contributor])
    ).values()];

    const cast = contributions.filter(
        item => item.role === "actor"
    );

    const visibleCast = showFullCast
        ? cast
        : cast.slice(0, 12);

    return (
        <main className="bg-background px-4 py-6 text-foreground sm:px-6 sm:py-7">

            <div className="mx-auto w-full max-w-[1100px]">

                {/* Back to discovery */}

                <Link
                    to="/discover/movies"
                    className="mb-6 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-primary"
                >

                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-5 w-5"
                        aria-hidden="true"
                    >
                        <path d="m12 19-7-7 7-7M5 12h14" />
                    </svg>

                    Back to movies

                </Link>

                {error ? (

                    <p
                        role="alert"
                        className="text-sm text-red-400"
                    >
                        {error}
                    </p>

                ) : !movie ? (

                    <p
                        role="status"
                        className="text-sm text-muted"
                    >
                        Loading movie...
                    </p>

                ) : (

                    <>

                        {/* Movie details */}

                        <section className="relative isolate overflow-hidden rounded-lg">

                            {/* Cinematic backdrop */}

                            {movie.backdrop_url && (

                                <>

                                    <img
                                        src={movie.backdrop_url}
                                        alt=""
                                        className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover object-center opacity-40"
                                        onError={event => {
                                            event.currentTarget.style.display = "none";
                                        }}
                                    />

                                    <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-background/45 via-background/65 to-background/80" />

                                    <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-background via-transparent to-transparent" />

                                </>

                            )}

                            <div className="flex flex-col items-start gap-6 p-5 sm:p-6 md:flex-row md:gap-8">

                                {/* Poster */}

                                <div className="relative mx-auto aspect-[2/3] w-full max-w-52 shrink-0 overflow-hidden rounded-md bg-surface-hover md:mx-0 md:w-60 md:max-w-none">

                                    <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm text-muted">
                                        No poster available
                                    </div>

                                    {movie.image_url && (

                                        <img
                                            src={movie.image_url}
                                            alt={movie.title}
                                            className="absolute inset-0 h-full w-full object-cover"
                                            onError={event => {
                                                event.currentTarget.style.display = "none";
                                            }}
                                        />

                                    )}

                                </div>

                                {/* Movie information */}

                                <div className="min-w-0 flex-1">

                                    <h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">
                                        {movie.title}
                                    </h1>

                                    {/* Metadata */}

                                    <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                                        {[
                                            movie.release_date?.slice(0, 4) ?? "Unknown year",
                                            formatRuntime(movie.runtime),
                                            movie.genres.join(", "),
                                        ].filter(Boolean).join(" · ")}
                                    </p>

                                    {/* Library actions */}

                                    <LibraryActions
                                        key={`movie-${movieId}`}
                                        type="movie"
                                        id={movieId}
                                    />

                                    {/* Overview */}

                                    <section className="mt-7">

                                        <h2 className="mb-2 text-lg font-semibold">
                                            Overview
                                        </h2>

                                        <p className="text-sm leading-relaxed text-foreground sm:text-base">
                                            {movie.description || "No description available."}
                                        </p>

                                    </section>

                                    {/* Directors and writers */}

                                    {!creditsError && !creditsLoading && (

                                        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-sm">

                                            {directors.length > 0 && (

                                                <>

                                                    <dt className="font-medium text-muted">
                                                        {directors.length === 1
                                                            ? "Director"
                                                            : "Directors"}
                                                    </dt>

                                                    <dd className="min-w-0 break-words">
                                                        {directors.map(person => person.name).join(", ")}
                                                    </dd>

                                                </>

                                            )}

                                            {writers.length > 0 && (

                                                <>

                                                    <dt className="font-medium text-muted">
                                                        {writers.length === 1
                                                            ? "Writer"
                                                            : "Writers"}
                                                    </dt>

                                                    <dd className="min-w-0 break-words">
                                                        {writers.map(person => person.name).join(", ")}
                                                    </dd>

                                                </>

                                            )}

                                        </dl>

                                    )}

                                </div>

                            </div>

                        </section>

                        {/* Cast */}

                        <section className="mt-5 border-t border-border pt-6 pb-12">

                            <div className="mb-5 flex items-center justify-between gap-4">

                                <h2 className="text-xl font-semibold tracking-tight">
                                    Cast
                                </h2>

                                {cast.length > 12 && (

                                    <button
                                        type="button"
                                        aria-expanded={showFullCast}
                                        onClick={() => setShowFullCast(previous => !previous)}
                                        className="cursor-pointer text-sm text-muted transition-colors hover:text-primary"
                                    >
                                        {showFullCast
                                            ? "Show less"
                                            : "View full cast"}
                                    </button>

                                )}

                            </div>

                            {creditsLoading ? (

                                <p
                                    role="status"
                                    className="text-sm text-muted"
                                >
                                    Loading cast...
                                </p>

                            ) : creditsError ? (

                                <p
                                    role="alert"
                                    className="text-sm text-red-400"
                                >
                                    {creditsError}
                                </p>

                            ) : cast.length === 0 ? (

                                <p className="text-sm text-muted">
                                    No cast information available.
                                </p>

                            ) : (

                                <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">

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

            </div>

        </main>
    );
}

export default function MovieDetails() {
    const { id } = useParams();
    const movieId = Number(id);

    if (!id || !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(movieId)) {
        return (
            <main className="min-h-screen bg-background p-8 text-foreground">

                <p>Invalid movie ID.</p>

                <Link
                    to="/discover/movies"
                    className="mt-4 inline-block text-primary"
                >
                    ← Back to movies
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