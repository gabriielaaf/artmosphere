import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import CulturalCard from "../components/CulturalCard";
import Pagination from "../components/Pagination";
import { getMyLibrary } from "../services/library";
import type { LibraryResponse, LibraryStatus, LibraryView } from "../services/library";
import type { LibraryItemType } from "../../shared/types/library.types";

const statusLabels: Record<"movie" | "tv_show" | "book", Record<LibraryStatus, string>> = {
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
};

const categoryLabels: Record<LibraryItemType, string> = {
    movie: "Movie",
    tv_show: "Series",
    book: "Book",
    album: "Album",
    track: "Track",
};

interface LibraryContentProps {
    page: number;
    view: LibraryView;
    onPageChange: (page: number) => void;
}

function LibraryContent({
    page,
    view,
    onPageChange,
}: LibraryContentProps) {
    const [data, setData] = useState<LibraryResponse | null | undefined>(undefined);
    const [error, setError] = useState("");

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

    if (error) {
        return (
            <p role="alert" className="text-red-400">
                {error}
            </p>
        );
    }

    if (data === undefined) {
        return (
            <p className="text-neutral-400">
                Loading library...
            </p>
        );
    }

    if (data === null) {
        return <Navigate to="/login" replace />;
    }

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

                <div className="mt-6 flex justify-center gap-6">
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

    return (
        <>
            <p className="mb-6 text-sm text-neutral-400">
                {data.total_results} {data.total_results === 1 ? "item" : "items"}
            </p>

            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {data.results.map(entry => (
                    <div
                        key={entry.cultural_item_id}
                        className="min-w-0"
                    >
                        <div className="relative">
                            <CulturalCard item={entry.item} />

                            {entry.is_favorite && (
                                <span
                                    title="Favorite"
                                    aria-label="Favorite"
                                    className="pointer-events-none absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/80 text-lg text-orange-500"
                                >
                                    ♥
                                </span>
                            )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                            <span className="rounded border border-neutral-700 px-2 py-1 text-xs text-neutral-400">
                                {categoryLabels[entry.item.type]}
                            </span>

                            {entry.status && (
                                <span className="rounded bg-orange-500/10 px-2 py-1 text-xs text-orange-400">
                                    {statusLabels[entry.item.type][entry.status]}
                                </span>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            <Pagination
                page={page}
                totalPages={data.total_pages}
                onChange={onPageChange}
            />
        </>
    );
}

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
                <Link to="/" className="text-xl font-bold">
                    artmosphere
                    <span className="text-orange-500">.</span>
                </Link>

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