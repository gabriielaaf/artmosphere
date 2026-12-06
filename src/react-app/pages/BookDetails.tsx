import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getBookDetails } from "../services/books";
import type { BookDetails as Book } from "../services/books";

import LibraryActions from "../components/LibraryActions";

interface BookResult {
    data: Book | null;
    error: string;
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
        <main className="min-h-screen bg-neutral-950 text-white">

            {/* Header */}

            <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
                <Link to="/" className="text-xl font-bold">
                    artmosphere<span className="text-orange-500">.</span>
                </Link>

                <Link
                    to="/discover/books"
                    className="text-sm text-orange-500 hover:text-orange-400"
                >
                    ← Back to Books
                </Link>
            </nav>

            <div className="mx-auto max-w-7xl px-6 py-10">

                {!result && (
                    <p role="status" className="text-neutral-400">
                        Loading book...
                    </p>
                )}

                {result?.error && (
                    <p role="alert" className="text-red-400">
                        {result.error}
                    </p>
                )}

                {book && (
                    <>
                        {/* Book information */}

                        <section className="flex flex-col gap-10 md:flex-row md:items-start">

                            {/* Cover */}

                            <div className="relative mx-auto aspect-[2/3] w-48 shrink-0 overflow-hidden rounded-xl bg-neutral-800 shadow-2xl md:mx-0 md:w-64">
                                <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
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
                                <p className="mb-3 text-sm font-medium uppercase tracking-widest text-orange-500">
                                    Book
                                </p>

                                <h1 className="break-words text-4xl font-bold md:text-6xl">
                                    {book.title}
                                </h1>

                                {book.subtitle && (
                                    <p className="mt-3 text-xl text-neutral-400">
                                        {book.subtitle}
                                    </p>
                                )}

                                {/* Authors */}

                                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-lg">
                                    {book.authors.length === 0 ? (
                                        <span className="text-neutral-400">
                                            Unknown author
                                        </span>
                                    ) : (
                                        book.authors.map((author, index) =>
                                            author.id ? (
                                                <Link
                                                    key={author.id}
                                                    to={`/books/authors/${author.id}`}
                                                    className="text-orange-500 hover:text-orange-400 hover:underline"
                                                >
                                                    {author.name || "Unknown author"}
                                                </Link>
                                            ) : (
                                                <span
                                                    key={index}
                                                    className="text-neutral-300"
                                                >
                                                    {author.name || "Unknown author"}
                                                </span>
                                            )
                                        )
                                    )}
                                </div>

                                {/* Metadata */}

                                <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-neutral-400">

                                    {book.release_date && (
                                        <span>
                                            {book.release_date.slice(0, 4)}
                                        </span>
                                    )}

                                    {book.number_of_pages_median !== null && (
                                        <span>
                                            {book.number_of_pages_median} pages
                                        </span>
                                    )}

                                    {book.edition_count !== null && (
                                        <span>
                                            {book.edition_count} editions
                                        </span>
                                    )}
                                </div>

                                {/* Subjects */}

                                {book.genres.length > 0 && (
                                    <div className="mt-6 flex flex-wrap gap-2">
                                        {book.genres.slice(0, 12).map(genre => (
                                            <span
                                                key={genre}
                                                className="rounded-full border border-neutral-600 bg-neutral-900 px-4 py-1 text-sm"
                                            >
                                                {genre}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                <LibraryActions
                                    key={`book-${bookId}`}
                                    type="book"
                                    id={bookId}
                                />

                                {/* Description */}

                                <h2 className="mb-3 mt-8 text-xl font-semibold">
                                    Overview
                                </h2>

                                <p className="max-w-3xl whitespace-pre-line leading-relaxed text-neutral-300">
                                    {book.description || "No description available."}
                                </p>
                            </div>
                        </section>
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
            <main className="min-h-screen bg-neutral-950 p-8 text-white">
                <p>Invalid book ID.</p>

                <Link
                    to="/discover/books"
                    className="mt-4 inline-block text-orange-500"
                >
                    ← Back to Books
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