import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { searchMusic, formatArtists, formatTrackDuration } from "../services/music";
import type { MusicCategory, MusicSearchItem, MusicListResponse } from "../services/music";

const SEARCH_DEBOUNCE = 1000;
const MIN_QUERY_LENGTH = 2;

const categories: { value: MusicCategory; label: string }[] = [
    { value: "artists", label: "Artists" },
    { value: "albums", label: "Albums" },
    { value: "tracks", label: "Tracks" },
];

interface SearchResult {
    key: string;
    data: MusicListResponse | null;
    error: string;
}

function MusicCard({ item }: { item: MusicSearchItem }) {
    const isArtist = "name" in item;
    const title = isArtist ? item.name : item.title;

    const subtitle = isArtist
        ? item.type === "person"
            ? "Artist"
            : item.type === "group"
                ? "Group"
                : "Other"
        : formatArtists(item.artists);

    const information = isArtist
        ? item.country ?? ""
        : item.type === "track"
            ? formatTrackDuration(item.duration)
            : [
                item.album_type,
                item.release_date?.slice(0, 4),
            ].filter(Boolean).join(" · ");

    return (
        <article className="min-w-0">
            {/* Image */}

            <div className="relative aspect-square overflow-hidden rounded-lg bg-neutral-800">
                <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
                    {isArtist ? "No artist image" : "No cover available"}
                </div>

                {item.image_url && (
                    <img
                        key={item.image_url}
                        src={item.image_url}
                        alt={title}
                        loading="lazy"
                        className={`absolute inset-0 h-full w-full ${
                            isArtist ? "object-contain" : "object-cover"
                        }`}
                        onError={event => {
                            event.currentTarget.style.display = "none";
                        }}
                    />
                )}
            </div>

            {/* Information */}

            <div className="mt-3">
                <h3 className="truncate font-semibold text-white">
                    {title}
                </h3>

                <p className="mt-1 truncate text-sm text-neutral-400">
                    {subtitle}
                </p>

                <p className="mt-1 text-xs capitalize text-neutral-500">
                    {information}
                </p>

                {isArtist && item.disambiguation && (
                    <p className="mt-1 text-xs text-neutral-500">
                        {item.disambiguation}
                    </p>
                )}

                {!isArtist && item.type === "track" && item.version && (
                    <p className="mt-1 text-xs text-neutral-500">
                        {item.version}
                    </p>
                )}

                {/* Artist image attribution */}

                {isArtist && item.image_credit && (
                    <p className="mt-2 text-[10px] text-neutral-500">
                        Photo:{" "}
                        <a
                            href={item.image_credit.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-neutral-300 hover:underline"
                        >
                            {item.image_credit.credit}
                        </a>

                        {" · "}

                        <a
                            href={item.image_credit.license_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-neutral-300 hover:underline"
                        >
                            {item.image_credit.license}
                        </a>
                    </p>
                )}
            </div>
        </article>
    );
}

export default function Music() {
    const [category, setCategory] = useState<MusicCategory>("artists");
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);
    const [result, setResult] = useState<SearchResult | null>(null);
    const [retry, setRetry] = useState(0);

    const searchQuery = query.trim();
    const canSearch = searchQuery.length >= MIN_QUERY_LENGTH;

    const requestKey = JSON.stringify([
        category,
        searchQuery,
        page,
        retry,
    ]);

    const currentResult =
        result?.key === requestKey ? result : null;

    const results = currentResult?.data;
    const loading = canSearch && !currentResult;

    // Live search

    useEffect(() => {
        if (!canSearch) return;

        const controller = new AbortController();

        const timeout = setTimeout(async () => {
            try {
                const data = await searchMusic(
                    category,
                    searchQuery,
                    page,
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setResult({
                        key: requestKey,
                        data,
                        error: "",
                    });
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setResult({
                        key: requestKey,
                        data: null,
                        error: error instanceof Error
                            ? error.message
                            : "Failed to load music.",
                    });
                }
            }
        }, SEARCH_DEBOUNCE);

        return () => {
            clearTimeout(timeout);
            controller.abort();
        };
    }, [category, searchQuery, page, canSearch, requestKey]);

    // Event handlers

    function handleQueryChange(value: string) {
        setQuery(value);

        if (value.trim() !== searchQuery) {
            setPage(1);
            setResult(null);
        }
    }

    function handleCategoryChange(value: MusicCategory) {
        if (value === category) return;

        setCategory(value);
        setPage(1);
        setResult(null);
    }

    function changePage(nextPage: number) {
        if (
            !results ||
            nextPage < 1 ||
            nextPage > results.total_pages
        ) {
            return;
        }

        setPage(nextPage);
        setResult(null);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    }

    return (
        <main className="min-h-screen bg-neutral-950 text-white">

            {/* Header */}

            <header className="border-b border-neutral-800">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
                    <Link to="/" className="text-xl font-bold">
                        artmosphere<span className="text-orange-500">.</span>
                    </Link>

                    <Link
                        to="/"
                        className="text-sm text-neutral-400 hover:text-white"
                    >
                        Back to Home
                    </Link>
                </div>
            </header>

            <div className="mx-auto max-w-7xl px-6 py-10">

                {/* Page introduction */}

                <p className="text-sm font-semibold uppercase tracking-widest text-orange-500">
                    Discover
                </p>

                <h1 className="mt-2 text-4xl font-bold">
                    Music
                </h1>

                <p className="mt-3 text-neutral-400">
                    Explore artists, albums and tracks.
                </p>

                {/* Categories */}

                <div className="mt-8 flex flex-wrap gap-3">
                    {categories.map(option => (
                        <button
                            key={option.value}
                            type="button"
                            aria-pressed={category === option.value}
                            onClick={() => handleCategoryChange(option.value)}
                            className={`rounded-lg px-5 py-2 text-sm font-medium transition-colors ${
                                category === option.value
                                    ? "bg-orange-500 text-black"
                                    : "bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
                            }`}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>

                {/* Search */}

                <div className="mt-5 flex gap-3">
                    <input
                        type="search"
                        aria-label={`Search ${category}`}
                        value={query}
                        maxLength={200}
                        placeholder={`Search ${category}...`}
                        onChange={event => handleQueryChange(event.target.value)}
                        className="w-full rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 outline-none focus:border-orange-500"
                    />

                    <button
                        type="button"
                        onClick={() => handleQueryChange("")}
                        className="rounded-lg bg-neutral-800 px-5 py-3 hover:bg-neutral-700"
                    >
                        Clear
                    </button>
                </div>

                {/* Results */}

                <section className="mt-10">

                    {/* Initial state */}

                    {!canSearch && (
                        <div className="rounded-lg border border-neutral-800 py-16 text-center text-neutral-500">
                            Enter at least two characters to discover {category}.
                        </div>
                    )}

                    {/* Loading state */}

                    {loading && (
                        <p role="status" className="text-neutral-400">
                            Searching {category}...
                        </p>
                    )}

                    {/* Error state */}

                    {canSearch && currentResult?.error && (
                        <div
                            role="alert"
                            className="rounded-lg border border-neutral-800 bg-neutral-900 p-6"
                        >
                            <p className="text-red-400">
                                {currentResult.error}
                            </p>

                            <button
                                type="button"
                                onClick={() => setRetry(value => value + 1)}
                                className="mt-4 rounded-lg bg-orange-500 px-4 py-2 text-black hover:bg-orange-600"
                            >
                                Try again
                            </button>
                        </div>
                    )}

                    {/* Search results */}

                    {canSearch && results && (
                        <>
                            <div className="mb-6">
                                <h2 className="text-xl font-semibold">
                                    Results for "{searchQuery}"
                                </h2>

                                <p className="mt-2 text-sm text-neutral-400">
                                    {results.total_results} results found
                                </p>
                            </div>

                            {results.results.length === 0 ? (
                                <p className="text-neutral-400">
                                    No results found.
                                </p>
                            ) : (
                                <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                                    {results.results.map(item => (
                                        <MusicCard
                                            key={`${category}:${item.id}`}
                                            item={item}
                                        />
                                    ))}
                                </div>
                            )}

                            {/* Pagination */}

                            {results.total_pages > 1 && (
                                <div className="mt-10 flex items-center justify-center gap-5">
                                    <button
                                        type="button"
                                        disabled={page <= 1}
                                        onClick={() => changePage(page - 1)}
                                        className="rounded-lg bg-neutral-800 px-4 py-2 hover:bg-neutral-700 disabled:opacity-40"
                                    >
                                        Previous
                                    </button>

                                    <span className="text-sm text-neutral-400">
                                        Page {page} of {results.total_pages}
                                    </span>

                                    <button
                                        type="button"
                                        disabled={page >= results.total_pages}
                                        onClick={() => changePage(page + 1)}
                                        className="rounded-lg bg-neutral-800 px-4 py-2 hover:bg-neutral-700 disabled:opacity-40"
                                    >
                                        Next
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </section>
            </div>
        </main>
    );
}