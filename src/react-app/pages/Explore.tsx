import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CulturalCard from "../components/CulturalCard";
import { getTrendingMovies } from "../services/movies";
import { getPopularSeries } from "../services/series";
import { discoverBooks } from "../services/books";
import type { MovieSummary, SeriesSummary, BookSummary } from "../../shared/types/cultural.types";

type CulturalItem = MovieSummary | SeriesSummary | BookSummary;

interface DiscoverySectionProps {
    title: string;
    path: string;
    load: (signal: AbortSignal) => Promise<{
        results: CulturalItem[];
    }>;
}

function loadBooks(signal: AbortSignal) {
    return discoverBooks("fiction", 1, signal);
}

// Discovery section

function DiscoverySection({
    title,
    path,
    load,
}: DiscoverySectionProps) {
    const [items, setItems] = useState<CulturalItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        load(controller.signal)
            .then(response => {
                if (!controller.signal.aborted) {
                    setItems(response.results.slice(0, 6));
                    setError(false);
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setError(true);
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [load, retry]);

    function handleRetry() {
        setLoading(true);
        setError(false);
        setRetry(previous => previous + 1);
    }

    return (
        <section className="border-b border-border py-8">

            {/* Section header */}

            <div className="mb-5 flex items-center justify-between gap-4">

                <h2 className="text-xl font-semibold tracking-tight">
                    {title}
                </h2>

                <Link
                    to={path}
                    className="shrink-0 text-sm text-muted transition-colors hover:text-primary"
                >
                    See all
                </Link>

            </div>

            {/* Loading */}

            {loading ? (
                <div
                    role="status"
                    aria-label={`Loading ${title}`}
                    className="grid grid-flow-col auto-cols-[140px] gap-5 overflow-hidden sm:auto-cols-[160px] xl:auto-cols-[calc((100%-100px)/6)]"
                >
                    {Array.from({ length: 6 }, (_, index) => (
                        <div
                            key={index}
                            className="animate-pulse"
                        >
                            <div className="aspect-[2/3] rounded-md bg-surface" />

                            <div className="mt-3 h-3 w-3/4 rounded bg-surface" />

                            <div className="mt-2 h-3 w-1/2 rounded bg-surface" />
                        </div>
                    ))}
                </div>

            ) : error ? (
                <div className="flex items-center gap-4 py-8 text-sm">

                    <p role="alert" className="text-muted">
                        Unable to load content.
                    </p>

                    <button
                        type="button"
                        onClick={handleRetry}
                        className="cursor-pointer text-primary hover:underline"
                    >
                        Try again
                    </button>

                </div>

            ) : items.length === 0 ? (
                <p className="py-8 text-sm text-muted">
                    No items available.
                </p>

            ) : (
                <div className="grid grid-flow-col auto-cols-[140px] gap-5 overflow-x-auto pb-3 sm:auto-cols-[160px] xl:auto-cols-[calc((100%-100px)/6)]">

                    {items.map(item => (
                        <CulturalCard
                            key={`${item.type}:${item.id}`}
                            item={item}
                        />
                    ))}

                </div>
            )}

        </section>
    );
}

// Explore page

export default function Explore() {
    return (
        <main className="min-h-screen bg-background text-foreground">

            <div className="mx-auto max-w-[1600px] px-5 pb-12 lg:px-8">

                <DiscoverySection
                    title="Trending movies"
                    path="/discover/movies"
                    load={getTrendingMovies}
                />

                <DiscoverySection
                    title="Popular series"
                    path="/discover/series"
                    load={getPopularSeries}
                />

                <DiscoverySection
                    title="Discover books"
                    path="/discover/books"
                    load={loadBooks}
                />

                {/* Music */}

                <section className="py-8">

                    <div className="mb-5 flex items-center justify-between">

                        <h2 className="text-xl font-semibold tracking-tight">
                            Music
                        </h2>

                        <Link
                            to="/discover/music"
                            className="text-sm text-muted transition-colors hover:text-primary"
                        >
                            See all
                        </Link>

                    </div>

                    <div className="divide-y divide-border">

                        {[
                            {
                                label: "Artists",
                                path: "/discover/music/artists",
                            },
                            {
                                label: "Albums",
                                path: "/discover/music/albums",
                            },
                            {
                                label: "Tracks",
                                path: "/discover/music/tracks",
                            },
                        ].map(category => (
                            <Link
                                key={category.path}
                                to={category.path}
                                className="group flex items-center justify-between py-4 text-sm transition-colors hover:text-primary"
                            >
                                {category.label}

                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-4 w-4 text-muted group-hover:text-primary"
                                    aria-hidden="true"
                                >
                                    <path d="m9 18 6-6-6-6" />
                                </svg>

                            </Link>
                        ))}

                    </div>

                </section>

            </div>

        </main>
    );
}