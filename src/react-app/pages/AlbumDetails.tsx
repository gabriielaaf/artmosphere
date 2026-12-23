import { Fragment, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getAlbumDetails, getAlbumTracks, formatArtists, formatTrackDuration } from "../services/music";
import type { AlbumSummary, AlbumTrack, MusicListResponse } from "../services/music";
import Pagination from "../components/Pagination";
import LibraryActions from "../components/LibraryActions";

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
        <tr className="group border-b border-border transition-colors hover:bg-surface">

            <td className="py-2.5 pr-2 text-center text-sm text-muted">
                {track.track_number}
            </td>

            <td className="py-2.5 pr-3">

                <Link
                    to={`/music/tracks/${track.id}`}
                    className="block min-w-0"
                >
                    <div className="flex items-center gap-2">

                        <span className="min-w-0 break-words text-sm font-medium text-foreground transition-colors hover:text-primary">
                            {track.title}
                        </span>

                        {track.explicit && (
                            <span
                                title="Explicit"
                                className="shrink-0 rounded-sm bg-surface-hover px-1 text-[10px] text-muted"
                            >
                                E
                            </span>
                        )}

                    </div>

                    <p className="mt-1 truncate text-xs text-muted">
                        {formatArtists(track.artists)}
                    </p>

                </Link>

            </td>

            <td className="py-2.5 pr-2 text-right text-xs tabular-nums text-muted sm:text-sm">
                {formatTrackDuration(track.duration)}
            </td>

            <td className="py-2.5 text-right">

                <a
                    href={track.spotify_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${track.title} in Spotify`}
                    className="whitespace-nowrap text-xs text-muted transition-colors hover:text-primary"
                >
                    Spotify ↗
                </a>

            </td>

        </tr>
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
        <main className="bg-background px-4 py-6 text-foreground sm:px-6 sm:py-7">

            <div className="mx-auto w-full max-w-[1100px]">

                {/* Back to albums */}

                <Link
                    to="/discover/music/albums"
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

                    Back to albums
                </Link>

                {!albumResult && (
                    <p role="status" className="text-sm text-muted">
                        Loading album...
                    </p>
                )}

                {albumResult?.error && (
                    <p role="alert" className="text-sm text-red-400">
                        {albumResult.error}
                    </p>
                )}

                {album && (
                    <>
                        {/* Album information */}

                        <section className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-8">

                            {/* Album cover */}

                            <div className="relative aspect-square w-full max-w-56 shrink-0 overflow-hidden rounded-md bg-surface-hover sm:w-56 lg:w-60 lg:max-w-none">

                                <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm text-muted">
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

                            {/* Album information */}

                            <div className="min-w-0 flex-1">

                                <h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">
                                    {album.title}
                                </h1>

                                {/* Artists */}

                                {album.artists.length > 0 && (
                                    <p className="mt-3 text-lg font-medium">

                                        {album.artists.map((artist, index) => (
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

                                {/* Album metadata */}

                                <p className="mt-3 text-sm capitalize text-muted sm:text-base">
                                    {[
                                        album.album_type,
                                        album.release_date?.slice(0, 4),
                                        `${album.total_tracks} ${album.total_tracks === 1 ? "track" : "tracks"}`,
                                    ].filter(Boolean).join(" · ")}
                                </p>

                                {/* Album actions */}

                                <div className="flex flex-wrap items-start gap-x-6">

                                    <LibraryActions
                                        key={`album-${albumId}`}
                                        type="album"
                                        id={albumId}
                                    />

                                    <a
                                        href={album.spotify_url}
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

                        {/* Tracklist */}

                        <section className="mt-7 border-t border-border pt-6 pb-12">

                            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

                                <h2 className="text-xl font-semibold tracking-tight">
                                    Tracklist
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

                            {!currentTracksResult && (
                                <p role="status" className="text-sm text-muted">
                                    Loading tracks...
                                </p>
                            )}

                            {currentTracksResult?.error && (
                                <p role="alert" className="text-sm text-red-400">
                                    {currentTracksResult.error}
                                </p>
                            )}

                            {tracks && (
                                <>
                                    {tracks.results.length === 0 ? (
                                        <p className="text-sm text-muted">
                                            No tracks available.
                                        </p>
                                    ) : (
                                        <table
                                            aria-label="Album tracklist"
                                            className="w-full table-fixed border-collapse"
                                        >

                                            <colgroup>
                                                <col className="w-8 sm:w-12" />
                                                <col />
                                                <col className="w-20 sm:w-24" />
                                                <col className="w-19 sm:w-32" />
                                            </colgroup>

                                            {/* Tracklist header */}

                                            <thead className="border-b border-border text-xs text-muted sm:text-sm">

                                                <tr>
                                                    <th
                                                        scope="col"
                                                        className="pb-3 pr-2 text-center font-medium"
                                                    >
                                                        #
                                                    </th>

                                                    <th
                                                        scope="col"
                                                        className="pb-3 text-left font-medium"
                                                    >
                                                        Title
                                                    </th>

                                                    <th
                                                        scope="col"
                                                        className="pb-3 pr-2 text-right font-medium"
                                                    >
                                                        Duration
                                                    </th>

                                                    <th scope="col">
                                                        <span className="sr-only">
                                                            Spotify
                                                        </span>
                                                    </th>
                                                </tr>

                                            </thead>

                                            {/* Tracks */}

                                            <tbody>

                                                {tracks.results.map((track, index) => {
                                                    const previousTrack =
                                                        tracks.results[index - 1];

                                                    const showDisc =
                                                        track.disc_number > 1 &&
                                                        previousTrack?.disc_number !== track.disc_number;

                                                    return (
                                                        <Fragment key={`${track.disc_number}:${track.track_number}:${track.id}`}>

                                                            {showDisc && (
                                                                <tr className="border-b border-border">

                                                                    <td
                                                                        colSpan={4}
                                                                        className="px-3 pt-5 pb-3 text-sm font-semibold text-muted"
                                                                    >
                                                                        Disc {track.disc_number}
                                                                    </td>

                                                                </tr>
                                                            )}

                                                            <TrackRow track={track} />

                                                        </Fragment>
                                                    );
                                                })}

                                            </tbody>

                                        </table>
                                    )}

                                    <Pagination
                                        page={page}
                                        totalPages={tracks.total_pages}
                                        onChange={setPage}
                                    />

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
            <main className="bg-background p-8 text-foreground">

                <p>Invalid album identifier.</p>

                <Link
                    to="/discover/music/albums"
                    className="mt-4 inline-block text-primary"
                >
                    ← Back to albums
                </Link>

            </main>
        );
    }

    return (
        <AlbumDetailsContent
            key={id}
            albumId={id}
        />
    );
}