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

function AuthorDetailsContent({ authorId }: { authorId: string }) {
    const [authorResult, setAuthorResult] = useState<AuthorResult | null>(null);
    const [worksResult, setWorksResult] = useState<WorksResult | null>(null);
    const [page, setPage] = useState(1);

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

    // Author bibliography

    useEffect(() => {
        const controller = new AbortController();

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
                            : "Failed to load bibliography.",
                    });
                }
            });

        return () => controller.abort();
    }, [authorId, page]);

    return (
        <main className="min-h-screen bg-neutral-950 text-white">

            {/* Header */}

            <header className="border-b border-neutral-800">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
                    <Link to="/" className="text-xl font-bold">
                        artmosphere<span className="text-orange-500">.</span>
                    </Link>

                    <Link
                        to="/discover/books"
                        className="text-sm text-neutral-400 hover:text-white"
                    >
                        ← Back to Books
                    </Link>
                </div>
            </header>

            <div className="mx-auto max-w-7xl px-6 py-10">

                {!authorResult && (
                    <p role="status" className="text-neutral-400">
                        Loading author...
                    </p>
                )}

                {authorResult?.error && (
                    <p role="alert" className="text-red-400">
                        {authorResult.error}
                    </p>
                )}

                {author && (
                    <>
                        {/* Author information */}

                        <section className="flex flex-col gap-10 md:flex-row md:items-start">

                            {/* Author image */}

                            <div className="relative mx-auto aspect-square w-48 shrink-0 overflow-hidden rounded-full bg-neutral-800 md:mx-0 md:w-64">
                                <div className="absolute inset-0 flex items-center justify-center text-sm text-neutral-500">
                                    No image available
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
                                <p className="mb-3 text-sm font-medium uppercase tracking-widest text-orange-500">
                                    Author
                                </p>

                                <h1 className="break-words text-4xl font-bold md:text-6xl">
                                    {author.name}
                                </h1>

                                <div className="mt-5 flex flex-wrap gap-5 text-sm text-neutral-400">
                                    {author.birth_date && (
                                        <span>
                                            Born: {author.birth_date}
                                        </span>
                                    )}

                                    {author.death_date && (
                                        <span>
                                            Died: {author.death_date}
                                        </span>
                                    )}
                                </div>

                                {/* Favorite author */}

                                <LibraryActions
                                    key={`author-${authorId}`}
                                    type="author"
                                    id={authorId}
                                />

                                {/* Biography */}

                                <h2 className="mb-3 mt-8 text-xl font-semibold">
                                    Biography
                                </h2>

                                <p className="max-w-3xl whitespace-pre-line leading-relaxed text-neutral-300">
                                    {author.description || "No biography available."}
                                </p>
                            </div>
                        </section>

                        {/* Bibliography */}

                        <section className="mt-16 border-t border-neutral-800 pt-10">
                            <h2 className="text-2xl font-bold">
                                Bibliography
                            </h2>

                            {!currentWorksResult && (
                                <p role="status" className="mt-6 text-neutral-400">
                                    Loading books...
                                </p>
                            )}

                            {currentWorksResult?.error && (
                                <p role="alert" className="mt-6 text-red-400">
                                    {currentWorksResult.error}
                                </p>
                            )}

                            {works && (
                                <>
                                    <p className="mb-8 mt-2 text-sm text-neutral-400">
                                        {works.total_results} works found
                                    </p>

                                    {works.results.length === 0 ? (
                                        <p className="text-neutral-400">
                                            No books available on this page.
                                        </p>
                                    ) : (
                                        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                                            {works.results.map(book => (
                                                <CulturalCard
                                                    key={book.id}
                                                    item={book}
                                                />
                                            ))}
                                        </div>
                                    )}

                                    <Pagination
                                        page={page}
                                        totalPages={works.total_pages}
                                        onChange={setPage}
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
            <main className="min-h-screen bg-neutral-950 p-8 text-white">
                <p>Invalid author ID.</p>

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
        <AuthorDetailsContent
            key={id}
            authorId={id}
        />
    );
}