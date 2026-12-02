import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getAlbumDetails, getAlbumTracks, formatArtists, formatTrackDuration } from "../services/music";
import type { AlbumSummary, AlbumTrack, MusicListResponse } from "../services/music";

interface AlbumResult {
    data: AlbumSummary | null;
    error: string;
}

interface TracksResult {
    page: number;
    data: MusicListResponse<AlbumTrack> | null;
    error: string;
}

function TrackRow({ track }: { track: AlbumTrack }) {
    return (
        <div className="flex items-center rounded-lg hover:bg-neutral-900">

            <Link
                to={`/music/tracks/${track.id}`}
                className="group flex min-w-0 flex-1 items-center gap-5 px-4 py-4"
            >
                <span className="w-8 shrink-0 text-center text-sm text-neutral-500">
                    {track.track_number}
                </span>

                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <h3 className="font-medium text-white group-hover:text-orange-500">
                            {track.title}
                        </h3>

                        {track.explicit && (
                            <span className="rounded bg-neutral-700 px-1.5 py-0.5 text-xs text-neutral-300">
                                E
                            </span>
                        )}
                    </div>

                    <p className="mt-1 text-sm text-neutral-400">
                        {formatArtists(track.artists)}
                    </p>
                </div>

                <span className="shrink-0 text-sm text-neutral-400">
                    {formatTrackDuration(track.duration)}
                </span>
            </Link>

            <a
                href={track.spotify_url}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 px-4 text-xs text-neutral-500 hover:text-white"
            >
                Spotify ↗
            </a>
        </div>
    );
}

function AlbumDetailsContent({ albumId }: { albumId: string }) {
    const [albumResult, setAlbumResult] = useState<AlbumResult | null>(null);
    const [tracksResult, setTracksResult] = useState<TracksResult | null>(null);
    const [page, setPage] = useState(1);

    const album = albumResult?.data;

    const currentTracksResult =
        tracksResult?.page === page ? tracksResult : null;

    const tracks = currentTracksResult?.data;

    // Album details

    useEffect(() => {
        const controller = new AbortController();

        window.scrollTo(0, 0);

        getAlbumDetails(albumId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setAlbumResult({
                        data,
                        error: "",
                    });
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setAlbumResult({
                        data: null,
                        error: error instanceof Error
                            ? error.message
                            : "Failed to load album.",
                    });
                }
            });

        return () => controller.abort();
    }, [albumId]);

    // Album tracklist

    useEffect(() => {
        const controller = new AbortController();

        getAlbumTracks(albumId, page, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setTracksResult({
                        page,
                        data,
                        error: "",
                    });
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setTracksResult({
                        page,
                        data: null,
                        error: error instanceof Error
                            ? error.message
                            : "Failed to load tracks.",
                    });
                }
            });

        return () => controller.abort();
    }, [albumId, page]);

    return (
        <main className="min-h-screen bg-neutral-950 text-white">

            {/* Header */}

            <header className="border-b border-neutral-800">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
                    <Link to="/" className="text-xl font-bold">
                        artmosphere<span className="text-orange-500">.</span>
                    </Link>

                    <Link
                        to="/discover/music"
                        className="text-sm text-neutral-400 hover:text-white"
                    >
                        Back to Music
                    </Link>
                </div>
            </header>

            <div className="mx-auto max-w-7xl px-6 py-10">

                {!albumResult && (
                    <p role="status" className="text-neutral-400">
                        Loading album...
                    </p>
                )}

                {albumResult?.error && (
                    <p role="alert" className="text-red-400">
                        {albumResult.error}
                    </p>
                )}

                {album && (
                    <>
                        {/* Album information */}

                        <section className="flex flex-col gap-8 md:flex-row md:items-end">
                            <div className="relative aspect-square w-56 shrink-0 overflow-hidden rounded-xl bg-neutral-800 md:w-72">
                                <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
                                    No cover available
                                </div>

                                {album.image_url && (
                                    <a
                                        href={album.spotify_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <img
                                            src={album.image_url}
                                            alt={album.title}
                                            className="absolute inset-0 h-full w-full object-contain"
                                            onError={event => {
                                                event.currentTarget.style.display = "none";
                                            }}
                                        />
                                    </a>
                                )}
                            </div>

                            <div>
                                <p className="text-sm font-semibold uppercase tracking-widest text-orange-500">
                                    {album.album_type}
                                </p>

                                <h1 className="mt-3 text-4xl font-bold md:text-6xl">
                                    {album.title}
                                </h1>

                                {/* Artists */}

                                <div className="mt-5 flex flex-wrap items-center gap-2 text-lg text-neutral-300">
                                    {album.artists.map((artist, index) => (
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

                                <p className="mt-3 text-sm text-neutral-400">
                                    {album.release_date}
                                    {" · "}
                                    {album.total_tracks}{" "}
                                    {album.total_tracks === 1 ? "track" : "tracks"}
                                </p>

                                <a
                                    href={album.spotify_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-6 inline-block rounded-lg bg-neutral-800 px-5 py-3 hover:bg-neutral-700"
                                >
                                    Open in Spotify ↗
                                </a>
                            </div>
                        </section>

                        {/* Spotify attribution */}

                        <div className="mt-8 flex items-center gap-4">
                            <span className="text-xs text-neutral-400">
                                Music content provided by
                            </span>

                            <img
                                src="/spotify-logo-white.svg"
                                alt="Spotify"
                                className="h-auto w-20"
                            />
                        </div>

                        {/* Tracklist */}

                        <section className="mt-12 border-t border-neutral-800 pt-10">
                            <h2 className="text-2xl font-bold">
                                Tracklist
                            </h2>

                            {!currentTracksResult && (
                                <p role="status" className="mt-6 text-neutral-400">
                                    Loading tracks...
                                </p>
                            )}

                            {currentTracksResult?.error && (
                                <p role="alert" className="mt-6 text-red-400">
                                    {currentTracksResult.error}
                                </p>
                            )}

                            {tracks && (
                                <>
                                    {tracks.results.length === 0 ? (
                                        <p className="mt-6 text-neutral-400">
                                            No tracks available.
                                        </p>
                                    ) : (
                                        <div className="mt-6">

                                            {/* Tracklist header */}

                                            <div className="flex items-center gap-5 border-b border-neutral-800 px-4 pb-3 text-sm text-neutral-500">
                                                <span className="w-8 text-center">
                                                    #
                                                </span>

                                                <span className="flex-1">
                                                    Title
                                                </span>

                                                <span>
                                                    Duration
                                                </span>
                                            </div>

                                            {/* Tracks */}

                                            <div className="mt-2">
                                                {tracks.results.map((track, index) => {
                                                    const previousTrack =
                                                        tracks.results[index - 1];

                                                    const showDisc =
                                                        track.disc_number > 1 &&
                                                        previousTrack?.disc_number !== track.disc_number;

                                                    return (
                                                        <div key={`${track.disc_number}:${track.track_number}:${track.id}`}>
                                                            {showDisc && (
                                                                <h3 className="mt-6 px-4 py-3 text-sm font-semibold text-neutral-400">
                                                                    Disc {track.disc_number}
                                                                </h3>
                                                            )}

                                                            <TrackRow track={track} />
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {/* Pagination */}

                                    {tracks.total_pages > 1 && (
                                        <div className="mt-10 flex items-center justify-center gap-5">
                                            <button
                                                type="button"
                                                disabled={page <= 1}
                                                onClick={() => setPage(value => value - 1)}
                                                className="rounded-lg bg-neutral-800 px-4 py-2 hover:bg-neutral-700 disabled:opacity-40"
                                            >
                                                Previous
                                            </button>

                                            <span className="text-sm text-neutral-400">
                                                Page {page} of {tracks.total_pages}
                                            </span>

                                            <button
                                                type="button"
                                                disabled={page >= tracks.total_pages}
                                                onClick={() => setPage(value => value + 1)}
                                                className="rounded-lg bg-neutral-800 px-4 py-2 hover:bg-neutral-700 disabled:opacity-40"
                                            >
                                                Next
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </section>
                    </>
                )}
            </div>
        </main>
    );
}

export default function AlbumDetails() {
    const { id } = useParams();

    if (!id || !/^[a-zA-Z0-9]{22}$/.test(id)) {
        return (
            <main className="min-h-screen bg-neutral-950 p-10 text-white">
                <p>Invalid album identifier.</p>

                <Link
                    to="/discover/music"
                    className="mt-4 inline-block text-orange-500"
                >
                    Back to Music
                </Link>
            </main>
        );
    }

    return <AlbumDetailsContent key={id} albumId={id} />;
}