import { useEffect, useState } from "react";
import { Link, Navigate, useSearchParams, useLocation } from "react-router-dom";
import { getCurrentUser } from "../services/auth";
import { searchUsers } from "../services/users";
import { getProfileImageUrl } from "../services/profile";

import type { UserSearchResult } from "../services/users";

interface SearchResultsProps {
    query: string;
}

function SearchResults({ query }: SearchResultsProps) {
    const [users, setUsers] = useState<UserSearchResult[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [unauthenticated, setUnauthenticated] = useState(false);
    const location = useLocation();

    useEffect(() => {
        const controller = new AbortController();

        const timeout = window.setTimeout(async () => {
            try {
                const results = await searchUsers(
                    query,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (results === null) {
                    setUnauthenticated(true);
                    return;
                }

                setUsers(results);
            } catch (error) {
                if (controller.signal.aborted) return;

                setError(
                    error instanceof Error
                        ? error.message
                        : "Something went wrong"
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }, 350);

        return () => {
            window.clearTimeout(timeout);
            controller.abort();
        };
    }, [query]);

    if (unauthenticated) {
        return <Navigate to="/login" replace />;
    }

    if (loading) {
        return (
            <p role="status" className="text-neutral-400">
                Searching users...
            </p>
        );
    }

    if (error) {
        return (
            <p role="alert" className="text-red-400">
                {error}
            </p>
        );
    }

    if (users.length === 0) {
        return (
            <div className="rounded-lg border border-neutral-800 p-8 text-center">
                <h2 className="font-medium">
                    No users found
                </h2>

                <p className="mt-2 text-sm text-neutral-400">
                    Try searching for a different username or name.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <p className="text-sm text-neutral-400">
                {users.length} {users.length === 1 ? "result" : "results"}
            </p>

            {users.map((user) => (
                <Link
                    key={user.username}
                    to={`/profile/${encodeURIComponent(user.username)}`}
                    state={{
                        from: location.pathname + location.search,
                    }}
                    className="flex items-center gap-4 rounded-lg border border-neutral-800 p-4 hover:bg-neutral-900 transition-colors"
                >
                    {/* Avatar */}
                    <div className="w-14 h-14 shrink-0 rounded-full bg-orange-500 flex items-center justify-center overflow-hidden text-xl font-bold text-black">
                        {user.avatar_key ? (
                            <img
                                src={getProfileImageUrl(
                                    "avatar",
                                    user.avatar_key,
                                    user.username
                                )}
                                alt=""
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            (user.display_name || user.username)
                                .charAt(0)
                                .toUpperCase()
                        )}
                    </div>

                    {/* User information */}
                    <div className="flex-1 min-w-0">
                        <h2 className="font-medium truncate">
                            {user.display_name || user.username}
                        </h2>

                        <p className="text-sm text-neutral-400">
                            @{user.username}
                        </p>
                    </div>

                    {/* Profile visibility */}
                    {user.is_public === 0 && (
                        <span className="shrink-0 rounded-full border border-neutral-700 px-3 py-1 text-xs text-neutral-400">
                            Private
                        </span>
                    )}
                </Link>
            ))}
        </div>
    );
}

function DiscoverPeople() {
    const [searchParams, setSearchParams] = useSearchParams();

    const query = searchParams.get("q") ?? "";

    function setQuery(value: string) {
        setSearchParams(
            (current) => {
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

    const [authStatus, setAuthStatus] = useState<
        "loading" | "authenticated" | "unauthenticated" | "error"
    >("loading");

    const searchQuery = query.trim();

    // Check authentication
    useEffect(() => {
        let cancelled = false;

        getCurrentUser()
            .then((user) => {
                if (cancelled) return;

                setAuthStatus(
                    user ? "authenticated" : "unauthenticated"
                );
            })
            .catch(() => {
                if (!cancelled) {
                    setAuthStatus("error");
                }
            });

        return () => {
            cancelled = true;
        };
    }, []);

    if (authStatus === "unauthenticated") {
        return <Navigate to="/login" replace />;
    }

    if (authStatus === "loading") {
        return <p role="status">Loading...</p>;
    }

    if (authStatus === "error") {
        return <p role="alert">Unable to verify authentication.</p>;
    }

    return (
        <main className="min-h-screen bg-neutral-950 text-white">
            <div className="max-w-3xl mx-auto p-8">

                <Link to="/" className="text-orange-500">
                    Back to home
                </Link>

                {/* Page heading */}
                <header className="mt-8">
                    <h1 className="text-3xl font-bold">
                        Discover People
                    </h1>

                    <p className="mt-2 text-neutral-400">
                        Find people and discover new cultural perspectives.
                    </p>
                </header>

                {/* Search input */}
                <div className="mt-8">
                    <label
                        htmlFor="user-search"
                        className="block mb-2"
                    >
                        Search users
                    </label>

                    <input
                        id="user-search"
                        type="search"
                        value={query}
                        onChange={(event) =>
                            setQuery(event.target.value)
                        }
                        placeholder="Search by username or display name..."
                        maxLength={50}
                        autoComplete="off"
                        className="w-full rounded-lg border border-neutral-700 bg-neutral-900 p-4 outline-none focus:border-orange-500"
                    />
                </div>

                {/* Search results */}
                <section
                    className="mt-8"
                    aria-label="Search results"
                >
                    {searchQuery.length < 2 ? (
                        <p className="text-sm text-neutral-400">
                            Enter at least 2 characters to find users.
                        </p>
                    ) : (
                        <SearchResults
                            key={searchQuery}
                            query={searchQuery}
                        />
                    )}
                </section>

            </div>
        </main>
    );
}

export default DiscoverPeople;