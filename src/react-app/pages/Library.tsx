import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import CulturalCard from "../components/CulturalCard";
import MusicCard from "../components/MusicCard";
import Pagination from "../components/Pagination";
import { getMyLibrary, getProfileFavorites } from "../services/library";
import { getAlbumDetails, getTrackDetails, getArtistDetails } from "../services/music";
import { getAuthorDetails } from "../services/books";
import type { MusicSearchItem } from "../services/music";
import type { AuthorDetails } from "../services/books";
import type { LibraryResponse, LibraryStatus, LibraryView, LibraryItemType, LibraryContributorType, LibraryMusicReference, LibraryContributorReference, LibraryEntry, LibraryFilters, ProfileFavoritesResponse } from "../../shared/types/library.types";


// Consumption status labels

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


// Category labels

const categoryLabels: Record<LibraryItemType | LibraryContributorType, string> = {
    movie: "Movie",
    tv_show: "Series",
    book: "Book",
    album: "Album",
    track: "Track",
    artist: "Artist",
    author: "Author",
};


// Default filters

const DEFAULT_FILTERS: LibraryFilters = {
    category: "all",
    status: "all",
    sort: "updated_desc",
};


// Types

type LibraryReference =
    | LibraryMusicReference
    | LibraryContributorReference;

type ReferenceDetails =
    | MusicSearchItem
    | (Omit<AuthorDetails, "type"> & { type: "author" });

type CollectionResponse =
    | LibraryResponse
    | ProfileFavoritesResponse;

interface LibraryReferenceCardProps {
    item: LibraryReference;
    details: ReferenceDetails | null | undefined;
}

interface LibraryContentProps {
    username?: string;
    page: number;
    view: LibraryView;
    filters: LibraryFilters;
    onPageChange: (page: number) => void;
}

interface LibraryPageProps {
    username?: string;
}


// Reference helpers

function isLibraryReference(
    item: LibraryEntry["item"]
): item is LibraryReference {
    return (
        item.type === "album" ||
        item.type === "track" ||
        item.type === "artist" ||
        item.type === "author"
    );
}

function getItemKey(item: LibraryEntry["item"]): string {
    return `${item.type}:${item.id}`;
}


// Load external reference details

async function getReferenceDetails(
    reference: LibraryReference,
    signal: AbortSignal
): Promise<ReferenceDetails> {
    switch (reference.type) {
        case "album":
            return getAlbumDetails(reference.id, signal);

        case "track":
            return getTrackDetails(reference.id, signal);

        case "artist":
            return getArtistDetails(reference.id, signal);

        case "author": {
            const author = await getAuthorDetails(
                reference.id,
                signal
            );

            return {
                ...author,
                type: "author",
            };
        }
    }
}


// Library reference card

function LibraryReferenceCard({
    item,
    details,
}: LibraryReferenceCardProps) {
    if (details && details.type !== "author") {
        return <MusicCard item={details} />;
    }

    const isAuthor = item.type === "author";

    const path = isAuthor
        ? `/books/authors/${item.id}`
        : `/music/${item.type}s/${item.id}`;

    const author = details?.type === "author"
        ? details
        : null;

    return (
        <article className="min-w-0">
            <Link
                to={path}
                className="group block"
            >
                <div
                    className={`relative aspect-square overflow-hidden rounded-lg bg-neutral-800 ${
                        details === undefined ? "animate-pulse" : ""
                    }`}
                >
                    <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm text-neutral-500">
                        {details === undefined
                            ? "Loading..."
                            : details === null
                                ? "Content unavailable"
                                : "No image available"}
                    </div>

                    {author?.image_url && (
                        <img
                            key={author.image_url}
                            src={author.image_url}
                            alt={author.name}
                            loading="lazy"
                            className="absolute inset-0 h-full w-full object-contain"
                            onError={event => {
                                event.currentTarget.style.display = "none";
                            }}
                        />
                    )}
                </div>

                <h3 className="mt-3 break-words font-semibold text-white group-hover:text-orange-500">
                    {author?.name ?? categoryLabels[item.type]}
                </h3>
            </Link>

            {!isAuthor && (
                <a
                    href={`https://open.spotify.com/${item.type}/${item.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-block text-xs text-neutral-400 hover:text-white"
                >
                    Open Spotify ↗
                </a>
            )}
        </article>
    );
}


// Library content

function LibraryContent({
    username,
    page,
    view,
    filters,
    onPageChange,
}: LibraryContentProps) {
    const [data, setData] = useState<CollectionResponse | null | undefined>(undefined);
    const [error, setError] = useState("");

    const [referenceDetails, setReferenceDetails] = useState<
        Partial<Record<string, ReferenceDetails | null>>
    >({});

    const isProfileView = username !== undefined;


    // Load collection

    useEffect(() => {
        const controller = new AbortController();

        const request = username !== undefined
            ? getProfileFavorites(
                username,
                page,
                filters.category,
                controller.signal
            )
            : getMyLibrary(
                page,
                view,
                controller.signal,
                filters
            );

        request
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
                            : "Unable to load collection."
                    );
                }
            });

        return () => controller.abort();
    }, [username, page, view, filters]);


    // Load external metadata

    useEffect(() => {
        if (!data) return;

        const controller = new AbortController();

        const references = data.results
            .map(entry => entry.item)
            .filter(isLibraryReference);

        async function loadReferences() {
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
                        let details: ReferenceDetails | null = null;

                        try {
                            details = await getReferenceDetails(
                                reference,
                                controller.signal
                            );
                        } catch {
                            // Preserve saved references if a provider is unavailable.
                        }

                        if (!controller.signal.aborted) {
                            setReferenceDetails(previous => ({
                                ...previous,
                                [getItemKey(reference)]: details,
                            }));
                        }
                    })
                );
            }
        }

        void loadReferences();

        return () => controller.abort();
    }, [data]);


    // Error state

    if (error) {
        return (
            <div className="rounded-xl border border-neutral-800 py-16 text-center">
                <h2 className="text-xl font-semibold">
                    Unable to load collection
                </h2>

                <p role="alert" className="mt-3 text-red-400">
                    {error}
                </p>

                {username !== undefined && (
                    <Link
                        to={`/profile/${encodeURIComponent(username)}`}
                        className="mt-6 inline-block text-orange-500 hover:underline"
                    >
                        Back to profile
                    </Link>
                )}
            </div>
        );
    }


    // Loading state

    if (data === undefined) {
        return (
            <p role="status" className="text-neutral-400">
                {isProfileView
                    ? "Loading favorites..."
                    : "Loading library..."}
            </p>
        );
    }


    // Authentication

    if (data === null) {
        return <Navigate to="/login" replace />;
    }


    // No matching results

    if (
        data.results.length === 0 &&
        (filters.category !== "all" || filters.status !== "all")
    ) {
        return (
            <div className="rounded-xl border border-neutral-800 py-16 text-center">
                <h2 className="text-xl font-semibold">
                    No matching items
                </h2>

                <p className="mt-3 text-neutral-400">
                    Try changing your filters.
                </p>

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


    // Empty collection

    if (data.results.length === 0) {
        return (
            <div className="rounded-xl border border-neutral-800 py-16 text-center">
                <h2 className="text-xl font-semibold">
                    {isProfileView || view === "favorites"
                        ? "No favorites yet"
                        : "Your library is empty"}
                </h2>

                <p className="mt-3 text-neutral-400">
                    {isProfileView
                        ? "This user has not saved any favorites yet."
                        : "Discover cultural content and save your favorites."}
                </p>

                {!isProfileView && (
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
                )}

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
        entry.item.type === "track" ||
        entry.item.type === "artist"
    );


    // Collection results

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

            {/* Collection items */}

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {data.results.map(entry => (
                    <div
                        key={getItemKey(entry.item)}
                        className="min-w-0"
                    >
                        {isLibraryReference(entry.item) ? (
                            <LibraryReferenceCard
                                item={entry.item}
                                details={
                                    referenceDetails[
                                        getItemKey(entry.item)
                                    ]
                                }
                            />
                        ) : (
                            <CulturalCard item={entry.item} />
                        )}

                        {/* Library metadata */}

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                            <span className="rounded border border-neutral-700 px-2 py-1 text-xs text-neutral-400">
                                {categoryLabels[entry.item.type]}
                            </span>

                            {!isProfileView && entry.status && (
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


// Collection page

function LibraryPage({ username }: LibraryPageProps) {
    const isProfileView = username !== undefined;

    const [view, setView] = useState<LibraryView>(
        isProfileView ? "favorites" : "all"
    );

    const [page, setPage] = useState(1);
    const [filters, setFilters] = useState<LibraryFilters>(DEFAULT_FILTERS);


    // Change library view

    function changeView(nextView: LibraryView) {
        setView(nextView);
        setPage(1);
    }


    // Change filters

    function changeFilters(changes: Partial<LibraryFilters>) {
        setFilters(previous => {
            const next = {
                ...previous,
                ...changes,
            };

            if (
                next.category === "artist" ||
                next.category === "author"
            ) {
                next.status = "all";
            }

            return next;
        });

        setPage(1);
    }


    // Reset filters

    function resetFilters() {
        setFilters(DEFAULT_FILTERS);
        setPage(1);
    }


    // Change page

    function changePage(nextPage: number) {
        setPage(nextPage);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    }

    const isContributorCategory =
        filters.category === "artist" ||
        filters.category === "author";

    const hasActiveFilters =
        filters.category !== DEFAULT_FILTERS.category ||
        filters.status !== DEFAULT_FILTERS.status ||
        filters.sort !== DEFAULT_FILTERS.sort;

    return (
        <main className="min-h-screen bg-neutral-950 px-6 py-8 text-white md:px-12">
            <div className="mx-auto max-w-7xl">

                {/* Navigation */}

                <div className="flex flex-wrap items-center justify-between gap-4">
                    <Link
                        to="/"
                        className="text-xl font-bold"
                    >
                        artmosphere
                        <span className="text-orange-500">.</span>
                    </Link>

                    {username !== undefined && (
                        <Link
                            to={`/profile/${encodeURIComponent(username)}`}
                            className="text-sm text-neutral-400 hover:text-white"
                        >
                            ← Back to profile
                        </Link>
                    )}
                </div>

                {/* Header */}

                <header className="mb-10 mt-10">
                    <p className="mb-2 text-sm font-medium uppercase tracking-widest text-orange-500">
                        {isProfileView
                            ? "Cultural favorites"
                            : "Your collection"}
                    </p>

                    <h1 className="text-4xl font-bold md:text-5xl">
                        {isProfileView
                            ? `@${username}'s Favorites`
                            : "My Library"}
                    </h1>

                    <p className="mt-3 text-neutral-400">
                        {isProfileView
                            ? "Discover the culture this user loves."
                            : "Keep track of the culture you love."}
                    </p>
                </header>

                {/* Personal library views */}

                {!isProfileView && (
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
                )}

                {/* Collection filters */}

                <div className="mb-8 flex flex-wrap items-end gap-4">

                    {/* Category */}

                    <label className="flex flex-col gap-2">
                        <span className="text-sm text-neutral-400">
                            Category
                        </span>

                        <select
                            value={filters.category}
                            onChange={event => changeFilters({
                                category: event.target.value as LibraryFilters["category"],
                            })}
                            className="h-11 min-w-40 rounded-lg border border-neutral-700 bg-neutral-900 px-4 text-sm text-white outline-none focus:border-orange-500"
                        >
                            <option value="all">
                                All categories
                            </option>

                            <option value="movie">
                                Movies
                            </option>

                            <option value="tv_show">
                                Series
                            </option>

                            <option value="book">
                                Books
                            </option>

                            <option value="album">
                                Albums
                            </option>

                            <option value="track">
                                Tracks
                            </option>

                            <option value="artist">
                                Artists
                            </option>

                            <option value="author">
                                Authors
                            </option>
                        </select>
                    </label>

                    {/* Personal library filters */}

                    {!isProfileView && (
                        <>
                            {/* Consumption status */}

                            <label className="flex flex-col gap-2">
                                <span className="text-sm text-neutral-400">
                                    Status
                                </span>

                                <select
                                    value={filters.status}
                                    disabled={isContributorCategory}
                                    onChange={event => changeFilters({
                                        status: event.target.value as LibraryFilters["status"],
                                    })}
                                    className="h-11 min-w-40 rounded-lg border border-neutral-700 bg-neutral-900 px-4 text-sm text-white outline-none focus:border-orange-500 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <option value="all">
                                        All statuses
                                    </option>

                                    <option value="planned">
                                        Planned
                                    </option>

                                    <option value="in_progress">
                                        In progress
                                    </option>

                                    <option value="completed">
                                        Completed
                                    </option>

                                    <option value="dropped">
                                        Dropped
                                    </option>
                                </select>
                            </label>

                            {/* Sorting */}

                            <label className="flex flex-col gap-2">
                                <span className="text-sm text-neutral-400">
                                    Sort by
                                </span>

                                <select
                                    value={filters.sort}
                                    onChange={event => changeFilters({
                                        sort: event.target.value as LibraryFilters["sort"],
                                    })}
                                    className="h-11 min-w-48 rounded-lg border border-neutral-700 bg-neutral-900 px-4 text-sm text-white outline-none focus:border-orange-500"
                                >
                                    <option value="updated_desc">
                                        Recently updated
                                    </option>

                                    <option value="updated_asc">
                                        Oldest updated
                                    </option>

                                    <option value="created_desc">
                                        Recently added
                                    </option>

                                    <option value="created_asc">
                                        Oldest added
                                    </option>
                                </select>
                            </label>
                        </>
                    )}

                    {/* Reset filters */}

                    <button
                        type="button"
                        onClick={resetFilters}
                        disabled={!hasActiveFilters}
                        className="h-11 px-4 text-sm text-neutral-400 transition-colors hover:text-orange-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        Reset filters
                    </button>
                </div>

                {/* Collection content */}

                <LibraryContent
                    key={`${username ?? "me"}-${view}-${page}-${filters.category}-${filters.status}-${filters.sort}`}
                    username={username}
                    page={page}
                    view={view}
                    filters={filters}
                    onPageChange={changePage}
                />
            </div>
        </main>
    );
}


// Route entry point

export default function Library() {
    const { username } = useParams();

    return (
        <LibraryPage
            key={username ?? "me"}
            username={username}
        />
    );
}