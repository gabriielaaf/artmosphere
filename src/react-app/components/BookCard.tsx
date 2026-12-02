import { Link } from "react-router-dom";
import { formatAuthors } from "../services/books";
import type { BookSummary } from "../services/books";

interface BookCardProps {
    book: BookSummary;
}

export default function BookCard({ book }: BookCardProps) {
    const year = book.release_date?.slice(0, 4);

    return (
        <Link
            to={`/books/${book.id}`}
            className="group block min-w-0"
        >
            <article>
                <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-neutral-800">
                    <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
                        No cover available
                    </div>

                    {book.image_url && (
                        <img
                            key={book.image_url}
                            src={book.image_url}
                            alt={book.title}
                            loading="lazy"
                            className="absolute inset-0 h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                            onError={(event) => {
                                event.currentTarget.style.display = "none";
                            }}
                        />
                    )}
                </div>

                <div className="mt-3">
                    <h3 className="truncate font-semibold text-white group-hover:text-orange-500">
                        {book.title}
                    </h3>

                    <p className="mt-1 truncate text-sm text-neutral-400">
                        {formatAuthors(book.authors)}
                    </p>

                    <p className="mt-1 text-xs text-neutral-500">
                        {year ?? "Unknown year"}
                    </p>
                </div>
            </article>
        </Link>
    );
}