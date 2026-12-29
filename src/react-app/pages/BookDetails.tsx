import { Fragment, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getBookDetails } from "../services/books";
import type { BookDetails as Book } from "../services/books";
import LibraryActions from "../components/LibraryActions";

interface BookResult {
    data: Book | null;
    error: string;
}

function BookOverview({ description }: { description: string }) {
    const [expanded, setExpanded] = useState(false);
    const hasMore = description.length > 350;

    return (
        <section className="mt-7 border-t border-border pt-6">
            <h2 className="mb-4 text-xl font-semibold tracking-tight">
                Overview
            </h2>

            <p
                id="book-overview"
                className={`max-w-3xl whitespace-pre-line break-words text-sm leading-relaxed text-foreground sm:text-base ${
                    expanded ? "" : "line-clamp-5"
                }`}
            >
                {description}
            </p>

            {hasMore && (
                <button
                    type="button"
                    aria-controls="book-overview"
                    aria-expanded={expanded}
                    onClick={() => setExpanded(value => !value)}
                    className="mt-3 cursor-pointer text-sm font-medium text-primary transition-colors hover:text-primary-hover"
                >
                    {expanded ? "Read less" : "Read more"}
                </button>
            )}
        </section>
    );
}

function BookDetailsContent({ bookId }: { bookId: string }) {
    const [result, setResult] = useState<BookResult | null>(null);

    const book = result?.data;

    useEffect(() => {
        const controller = new AbortController();

        window.scrollTo(0, 0);

        getBookDetails(bookId, controller.signal)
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
                            : "Failed to load book.",
                    });
                }
            });

        return () => controller.abort();
    }, [bookId]);

    return (
        <main className="bg-background px-4 py-6 text-foreground sm:px-6 sm:py-7">
            <div className="mx-auto w-full max-w-[1100px]">

                {/* Back navigation */}

                <Link
                    to="/discover/books"
                    className="mb-6 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-primary"
                >
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-5 w-5"
                        aria-hidden="true"
                    >
                        <path d="M19 12H5m7-7-7 7 7 7" />
                    </svg>

                    Back to books
                </Link>

                {/* Loading */}

                {!result && (
                    <p role="status" className="text-sm text-muted">
                        Loading book...
                    </p>
                )}

                {/* Error */}

                {result?.error && (
                    <p role="alert" className="text-sm text-red-400">
                        {result.error}
                    </p>
                )}

                {/* Book details */}

                {book && (
                    <>
                        <section className="flex flex-col items-start gap-6 sm:flex-row sm:gap-8">

                            {/* Book cover */}

                            <div className="relative aspect-[2/3] w-full max-w-48 shrink-0 overflow-hidden rounded-md bg-surface-hover sm:w-48 lg:w-56 lg:max-w-none">
                                <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm text-muted">
                                    No cover available
                                </div>

                                {book.image_url && (
                                    <img
                                        src={book.image_url}
                                        alt={book.title}
                                        className="absolute inset-0 h-full w-full object-contain"
                                        onError={event => {
                                            event.currentTarget.style.display = "none";
                                        }}
                                    />
                                )}
                            </div>

                            {/* Main information */}

                            <div className="min-w-0 flex-1">

                                {/* Title */}

                                <h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">
                                    {book.title}
                                </h1>

                                {/* Subtitle */}

                                {book.subtitle && (
                                    <p className="mt-2 text-base text-muted sm:text-lg">
                                        {book.subtitle}
                                    </p>
                                )}

                                {/* Authors */}

                                <div className="mt-3 text-base font-medium sm:text-lg">
                                    {book.authors.length === 0 ? (
                                        <span className="text-muted">
                                            Unknown author
                                        </span>
                                    ) : (
                                        book.authors.map((author, index) => (
                                            <Fragment key={author.id || index}>
                                                {index > 0 && (
                                                    <span className="text-muted">
                                                        ,{" "}
                                                    </span>
                                                )}

                                                {author.id ? (
                                                    <Link
                                                        to={`/books/authors/${author.id}`}
                                                        className="underline decoration-border underline-offset-4 transition-colors hover:text-primary"
                                                    >
                                                        {author.name || "Unknown author"}
                                                    </Link>
                                                ) : (
                                                    <span>
                                                        {author.name || "Unknown author"}
                                                    </span>
                                                )}
                                            </Fragment>
                                        ))
                                    )}
                                </div>

                                {/* Metadata */}

                                <p className="mt-3 text-sm text-muted sm:text-base">
                                    {[
                                        book.release_date?.slice(0, 4),
                                        book.number_of_pages_median !== null
                                            ? `${book.number_of_pages_median} pages`
                                            : null,
                                        book.edition_count !== null
                                            ? `${book.edition_count} ${
                                                book.edition_count === 1
                                                    ? "edition"
                                                    : "editions"
                                            }`
                                            : null,
                                    ]
                                        .filter(Boolean)
                                        .join(" · ")}
                                </p>

                                {/* Library actions */}

                                <LibraryActions
                                    key={`book-${bookId}`}
                                    type="book"
                                    id={bookId}
                                />

                            </div>
                        </section>

                        {/* Overview */}

                        {book.description && (
                            <BookOverview description={book.description} />
                        )}

                        {/* Genres */}

                        {book.genres.length > 0 && (
                            <section className="mt-7 border-t border-border pt-6">
                                <h2 className="mb-4 text-xl font-semibold tracking-tight">
                                    Genres
                                </h2>

                                <div className="flex flex-wrap gap-x-4 gap-y-2">
                                    {book.genres.slice(0, 12).map(genre => (
                                        <span
                                            key={genre}
                                            className="text-sm text-muted"
                                        >
                                            {genre}
                                        </span>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Languages */}

                        {book.languages.length > 0 && (
                            <section className="mt-7 border-t border-border pt-6 pb-12">
                                <h2 className="mb-4 text-xl font-semibold tracking-tight">
                                    Languages
                                </h2>

                                <p className="text-sm text-muted">
                                    {book.languages.join(" · ")}
                                </p>
                            </section>
                        )}
                    </>
                )}
            </div>
        </main>
    );
}

export default function BookDetails() {
    const { id } = useParams();

    if (!id || !/^[1-9]\d*$/.test(id)) {
        return (
            <main className="bg-background px-4 py-6 text-foreground sm:px-6">
                <p className="text-sm text-muted">
                    Invalid book ID.
                </p>

                <Link
                    to="/discover/books"
                    className="mt-4 inline-block text-sm text-primary hover:text-primary-hover"
                >
                    ← Back to books
                </Link>
            </main>
        );
    }

    return (
        <BookDetailsContent
            key={id}
            bookId={id}
        />
    );
}