import { Link, Navigate, useSearchParams, useLocation } from "react-router-dom";
import { getProfileImageUrl } from "../services/profile";
import useUserSearch from "../hooks/useUserSearch";

interface SearchResultsProps {
    query: string;
}

function SearchResults({ query }: SearchResultsProps) {
    const {
        users,
        loading,
        error,
        unauthenticated,
    } = useUserSearch(query);

    const location = useLocation();

    if (unauthenticated) {
        return <Navigate to="/login" replace />;
    }

    if (loading) {
        return (
            <p role="status" className="py-3 text-sm text-muted">
                Searching users...
            </p>
        );
    }

    if (error) {
        return (
            <p role="alert" className="py-3 text-sm text-red-400">
                {error}
            </p>
        );
    }

    if (users.length === 0) {
        return (
            <div className="py-4">

                <h3 className="text-sm font-medium">
                    No users found
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-muted">
                    Try searching for a different username or name.
                </p>

            </div>
        );
    }

    return (
        <div className="space-y-1">

            <p className="mb-3 text-xs text-muted">
                {users.length} {users.length === 1 ? "result" : "results"}
            </p>

            {users.map(user => (
                <Link
                    key={user.username}
                    to={`/profile/${encodeURIComponent(user.username)}`}
                    state={{
                        from: location.pathname + location.search,
                    }}
                    className="flex min-w-0 items-center gap-3 rounded-md px-2 py-3 transition-colors hover:bg-surface-hover"
                >

                    {/* Avatar */}

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-hover text-sm font-medium text-foreground">

                        {user.avatar_key ? (
                            <img
                                src={getProfileImageUrl(
                                    "avatar",
                                    user.avatar_key,
                                    user.username
                                )}
                                alt=""
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            (user.display_name || user.username)
                                .charAt(0)
                                .toUpperCase()
                        )}

                    </div>

                    {/* User information */}

                    <div className="min-w-0 flex-1">

                        <h3 className="truncate text-sm font-medium">
                            {user.display_name || user.username}
                        </h3>

                        <p className="truncate text-xs text-muted">
                            @{user.username}
                        </p>

                    </div>

                    {/* Profile visibility */}

                    {user.is_public === 0 && (
                        <span className="shrink-0 text-xs text-muted">
                            Private
                        </span>
                    )}

                </Link>
            ))}

        </div>
    );
}

export default function PeopleSearch() {
    const [searchParams, setSearchParams] = useSearchParams();

    const query = searchParams.get("q") ?? "";
    const searchQuery = query.trim();

    function setQuery(value: string) {
        setSearchParams(
            current => {
                const params = new URLSearchParams(current);

                if (value) {
                    params.set("q", value);
                } else {
                    params.delete("q");
                }

                return params;
            },
            { replace: true }
        );
    }

    return (
        <section
            id="people-search"
            aria-label="Search people"
            className="scroll-mt-24"
        >

            <h2 className="text-lg font-semibold">
                Search people
            </h2>

            {/* Search input */}

            <div className="relative mt-4">

                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m16 16 4 4" />
                </svg>

                <input
                    type="search"
                    aria-label="Search by name or username"
                    placeholder="Search people..."
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                    maxLength={50}
                    autoComplete="off"
                    className="w-full rounded-md border border-border bg-surface py-3 pl-10 pr-3 text-sm text-foreground outline-none placeholder:text-muted focus:border-primary"
                />

            </div>

            {/* Search results */}

            {searchQuery.length > 0 && (
                <div
                    className="mt-3 max-h-96 overflow-y-auto"
                    aria-live="polite"
                >
                    <SearchResults
                        key={searchQuery}
                        query={searchQuery}
                    />
                </div>
            )}

        </section>
    );
}