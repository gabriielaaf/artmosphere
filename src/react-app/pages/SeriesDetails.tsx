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
            <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-neutral-800">
                <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
                    No image available
                </div>

                {contributor.image_url && (
                    <img
                        key={contributor.image_url}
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

            <p className="mt-1 text-sm text-neutral-400">
                {subtitle}
            </p>
        </article>
    );
}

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

    useEffect(() => {
        const controller = new AbortController();

        window.scrollTo(0, 0);

        getSeriesDetails(seriesId, controller.signal)
            .then((data) => {
                if (!controller.signal.aborted) {
                    setSeries(data);
                }
            })
            .catch((error) => {
                if (!controller.signal.aborted) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Failed to load series."
                    );
                }
            });

        getSeriesCredits(seriesId, controller.signal)
            .then((data) => {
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

    if (error || !series) {
        return (
            <main className="min-h-screen bg-neutral-950 p-8 text-white">
                <Link
                    to="/discover/series"
                    className="text-orange-500 hover:underline"
                >
                    Back to Series
                </Link>

                <p
                    role={error ? "alert" : "status"}
                    className={`mt-8 ${error ? "text-red-400" : "text-neutral-400"}`}
                >
                    {error || "Loading series..."}
                </p>
            </main>
        );
    }

    const year = series.release_date?.slice(0, 4);

    const creators = Array.from(
        new Map(
            series.creators.map((creator) => [creator.id, creator])
        ).values()
    );

    const cast = groupCast(contributions);

    const visibleCast = showFullCast
        ? cast
        : cast.slice(0, 12);

    return (
        <main className="min-h-screen bg-neutral-950 text-white">

            {/* Navigation */}
            <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 md:px-12">
                <Link to="/" className="text-xl font-bold">
                    artmosphere<span className="text-orange-500">.</span>
                </Link>

                <Link
                    to="/discover/series"
                    className="text-sm text-orange-500 hover:underline"
                >
                    Back to Series
                </Link>
            </nav>

            {/* Series hero */}
            <section className="relative overflow-hidden">

                {series.backdrop_url && (
                    <div className="absolute inset-0">
                        <img
                            src={series.backdrop_url}
                            alt=""
                            className="h-full w-full object-cover opacity-30"
                        />

                        <div className="absolute inset-0 bg-linear-to-t from-neutral-950 via-neutral-950/60 to-transparent" />
                    </div>
                )}

                <div className="relative mx-auto flex max-w-7xl flex-col gap-8 px-6 py-12 md:flex-row md:items-start md:px-12">

                    {/* Poster */}
                    <div className="relative aspect-[2/3] w-48 shrink-0 overflow-hidden rounded-lg bg-neutral-800 md:w-64">
                        <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
                            No poster available
                        </div>

                        {series.image_url && (
                            <img
                                key={series.image_url}
                                src={series.image_url}
                                alt={series.title}
                                className="absolute inset-0 h-full w-full object-cover"
                                onError={(event) => {
                                    event.currentTarget.style.display = "none";
                                }}
                            />
                        )}
                    </div>

                    {/* Series information */}
                    <div className="flex-1">

                        <p className="mb-3 text-sm font-medium uppercase tracking-widest text-orange-500">
                            Series
                        </p>

                        <h1 className="text-4xl font-bold md:text-5xl">
                            {series.title}
                        </h1>

                        {/* Metadata */}
                        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-neutral-300">

                            <span>{year ?? "Unknown year"}</span>

                            <span>·</span>

                            <span>{formatRuntime(series.runtime)}</span>

                            {series.seasons !== null && (
                                <>
                                    <span>·</span>

                                    <span>
                                        {series.seasons}{" "}
                                        {series.seasons === 1 ? "season" : "seasons"}
                                    </span>
                                </>
                            )}

                            {series.episodes !== null && (
                                <>
                                    <span>·</span>

                                    <span>
                                        {series.episodes}{" "}
                                        {series.episodes === 1 ? "episode" : "episodes"}
                                    </span>
                                </>
                            )}

                        </div>

                        {/* Production status */}
                        {series.status && (
                            <div className="mt-4">
                                <span className="rounded-full border border-orange-500/40 bg-orange-500/10 px-3 py-1 text-sm text-orange-400">
                                    {series.status}
                                </span>
                            </div>
                        )}

                        {/* Genres */}
                        <div className="mt-5 flex flex-wrap gap-2">
                            {series.genres.map((genre) => (
                                <span
                                    key={genre}
                                    className="rounded-full bg-neutral-800 px-3 py-1 text-sm text-neutral-300"
                                >
                                    {genre}
                                </span>
                            ))}
                        </div>

                        <LibraryActions
                            key={`tv_show-${seriesId}`}
                            type="tv_show"
                            id={seriesId}
                        />

                        {/* Overview */}
                        <div className="mt-8">
                            <h2 className="mb-3 text-xl font-semibold">
                                Overview
                            </h2>

                            <p className="max-w-3xl leading-relaxed text-neutral-300">
                                {series.description || "No description available."}
                            </p>
                        </div>

                        {/* Creators */}
                        {creators.length > 0 && (
                            <div className="mt-8">
                                <h2 className="mb-2 text-lg font-semibold">
                                    {creators.length === 1 ? "Creator" : "Creators"}
                                </h2>

                                <p className="text-neutral-300">
                                    {creators
                                        .map((creator) => creator.name)
                                        .join(", ")}
                                </p>
                            </div>
                        )}

                    </div>
                </div>
            </section>

            {/* Cast */}
            <section className="mx-auto max-w-7xl px-6 py-12 md:px-12">

                <h2 className="mb-6 text-2xl font-semibold">
                    Cast
                </h2>

                {creditsLoading ? (
                    <p className="text-neutral-400">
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
                    <>
                        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">

                            {visibleCast.map(({ contributor, characters }) => (
                                <ContributorCard
                                    key={contributor.id}
                                    contributor={contributor}
                                    subtitle={characters.join(" / ") || "Actor"}
                                />
                            ))}

                        </div>

                        {cast.length > 12 && (
                            <div className="mt-8 text-center">
                                <button
                                    type="button"
                                    onClick={() => setShowFullCast(!showFullCast)}
                                    className="rounded-lg border border-neutral-700 px-5 py-3 text-sm text-neutral-300 hover:bg-neutral-800"
                                >
                                    {showFullCast
                                        ? "Show less"
                                        : `View full cast (${cast.length})`}
                                </button>
                            </div>
                        )}
                    </>
                )}
            </section>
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
            <main className="min-h-screen bg-neutral-950 p-8 text-white">
                <Link
                    to="/discover/series"
                    className="text-orange-500 hover:underline"
                >
                    Back to Series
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