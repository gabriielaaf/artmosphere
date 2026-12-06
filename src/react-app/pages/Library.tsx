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

const inputStyle =
    "h-11 min-w-0 rounded-md border border-border bg-surface px-3 text-sm text-foreground outline-none transition-colors focus:border-primary disabled:cursor-not-allowed disabled:opacity-40";

const tabStyle =
    "cursor-pointer border-b-2 px-1 py-3 text-sm font-medium transition-colors";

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
                    className={`relative aspect-square overflow-hidden rounded-md bg-surface-hover ${details === undefined ? "animate-pulse" : ""
                        }`}
                >

                    <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm text-muted">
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
                            className="absolute inset-0 h-full w-full object-contain transition-opacity duration-200 group-hover:opacity-85"
                            onError={event => {
                                event.currentTarget.style.display = "none";
                            }}
                        />
                    )}

                </div>

                <h3 className="mt-3 break-words text-base font-medium text-foreground transition-colors group-hover:text-primary">
                    {author?.name ?? categoryLabels[item.type]}
                </h3>

            </Link>

            {!isAuthor && (
                <a
                    href={`https://open.spotify.com/${item.type}/${item.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-block text-xs text-muted transition-colors hover:text-foreground"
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
            <div className="border-t border-border py-12">

                <h2 className="text-lg font-semibold">
                    Unable to load collection
                </h2>

                <p role="alert" className="mt-3 text-sm text-red-400">
                    {error}
                </p>

                {username !== undefined && (
                    <Link
                        to={`/profile/${encodeURIComponent(username)}`}
                        className="mt-5 inline-block text-sm text-primary hover:text-primary-hover"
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
            <p role="status" className="py-6 text-sm text-muted">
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
            <div className="border-t border-border py-12">

                <h2 className="text-lg font-semibold">
                    No matching items
                </h2>

                <p className="mt-3 text-sm text-muted">
                    Try changing your filters.
                </p>

                {page > 1 && (
                    <button
                        type="button"
                        onClick={() => onPageChange(page - 1)}
                        className="mt-5 cursor-pointer text-sm text-primary transition-colors hover:text-primary-hover"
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
            <div className="border-t border-border py-12">

                <h2 className="text-lg font-semibold">
                    {isProfileView || view === "favorites"
                        ? "No favorites yet"
                        : "Your library is empty"}
                </h2>

                <p className="mt-3 text-sm text-muted">
                    {isProfileView
                        ? "This user has not saved any favorites yet."
                        : "Discover cultural content and save your favorites."}
                </p>

                {!isProfileView && (
                    <div className="mt-6 flex flex-wrap gap-6">

                        <Link
                            to="/discover/movies"
                            className="text-sm text-primary hover:text-primary-hover"
                        >
                            Movies
                        </Link>

                        <Link
                            to="/discover/series"
                            className="text-sm text-primary hover:text-primary-hover"
                        >
                            Series
                        </Link>

                        <Link
                            to="/discover/books"
                            className="text-sm text-primary hover:text-primary-hover"
                        >
                            Books
                        </Link>

                        <Link
                            to="/discover/music/artists"
                            className="text-sm text-primary hover:text-primary-hover"
                        >
                            Music
                        </Link>

                    </div>
                )}

                {page > 1 && (
                    <button
                        type="button"
                        onClick={() => onPageChange(page - 1)}
                        className="mt-5 cursor-pointer text-sm text-primary hover:text-primary-hover"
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

            {/* Collection information */}

            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

                <p className="text-sm text-muted">
                    {data.total_results}{" "}
                    {data.total_results === 1 ? "item" : "items"}
                </p>

                {/* Spotify attribution */}

                {containsMusic && (
                    <div className="flex items-center gap-3">

                        <span className="text-xs text-muted">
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

            </div>

            {/* Collection items */}

            <div className="grid grid-cols-2 items-start gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">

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

                        <div className="mt-3 flex items-start justify-between gap-3 border-t border-border pt-3">

                            <div className="min-w-0">

                                <p className="text-xs text-muted">
                                    {categoryLabels[entry.item.type]}
                                </p>

                                {!isProfileView && entry.status && (
                                    <p className="mt-1 text-xs font-medium text-primary">
                                        {statusLabels[entry.item.type][entry.status]}
                                    </p>
                                )}

                            </div>

                            {/* Favorite indicator */}

                            {entry.is_favorite && (
                                <span
                                    title="Favorite"
                                    aria-label="Favorite"
                                    role="img"
                                    className="shrink-0 text-primary"
                                >
                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="currentColor"
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        className="h-5 w-5"
                                        aria-hidden="true"
                                    >
                                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z" />
                                    </svg>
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
        <main className="min-h-[calc(100dvh-72px)] bg-background px-5 py-7 text-foreground sm:px-6 lg:px-10">

            <div className="mx-auto w-full max-w-[1600px]">

                {/* Profile navigation */}

                {isProfileView && (
                    <Link
                        to={`/profile/${encodeURIComponent(username)}`}
                        className="mb-6 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-primary"
                    >

                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-4 w-4"
                            aria-hidden="true"
                        >
                            <path d="m12 19-7-7 7-7" />
                            <path d="M19 12H5" />
                        </svg>

                        Back to profile

                    </Link>
                )}

                {/* Header */}

                <header className="mb-6">

                    <h1 className="text-2xl font-semibold tracking-tight">
                        {isProfileView
                            ? `@${username}'s Favorites`
                            : "My Library"}
                    </h1>

                </header>

                {/* Personal library views */}

                {!isProfileView && (
                    <nav
                        aria-label="Library views"
                        className="mb-6 flex gap-7 border-b border-border"
                    >

                        <button
                            type="button"
                            aria-pressed={view === "all"}
                            onClick={() => changeView("all")}
                            className={`${tabStyle} ${view === "all"
                                    ? "border-primary text-primary"
                                    : "border-transparent text-muted hover:text-foreground"
                                }`}
                        >
                            All items
                        </button>

                        <button
                            type="button"
                            aria-pressed={view === "favorites"}
                            onClick={() => changeView("favorites")}
                            className={`${tabStyle} ${view === "favorites"
                                    ? "border-primary text-primary"
                                    : "border-transparent text-muted hover:text-foreground"
                                }`}
                        >
                            Favorites
                        </button>

                    </nav>
                )}

                {/* Collection filters */}

                <div className="mb-7 flex flex-wrap items-end gap-3 border-b border-border pb-6">

                    {/* Category */}

                    <label className="flex w-full flex-col gap-2 sm:w-44">

                        <span className="text-xs font-medium text-muted">
                            Category
                        </span>

                        <select
                            value={filters.category}
                            onChange={event => changeFilters({
                                category: event.target.value as LibraryFilters["category"],
                            })}
                            className={inputStyle}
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

                            <label className="flex w-full flex-col gap-2 sm:w-44">

                                <span className="text-xs font-medium text-muted">
                                    Status
                                </span>

                                <select
                                    value={filters.status}
                                    disabled={isContributorCategory}
                                    onChange={event => changeFilters({
                                        status: event.target.value as LibraryFilters["status"],
                                    })}
                                    className={inputStyle}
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

                            <label className="flex w-full flex-col gap-2 sm:w-48">

                                <span className="text-xs font-medium text-muted">
                                    Sort by
                                </span>

                                <select
                                    value={filters.sort}
                                    onChange={event => changeFilters({
                                        sort: event.target.value as LibraryFilters["sort"],
                                    })}
                                    className={inputStyle}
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
                        className="h-11 cursor-pointer px-3 text-sm text-muted transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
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