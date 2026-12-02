import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { searchMusic, formatArtists, formatTrackDuration } from "../services/music";
import type { MusicCategory, MusicSearchItem, MusicListResponse } from "../services/music";

const SEARCH_DEBOUNCE = 500;
const MIN_QUERY_LENGTH = 1;

const categories: { value: MusicCategory; label: string }[] = [
    { value: "artists", label: "Artists" },
    { value: "albums", label: "Albums" },
    { value: "tracks", label: "Tracks" },
];

const artistGenres = [
    { value: "pop", label: "Pop" },
    { value: "rock", label: "Rock" },
    { value: "hip-hop", label: "Hip-Hop" },
    { value: "indie", label: "Indie" },
    { value: "jazz", label: "Jazz" },
    { value: "electronic", label: "Electronic" },
    { value: "classical", label: "Classical" },
    { value: "metal", label: "Metal" },
    { value: "r&b", label: "R&B" },
    { value: "portuguese pop", label: "Portuguese Pop" },
    { value: "fado", label: "Fado" },
];

const releasePeriods = [
    { value: "2020-2029", label: "2020s" },
    { value: "2010-2019", label: "2010s" },
    { value: "2000-2009", label: "2000s" },
    { value: "1990-1999", label: "1990s" },
    { value: "1980-1989", label: "1980s" },
    { value: "1970-1979", label: "1970s" },
    { value: "1960-1969", label: "1960s" },
    { value: "1950-1959", label: "1950s" },
];

const artistSections = [
    { title: "Pop Artists", genre: "pop" },
    { title: "Rock Artists", genre: "rock" },
    { title: "Hip-Hop Artists", genre: "hip-hop" },
];

const inputStyle =
    "rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-white outline-none focus:border-orange-500";

const gridStyle =
    "grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5";

interface SearchResult {
    key: string;
    data: MusicListResponse | null;
    error: string;
}

interface ArtistSectionProps {
    title: string;
    genre: string;
    active: boolean;
    onViewAll: (genre: string) => void;
}

// Search query builder

function buildArtistQuery(
    query: string,
    genre: string,
    releasePeriod: string
): string {
    return [
        query.trim(),
        genre ? `genre:"${genre}"` : "",
        releasePeriod ? `year:${releasePeriod}` : "",
    ].filter(Boolean).join(" ");
}

// Music card

function MusicCard({ item }: { item: MusicSearchItem }) {
    const title = item.type === "artist"
        ? item.name
        : item.title;

    const subtitle = item.type === "artist"
        ? "Artist"
        : formatArtists(item.artists);

    const information = item.type === "album"
        ? [
            item.album_type,
            item.release_date?.slice(0, 4),
        ].filter(Boolean).join(" · ")
        : item.type === "track"
            ? formatTrackDuration(item.duration)
            : "";

    const content = (
        <>
            <div className="relative aspect-square overflow-hidden rounded-lg bg-neutral-800">
                <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
                    No image available
                </div>

                {item.image_url && (
                    <img
                        key={item.image_url}
                        src={item.image_url}
                        alt={title}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-contain"
                        onError={event => {
                            event.currentTarget.style.display = "none";
                        }}
                    />
                )}
            </div>

            <div className="mt-3">
                <h3 className="break-words font-semibold text-white group-hover:text-orange-500">
                    {title}
                </h3>

                <p className="mt-1 text-sm text-neutral-400">
                    {subtitle}
                </p>

                {information && (
                    <p className="mt-1 text-xs capitalize text-neutral-500">
                        {information}
                    </p>
                )}

                {item.type === "track" && item.explicit && (
                    <span className="mt-2 inline-block rounded bg-neutral-700 px-1.5 py-0.5 text-xs text-neutral-300">
                        Explicit
                    </span>
                )}
            </div>
        </>
    );

    return (
        <article className="min-w-0">
            {item.type === "track" ? (
                <a
                    href={item.spotify_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block"
                >
                    {content}
                </a>
            ) : (
                <Link
                    to={`/music/${item.type}s/${item.id}`}
                    className="group block"
                >
                    {content}
                </Link>
            )}

            <a
                href={item.spotify_url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block text-xs text-neutral-400 hover:text-white"
            >
                Open Spotify ↗
            </a>
        </article>
    );
}

// Artist discovery section

function ArtistSection({
    title,
    genre,
    active,
    onViewAll,
}: ArtistSectionProps) {
    const [result, setResult] = useState<{
        data: MusicListResponse | null;
        error: string;
    } | null>(null);

    useEffect(() => {
        if (!active || result) return;

        const controller = new AbortController();

        searchMusic(
            "artists",
            buildArtistQuery("", genre, ""),
            1,
            controller.signal
        )
            .then(data => {
                if (!controller.signal.aborted) {
                    setResult({
                        data,
                        error: "",
                    });
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setResult({
                        data: null,
                        error: error instanceof Error
                            ? error.message
                            : "Failed to load artists.",
                    });
                }
            });

        return () => controller.abort();
    }, [active, genre, result]);

    if (!active) return null;

    const artists = result?.data?.results.slice(0, 5) ?? [];

    return (
        <section>
            <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-bold">
                    {title}
                </h2>

                {artists.length > 0 && (
                    <button
                        type="button"
                        onClick={() => onViewAll(genre)}
                        className="text-sm font-medium text-orange-500 hover:text-orange-400"
                    >
                        View all
                    </button>
                )}
            </div>

            {!result && (
                <div role="status" aria-label={`Loading ${title}`} className={gridStyle}>
                    {Array.from({ length: 5 }, (_, index) => (
                        <div
                            key={index}
                            className="animate-pulse"
                        >
                            <div className="aspect-square rounded-lg bg-neutral-800" />
                            <div className="mt-3 h-4 w-3/4 rounded bg-neutral-800" />
                            <div className="mt-2 h-3 w-1/2 rounded bg-neutral-800" />
                        </div>
                    ))}
                </div>
            )}

            {result?.error && (
                <div role="alert">
                    <p className="text-sm text-neutral-400">
                        {result.error}
                    </p>

                    <button
                        type="button"
                        onClick={() => setResult(null)}
                        className="mt-3 text-sm text-orange-500 hover:underline"
                    >
                        Try again
                    </button>
                </div>
            )}

            {result?.data && artists.length === 0 && (
                <p className="text-neutral-400">
                    No artists available.
                </p>
            )}

            {artists.length > 0 && (
                <div className={gridStyle}>
                    {artists.map(artist => (
                        <MusicCard
                            key={artist.id}
                            item={artist}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}

// Music discovery page

export default function Music() {
    const [category, setCategory] = useState<MusicCategory>("artists");
    const [query, setQuery] = useState("");
    const [genre, setGenre] = useState("");
    const [releasePeriod, setReleasePeriod] = useState("");
    const [page, setPage] = useState(1);
    const [result, setResult] = useState<SearchResult | null>(null);
    const [retry, setRetry] = useState(0);

    const queryText = query.trim();

    const searchQuery = category === "artists"
        ? buildArtistQuery(queryText, genre, releasePeriod)
        : queryText;

    const canSearch = searchQuery.length >= MIN_QUERY_LENGTH;

    const showArtistDiscovery =
        category === "artists" && !canSearch;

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

        if (value.trim() !== queryText) {
            setPage(1);
            setResult(null);
        }
    }

    function handleCategoryChange(value: MusicCategory) {
        if (value === category) return;

        setCategory(value);
        setGenre("");
        setReleasePeriod("");
        setPage(1);
        setResult(null);
    }

    function handleGenreChange(value: string) {
        if (value === genre) return;

        setGenre(value);
        setPage(1);
        setResult(null);
    }

    function handleReleasePeriodChange(value: string) {
        if (value === releasePeriod) return;

        setReleasePeriod(value);
        setPage(1);
        setResult(null);
    }

    function handleClear() {
        setQuery("");
        setGenre("");
        setReleasePeriod("");
        setPage(1);
        setResult(null);
    }

    function handleViewAll(value: string) {
        setQuery("");
        setGenre(value);
        setReleasePeriod("");
        setPage(1);
        setResult(null);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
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

                {/* Introduction */}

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

                {/* Search and filters */}

                <div className="mt-5 space-y-3">
                    <input
                        type="search"
                        aria-label={`Search ${category}`}
                        value={query}
                        maxLength={150}
                        placeholder={`Search ${category}...`}
                        onChange={event => handleQueryChange(event.target.value)}
                        className={`${inputStyle} w-full`}
                    />

                    <div className="flex flex-wrap gap-3">

                        {category === "artists" && (
                            <>
                                {/* Genre filter */}

                                <select
                                    aria-label="Music genre"
                                    value={genre}
                                    onChange={event => handleGenreChange(event.target.value)}
                                    className={inputStyle}
                                >
                                    <option value="">
                                        All genres
                                    </option>

                                    {artistGenres.map(option => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>

                                {/* Release period filter */}

                                <select
                                    aria-label="Release period"
                                    value={releasePeriod}
                                    onChange={event => handleReleasePeriodChange(event.target.value)}
                                    className={inputStyle}
                                >
                                    <option value="">
                                        All release periods
                                    </option>

                                    {releasePeriods.map(option => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </>
                        )}

                        <button
                            type="button"
                            onClick={handleClear}
                            className="rounded-lg bg-neutral-800 px-5 py-3 hover:bg-neutral-700"
                        >
                            Clear
                        </button>
                    </div>
                </div>

                {/* Spotify attribution */}

                <div className="mt-4 flex items-center gap-4">
                    <span className="text-xs text-neutral-400">
                        Music content provided by
                    </span>

                    <img
                        src="/spotify-logo-white.svg"
                        alt="Spotify"
                        className="h-auto w-20"
                    />
                </div>

                {/* Artist discovery */}

                <div
                    hidden={!showArtistDiscovery}
                    className="mt-10 space-y-12"
                >
                    {artistSections.map(section => (
                        <ArtistSection
                            key={section.genre}
                            title={section.title}
                            genre={section.genre}
                            active={showArtistDiscovery}
                            onViewAll={handleViewAll}
                        />
                    ))}
                </div>

                {/* Search results */}

                {!showArtistDiscovery && (
                    <section className="mt-10">

                        {/* Initial state */}

                        {!canSearch && (
                            <div className="rounded-lg border border-neutral-800 py-16 text-center text-neutral-500">
                                Start typing to discover {category}.
                            </div>
                        )}

                        {/* Loading state */}

                        {loading && (
                            <div
                                role="status"
                                aria-label={`Searching ${category}`}
                                className={gridStyle}
                            >
                                {Array.from({ length: 10 }, (_, index) => (
                                    <div
                                        key={index}
                                        className="animate-pulse"
                                    >
                                        <div className="aspect-square rounded-lg bg-neutral-800" />
                                        <div className="mt-3 h-4 w-3/4 rounded bg-neutral-800" />
                                        <div className="mt-2 h-3 w-1/2 rounded bg-neutral-800" />
                                    </div>
                                ))}
                            </div>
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

                        {/* Results */}

                        {canSearch && results && (
                            <>
                                <div className="mb-6">
                                    <h2 className="text-xl font-semibold">
                                        {queryText
                                            ? `Results for "${queryText}"`
                                            : "Search results"}
                                    </h2>

                                    {/* Active filters */}

                                    {category === "artists" && (genre || releasePeriod) && (
                                        <div className="mt-3 flex flex-wrap gap-2">
                                            {genre && (
                                                <span className="rounded-full bg-neutral-800 px-3 py-1 text-sm text-neutral-300">
                                                    {artistGenres.find(option =>
                                                        option.value === genre
                                                    )?.label ?? genre}
                                                </span>
                                            )}

                                            {releasePeriod && (
                                                <span className="rounded-full bg-neutral-800 px-3 py-1 text-sm text-neutral-300">
                                                    {releasePeriods.find(option =>
                                                        option.value === releasePeriod
                                                    )?.label ?? releasePeriod}
                                                </span>
                                            )}
                                        </div>
                                    )}

                                    <p className="mt-2 text-sm text-neutral-400">
                                        {results.total_results} results found
                                    </p>
                                </div>

                                {results.results.length === 0 ? (
                                    <p className="text-neutral-400">
                                        No results found.
                                    </p>
                                ) : (
                                    <div className={gridStyle}>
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
                )}
            </div>
        </main>
    );
}