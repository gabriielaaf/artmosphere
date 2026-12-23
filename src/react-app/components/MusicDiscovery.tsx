import useMusicSearch, { normalizeArtist } from "../hooks/useMusicSearch";
import type { MusicSectionConfig } from "../hooks/useMusicSearch";
import type { MusicCategory } from "../services/music";
import MusicSection, { MusicSkeleton } from "./MusicSection";
import MusicCard from "./MusicCard";
import Pagination from "./Pagination";

const inputStyle =
    "h-10 min-w-0 rounded-md border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors focus:border-primary";

const gridStyle =
    "grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-5";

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

            <div className="mt-4 mb-6 grid grid-cols-1 items-center gap-3 sm:grid-cols-2 xl:flex">

                {/* Search */}

                <div className="relative min-w-0 sm:col-span-2 xl:flex-[2]">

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
                        aria-label={`Search ${category}`}
                        value={query}
                        maxLength={100}
                        placeholder={`Search ${category}...`}
                        onChange={event => changeQuery(event.target.value)}
                        className={`${inputStyle} w-full pl-9`}
                    />

                </div>

                {/* Genres */}

                {genres.length > 0 && (

                    <select
                        aria-label="Music genre"
                        value={filters.genre}
                        onChange={event => updateFilter("genre", event.target.value)}
                        className={`${inputStyle} w-full xl:w-auto xl:flex-1`}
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

                {/* Artist filter */}

                {showArtistFilter && (

                    <input
                        type="search"
                        aria-label="Artist name"
                        value={filters.artist}
                        maxLength={60}
                        placeholder="Artist name..."
                        onChange={event => updateFilter("artist", event.target.value)}
                        className={`${inputStyle} w-full xl:w-auto xl:flex-1`}
                    />

                )}

                {/* Release period */}

                {showReleasePeriod && (

                    <select
                        aria-label="Release period"
                        value={filters.releasePeriod}
                        onChange={event => updateFilter("releasePeriod", event.target.value)}
                        className={`${inputStyle} w-full xl:w-auto xl:flex-1`}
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

                {/* Clear filters */}

                <button
                    type="button"
                    onClick={clearSearch}
                    className="justify-self-start shrink-0 cursor-pointer px-2 py-2 text-sm text-muted transition-colors hover:text-primary"
                >
                    Clear
                </button>

            </div>

            {/* Discovery sections */}

            <div
                hidden={!showDiscovery}
                className="mt-2"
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

                <section className="border-t border-border py-5">

                    {!canSearch && (
                        <p className="py-8 text-sm text-muted">
                            Start typing to discover {category}.
                        </p>
                    )}

                    {loading && (
                        <MusicSkeleton count={category === "tracks" ? 10 : 15} />
                    )}

                    {error && (

                        <div
                            role="alert"
                            className="py-5"
                        >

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

                            <div className="mb-5">

                                <h2 className="text-lg font-semibold tracking-tight">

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