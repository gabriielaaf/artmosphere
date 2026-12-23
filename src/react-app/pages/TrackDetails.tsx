import { Fragment, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getTrackDetails, formatTrackDuration } from "../services/music";
import type { TrackSummary } from "../services/music";
import LibraryActions from "../components/LibraryActions";

interface TrackResult {
    data: TrackSummary | null;
    error: string;
}

function TrackDetailsContent({ trackId }: { trackId: string }) {
    const [result, setResult] = useState<TrackResult | null>(null);

    const track = result?.data;

    // Track details

    useEffect(() => {
        const controller = new AbortController();

        window.scrollTo(0, 0);

        getTrackDetails(trackId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setResult({
                        data,
                        error: "",
                    });
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setResult({
                        data: null,
                        error: error instanceof Error
                            ? error.message
                            : "Failed to load track.",
                    });
                }
            });

        return () => controller.abort();
    }, [trackId]);

    return (
        <main className="bg-background px-4 py-6 text-foreground sm:px-6 sm:py-7">

            <div className="mx-auto w-full max-w-[1100px]">

                {/* Back to tracks */}

                <Link
                    to="/discover/music/tracks"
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
                        <path d="M19 12H5m7-7-7 7 7 7" />
                    </svg>

                    Back to tracks
                </Link>

                {!result && (
                    <p role="status" className="text-sm text-muted">
                        Loading track...
                    </p>
                )}

                {result?.error && (
                    <p role="alert" className="text-sm text-red-400">
                        {result.error}
                    </p>
                )}

                {track && (
                    <>
                        {/* Track information */}

                        <section className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-8">

                            {/* Track cover */}

                            <div className="relative aspect-square w-full max-w-56 shrink-0 overflow-hidden rounded-md bg-surface-hover sm:w-56 lg:w-60 lg:max-w-none">

                                <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm text-muted">
                                    No cover available
                                </div>

                                {track.image_url && (
                                    <a
                                        href={track.spotify_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <img
                                            src={track.image_url}
                                            alt={track.album.title}
                                            className="absolute inset-0 h-full w-full object-contain"
                                            onError={event => {
                                                event.currentTarget.style.display = "none";
                                            }}
                                        />
                                    </a>
                                )}

                            </div>

                            {/* Main information */}

                            <div className="min-w-0 flex-1">

                                <h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">
                                    {track.title}
                                </h1>

                                {/* Artists */}

                                {track.artists.length > 0 && (
                                    <p className="mt-3 text-lg font-medium">

                                        {track.artists.map((artist, index) => (
                                            <Fragment key={artist.id}>

                                                {index > 0 && ", "}

                                                <Link
                                                    to={`/music/artists/${artist.id}`}
                                                    className="underline decoration-border underline-offset-4 transition-colors hover:text-primary"
                                                >
                                                    {artist.name}
                                                </Link>

                                            </Fragment>
                                        ))}

                                    </p>
                                )}

                                {/* Track metadata */}

                                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted sm:text-base">

                                    <span>
                                        {[
                                            track.release_date?.slice(0, 4),
                                            formatTrackDuration(track.duration),
                                            `Track ${track.track_number}`,
                                            track.disc_number > 1
                                                ? `Disc ${track.disc_number}`
                                                : "",
                                        ].filter(Boolean).join(" · ")}
                                    </span>

                                    {track.explicit && (
                                        <span className="rounded-sm bg-surface-hover px-1.5 py-0.5 text-xs text-muted">
                                            Explicit
                                        </span>
                                    )}

                                </div>

                                {/* Track actions */}

                                <div className="flex flex-wrap items-start gap-x-6">

                                    <LibraryActions
                                        key={`track-${trackId}`}
                                        type="track"
                                        id={trackId}
                                    />

                                    <a
                                        href={track.spotify_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-medium transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                                    >
                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.7"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            className="h-5 w-5 shrink-0"
                                            aria-hidden="true"
                                        >
                                            <path d="M13 5h6v6M19 5l-9 9" />
                                            <path d="M10 5H5v14h14v-5" />
                                        </svg>

                                        Open in Spotify
                                    </a>

                                </div>

                            </div>

                        </section>

                        {/* Album */}

                        <section className="mt-7 border-t border-border pt-6 pb-12">

                            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

                                <h2 className="text-xl font-semibold tracking-tight">
                                    Appears on
                                </h2>

                                {/* Spotify attribution */}

                                <div className="flex items-center gap-3">

                                    <span className="text-xs text-muted">
                                        Music content provided by
                                    </span>

                                    <img
                                        src="/spotify-logo-white.svg"
                                        alt="Spotify"
                                        className="h-auto w-20"
                                    />

                                </div>

                            </div>

                            {/* Album reference */}

                            <div className="flex min-w-0 items-center gap-4 border-b border-border pb-5">

                                <div className="relative aspect-square w-20 shrink-0 overflow-hidden rounded-md bg-surface-hover sm:w-24">

                                    <div className="absolute inset-0 flex items-center justify-center px-1 text-center text-xs text-muted">
                                        No cover
                                    </div>

                                    {track.album.image_url && (
                                        <a
                                            href={track.album.spotify_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={`Open ${track.album.title} in Spotify`}
                                        >
                                            <img
                                                src={track.album.image_url}
                                                alt={track.album.title}
                                                className="absolute inset-0 h-full w-full object-contain"
                                                onError={event => {
                                                    event.currentTarget.style.display = "none";
                                                }}
                                            />
                                        </a>
                                    )}

                                </div>

                                <Link
                                    to={`/music/albums/${track.album.id}`}
                                    className="group flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3 py-3"
                                >

                                    <h3 className="min-w-0 break-words text-base font-semibold transition-colors group-hover:text-primary sm:text-lg">
                                        {track.album.title}
                                    </h3>

                                    <span className="inline-flex shrink-0 items-center gap-2 text-sm text-muted transition-colors group-hover:text-primary">
                                        View album
                                        <span aria-hidden="true">→</span>
                                    </span>

                                </Link>

                            </div>

                        </section>

                    </>
                )}

            </div>

        </main>
    );
}

export default function TrackDetails() {
    const { id } = useParams();

    if (!id || !/^[a-zA-Z0-9]{22}$/.test(id)) {
        return (
            <main className="bg-background p-8 text-foreground">

                <p>Invalid track identifier.</p>

                <Link
                    to="/discover/music/tracks"
                    className="mt-4 inline-block text-primary"
                >
                    ← Back to tracks
                </Link>

            </main>
        );
    }

    return (
        <TrackDetailsContent
            key={id}
            trackId={id}
        />
    );
}