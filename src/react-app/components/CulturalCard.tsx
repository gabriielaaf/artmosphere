import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { formatAuthors, getBookDetails } from "../services/books";
import type { MovieSummary, SeriesSummary, BookSummary } from "../../shared/types/cultural.types";

interface CulturalCardProps {
    item: MovieSummary | SeriesSummary | BookSummary;
    compact?: boolean;
}

export default function CulturalCard({
    item,
    compact = false,
}: CulturalCardProps) {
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

    const year =
        item.release_date?.slice(0, 4) ?? "Unknown year";

    const category =
        item.type === "movie"
            ? "movies"
            : item.type === "tv_show"
                ? "series"
                : "books";

    const subtitle = isBook
        ? [
            formatAuthors(item.authors),
            item.release_date?.slice(0, 4),
        ].filter(Boolean).join(" · ")
        : year;

    const metadata = isBook
        ? ""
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

                {/* Artwork */}

                <div className="relative aspect-[2/3] overflow-hidden rounded-md bg-surface-hover">

                    <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm text-muted">

                        {isBook
                            ? "No cover available"
                            : "No poster available"}

                    </div>

                    {item.image_url && (

                        <img
                            key={item.image_url}
                            src={item.image_url}
                            alt={item.title}
                            loading="lazy"
                            className={`absolute inset-0 h-full w-full transition-opacity duration-200 group-hover:opacity-85 ${isBook
                                ? "object-contain"
                                : "object-cover"
                                }`}
                            onError={event => {
                                event.currentTarget.style.display = "none";
                            }}
                        />

                    )}

                </div>

                {/* Cultural information */}

                <div className={compact ? "mt-2" : "mt-3"}>

                    <h3
                        title={item.title}
                        className={`truncate font-medium text-foreground transition-colors group-hover:text-primary ${compact
                            ? "text-sm"
                            : "text-base"
                            }`}
                    >
                        {item.title}
                    </h3>

                    {compact ? (

                        <p
                            className="mt-1 truncate text-xs text-muted"
                            title={[subtitle, metadata].filter(Boolean).join(" · ")}
                        >
                            {[subtitle, metadata].filter(Boolean).join(" · ")}
                        </p>

                    ) : (

                        <>

                            <p className={`mt-1 text-sm text-muted ${isBook ? "truncate" : ""
                                }`}>
                                {subtitle}
                            </p>

                            {metadata && (
                                <p className="mt-1 text-xs text-muted">
                                    {metadata}
                                </p>
                            )}

                        </>

                    )}

                </div>

            </article>

        </Link>
    );
}