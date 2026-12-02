import { useEffect, useState } from "react";
import { searchMusic } from "../services/music";
import { buildMusicQuery, getSectionFilters } from "../hooks/useMusicSearch";
import type { MusicCategory, MusicListResponse } from "../services/music";
import type { MusicSectionConfig } from "../hooks/useMusicSearch";
import MusicCard from "./MusicCard";

const gridStyle =
    "grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5";

interface MusicSectionProps {
    category: MusicCategory;
    section: MusicSectionConfig;
    active: boolean;
    onViewAll: (section: MusicSectionConfig) => void;
}

interface SectionResult {
    data: MusicListResponse | null;
    error: string;
}

export function MusicSkeleton({ count = 5 }: { count?: number }) {
    return (
        <div
            role="status"
            aria-label="Loading music"
            className={gridStyle}
        >
            {Array.from({ length: count }, (_, index) => (
                <div key={index} className="animate-pulse">
                    <div className="aspect-square rounded-lg bg-neutral-800" />
                    <div className="mt-3 h-4 w-3/4 rounded bg-neutral-800" />
                    <div className="mt-2 h-3 w-1/2 rounded bg-neutral-800" />
                </div>
            ))}
        </div>
    );
}

export default function MusicSection({
    category,
    section,
    active,
    onViewAll,
}: MusicSectionProps) {
    const [result, setResult] = useState<SectionResult | null>(null);

    const query = buildMusicQuery(
        "",
        getSectionFilters(section)
    );

    useEffect(() => {
        if (!active || result) return;

        const controller = new AbortController();

        searchMusic(category, query, 1, controller.signal)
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
                            : "Failed to load music.",
                    });
                }
            });

        return () => controller.abort();
    }, [active, category, query, result]);

    if (!active) return null;

    const items = result?.data?.results.slice(0, 5) ?? [];

    if (result?.data && items.length === 0) {
        return null;
    }

    return (
        <section>
            <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-bold">
                    {section.title}
                </h2>

                {items.length > 0 && (
                    <button
                        type="button"
                        onClick={() => onViewAll(section)}
                        className="text-sm font-medium text-orange-500 hover:text-orange-400"
                    >
                        View all
                    </button>
                )}
            </div>

            {!result && <MusicSkeleton />}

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

            {items.length > 0 && (
                <div className={gridStyle}>
                    {items.map(item => (
                        <MusicCard
                            key={item.id}
                            item={item}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}