import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import CulturalCard from "../components/CulturalCard";
import MusicCard from "../components/MusicCard";
import Pagination from "../components/Pagination";
import { getMyLibrary } from "../services/library";
import { getAlbumDetails, getTrackDetails } from "../services/music";
import type { AlbumSummary, TrackSummary } from "../services/music";
import type { LibraryResponse, LibraryStatus, LibraryView, LibraryItemType, LibraryMusicReference } from "../../shared/types/library.types";

const statusLabels: Record<LibraryItemType, Partial<Record<LibraryStatus, string>>> = {
    movie: {
        planned: "Want to watch",
        in_progress: "Watching",
        completed: "Watched",
        dropped: "Dropped",
    },
    tv_show: {
        planned: "Want to watch",
        in_progress: "Watching",
        completed: "Watched",
        dropped: "Dropped",
    },
    book: {
        planned: "Want to read",
        in_progress: "Reading",
        completed: "Read",
        dropped: "Dropped",
    },
    album: {
        planned: "Want to listen",
        in_progress: "Listening",
        completed: "Listened",
        dropped: "Dropped",
    },
    track: {
        planned: "Want to listen",
        completed: "Listened",
    },
};

const categoryLabels: Record<LibraryItemType, string> = {
    movie: "Movie",
    tv_show: "Series",
    book: "Book",
    album: "Album",
    track: "Track",
};

type MusicDetails = AlbumSummary | TrackSummary;

interface LibraryMusicCardProps {
    item: LibraryMusicReference;
    details: MusicDetails | null | undefined;
}

interface LibraryContentProps {
    page: number;
    view: LibraryView;
    onPageChange: (page: number) => void;
}


// Music library card

function LibraryMusicCard({
    item,
    details,
}: LibraryMusicCardProps) {
    if (details) {
        return <MusicCard item={details} />;
    }

    return (
        <article className="min-w-0">
            <Link
                to={`/music/${item.type}s/${item.id}`}
                className="block"
            >
                <div
                    className={`flex aspect-square items-center justify-center rounded-lg bg-neutral-800 ${
                        details === undefined ? "animate-pulse" : ""
                    }`}
                >
                    <span className="text-sm text-neutral-500">
                        {details === undefined
                            ? "Loading..."
                            : "Content unavailable"}
                    </span>
                </div>

                <h3 className="mt-3 font-semibold text-neutral-300">
                    {categoryLabels[item.type]}
                </h3>
            </Link>

            <a
                href={`https://open.spotify.com/${item.type}/${item.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block text-xs text-neutral-400 hover:text-white"
            >
                Open Spotify ↗
            </a>
        </article>
    );
}


// Library content

function LibraryContent({
    page,
    view,
    onPageChange,
}: LibraryContentProps) {
    const [data, setData] = useState<LibraryResponse | null | undefined>(undefined);
    const [error, setError] = useState("");

    const [musicDetails, setMusicDetails] = useState<
        Partial<Record<number, MusicDetails | null>>
    >({});


    // Load personal library

    useEffect(() => {
        const controller = new AbortController();

        getMyLibrary(page, view, controller.signal)
            .then(result => {
                if (!controller.signal.aborted) {
                    setData(result);
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load your library."
                    );
                }
            });

        return () => controller.abort();
    }, [page, view]);


    // Load music metadata

    useEffect(() => {
        if (!data) return;

        const controller = new AbortController();

        const references = data.results.flatMap(entry => {
            const item = entry.item;

            if (item.type !== "album" && item.type !== "track") {
                return [];
            }

            return [{
                key: entry.cultural_item_id,
                type: item.type,
                id: item.id,
            }];
        });

        async function loadMusic() {
            const CONCURRENCY = 3;

            for (
                let index = 0;
                index < references.length;
                index += CONCURRENCY
            ) {
                if (controller.signal.aborted) return;

                const batch = references.slice(
                    index,
                    index + CONCURRENCY
                );

                await Promise.all(
                    batch.map(async reference => {
                        let details: MusicDetails | null = null;

                        try {
                            details = reference.type === "album"
                                ? await getAlbumDetails(
                                    reference.id,
                                    controller.signal
                                )
                                : await getTrackDetails(
                                    reference.id,
                                    controller.signal
                                );
                        } catch {
                            // Preserve the saved reference if Spotify is unavailable.
                        }

                        if (!controller.signal.aborted) {
                            setMusicDetails(previous => ({
                                ...previous,
                                [reference.key]: details,
                            }));
                        }
                    })
                );
            }
        }

        void loadMusic();

        return () => controller.abort();
    }, [data]);


    // Error state

    if (error) {
        return (
            <p role="alert" className="text-red-400">
                {error}
            </p>
        );
    }


    // Loading state

    if (data === undefined) {
        return (
            <p className="text-neutral-400">
                Loading library...
            </p>
        );
    }


    // Authentication

    if (data === null) {
        return <Navigate to="/login" replace />;
    }


    // Empty library

    if (data.results.length === 0) {
        return (
            <div className="rounded-xl border border-neutral-800 py-16 text-center">
                <h2 className="text-xl font-semibold">
                    {view === "favorites"
                        ? "No favorites yet"
                        : "Your library is empty"}
                </h2>

                <p className="mt-3 text-neutral-400">
                    Discover cultural content and save your favorites.
                </p>

                <div className="mt-6 flex flex-wrap justify-center gap-6">
                    <Link
                        to="/discover/movies"
                        className="text-orange-500 hover:underline"
                    >
                        Discover movies
                    </Link>

                    <Link
                        to="/discover/series"
                        className="text-orange-500 hover:underline"
                    >
                        Discover series
                    </Link>

                    <Link
                        to="/discover/books"
                        className="text-orange-500 hover:underline"
                    >
                        Discover books
                    </Link>

                    <Link
                        to="/discover/music/artists"
                        className="text-orange-500 hover:underline"
                    >
                        Discover music
                    </Link>
                </div>

                {page > 1 && (
                    <button
                        type="button"
                        onClick={() => onPageChange(page - 1)}
                        className="mt-6 text-neutral-300 hover:text-white"
                    >
                        Previous page
                    </button>
                )}
            </div>
        );
    }

    const containsMusic = data.results.some(entry =>
        entry.item.type === "album" ||
        entry.item.type === "track"
    );


    // Library results

    return (
        <>
            <p className="mb-6 text-sm text-neutral-400">
                {data.total_results}{" "}
                {data.total_results === 1 ? "item" : "items"}
            </p>

            {/* Spotify attribution */}

            {containsMusic && (
                <div className="mb-6 flex items-center gap-3">
                    <span className="text-xs text-neutral-400">
                        Music content provided by
                    </span>

                    <a
                        href="https://open.spotify.com"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <img
                            src="/spotify-logo-white.svg"
                            alt="Spotify"
                            className="h-6 w-auto"
                        />
                    </a>
                </div>
            )}

            {/* Cultural items */}

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {data.results.map(entry => (
                    <div
                        key={entry.cultural_item_id}
                        className="min-w-0"
                    >
                        {entry.item.type === "album" ||
                        entry.item.type === "track" ? (
                            <LibraryMusicCard
                                item={entry.item}
                                details={musicDetails[entry.cultural_item_id]}
                            />
                        ) : (
                            <CulturalCard item={entry.item} />
                        )}

                        {/* Library metadata */}

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                            <span className="rounded border border-neutral-700 px-2 py-1 text-xs text-neutral-400">
                                {categoryLabels[entry.item.type]}
                            </span>

                            {entry.status && (
                                <span className="rounded bg-orange-500/10 px-2 py-1 text-xs text-orange-400">
                                    {statusLabels[entry.item.type][entry.status]}
                                </span>
                            )}

                            {entry.is_favorite && (
                                <span
                                    title="Favorite"
                                    aria-label="Favorite"
                                    className="ml-auto text-lg text-orange-500"
                                >
                                    ♥
                                </span>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* Pagination */}

            <Pagination
                page={page}
                totalPages={data.total_pages}
                onChange={onPageChange}
            />
        </>
    );
}


// Personal library page

export default function Library() {
    const [view, setView] = useState<LibraryView>("all");
    const [page, setPage] = useState(1);

    function changeView(nextView: LibraryView) {
        setView(nextView);
        setPage(1);
    }

    function changePage(nextPage: number) {
        setPage(nextPage);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    }

    return (
        <main className="min-h-screen bg-neutral-950 px-6 py-8 text-white md:px-12">
            <div className="mx-auto max-w-7xl">

                {/* Navigation */}

                <Link
                    to="/"
                    className="text-xl font-bold"
                >
                    artmosphere
                    <span className="text-orange-500">.</span>
                </Link>

                {/* Header */}

                <header className="mb-10 mt-10">
                    <p className="mb-2 text-sm font-medium uppercase tracking-widest text-orange-500">
                        Your collection
                    </p>

                    <h1 className="text-4xl font-bold md:text-5xl">
                        My Library
                    </h1>

                    <p className="mt-3 text-neutral-400">
                        Keep track of the culture you love.
                    </p>
                </header>

                {/* Library views */}

                <nav
                    aria-label="Library views"
                    className="mb-8 flex gap-8 border-b border-neutral-800"
                >
                    <button
                        type="button"
                        aria-pressed={view === "all"}
                        onClick={() => changeView("all")}
                        className={`border-b-2 pb-4 font-medium transition-colors ${
                            view === "all"
                                ? "border-orange-500 text-orange-500"
                                : "border-transparent text-neutral-400 hover:text-white"
                        }`}
                    >
                        All items
                    </button>

                    <button
                        type="button"
                        aria-pressed={view === "favorites"}
                        onClick={() => changeView("favorites")}
                        className={`border-b-2 pb-4 font-medium transition-colors ${
                            view === "favorites"
                                ? "border-orange-500 text-orange-500"
                                : "border-transparent text-neutral-400 hover:text-white"
                        }`}
                    >
                        Favorites
                    </button>
                </nav>

                {/* Library content */}

                <LibraryContent
                    key={`${view}-${page}`}
                    page={page}
                    view={view}
                    onPageChange={changePage}
                />
            </div>
        </main>
    );
}