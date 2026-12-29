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
import type { LibraryResponse, LibraryStatus, LibraryView, LibraryItemType, LibraryContributorType, LibraryMusicReference, LibraryContributorReference, LibraryEntry, LibraryFilters, LibraryCategory, ProfileFavoritesResponse } from "../../shared/types/library.types";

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
    "h-10 w-full min-w-0 rounded-md border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary disabled:cursor-not-allowed disabled:opacity-40";

const tabStyle =
    "cursor-pointer border-b-2 px-1 py-3 text-sm font-medium transition-colors";

// Sections (the first category of each section is its default)

const sections: {
    label: string;
    categories: LibraryCategory[];
    path?: string;
}[] = [
    { label: "All", categories: ["all"] },
    { label: "Movies", categories: ["movie"], path: "/discover/movies" },
    { label: "Series", categories: ["tv_show"], path: "/discover/series" },
    { label: "Music", categories: ["artist", "album", "track"], path: "/discover/music" },
    { label: "Books", categories: ["book", "author"], path: "/discover/books" },
];

const subsectionLabels: Partial<Record<LibraryCategory, string>> = {
    artist: "Artists",
    album: "Albums",
    track: "Tracks",
    book: "Books",
    author: "Authors",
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

                <h3 className="mt-2 truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
                    {author?.name ?? categoryLabels[item.type]}
                </h3>

            </Link>

            {!isAuthor && (
                <a
                    href={`https://open.spotify.com/${item.type}/${item.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-block text-xs text-muted transition-colors hover:text-foreground"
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

    // Empty collection

    if (data.results.length === 0) {
        const isFiltered = view !== "all" || filters.status !== "all";

        const discoverPath = sections.find(section =>
            section.categories.includes(filters.category)
        )?.path ?? "/discover";

        return (
            <div className="py-10">

                <h2 className="text-lg font-semibold">
                    {isProfileView
                        ? "No favorites here yet"
                        : isFiltered
                            ? "No matching items"
                            : "Nothing here yet"}
                </h2>

                <p className="mt-3 text-sm text-muted">
                    {isProfileView
                        ? "This user has not saved any favorites in this section."
                        : isFiltered
                            ? "Try another filter."
                            : "Favorite something or set its status and it will show up here."}
                </p>

                {!isProfileView && !isFiltered && (
                    <Link
                        to={discoverPath}
                        className="mt-5 inline-block text-sm text-primary hover:text-primary-hover"
                    >
                        Explore
                    </Link>
                )}

                {page > 1 && (
                    <button
                        type="button"
                        onClick={() => onPageChange(page - 1)}
                        className="mt-5 block cursor-pointer text-sm text-primary hover:text-primary-hover"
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
                                className="h-auto w-20"
                            />
                        </a>

                    </div>
                )}

            </div>

            {/* Collection items */}

            <div className="grid grid-cols-2 items-start gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">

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
                            <CulturalCard item={entry.item} compact />
                        )}

                        {/* Library metadata */}

                        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs">

                            {filters.category === "all" && (
                                <p className="text-muted">
                                    {categoryLabels[entry.item.type]}
                                </p>
                            )}

                            {!isProfileView && entry.status && (
                                <p className="font-medium text-primary">
                                    {statusLabels[entry.item.type][entry.status]}
                                </p>
                            )}

                            {!isProfileView && entry.is_favorite && (
                                <span
                                    role="img"
                                    aria-label="Favorite"
                                    title="Favorite"
                                    className="ml-auto text-primary"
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

            // Drop a status that the new category does not support
            if (
                next.status !== "all" &&
                next.category !== "all" &&
                !statusLabels[next.category as LibraryItemType]?.[next.status]
            ) {
                next.status = "all";
            }

            return next;
        });

        setPage(1);
    }

    // Change section (artists and authors only have favorites)

    function changeCategory(category: LibraryCategory) {
        if (category === "artist" || category === "author") {
            setView("all");
        }

        changeFilters({ category });
    }

    // Favorites or status filter

    function changeShow(value: string) {
        const isView =
            value === "all" || value === "favorites" || value === "tracked";

        setView(isView ? value : "all");

        changeFilters({
            status: isView ? "all" : value as LibraryStatus,
        });
    }

    // Reset filters (keeps the current section)

    function resetFilters() {
        setView("all");
        changeFilters({
            status: DEFAULT_FILTERS.status,
            sort: DEFAULT_FILTERS.sort,
        });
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
        view !== "all" ||
        filters.status !== DEFAULT_FILTERS.status ||
        filters.sort !== DEFAULT_FILTERS.sort;

    const statusOptions = Object.entries(
        statusLabels[filters.category as LibraryItemType] ?? {
            planned: "Planned",
            in_progress: "In progress",
            completed: "Completed",
            dropped: "Dropped",
        }
    );

    const activeSection = sections.find(section =>
        section.categories.includes(filters.category)
    ) ?? sections[0];

    return (
        <main className="bg-background px-4 py-6 text-foreground sm:px-6 sm:py-7">

            <div className="mx-auto w-full max-w-[1100px]">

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

                <header className="mb-3">

                    <h1 className="text-2xl font-semibold tracking-tight">
                        {isProfileView
                            ? `@${username}'s Favorites`
                            : "My Library"}
                    </h1>

                </header>

                {/* Sections (same style as the Explore categories) */}

                <nav
                    aria-label="Library sections"
                    className="mb-4 flex items-center gap-8 overflow-x-auto border-b border-border"
                >
                    {sections.map(section => (
                        <button
                            key={section.label}
                            type="button"
                            aria-pressed={section === activeSection}
                            onClick={() => changeCategory(section.categories[0])}
                            className={`relative shrink-0 cursor-pointer py-4 text-sm transition-colors ${section === activeSection
                                ? "font-semibold text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
                                : "text-muted hover:text-foreground"
                                }`}
                        >
                            {section.label}
                        </button>
                    ))}
                </nav>

                {/* Music and book subsections (same style as Music and Books) */}

                {activeSection.categories.length > 1 && (
                    <div className="mb-4 flex flex-wrap gap-7 border-b border-border">
                        {activeSection.categories.map(category => (
                            <button
                                key={category}
                                type="button"
                                aria-pressed={filters.category === category}
                                onClick={() => changeCategory(category)}
                                className={`${tabStyle} ${filters.category === category
                                    ? "border-primary text-primary"
                                    : "border-transparent text-muted hover:text-foreground"
                                    }`}
                            >
                                {subsectionLabels[category]}
                            </button>
                        ))}
                    </div>
                )}

                {/* Status and sorting */}

                {!isProfileView && (
                    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">

                        {!isContributorCategory && (
                            <select
                                aria-label="Show"
                                value={filters.status !== "all" ? filters.status : view}
                                onChange={event => changeShow(event.target.value)}
                                className={`${inputStyle} sm:w-56`}
                            >
                                <option value="all">All items</option>
                                <option value="favorites">Favorites</option>
                                <option value="tracked">With any status</option>

                                <optgroup label="Status">
                                    {statusOptions.map(([value, label]) => (
                                        <option key={value} value={value}>
                                            {label}
                                        </option>
                                    ))}
                                </optgroup>
                            </select>
                        )}

                        <select
                            aria-label="Sort by"
                            value={filters.sort}
                            onChange={event => changeFilters({
                                sort: event.target.value as LibraryFilters["sort"],
                            })}
                            className={`${inputStyle} sm:w-56`}
                        >
                            <option value="updated_desc">Recently updated</option>
                            <option value="updated_asc">Oldest updated</option>
                            <option value="created_desc">Recently added</option>
                            <option value="created_asc">Oldest added</option>
                        </select>

                        <button
                            type="button"
                            onClick={resetFilters}
                            disabled={!hasActiveFilters}
                            className="cursor-pointer self-start px-2 py-2 text-sm text-muted transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-30 sm:self-auto"
                        >
                            Clear
                        </button>

                    </div>
                )}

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