import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CulturalCard from "../components/CulturalCard";
import Pagination from "../components/Pagination";
import useBookSearch from "../hooks/useBookSearch";
import { discoverBooks, searchAuthors } from "../services/books";
import type { BookSummary, AuthorSummary, BookListResponse } from "../services/books";

const subjects = [
    { name: "Fiction", slug: "fiction" },
    { name: "Fantasy", slug: "fantasy" },
    { name: "Science Fiction", slug: "science_fiction" },
    { name: "Romance", slug: "romance" },
    { name: "Mystery", slug: "mystery" },
    { name: "Horror", slug: "horror" },
    { name: "History", slug: "history" },
    { name: "Biography", slug: "biography" },
    { name: "Adventure", slug: "adventure" },
    { name: "Poetry", slug: "poetry" },
];

const discoverySubjects = subjects.slice(0, 3);

const languages = [
    { name: "English", code: "eng" },
    { name: "Portuguese", code: "por" },
    { name: "Spanish", code: "spa" },
    { name: "French", code: "fre" },
    { name: "German", code: "ger" },
    { name: "Italian", code: "ita" },
];

const inputStyle =
    "h-10 min-w-0 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary";

interface DiscoverySection {
    books: BookSummary[];
    error: string;
}

function BookGrid({ books }: { books: BookSummary[] }) {
    if (books.length === 0) {
        return (
            <p className="text-sm text-muted">
                No books found.
            </p>
        );
    }

    return (
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">

            {books.map(book => (
                <CulturalCard
                    key={book.id}
                    item={book}
                />
            ))}

        </div>
    );
}

function BookDiscoverySections({ onSelectSubject }: {
    onSelectSubject: (subject: string) => void;
}) {
    const [sections, setSections] = useState<Record<string, DiscoverySection>>({});
    const [retry, setRetry] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        async function loadSections() {
            // Load sections sequentially to reduce upstream traffic.
            for (const subject of discoverySubjects) {
                if (controller.signal.aborted) return;

                try {
                    const response = await discoverBooks(
                        subject.slug,
                        1,
                        controller.signal
                    );

                    if (controller.signal.aborted) return;

                    setSections(previous => ({
                        ...previous,
                        [subject.slug]: {
                            books: response.results.slice(0, 6),
                            error: "",
                        },
                    }));
                } catch (error) {
                    if (controller.signal.aborted) return;

                    setSections(previous => ({
                        ...previous,
                        [subject.slug]: {
                            books: [],
                            error: error instanceof Error
                                ? error.message
                                : "Failed to load books.",
                        },
                    }));
                }
            }
        }

        void loadSections();

        return () => controller.abort();
    }, [retry]);

    return (
        <>
            {discoverySubjects.map(subject => {
                const section = sections[subject.slug];

                return (
                    <section key={subject.slug} className="mb-8">

                        <div className="mb-4 flex items-center justify-between gap-3">

                            <h2 className="text-lg font-semibold tracking-tight">
                                {subject.name}
                            </h2>

                            <button
                                type="button"
                                onClick={() => {
                                    onSelectSubject(subject.name);

                                    window.scrollTo({
                                        top: 0,
                                        behavior: "smooth",
                                    });
                                }}
                                className="cursor-pointer text-sm text-muted transition-colors hover:text-primary"
                            >
                                View all →
                            </button>

                        </div>
                        {!section ? (
                            <p role="status" className="text-sm text-muted">
                                Loading books...
                            </p>
                        ) : section.error ? (
                            <div>
                                <p role="alert" className="text-red-400">
                                    {section.error}
                                </p>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setSections({});
                                        setRetry(value => value + 1);
                                    }}
                                    className="mt-3 cursor-pointer text-sm text-primary hover:text-primary-hover"
                                >
                                    Retry
                                </button>
                            </div>
                        ) : (
                            <BookGrid books={section.books} />
                        )}

                    </section>
                );
            })}
        </>
    );
}

// Book search

function BookSearchContent() {
    const {
        filters,
        page,
        results,
        error,
        loading,
        validYear,
        showResults,
        updateFilter,
        clearSearch,
        selectSubject,
        changePage,
        retrySearch,
    } = useBookSearch();

    function handlePageChange(nextPage: number) {
        changePage(nextPage);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    }

    return (
        <>
            {/* Search and filters */}

            <div className="mb-7">

                <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))_auto]">

                    {/* Search */}

                    <div className="relative min-w-0">

                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                            aria-hidden="true"
                        >
                            <circle cx="11" cy="11" r="7" />
                            <path d="m16 16 4 4" />
                        </svg>

                        <input
                            type="search"
                            aria-label="Search books"
                            placeholder="Search books..."
                            maxLength={200}
                            value={filters.query}
                            onChange={event => updateFilter("query", event.target.value)}
                            className={`${inputStyle} pl-9`}
                        />

                    </div>

                    {/* Author */}

                    <input
                        type="search"
                        aria-label="Author"
                        placeholder="Author..."
                        maxLength={100}
                        value={filters.author}
                        onChange={event => updateFilter("author", event.target.value)}
                        className={inputStyle}
                    />

                    {/* Genre */}

                    <select
                        aria-label="Genre"
                        value={filters.subject}
                        onChange={event => updateFilter("subject", event.target.value)}
                        className={inputStyle}
                    >
                        <option value="">All genres</option>

                        {subjects.map(subject => (
                            <option key={subject.slug} value={subject.name}>
                                {subject.name}
                            </option>
                        ))}

                    </select>

                    {/* Language */}

                    <select
                        aria-label="Language"
                        value={filters.language}
                        onChange={event => updateFilter("language", event.target.value)}
                        className={inputStyle}
                    >
                        <option value="">All languages</option>

                        {languages.map(language => (
                            <option key={language.code} value={language.code}>
                                {language.name}
                            </option>
                        ))}

                    </select>

                    {/* Publication year */}

                    <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        aria-label="Publication year"
                        placeholder="Publication year"
                        value={filters.year}
                        onChange={event =>
                            updateFilter("year", event.target.value.replace(/\D/g, ""))
                        }
                        className={inputStyle}
                    />

                    {/* Clear */}

                    <button
                        type="button"
                        onClick={clearSearch}
                        className="justify-self-start cursor-pointer px-2 py-2 text-sm text-muted transition-colors hover:text-primary"
                    >
                        Clear
                    </button>

                </div>

                {!validYear && (
                    <p className="mt-2 text-xs text-muted">
                        Enter a valid four-digit publication year.
                    </p>
                )}

            </div>

            {/* Discovery and search results */}

            {!showResults ? (
                <BookDiscoverySections
                    onSelectSubject={selectSubject}
                />
            ) : !validYear ? (
                <p className="text-sm text-muted">
                    Complete the publication year to search.
                </p>
            ) : loading ? (
                <p role="status" className="text-sm text-muted">
                    Loading books...
                </p>
            ) : error ? (
                <div>
                    <p role="alert" className="text-red-400">
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={retrySearch}
                        className="mt-4 cursor-pointer text-sm text-primary hover:text-primary-hover"
                    >
                        Retry
                    </button>
                </div>
            ) : results && (
                <>
                    <h2 className="mb-2 text-xl font-semibold">
                        {filters.query.trim()
                            ? `Results for "${filters.query.trim()}"`
                            : "Discover Books"}
                    </h2>

                    <p className="mb-6 text-sm text-muted">
                        {results.total_results} results found
                    </p>

                    <BookGrid books={results.results} />

                    <Pagination
                        page={page}
                        totalPages={results.total_pages}
                        onChange={handlePageChange}
                    />
                </>
            )}
        </>
    );
}

// Author search

interface AuthorSearchResult {
    key: string;
    data: BookListResponse<AuthorSummary> | null;
    error: string;
}

function AuthorSearchContent() {
    const [query, setQuery] = useState("");
    const [page, setPage] = useState(1);
    const [retry, setRetry] = useState(0);
    const [result, setResult] = useState<AuthorSearchResult | null>(null);

    const normalizedQuery = query.trim();

    const requestKey = JSON.stringify([
        normalizedQuery,
        page,
        retry,
    ]);

    const currentResult =
        result?.key === requestKey ? result : null;

    const results = currentResult?.data;
    const error = currentResult?.error;
    const loading = Boolean(normalizedQuery) && !currentResult;

    useEffect(() => {
        if (!normalizedQuery) return;

        const controller = new AbortController();

        const timeout = setTimeout(async () => {
            try {
                const data = await searchAuthors(
                    normalizedQuery,
                    page,
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setResult({
                        key: requestKey,
                        data,
                        error: "",
                    });
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setResult({
                        key: requestKey,
                        data: null,
                        error: error instanceof Error
                            ? error.message
                            : "Failed to load authors.",
                    });
                }
            }
        }, 1200);

        return () => {
            clearTimeout(timeout);
            controller.abort();
        };
    }, [normalizedQuery, page, requestKey]);

    function handleQueryChange(value: string) {
        setQuery(value);

        if (value.trim() !== normalizedQuery) {
            setPage(1);
            setResult(null);
        }
    }

    function handlePageChange(nextPage: number) {
        setPage(nextPage);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    }

    return (
        <>
            {/* Author search */}

            <div className="relative mb-7 max-w-xl">
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m16 16 4 4" />
                </svg>

                <input
                    type="search"
                    aria-label="Search authors"
                    placeholder="Search authors..."
                    maxLength={200}
                    value={query}
                    onChange={event => handleQueryChange(event.target.value)}
                    className={`${inputStyle} pl-9`}
                />
            </div>

            {!normalizedQuery ? (
                <p className="text-sm text-muted">
                    Search for an author to explore their books.
                </p>
            ) : loading ? (
                <p role="status" className="text-sm text-muted">
                    Loading authors...
                </p>
            ) : error ? (
                <div>
                    <p role="alert" className="text-sm text-red-400">
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={() => setRetry(value => value + 1)}
                        className="mt-3 cursor-pointer text-sm text-primary hover:text-primary-hover"
                    >
                        Retry
                    </button>
                </div>
            ) : results && (
                <>
                    <div className="mb-6 flex flex-wrap items-baseline gap-3">
                        <h2 className="text-xl font-semibold tracking-tight">
                            Results for &quot;{normalizedQuery}&quot;
                        </h2>

                        <span className="text-sm text-muted">
                            {results.total_results}{" "}
                            {results.total_results === 1 ? "author" : "authors"}
                        </span>
                    </div>

                    {results.results.length === 0 ? (
                        <p className="text-sm text-muted">
                            No authors found.
                        </p>
                    ) : (
                        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                            {results.results.map(author => (
                                <Link
                                    key={author.id}
                                    to={`/books/authors/${author.id}`}
                                    className="group min-w-0"
                                >
                                    {/* Author image */}

                                    <div className="relative aspect-square overflow-hidden rounded-md bg-surface-hover">
                                        <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-sm text-muted">
                                            No author image
                                        </div>

                                        {author.image_url && (
                                            <img
                                                src={author.image_url}
                                                alt={author.name}
                                                loading="lazy"
                                                className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                                onError={event => {
                                                    event.currentTarget.style.display = "none";
                                                }}
                                            />
                                        )}
                                    </div>

                                    {/* Author name */}

                                    <h3
                                        title={author.name}
                                        className="mt-2 truncate text-sm font-medium transition-colors group-hover:text-primary"
                                    >
                                        {author.name}
                                    </h3>

                                    {/* Number of books */}

                                    {author.work_count !== null && (
                                        <p className="mt-1 text-xs text-muted">
                                            {author.work_count}{" "}
                                            {author.work_count === 1 ? "book" : "books"}
                                        </p>
                                    )}
                                </Link>
                            ))}
                        </div>
                    )}

                    <Pagination
                        page={page}
                        totalPages={results.total_pages}
                        onChange={handlePageChange}
                    />
                </>
            )}
        </>
    );
}

// Main page

export default function Books() {
    const [category, setCategory] = useState<"books" | "authors">("books");

    const tabStyle =
        "cursor-pointer border-b-2 px-1 py-3 text-sm font-medium transition-colors";

    return (
        <main className="bg-background px-4 py-6 text-foreground sm:px-6 sm:py-7">

            <div className="mx-auto w-full max-w-[1100px]">

                {/* Page heading */}

                <header className="mb-3">

                    <h1 className="text-2xl font-semibold tracking-tight">
                        Books
                    </h1>

                </header>

                {/* Categories */}

                <div className="mb-4 flex gap-7 border-b border-border">

                    <button
                        type="button"
                        onClick={() => setCategory("books")}
                        aria-pressed={category === "books"}
                        className={`${tabStyle} ${category === "books"
                            ? "border-primary text-primary"
                            : "border-transparent text-muted hover:text-foreground"
                            }`}
                    >
                        Books
                    </button>

                    <button
                        type="button"
                        onClick={() => setCategory("authors")}
                        aria-pressed={category === "authors"}
                        className={`${tabStyle} ${category === "authors"
                            ? "border-primary text-primary"
                            : "border-transparent text-muted hover:text-foreground"
                            }`}
                    >
                        Authors
                    </button>

                </div>

                {category === "books" ? (
                    <BookSearchContent />
                ) : (
                    <AuthorSearchContent />
                )}

            </div>

        </main>
    );
}