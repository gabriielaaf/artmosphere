import { useEffect, useState } from "react";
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
        <main className="min-h-screen bg-neutral-950 text-white">

            {/* Header */}

            <header className="border-b border-neutral-800">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
                    <Link to="/" className="text-xl font-bold">
                        artmosphere<span className="text-orange-500">.</span>
                    </Link>

                    <Link
                        to="/discover/music/tracks"
                        className="text-sm text-neutral-400 hover:text-white"
                    >
                        Back to Tracks
                    </Link>
                </div>
            </header>

            <div className="mx-auto max-w-7xl px-6 py-10">

                {!result && (
                    <p role="status" className="text-neutral-400">
                        Loading track...
                    </p>
                )}

                {result?.error && (
                    <p role="alert" className="text-red-400">
                        {result.error}
                    </p>
                )}

                {track && (
                    <>
                        {/* Track information */}

                        <section className="flex flex-col gap-8 md:flex-row md:items-end">

                            {/* Cover */}

                            <div className="relative aspect-square w-56 shrink-0 overflow-hidden rounded-xl bg-neutral-800 md:w-72">
                                <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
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

                            <div className="min-w-0">
                                <p className="text-sm font-semibold uppercase tracking-widest text-orange-500">
                                    Track
                                </p>

                                <h1 className="mt-3 break-words text-4xl font-bold md:text-6xl">
                                    {track.title}
                                </h1>

                                {/* Artists */}

                                <div className="mt-5 text-lg text-neutral-300">
                                    {track.artists.map((artist, index) => (
                                        <span key={artist.id}>
                                            {index > 0 && ", "}

                                            <Link
                                                to={`/music/artists/${artist.id}`}
                                                className="hover:text-orange-500 hover:underline"
                                            >
                                                {artist.name}
                                            </Link>
                                        </span>
                                    ))}
                                </div>

                                {/* Track metadata */}

                                <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-neutral-400">

                                    {track.release_date && (
                                        <span>
                                            {track.release_date.slice(0, 4)}
                                        </span>
                                    )}

                                    <span>
                                        {formatTrackDuration(track.duration)}
                                    </span>

                                    {track.explicit && (
                                        <span className="rounded bg-neutral-800 px-2 py-1 text-xs text-neutral-300">
                                            Explicit
                                        </span>
                                    )}
                                </div>

                                {/* Spotify attribution */}

                                <div className="mt-7 flex flex-wrap items-center gap-5">
                                    <a
                                        href={track.spotify_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="rounded-lg bg-[#1DB954] px-5 py-3 font-semibold text-black hover:brightness-110"
                                    >
                                        Open in Spotify ↗
                                    </a>

                                    <img
                                        src="/spotify-logo-white.svg"
                                        alt="Spotify"
                                        className="h-auto w-20"
                                    />
                                </div>

                                <LibraryActions
                                    key={`track-${trackId}`}
                                    type="track"
                                    id={trackId}
                                />
                            </div>
                        </section>

                        {/* Album */}

                        <section className="mt-14">
                            <h2 className="mb-6 text-2xl font-bold">
                                Appears on
                            </h2>

                            <Link
                                to={`/music/albums/${track.album.id}`}
                                className="group flex max-w-xl items-center gap-5 rounded-xl border border-neutral-800 p-4 hover:bg-neutral-900"
                            >
                                <div className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-lg bg-neutral-800">
                                    <div className="absolute inset-0 flex items-center justify-center text-xs text-neutral-500">
                                        No cover
                                    </div>

                                    {track.album.image_url && (
                                        <img
                                            src={track.album.image_url}
                                            alt={track.album.title}
                                            className="absolute inset-0 h-full w-full object-contain"
                                            onError={event => {
                                                event.currentTarget.style.display = "none";
                                            }}
                                        />
                                    )}
                                </div>

                                <div className="min-w-0">
                                    <h3 className="break-words text-lg font-semibold group-hover:text-orange-500">
                                        {track.album.title}
                                    </h3>

                                    <p className="mt-2 text-sm text-neutral-400">
                                        View album
                                    </p>
                                </div>
                            </Link>
                        </section>

                        {/* Additional details */}

                        <section className="mt-14">
                            <h2 className="mb-6 text-2xl font-bold">
                                Track information
                            </h2>

                            <dl className="grid gap-6 rounded-xl border border-neutral-800 p-6 sm:grid-cols-2 lg:grid-cols-4">
                                <div>
                                    <dt className="text-sm text-neutral-500">
                                        Album release date
                                    </dt>

                                    <dd className="mt-2 font-medium">
                                        {track.release_date || "Unknown"}
                                    </dd>
                                </div>

                                <div>
                                    <dt className="text-sm text-neutral-500">
                                        Duration
                                    </dt>

                                    <dd className="mt-2 font-medium">
                                        {formatTrackDuration(track.duration)}
                                    </dd>
                                </div>

                                <div>
                                    <dt className="text-sm text-neutral-500">
                                        Track number
                                    </dt>

                                    <dd className="mt-2 font-medium">
                                        {track.track_number}
                                    </dd>
                                </div>

                                <div>
                                    <dt className="text-sm text-neutral-500">
                                        Disc number
                                    </dt>

                                    <dd className="mt-2 font-medium">
                                        {track.disc_number}
                                    </dd>
                                </div>
                            </dl>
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
            <main className="min-h-screen bg-neutral-950 p-10 text-white">
                <p>Invalid track identifier.</p>

                <Link
                    to="/discover/music/tracks"
                    className="mt-4 inline-block text-orange-500"
                >
                    Back to Tracks
                </Link>
            </main>
        );
    }

    return <TrackDetailsContent key={id} trackId={id} />;
}