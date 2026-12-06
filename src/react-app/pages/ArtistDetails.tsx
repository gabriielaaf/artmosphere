import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getArtistDetails, getArtistAlbums } from "../services/music";
import type { ArtistSummary, AlbumSummary, MusicListResponse } from "../services/music";
import LibraryActions from "../components/LibraryActions";

interface ArtistResult {
    data: ArtistSummary | null;
    error: string;
}

interface AlbumsResult {
    page: number;
    data: MusicListResponse<AlbumSummary> | null;
    error: string;
}

function AlbumCard({ album }: { album: AlbumSummary }) {
    return (
        <article className="min-w-0">
            <Link
                to={`/music/albums/${album.id}`}
                className="group block"
            >
                <div className="relative aspect-square overflow-hidden rounded-lg bg-neutral-800">
                    <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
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

                <h3 className="mt-3 font-semibold group-hover:text-orange-500">
                    {album.title}
                </h3>

                <p className="mt-1 text-sm capitalize text-neutral-400">
                    {album.album_type} · {album.release_date?.slice(0, 4)}
                </p>

                <p className="mt-1 text-xs text-neutral-500">
                    {album.total_tracks} tracks
                </p>
            </Link>

            <a
                href={album.spotify_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block text-xs text-neutral-400 hover:text-white"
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

                {!artistResult && (
                    <p role="status" className="text-neutral-400">
                        Loading artist...
                    </p>
                )}

                {artistResult?.error && (
                    <p role="alert" className="text-red-400">
                        {artistResult.error}
                    </p>
                )}

                {artist && (
                    <>
                        {/* Artist information */}

                        <section className="flex flex-col gap-8 md:flex-row md:items-end">
                            <div className="relative aspect-square w-56 shrink-0 overflow-hidden rounded-xl bg-neutral-800 md:w-72">
                                <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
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

                            <div>
                                <p className="text-sm font-semibold uppercase tracking-widest text-orange-500">
                                    Artist
                                </p>

                                <h1 className="mt-3 text-4xl font-bold md:text-6xl">
                                    {artist.name}
                                </h1>

                                {artist.genres.length > 0 && (
                                    <div className="mt-5 flex flex-wrap gap-2">
                                        {artist.genres.map(genre => (
                                            <span
                                                key={genre}
                                                className="rounded-full bg-neutral-800 px-3 py-1 text-sm capitalize text-neutral-300"
                                            >
                                                {genre}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                <a
                                    href={artist.spotify_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-6 inline-block rounded-lg bg-neutral-800 px-5 py-3 hover:bg-neutral-700"
                                >
                                    Open in Spotify ↗
                                </a>

                                {/* Favorite artist */}

                                <LibraryActions
                                    key={`artist-${artistId}`}
                                    type="artist"
                                    id={artistId}
                                />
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

                        {/* Discography */}

                        <section className="mt-12 border-t border-neutral-800 pt-10">
                            <h2 className="text-2xl font-bold">
                                Discography
                            </h2>

                            {!currentAlbumsResult && (
                                <p role="status" className="mt-6 text-neutral-400">
                                    Loading albums...
                                </p>
                            )}

                            {currentAlbumsResult?.error && (
                                <p role="alert" className="mt-6 text-red-400">
                                    {currentAlbumsResult.error}
                                </p>
                            )}

                            {albums && (
                                <>
                                    <p className="mt-2 text-sm text-neutral-400">
                                        {albums.total_results} releases
                                    </p>

                                    {albums.results.length === 0 ? (
                                        <p className="mt-6 text-neutral-400">
                                            No albums available.
                                        </p>
                                    ) : (
                                        <div className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
                                            {albums.results.map(album => (
                                                <AlbumCard
                                                    key={album.id}
                                                    album={album}
                                                />
                                            ))}
                                        </div>
                                    )}

                                    {albums.total_pages > 1 && (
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
                                                Page {page} of {albums.total_pages}
                                            </span>

                                            <button
                                                type="button"
                                                disabled={page >= albums.total_pages}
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

export default function ArtistDetails() {
    const { id } = useParams();

    if (!id || !/^[a-zA-Z0-9]{22}$/.test(id)) {
        return (
            <main className="min-h-screen bg-neutral-950 p-10 text-white">
                <p>Invalid artist identifier.</p>

                <Link
                    to="/discover/music"
                    className="mt-4 inline-block text-orange-500"
                >
                    Back to Music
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