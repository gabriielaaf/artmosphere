import useMusicSearch, { normalizeArtist } from "../hooks/useMusicSearch";
import type { MusicSectionConfig } from "../hooks/useMusicSearch";
import type { MusicCategory } from "../services/music";
import MusicCard from "./MusicCard";
import MusicSection, { MusicSkeleton } from "./MusicSection";

const inputStyle =
    "rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-white outline-none focus:border-orange-500";

const gridStyle =
    "grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5";

const releasePeriods = [
    { value: "2020-2029", label: "2020s" },
    { value: "2010-2019", label: "2010s" },
    { value: "2000-2009", label: "2000s" },
    { value: "1990-1999", label: "1990s" },
    { value: "1980-1989", label: "1980s" },
    { value: "1970-1979", label: "1970s" },
    { value: "1960-1969", label: "1960s" },
    { value: "1950-1959", label: "1950s" },
];

interface FilterOption {
    value: string;
    label: string;
}

interface MusicDiscoveryProps {
    category: MusicCategory;
    sections?: MusicSectionConfig[];
    genres?: FilterOption[];
    showReleasePeriod?: boolean;
    showArtistFilter?: boolean;
    showNewReleases?: boolean;
}

// Pagination

function Pagination({
    page,
    totalPages,
    onChange,
}: {
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
}) {
    if (totalPages <= 1) return null;

    const buttonStyle =
        "rounded-lg bg-neutral-800 px-4 py-2 hover:bg-neutral-700 disabled:opacity-40";

    return (
        <div className="mt-10 flex items-center justify-center gap-5">
            <button
                type="button"
                disabled={page <= 1}
                onClick={() => onChange(page - 1)}
                className={buttonStyle}
            >
                Previous
            </button>

            <span className="text-sm text-neutral-400">
                Page {page} of {totalPages}
            </span>

            <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => onChange(page + 1)}
                className={buttonStyle}
            >
                Next
            </button>
        </div>
    );
}

// Music discovery

export default function MusicDiscovery({
    category,
    sections = [],
    genres = [],
    showReleasePeriod = false,
    showArtistFilter = false,
    showNewReleases = false,
}: MusicDiscoveryProps) {
    const {
        query,
        queryText,
        filters,
        page,
        results,
        error,
        loading,
        canSearch,
        changeQuery,
        updateFilter,
        clearSearch,
        selectSection,
        changePage,
        retrySearch,
    } = useMusicSearch(category);

    const showDiscovery = !canSearch && sections.length > 0;

    const activeFilters = [
        genres.find(option =>
            option.value === filters.genre
        )?.label ?? filters.genre,

        normalizeArtist(filters.artist),

        filters.releasePeriod === "new"
            ? "New releases"
            : releasePeriods.find(option =>
                option.value === filters.releasePeriod
            )?.label ?? filters.releasePeriod,
    ].filter(Boolean);

    function scrollToTop() {
        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    }

    function handleViewAll(section: MusicSectionConfig) {
        selectSection(section);
        scrollToTop();
    }

    function handlePageChange(nextPage: number) {
        changePage(nextPage);
        scrollToTop();
    }

    return (
        <>
            {/* Search and filters */}

            <div className="mt-5 space-y-3">
                <input
                    type="search"
                    aria-label={`Search ${category}`}
                    value={query}
                    maxLength={100}
                    placeholder={`Search ${category}...`}
                    onChange={event => changeQuery(event.target.value)}
                    className={`${inputStyle} w-full`}
                />

                <div className="flex flex-wrap gap-3">

                    {genres.length > 0 && (
                        <select
                            aria-label="Music genre"
                            value={filters.genre}
                            onChange={event => updateFilter("genre", event.target.value)}
                            className={inputStyle}
                        >
                            <option value="">
                                All genres
                            </option>

                            {genres.map(option => (
                                <option
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    )}

                    {showArtistFilter && (
                        <input
                            type="search"
                            aria-label="Artist name"
                            value={filters.artist}
                            maxLength={60}
                            placeholder="Artist name..."
                            onChange={event => updateFilter("artist", event.target.value)}
                            className={inputStyle}
                        />
                    )}

                    {showReleasePeriod && (
                        <select
                            aria-label="Release period"
                            value={filters.releasePeriod}
                            onChange={event => updateFilter("releasePeriod", event.target.value)}
                            className={inputStyle}
                        >
                            <option value="">
                                All release periods
                            </option>

                            {showNewReleases && (
                                <option value="new">
                                    New releases
                                </option>
                            )}

                            {releasePeriods.map(option => (
                                <option
                                    key={option.value}
                                    value={option.value}
                                >
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    )}

                    <button
                        type="button"
                        onClick={clearSearch}
                        className="rounded-lg bg-neutral-800 px-5 py-3 hover:bg-neutral-700"
                    >
                        Clear
                    </button>
                </div>
            </div>

            {/* Discovery sections */}

            <div
                hidden={!showDiscovery}
                className="mt-10 space-y-12"
            >
                {sections.map(section => (
                    <MusicSection
                        key={`${category}:${section.title}`}
                        category={category}
                        section={section}
                        active={showDiscovery}
                        onViewAll={handleViewAll}
                    />
                ))}
            </div>

            {/* Search results */}

            {!showDiscovery && (
                <section className="mt-10">

                    {!canSearch && (
                        <div className="rounded-lg border border-neutral-800 py-16 text-center text-neutral-500">
                            Start typing to discover {category}.
                        </div>
                    )}

                    {loading && <MusicSkeleton count={10} />}

                    {error && (
                        <div
                            role="alert"
                            className="rounded-lg border border-neutral-800 bg-neutral-900 p-6"
                        >
                            <p className="text-red-400">
                                {error}
                            </p>

                            <button
                                type="button"
                                onClick={retrySearch}
                                className="mt-4 rounded-lg bg-orange-500 px-4 py-2 text-black hover:bg-orange-600"
                            >
                                Try again
                            </button>
                        </div>
                    )}

                    {canSearch && results && (
                        <>
                            <div className="mb-6">
                                <h2 className="text-xl font-semibold">
                                    {queryText
                                        ? `Results for "${queryText}"`
                                        : "Search results"}
                                </h2>

                                {activeFilters.length > 0 && (
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        {activeFilters.map((filter, index) => (
                                            <span
                                                key={`${index}:${filter}`}
                                                className="rounded-full bg-neutral-800 px-3 py-1 text-sm text-neutral-300"
                                            >
                                                {filter}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                <p className="mt-2 text-sm text-neutral-400">
                                    {results.total_results} results found
                                </p>
                            </div>

                            {results.results.length === 0 ? (
                                <p className="text-neutral-400">
                                    No results found.
                                </p>
                            ) : (
                                <div className={gridStyle}>
                                    {results.results.map(item => (
                                        <MusicCard
                                            key={item.id}
                                            item={item}
                                        />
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
                </section>
            )}
        </>
    );
}