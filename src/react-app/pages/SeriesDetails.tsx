import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getSeriesDetails, getSeriesCredits } from "../services/series";
import type { SeriesDetails as SeriesDetailsData, SeriesContribution, SeriesContributor } from "../services/series";
import LibraryActions from "../components/LibraryActions";

interface SeriesDetailsContentProps {
    seriesId: number;
}

interface ContributorCardProps {
    contributor: SeriesContributor;
    subtitle: string;
}

interface CastMember {
    contributor: SeriesContributor;
    characters: string[];
}

function formatRuntime(runtime: number | null): string {
    if (!runtime || runtime <= 0) {
        return "Unknown episode duration";
    }

    return `${runtime} min / episode`;
}

function ContributorCard({
    contributor,
    subtitle,
}: ContributorCardProps) {
    return (
        <article className="min-w-0">

            <div className="relative aspect-[2/3] overflow-hidden rounded-md bg-surface-hover">

                <div className="absolute inset-0 flex items-center justify-center text-sm text-muted">
                    No image available
                </div>

                {contributor.image_url && (

                    <img
                        key={contributor.image_url}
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

            <p className="mt-1 text-xs text-muted">
                {subtitle}
            </p>

        </article>
    );
}

// Group characters by actor

function groupCast(
    contributions: SeriesContribution[]
): CastMember[] {
    const cast = new Map<number, CastMember>();

    for (const contribution of contributions) {
        if (contribution.role !== "actor") {
            continue;
        }

        const { contributor, character } = contribution;

        if (!cast.has(contributor.id)) {
            cast.set(contributor.id, {
                contributor,
                characters: [],
            });
        }

        const member = cast.get(contributor.id)!;

        if (character && !member.characters.includes(character)) {
            member.characters.push(character);
        }
    }

    return Array.from(cast.values());
}

function SeriesDetailsContent({
    seriesId,
}: SeriesDetailsContentProps) {
    const [series, setSeries] = useState<SeriesDetailsData | null>(null);
    const [contributions, setContributions] = useState<SeriesContribution[]>([]);
    const [creditsLoading, setCreditsLoading] = useState(true);
    const [showFullCast, setShowFullCast] = useState(false);
    const [error, setError] = useState("");
    const [creditsError, setCreditsError] = useState("");

    // Load series details and credits

    useEffect(() => {
        const controller = new AbortController();

        window.scrollTo(0, 0);

        getSeriesDetails(seriesId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setSeries(data);
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Failed to load series."
                    );
                }
            });

        getSeriesCredits(seriesId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setContributions(data.contributions);
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setCreditsError("Failed to load series credits.");
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setCreditsLoading(false);
                }
            });

        return () => controller.abort();
    }, [seriesId]);

    const creators = Array.from(
        new Map(
            (series?.creators ?? []).map(creator => [creator.id, creator])
        ).values()
    );

    const cast = groupCast(contributions);

    const visibleCast = showFullCast
        ? cast
        : cast.slice(0, 12);

    return (
        <main className="bg-background px-4 py-6 text-foreground sm:px-6 sm:py-7">

            <div className="mx-auto w-full max-w-[1100px]">

                {/* Back to discovery */}

                <Link
                    to="/discover/series"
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

                    Back to series

                </Link>

                {error ? (

                    <p
                        role="alert"
                        className="text-sm text-red-400"
                    >
                        {error}
                    </p>

                ) : !series ? (

                    <p
                        role="status"
                        className="text-sm text-muted"
                    >
                        Loading series...
                    </p>

                ) : (

                    <>

                        {/* Series details */}

                        <section className="relative isolate overflow-hidden rounded-lg">

                            {/* Cinematic backdrop */}

                            {series.backdrop_url && (

                                <>

                                    <img
                                        src={series.backdrop_url}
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

                                    {series.image_url && (

                                        <img
                                            src={series.image_url}
                                            alt={series.title}
                                            className="absolute inset-0 h-full w-full object-cover"
                                            onError={event => {
                                                event.currentTarget.style.display = "none";
                                            }}
                                        />

                                    )}

                                </div>

                                {/* Series information */}

                                <div className="min-w-0 flex-1">

                                    <h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">
                                        {series.title}
                                    </h1>

                                    {/* Metadata */}

                                    <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                                        {[
                                            series.release_date?.slice(0, 4) ?? "Unknown year",
                                            formatRuntime(series.runtime),

                                            series.seasons !== null
                                                ? `${series.seasons} ${series.seasons === 1 ? "season" : "seasons"}`
                                                : null,

                                            series.episodes !== null
                                                ? `${series.episodes} ${series.episodes === 1 ? "episode" : "episodes"}`
                                                : null,

                                        ].filter(Boolean).join(" · ")}
                                    </p>

                                    {/* Genres and production status */}

                                    {(series.genres.length > 0 || series.status) && (

                                        <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm leading-relaxed text-muted">

                                            {series.genres.length > 0 && (
                                                <span>
                                                    {series.genres.join(", ")}
                                                </span>
                                            )}

                                            {series.genres.length > 0 && series.status && (
                                                <span aria-hidden="true">
                                                    ·
                                                </span>
                                            )}

                                            {series.status && (
                                                <span className="text-primary">
                                                    {series.status}
                                                </span>
                                            )}

                                        </div>

                                    )}

                                    {/* Library actions */}

                                    <LibraryActions
                                        key={`tv_show-${seriesId}`}
                                        type="tv_show"
                                        id={seriesId}
                                    />

                                    {/* Overview */}

                                    <section className="mt-7">

                                        <h2 className="mb-2 text-lg font-semibold">
                                            Overview
                                        </h2>

                                        <p className="text-sm leading-relaxed text-foreground sm:text-base">
                                            {series.description || "No description available."}
                                        </p>

                                    </section>

                                    {/* Creators */}

                                    {creators.length > 0 && (

                                        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-sm">

                                            <dt className="font-medium text-muted">
                                                {creators.length === 1
                                                    ? "Creator"
                                                    : "Creators"}
                                            </dt>

                                            <dd className="min-w-0 break-words">
                                                {creators.map(creator => creator.name).join(", ")}
                                            </dd>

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

                                    {visibleCast.map(({ contributor, characters }) => (

                                        <ContributorCard
                                            key={contributor.id}
                                            contributor={contributor}
                                            subtitle={characters.join(" / ") || "Actor"}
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

export default function SeriesDetails() {
    const { id } = useParams();

    const seriesId = Number(id);

    if (
        !id ||
        !/^[1-9]\d*$/.test(id) ||
        !Number.isSafeInteger(seriesId)
    ) {
        return (
            <main className="min-h-screen bg-background p-8 text-foreground">

                <Link
                    to="/discover/series"
                    className="text-primary hover:underline"
                >
                    Back to series
                </Link>

                <p className="mt-8 text-red-400">
                    Invalid series ID.
                </p>

            </main>
        );
    }

    return (
        <SeriesDetailsContent
            key={seriesId}
            seriesId={seriesId}
        />
    );
}