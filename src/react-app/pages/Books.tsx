import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import BookCard from "../components/BookCard";
import useBookSearch from "../hooks/useBookSearch";
import { discoverBooks } from "../services/books";
import type { BookSummary } from "../services/books";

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
    "rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-white outline-none focus:border-orange-500";

interface DiscoverySection {
    books: BookSummary[];
    error: string;
}

function BookGrid({ books }: { books: BookSummary[] }) {
    if (books.length === 0) {
        return (
            <p className="text-neutral-400">
                No books found.
            </p>
        );
    }

    return (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {books.map((book) => (
                <BookCard key={book.id} book={book} />
            ))}
        </div>
    );
}

function BookDiscoverySections({ onSelectSubject }: {
    onSelectSubject: (subject: string) => void;
}) {
    const [sections, setSections] = useState<
        Record<string, DiscoverySection>
    >({});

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
            {discoverySubjects.map((subject) => {
                const section = sections[subject.slug];

                return (
                    <section key={subject.slug} className="mb-12">
                        <div className="mb-5 flex items-center justify-between">
                            <h2 className="text-2xl font-semibold">
                                {subject.name}
                            </h2>

                            <button
                                type="button"
                                onClick={() => onSelectSubject(subject.name)}
                                className="text-sm text-orange-500 hover:text-orange-400"
                            >
                                View all
                            </button>
                        </div>

                        {!section ? (
                            <p role="status" className="text-neutral-400">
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
                                    className="mt-3 text-sm text-orange-500"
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

export default function Books() {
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
        <main className="min-h-screen bg-neutral-950 px-6 py-8 text-white md:px-12">
            <div className="mx-auto max-w-7xl">
                <Link to="/" className="text-xl font-bold">
                    artmosphere<span className="text-orange-500">.</span>
                </Link>

                {/* Page heading */}

                <header className="mb-8 mt-10">
                    <p className="mb-2 text-sm font-medium uppercase tracking-widest text-orange-500">
                        Discover
                    </p>

                    <h1 className="text-4xl font-bold md:text-5xl">
                        Books
                    </h1>

                    <p className="mt-3 text-neutral-400">
                        Discover new worlds and find your next favourite book.
                    </p>
                </header>

                {/* Search and filters */}

                <div className="mb-12 space-y-4">
                    <input
                        type="search"
                        aria-label="Search books"
                        placeholder="Search books..."
                        maxLength={200}
                        value={filters.query}
                        onChange={(event) =>
                            updateFilter("query", event.target.value)
                        }
                        className={`${inputStyle} w-full`}
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <input
                            type="search"
                            aria-label="Author"
                            placeholder="Author..."
                            maxLength={100}
                            value={filters.author}
                            onChange={(event) =>
                                updateFilter("author", event.target.value)
                            }
                            className={inputStyle}
                        />

                        <select
                            aria-label="Genre"
                            value={filters.subject}
                            onChange={(event) =>
                                updateFilter("subject", event.target.value)
                            }
                            className={inputStyle}
                        >
                            <option value="">All genres</option>

                            {subjects.map((subject) => (
                                <option key={subject.slug} value={subject.name}>
                                    {subject.name}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="Language"
                            value={filters.language}
                            onChange={(event) =>
                                updateFilter("language", event.target.value)
                            }
                            className={inputStyle}
                        >
                            <option value="">All languages</option>

                            {languages.map((language) => (
                                <option key={language.code} value={language.code}>
                                    {language.name}
                                </option>
                            ))}
                        </select>

                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            aria-label="Publication year"
                            placeholder="Publication year"
                            value={filters.year}
                            onChange={(event) =>
                                updateFilter(
                                    "year",
                                    event.target.value.replace(/\D/g, "")
                                )
                            }
                            className={inputStyle}
                        />
                    </div>

                    {!validYear && (
                        <p className="text-sm text-neutral-400">
                            Enter a valid four-digit publication year.
                        </p>
                    )}

                    <button
                        type="button"
                        onClick={clearSearch}
                        className="rounded-lg border border-neutral-700 px-5 py-2 text-neutral-300 hover:bg-neutral-800"
                    >
                        Clear
                    </button>
                </div>

                {/* Discovery and search results */}

                {!showResults ? (
                    <BookDiscoverySections
                        onSelectSubject={selectSubject}
                    />
                ) : !validYear ? (
                    <p className="text-neutral-400">
                        Complete the publication year to search.
                    </p>
                ) : loading ? (
                    <p role="status" className="text-neutral-400">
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
                            className="mt-4 text-orange-500"
                        >
                            Retry
                        </button>
                    </div>
                ) : results && (
                    <>
                        <h2 className="mb-2 text-2xl font-semibold">
                            {filters.query.trim()
                                ? `Results for "${filters.query.trim()}"`
                                : "Discover Books"}
                        </h2>

                        <p className="mb-6 text-sm text-neutral-400">
                            {results.total_results} results found
                        </p>

                        <BookGrid books={results.results} />

                        {results.total_pages > 1 && (
                            <div className="mt-10 flex items-center justify-center gap-6 pb-10">
                                <button
                                    type="button"
                                    disabled={page <= 1}
                                    onClick={() => handlePageChange(page - 1)}
                                    className="rounded-lg border border-neutral-700 px-4 py-2 hover:bg-neutral-800 disabled:opacity-30"
                                >
                                    Previous
                                </button>

                                <span className="text-sm text-neutral-400">
                                    Page {page} of {results.total_pages}
                                </span>

                                <button
                                    type="button"
                                    disabled={page >= results.total_pages}
                                    onClick={() => handlePageChange(page + 1)}
                                    className="rounded-lg border border-neutral-700 px-4 py-2 hover:bg-neutral-800 disabled:opacity-30"
                                >
                                    Next
                                </button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </main>
    );
}