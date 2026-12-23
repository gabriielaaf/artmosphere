import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getArtistDetails, getArtistAlbums, getArtistBiography } from "../services/music";
import type { ArtistSummary, ArtistBiography, AlbumSummary, MusicListResponse } from "../services/music";
import LibraryActions from "../components/LibraryActions";
import Pagination from "../components/Pagination";

interface ArtistResult {
    data: ArtistSummary | null;
    error: string;
}

interface AlbumsResult {
    page: number;
    data: MusicListResponse<AlbumSummary> | null;
    error: string;
}

function ArtistBiographySection({ biography }: { biography: ArtistBiography }) {
    const [expanded, setExpanded] = useState(false);
    const [hasMore, setHasMore] = useState(false);

    const textRef = useRef<HTMLParagraphElement>(null);

    useEffect(() => {
        const element = textRef.current;

        if (!element) return;

        let active = true;

        function checkOverflow() {
            if (!active || !element) return;

            const lineHeight = parseFloat(
                getComputedStyle(element).lineHeight
            );

            setHasMore(
                element.scrollHeight > lineHeight * 2 + 1
            );
        }

        checkOverflow();

        const observer = new ResizeObserver(checkOverflow);

        observer.observe(element);

        void document.fonts.ready.then(checkOverflow);

        return () => {
            active = false;
            observer.disconnect();
        };
    }, [biography.description, expanded]);

    return (
        <section className="mt-5">

            <h2 className="mb-2 text-lg font-semibold">
                About
            </h2>

            <p
                id="artist-biography"
                ref={textRef}
                className={`whitespace-pre-line break-words text-sm leading-relaxed text-foreground sm:text-base ${expanded ? "" : "line-clamp-2"
                    }`}
            >
                {biography.description}
            </p>

            {hasMore && (
                <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls="artist-biography"
                    onClick={() => setExpanded(value => !value)}
                    className="mt-2 cursor-pointer text-sm font-medium text-primary transition-colors hover:text-primary-hover"
                >
                    {expanded ? "Read less" : "Read more"}
                </button>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">

                <a
                    href={biography.source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-primary"
                >
                    Wikipedia ↗
                </a>

                <a
                    href="https://creativecommons.org/licenses/by-sa/4.0/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-primary"
                >
                    Excerpt · CC BY-SA 4.0
                </a>

            </div>

        </section>
    );
}

function AlbumCard({ album }: { album: AlbumSummary }) {
    return (
        <article className="min-w-0">

            <Link
                to={`/music/albums/${album.id}`}
                className="group block"
            >

                <div className="relative aspect-square overflow-hidden rounded-md bg-surface-hover">

                    <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm text-muted">
                        No cover available
                    </div>

                    {album.image_url && (
                        <img
                            key={album.image_url}
                            src={album.image_url}
                            alt={album.title}
                            loading="lazy"
                            className="absolute inset-0 h-full w-full object-contain"
                            onError={event => {
                                event.currentTarget.style.display = "none";
                            }}
                        />
                    )}

                </div>

                <h3
                    title={album.title}
                    className="mt-2 truncate text-sm font-medium transition-colors group-hover:text-primary"
                >
                    {album.title}
                </h3>

                <p className="mt-1 text-xs capitalize text-muted">
                    {[
                        album.album_type,
                        album.release_date?.slice(0, 4),
                        `${album.total_tracks} ${album.total_tracks === 1 ? "track" : "tracks"}`,
                    ].filter(Boolean).join(" · ")}
                </p>

            </Link>

            <a
                href={album.spotify_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-block text-xs text-muted transition-colors hover:text-foreground"
            >
                Open Spotify ↗
            </a>

        </article>
    );
}

function ArtistDetailsContent({ artistId }: { artistId: string }) {
    const [artistResult, setArtistResult] = useState<ArtistResult | null>(null);
    const [albumsResult, setAlbumsResult] = useState<AlbumsResult | null>(null);
    const [page, setPage] = useState(1);

    const artist = artistResult?.data;

    const currentAlbumsResult =
        albumsResult?.page === page ? albumsResult : null;

    const albums = currentAlbumsResult?.data;
    const [biography, setBiography] = useState<ArtistBiography | null>(null);

    // Artist details

    useEffect(() => {
        const controller = new AbortController();

        window.scrollTo(0, 0);

        getArtistDetails(artistId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setArtistResult({ data, error: "" });
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setArtistResult({
                        data: null,
                        error: error instanceof Error
                            ? error.message
                            : "Failed to load artist.",
                    });
                }
            });

        return () => controller.abort();
    }, [artistId]);

    // Artist biography

    useEffect(() => {
        const controller = new AbortController();

        getArtistBiography(artistId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setBiography(data);
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setBiography(null);
                }
            });

        return () => controller.abort();
    }, [artistId]);

    // Artist albums

    useEffect(() => {
        const controller = new AbortController();

        getArtistAlbums(artistId, page, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setAlbumsResult({
                        page,
                        data,
                        error: "",
                    });
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setAlbumsResult({
                        page,
                        data: null,
                        error: error instanceof Error
                            ? error.message
                            : "Failed to load albums.",
                    });
                }
            });

        return () => controller.abort();
    }, [artistId, page]);

    return (
        <main className="bg-background px-4 py-6 text-foreground sm:px-6 sm:py-7">

            <div className="mx-auto w-full max-w-[1100px]">

                {/* Back to artists */}

                <Link
                    to="/discover/music/artists"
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

                    Back to artists
                </Link>

                {!artistResult && (
                    <p role="status" className="text-sm text-muted">
                        Loading artist...
                    </p>
                )}

                {artistResult?.error && (
                    <p role="alert" className="text-sm text-red-400">
                        {artistResult.error}
                    </p>
                )}

                {artist && (
                    <>
                        {/* Artist information */}

                        <section className="flex flex-col items-start gap-6 sm:flex-row sm:gap-8">

                            {/* Artist image */}

                            <div className="relative aspect-square w-full max-w-56 shrink-0 overflow-hidden rounded-md bg-surface-hover sm:w-56 lg:w-60 lg:max-w-none">

                                <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm text-muted">
                                    No artist image
                                </div>

                                {artist.image_url && (
                                    <a
                                        href={artist.spotify_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <img
                                            src={artist.image_url}
                                            alt={artist.name}
                                            className="absolute inset-0 h-full w-full object-contain"
                                            onError={event => {
                                                event.currentTarget.style.display = "none";
                                            }}
                                        />
                                    </a>
                                )}

                            </div>

                            {/* Artist information */}

                            <div className="min-w-0 flex-1">

                                <h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">
                                    {artist.name}
                                </h1>

                                {artist.genres.length > 0 && (
                                    <p className="mt-3 text-sm capitalize leading-relaxed text-muted sm:text-base">
                                        {artist.genres.join(" · ")}
                                    </p>
                                )}

                                {/* Artist actions */}

                                <div className="flex flex-wrap items-start gap-x-6">

                                    <LibraryActions
                                        key={`artist-${artistId}`}
                                        type="artist"
                                        id={artistId}
                                    />

                                    <a
                                        href={artist.spotify_url}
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

                                {/* Artist biography */}

                                {biography && (
                                    <ArtistBiographySection biography={biography} />
                                )}

                            </div>

                        </section>

                        {/* Discography */}

                        <section className="mt-7 border-t border-border pt-6 pb-12">

                            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

                                <div className="flex flex-wrap items-baseline gap-3">

                                    <h2 className="text-xl font-semibold tracking-tight">
                                        Discography
                                    </h2>

                                    {albums && (
                                        <span className="text-sm text-muted">
                                            {albums.total_results} {albums.total_results === 1 ? "release" : "releases"}
                                        </span>
                                    )}

                                </div>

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

                            {!currentAlbumsResult && (
                                <p role="status" className="text-sm text-muted">
                                    Loading albums...
                                </p>
                            )}

                            {currentAlbumsResult?.error && (
                                <p role="alert" className="text-sm text-red-400">
                                    {currentAlbumsResult.error}
                                </p>
                            )}

                            {albums && (
                                <>
                                    {albums.results.length === 0 ? (
                                        <p className="text-sm text-muted">
                                            No albums available.
                                        </p>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">

                                            {albums.results.map(album => (
                                                <AlbumCard
                                                    key={album.id}
                                                    album={album}
                                                />
                                            ))}

                                        </div>
                                    )}

                                    <Pagination
                                        page={page}
                                        totalPages={albums.total_pages}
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

export default function ArtistDetails() {
    const { id } = useParams();

    if (!id || !/^[a-zA-Z0-9]{22}$/.test(id)) {
        return (
            <main className="bg-background p-8 text-foreground">

                <p>Invalid artist identifier.</p>

                <Link
                    to="/discover/music/artists"
                    className="mt-4 inline-block text-primary"
                >
                    ← Back to artists
                </Link>

            </main>
        );
    }

    return (
        <ArtistDetailsContent
            key={id}
            artistId={id}
        />
    );
}