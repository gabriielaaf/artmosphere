import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getAuthorDetails, getAuthorWorks } from "../services/books";
import type { AuthorDetails as Author, AuthorWorksResponse } from "../services/books";
import CulturalCard from "../components/CulturalCard";
import Pagination from "../components/Pagination";
import LibraryActions from "../components/LibraryActions";

interface AuthorResult {
    data: Author | null;
    error: string;
}

interface WorksResult {
    page: number;
    data: AuthorWorksResponse | null;
    error: string;
}

function AuthorBiography({ description }: { description: string }) {
    const [expanded, setExpanded] = useState(false);
    const hasMore = description.length > 200;

    return (
        <section className="mt-6">
            <h2 className="mb-2 text-lg font-semibold">
                About
            </h2>

            <p
                id="author-biography"
                className={`max-w-3xl whitespace-pre-line break-words text-sm leading-relaxed text-foreground sm:text-base ${
                    expanded ? "" : "line-clamp-3"
                }`}
            >
                {description}
            </p>

            {hasMore && (
                <button
                    type="button"
                    aria-controls="author-biography"
                    aria-expanded={expanded}
                    onClick={() => setExpanded(value => !value)}
                    className="mt-2 cursor-pointer text-sm font-medium text-primary hover:text-primary-hover"
                >
                    {expanded ? "Read less" : "Read more"}
                </button>
            )}
        </section>
    );
}

function AuthorDetailsContent({ authorId }: { authorId: string }) {
    const [authorResult, setAuthorResult] = useState<AuthorResult | null>(null);
    const [worksResult, setWorksResult] = useState<WorksResult | null>(null);
    const [page, setPage] = useState(1);
    const [retry, setRetry] = useState(0);

    const author = authorResult?.data;

    const currentWorksResult =
        worksResult?.page === page ? worksResult : null;

    const works = currentWorksResult?.data;

    // Author details

    useEffect(() => {
        const controller = new AbortController();

        window.scrollTo(0, 0);

        getAuthorDetails(authorId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setAuthorResult({
                        data,
                        error: "",
                    });
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setAuthorResult({
                        data: null,
                        error: error instanceof Error
                            ? error.message
                            : "Failed to load author.",
                    });
                }
            });

        return () => controller.abort();
    }, [authorId]);

    // Author books

    useEffect(() => {
        const controller = new AbortController();

        setWorksResult(null);

        getAuthorWorks(authorId, page, controller.signal)
            .then(data => {
                if (!controller.signal.aborted) {
                    setWorksResult({
                        page,
                        data,
                        error: "",
                    });
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setWorksResult({
                        page,
                        data: null,
                        error: error instanceof Error
                            ? error.message
                            : "Failed to load books.",
                    });
                }
            });

        return () => controller.abort();
    }, [authorId, page, retry]);

    function handlePageChange(nextPage: number) {
        setPage(nextPage);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    }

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

                {/* Loading and errors */}

                {!authorResult && (
                    <p role="status" className="text-sm text-muted">
                        Loading author...
                    </p>
                )}

                {authorResult?.error && (
                    <p role="alert" className="text-sm text-red-400">
                        {authorResult.error}
                    </p>
                )}

                {author && (
                    <>
                        {/* Author information */}

                        <section className="flex flex-col items-start gap-6 sm:flex-row sm:gap-8">

                            {/* Author image */}

                            <div className="relative aspect-square w-full max-w-56 shrink-0 overflow-hidden rounded-md bg-surface-hover sm:w-56 lg:w-60 lg:max-w-none">
                                <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm text-muted">
                                    No author image
                                </div>

                                {author.image_url && (
                                    <img
                                        src={author.image_url}
                                        alt={author.name}
                                        className="absolute inset-0 h-full w-full object-cover"
                                        onError={event => {
                                            event.currentTarget.style.display = "none";
                                        }}
                                    />
                                )}
                            </div>

                            {/* Main information */}

                            <div className="min-w-0 flex-1">
                                <h1 className="break-words text-3xl font-bold tracking-tight sm:text-4xl">
                                    {author.name}
                                </h1>

                                {/* Dates */}

                                {(author.birth_date || author.death_date) && (
                                    <p className="mt-3 text-sm text-muted sm:text-base">
                                        {[
                                            author.birth_date && `Born ${author.birth_date}`,
                                            author.death_date && `Died ${author.death_date}`,
                                        ]
                                            .filter(Boolean)
                                            .join(" · ")}
                                    </p>
                                )}

                                {/* Library */}

                                <LibraryActions
                                    key={`author-${authorId}`}
                                    type="author"
                                    id={authorId}
                                />

                                {/* Biography */}

                                {author.description && (
                                    <AuthorBiography description={author.description} />
                                )}
                            </div>
                        </section>

                        {/* Author books */}

                        <section className="mt-7 border-t border-border pt-6 pb-12">
                            <div className="mb-5 flex flex-wrap items-baseline gap-3">
                                <h2 className="text-xl font-semibold tracking-tight">
                                    Books
                                </h2>

                                {works && (
                                    <span className="text-sm text-muted">
                                        {works.total_results}{" "}
                                        {works.total_results === 1 ? "book" : "books"}
                                    </span>
                                )}
                            </div>

                            {/* Loading */}

                            {!currentWorksResult && (
                                <p role="status" className="text-sm text-muted">
                                    Loading books...
                                </p>
                            )}

                            {/* Error */}

                            {currentWorksResult?.error && (
                                <div>
                                    <p role="alert" className="text-sm text-red-400">
                                        {currentWorksResult.error}
                                    </p>

                                    <button
                                        type="button"
                                        onClick={() => setRetry(value => value + 1)}
                                        className="mt-3 cursor-pointer text-sm text-primary hover:text-primary-hover"
                                    >
                                        Retry
                                    </button>
                                </div>
                            )}

                            {/* Books grid */}

                            {works && (
                                <>
                                    {works.results.length === 0 ? (
                                        <p className="text-sm text-muted">
                                            No books available.
                                        </p>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                                            {works.results.map(book => (
                                                <CulturalCard
                                                    key={book.id}
                                                    item={book}
                                                />
                                            ))}
                                        </div>
                                    )}

                                    {/* Pagination */}

                                    <Pagination
                                        page={page}
                                        totalPages={works.total_pages}
                                        onChange={handlePageChange}
                                    />
                                </>
                            )}
                        </section>
                    </>
                )}
            </div>
        </main>
    );
}

export default function AuthorDetails() {
    const { id } = useParams();

    if (!id || !/^[1-9]\d*$/.test(id)) {
        return (
            <main className="bg-background px-4 py-6 text-foreground sm:px-6">
                <p className="text-sm text-muted">
                    Invalid author ID.
                </p>

                <Link
                    to="/discover/books"
                    className="mt-4 inline-block text-sm text-primary"
                >
                    ← Back to books
                </Link>
            </main>
        );
    }

    return (
        <AuthorDetailsContent
            key={id}
            authorId={id}
        />
    );
}