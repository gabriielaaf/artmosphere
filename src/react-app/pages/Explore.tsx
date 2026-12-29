import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CulturalCard from "../components/CulturalCard";
import MusicCard from "../components/MusicCard";
import { getTrendingMovies } from "../services/movies";
import { getPopularSeries } from "../services/series";
import { discoverBooks } from "../services/books";
import { searchMusic } from "../services/music";
import type { MovieSummary, SeriesSummary, BookSummary } from "../../shared/types/cultural.types";
import type { MusicSearchItem } from "../services/music";

type CulturalItem = MovieSummary | SeriesSummary | BookSummary;

interface DiscoverySectionProps {
    title: string;
    path: string;
    load: (signal: AbortSignal) => Promise<{
        results: CulturalItem[];
    }>;
}

interface CulturalSectionResult {
    items: CulturalItem[];
    error: string;
}

interface MusicSectionResult {
    items: MusicSearchItem[];
    error: string;
}

function loadBooks(signal: AbortSignal) {
    return discoverBooks("fiction", 1, signal);
}

function loadMusic(signal: AbortSignal) {
    return searchMusic(
        "artists",
        'genre:"pop"',
        1,
        signal
    );
}

// ==========================================
// SECTION HEADER
// ==========================================

function SectionHeader({
    title,
    path,
}: {
    title: string;
    path: string;
}) {
    return (
        <div className="mb-4 flex items-center justify-between gap-4">

            <h2 className="text-lg font-semibold tracking-tight">
                {title}
            </h2>

            <Link
                to={path}
                className="shrink-0 text-sm text-muted transition-colors hover:text-primary"
            >
                View all →
            </Link>

        </div>
    );
}

// ==========================================
// LOADING SKELETON
// ==========================================

function SectionSkeleton({
    count = 6,
    square = false,
}: {
    count?: number;
    square?: boolean;
}) {
    return (
        <div
            role="status"
            aria-label="Loading content"
            className={`grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 ${
                square ? "lg:grid-cols-5" : "lg:grid-cols-6"
            }`}
        >

            {Array.from({ length: count }, (_, index) => (
                <div
                    key={index}
                    className="animate-pulse"
                >
                    <div
                        className={`rounded-md bg-surface-hover ${
                            square ? "aspect-square" : "aspect-[2/3]"
                        }`}
                    />

                    <div className="mt-3 h-3 w-3/4 rounded bg-surface-hover" />

                    <div className="mt-2 h-3 w-1/2 rounded bg-surface-hover" />
                </div>
            ))}

        </div>
    );
}

// ==========================================
// CULTURAL DISCOVERY SECTION
// ==========================================

function DiscoverySection({
    title,
    path,
    load,
}: DiscoverySectionProps) {
    const [result, setResult] = useState<CulturalSectionResult | null>(null);
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        load(controller.signal)
            .then(response => {
                if (!controller.signal.aborted) {
                    setResult({
                        items: response.results.slice(0, 6),
                        error: "",
                    });
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setResult({
                        items: [],
                        error: error instanceof Error
                            ? error.message
                            : "Unable to load content.",
                    });
                }
            });

        return () => controller.abort();
    }, [load, retry]);

    function handleRetry() {
        setResult(null);
        setRetry(value => value + 1);
    }

    return (
        <section className="border-t border-border py-5">

            <SectionHeader
                title={title}
                path={path}
            />

            {/* Loading */}

            {!result && (
                <SectionSkeleton />
            )}

            {/* Error */}

            {result?.error && (
                <div className="py-4">

                    <p role="alert" className="text-sm text-muted">
                        Unable to load content.
                    </p>

                    <button
                        type="button"
                        onClick={handleRetry}
                        className="mt-3 cursor-pointer text-sm text-primary hover:text-primary-hover"
                    >
                        Try again
                    </button>

                </div>
            )}

            {/* Empty */}

            {result && !result.error && result.items.length === 0 && (
                <p className="py-4 text-sm text-muted">
                    No content available.
                </p>
            )}

            {/* Results */}

            {result && result.items.length > 0 && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">

                    {result.items.map(item => (
                        <CulturalCard
                            key={`${item.type}:${item.id}`}
                            item={item}
                            compact
                        />
                    ))}

                </div>
            )}

        </section>
    );
}

// ==========================================
// MUSIC DISCOVERY SECTION
// ==========================================

function MusicDiscoverySection() {
    const [result, setResult] = useState<MusicSectionResult | null>(null);
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        loadMusic(controller.signal)
            .then(response => {
                if (!controller.signal.aborted) {
                    setResult({
                        items: response.results.slice(0, 5),
                        error: "",
                    });
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setResult({
                        items: [],
                        error: error instanceof Error
                            ? error.message
                            : "Unable to load music.",
                    });
                }
            });

        return () => controller.abort();
    }, [retry]);

    function handleRetry() {
        setResult(null);
        setRetry(value => value + 1);
    }

    return (
        <section className="border-t border-border py-5">

            <SectionHeader
                title="Discover Music"
                path="/discover/music"
            />

            {!result && (
                <SectionSkeleton
                    count={5}
                    square
                />
            )}

            {result?.error && (
                <div className="py-4">

                    <p role="alert" className="text-sm text-muted">
                        Unable to load music.
                    </p>

                    <button
                        type="button"
                        onClick={handleRetry}
                        className="mt-3 cursor-pointer text-sm text-primary hover:text-primary-hover"
                    >
                        Try again
                    </button>

                </div>
            )}

            {result && !result.error && result.items.length === 0 && (
                <p className="py-4 text-sm text-muted">
                    No music available.
                </p>
            )}

            {result && result.items.length > 0 && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5">

                    {result.items.map(item => (
                        <MusicCard
                            key={`${item.type}:${item.id}`}
                            item={item}
                        />
                    ))}

                </div>
            )}

        </section>
    );
}

// ==========================================
// PEOPLE DISCOVERY
// ==========================================

function PeopleDiscoverySection() {
    return (
        <section className="border-t border-border py-5">

            <SectionHeader
                title="Discover People"
                path="/discover/people"
            />

            <p className="mb-4 max-w-xl text-sm leading-relaxed text-muted">
                Find people who share your interests, explore their profiles,
                and discover what they love.
            </p>

            <Link
                to="/discover/people"
                className="inline-flex items-center gap-2 text-sm font-medium text-primary transition-colors hover:text-primary-hover"
            >
                Find people

                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                    aria-hidden="true"
                >
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
            </Link>

        </section>
    );
}

// ==========================================
// EXPLORE PAGE
// ==========================================

export default function Explore() {
    return (
        <main className="bg-background px-4 py-6 text-foreground sm:px-6 sm:py-7">

            <div className="mx-auto w-full max-w-[1100px]">

                {/* Page header */}

                <header className="mb-7">

                    <h1 className="text-2xl font-semibold tracking-tight">
                        Explore
                    </h1>

                    <p className="mt-2 text-sm text-muted">
                        Discover movies, series, music, books, and people.
                    </p>

                </header>

                {/* Movies */}

                <DiscoverySection
                    title="Trending Movies"
                    path="/discover/movies"
                    load={getTrendingMovies}
                />

                {/* Series */}

                <DiscoverySection
                    title="Popular Series"
                    path="/discover/series"
                    load={getPopularSeries}
                />

                {/* Music */}

                <MusicDiscoverySection />

                {/* Books */}

                <DiscoverySection
                    title="Discover Books"
                    path="/discover/books"
                    load={loadBooks}
                />

                {/* People */}

                <PeopleDiscoverySection />

            </div>

        </main>
    );
}