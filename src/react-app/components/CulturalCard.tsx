import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { formatAuthors, getBookDetails } from "../services/books";
import type { MovieSummary, SeriesSummary, BookSummary } from "../../shared/types/cultural.types";

interface CulturalCardProps {
    item: MovieSummary | SeriesSummary | BookSummary;
}

export default function CulturalCard({ item }: CulturalCardProps) {
    const isBook = item.type === "book";
    const prefetchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (prefetchTimer.current !== null) {
                clearTimeout(prefetchTimer.current);
            }
        };
    }, [item.id]);

    function cancelPrefetch() {
        if (prefetchTimer.current !== null) {
            clearTimeout(prefetchTimer.current);
            prefetchTimer.current = null;
        }
    }

    function schedulePrefetch() {
        if (!isBook) return;

        cancelPrefetch();

        prefetchTimer.current = setTimeout(() => {
            prefetchTimer.current = null;

            void getBookDetails(item.id).catch(() => {
                // Prefetch failures must not interrupt navigation.
            });
        }, 200);
    }
    const year = item.release_date?.slice(0, 4) ?? "Unknown year";

    const category = item.type === "movie"
        ? "movies"
        : item.type === "tv_show"
            ? "series"
            : "books";

    const subtitle = isBook
        ? formatAuthors(item.authors)
        : year;

    const metadata = isBook
        ? year
        : item.genres.slice(0, 2).join(" · ");

    return (
        <Link
            to={`/${category}/${item.id}`}
            className="group block min-w-0"
            onPointerEnter={event => {
                if (event.pointerType === "mouse") {
                    schedulePrefetch();
                }
            }}
            onPointerLeave={cancelPrefetch}
            onFocus={schedulePrefetch}
            onBlur={cancelPrefetch}
        >
            <article>
                <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-neutral-800">
                    <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
                        {isBook ? "No cover available" : "No poster available"}
                    </div>

                    {item.image_url && (
                        <img
                            key={item.image_url}
                            src={item.image_url}
                            alt={item.title}
                            loading="lazy"
                            className={`absolute inset-0 h-full w-full transition-transform duration-300 group-hover:scale-105 ${isBook ? "object-contain" : "object-cover"
                                }`}
                            onError={(event) => {
                                event.currentTarget.style.display = "none";
                            }}
                        />
                    )}
                </div>

                <div className="mt-3">
                    <h3 className="truncate font-semibold text-white group-hover:text-orange-500">
                        {item.title}
                    </h3>

                    <p className={`mt-1 text-sm text-neutral-400 ${isBook ? "truncate" : ""}`}>
                        {subtitle}
                    </p>

                    <p className="mt-1 text-xs text-neutral-500">
                        {metadata}
                    </p>
                </div>
            </article>
        </Link>
    );
}