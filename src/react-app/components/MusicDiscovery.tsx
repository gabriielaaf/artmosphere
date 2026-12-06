import useMusicSearch, { normalizeArtist } from "../hooks/useMusicSearch";
import type { MusicSectionConfig } from "../hooks/useMusicSearch";
import type { MusicCategory } from "../services/music";
import MusicSection, { MusicSkeleton } from "./MusicSection";
import MusicCard from "./MusicCard";
import Pagination from "./Pagination";

const inputStyle =
    "min-w-0 rounded-md border border-border bg-surface px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary";

const gridStyle =
    "grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 lg:grid-cols-5";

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

                <div className="flex flex-wrap items-center gap-3">

                    {genres.length > 0 && (
                        <select
                            aria-label="Music genre"
                            value={filters.genre}
                            onChange={event => updateFilter("genre", event.target.value)}
                            className={inputStyle}
                        >
                            <option value="">All genres</option>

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
                            <option value="">All release periods</option>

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
                        className="cursor-pointer px-3 py-2 text-sm text-muted transition-colors hover:text-primary"
                    >
                        Clear
                    </button>

                </div>

            </div>

            {/* Discovery sections */}

            <div
                hidden={!showDiscovery}
                className="mt-9 space-y-10"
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
                <section className="mt-9">

                    {!canSearch && (
                        <p className="py-8 text-sm text-muted">
                            Start typing to discover {category}.
                        </p>
                    )}

                    {loading && <MusicSkeleton count={10} />}

                    {error && (
                        <div role="alert" className="py-5">

                            <p className="text-sm text-red-400">
                                {error}
                            </p>

                            <button
                                type="button"
                                onClick={retrySearch}
                                className="mt-4 cursor-pointer text-sm text-primary hover:text-primary-hover"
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
                                                className="rounded-md bg-surface-hover px-2 py-1 text-xs text-muted"
                                            >
                                                {filter}
                                            </span>
                                        ))}

                                    </div>
                                )}

                                <p className="mt-2 text-sm text-muted">
                                    {results.total_results} results found
                                </p>

                            </div>

                            {results.results.length === 0 ? (
                                <p className="text-sm text-muted">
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