import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { followUser } from "../services/follow";
import { getProfileImageUrl } from "../services/profile";
import { getSuggestedUsers } from "../services/users";
import type { SuggestedUser } from "../services/users";
import type { Profile } from "../services/profile";

interface UserSuggestionsProps {
    profile: Profile;
}

export default function UserSuggestions({
    profile,
}: UserSuggestionsProps) {
    const [users, setUsers] = useState<SuggestedUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [following, setFollowing] = useState<string[]>([]);

    useEffect(() => {
        const controller = new AbortController();

        getSuggestedUsers(controller.signal)
            .then(result => {
                if (!controller.signal.aborted) {
                    setUsers(result);
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setError("Unable to load suggestions.");
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, []);

    async function handleFollow(username: string) {
        if (following.includes(username)) return;

        setFollowing(previous => [...previous, username]);

        try {
            const status = await followUser(username);

            if (status === "accepted" || status === "pending") {
                setUsers(previous =>
                    previous.filter(user => user.username !== username)
                );
            } else {
                setError("Unable to follow this user.");
            }
        } catch {
            setError("Unable to follow this user.");
        } finally {
            setFollowing(previous =>
                previous.filter(value => value !== username)
            );
        }
    }

    return (
        <aside
            aria-label="Suggested people"
            className="w-full"
        >
            {/* Current user */}

            <Link
                to="/profile"
                className="mb-8 flex items-center gap-3"
            >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-hover text-sm font-semibold">
                    {profile.avatar_key ? (
                        <img
                            src={getProfileImageUrl(
                                "avatar",
                                profile.avatar_key
                            )}
                            alt=""
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        (profile.display_name || profile.username)
                            .charAt(0)
                            .toUpperCase()
                    )}
                </div>

                <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                        {profile.username}
                    </p>

                    <p className="truncate text-xs text-muted">
                        {profile.display_name || profile.username}
                    </p>
                </div>
            </Link>

            {/* Suggestions heading */}

            <div className="mb-5 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-muted">
                    Suggested for you
                </h2>

                <Link
                    to="/search"
                    className="text-xs font-medium transition-colors hover:text-primary"
                >
                    Search
                </Link>
            </div>

            {/* Loading */}

            {loading && (
                <p role="status" className="text-xs text-muted">
                    Finding people with similar interests...
                </p>
            )}

            {/* Error */}

            {error && (
                <p role="alert" className="mb-3 text-xs text-red-400">
                    {error}
                </p>
            )}

            {/* Empty */}

            {!loading && !error && users.length === 0 && (
                <p className="text-xs leading-relaxed text-muted">
                    No suggestions yet. Explore more cultural interests
                    to find people with similar tastes.
                </p>
            )}

            {/* Suggested users */}

            <div className="space-y-5">
                {users.map(user => (
                    <div
                        key={user.username}
                        className="flex min-w-0 items-center gap-3"
                    >
                        {/* Avatar */}

                        <Link
                            to={`/profile/${encodeURIComponent(user.username)}`}
                            className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-hover text-xs font-medium"
                        >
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
                        </Link>

                        {/* User information */}

                        <Link
                            to={`/profile/${encodeURIComponent(user.username)}`}
                            className="min-w-0 flex-1"
                        >
                            <p className="truncate text-xs font-semibold hover:text-primary">
                                {user.username}
                            </p>

                            <p className="truncate text-xs text-muted">
                                {user.shared_interests} shared{" "}
                                {user.shared_interests === 1
                                    ? "interest"
                                    : "interests"}
                            </p>
                        </Link>

                        {/* Follow */}

                        <button
                            type="button"
                            onClick={() => handleFollow(user.username)}
                            disabled={following.includes(user.username)}
                            className="shrink-0 cursor-pointer text-xs font-semibold text-primary transition-colors hover:text-primary-hover disabled:cursor-default disabled:opacity-50"
                        >
                            {following.includes(user.username)
                                ? "Following..."
                                : "Follow"}
                        </button>
                    </div>
                ))}
            </div>

            {/* Footer */}

            <p className="mt-10 text-xs leading-relaxed text-muted/70">
                Discover people who share your taste in movies,
                series, music, and books.
            </p>
        </aside>
    );
}