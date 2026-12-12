import { useEffect, useState } from "react";
import { getProfilePosts } from "../services/posts";
import PostCard from "./PostCard";
import type { PostListResponse } from "../../shared/types/post.types";

interface Props {
    username: string;
    isOwner: boolean;
}

const PAGE_SIZE = 10;

export default function ProfilePosts({
    username,
    isOwner,
}: Props) {
    const [data, setData] =
        useState<PostListResponse | null>(null);

    const [page, setPage] = useState(1);
    const [refresh, setRefresh] = useState(0);
    const [error, setError] = useState("");

    // Load profile publications

    useEffect(() => {
        const controller = new AbortController();

        getProfilePosts(
            username,
            page,
            PAGE_SIZE,
            controller.signal
        )
            .then(result => {
                if (!controller.signal.aborted) {
                    setData(result);
                    setError("");
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load posts."
                    );
                }
            });

        return () => controller.abort();

    }, [username, page, refresh]);

    // Refresh when a new publication is created

    useEffect(() => {
        if (!isOwner) return;

        function handlePostCreated() {
            setPage(1);
            setData(null);
            setError("");
            setRefresh(previous => previous + 1);
        }

        window.addEventListener(
            "artmosphere:post-created",
            handlePostCreated
        );

        return () => {
            window.removeEventListener(
                "artmosphere:post-created",
                handlePostCreated
            );
        };

    }, [isOwner]);

    // Change page

    function changePage(value: number) {
        setData(null);
        setError("");
        setPage(value);
    }

    return (
        <section className="mt-8 border-t border-border pt-6">

            {/* Section header */}

            <div className="flex items-center justify-between gap-4">

                <h2 className="text-xl font-semibold">
                    Posts
                </h2>

                {data && (

                    <span className="text-sm text-muted">

                        {data.total_results}{" "}
                        {data.total_results === 1
                            ? "publication"
                            : "publications"}

                    </span>

                )}

            </div>

            {/* Loading and errors */}

            {error ? (

                <div className="py-8">

                    <p
                        role="alert"
                        className="text-sm text-red-400"
                    >
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={() => {
                            setError("");
                            setData(null);
                            setRefresh(previous => previous + 1);
                        }}
                        className="mt-3 cursor-pointer text-sm text-primary hover:text-primary-hover"
                    >
                        Try again
                    </button>

                </div>

            ) : data === null ? (

                <div
                    role="status"
                    aria-label="Loading posts"
                    className="space-y-5 py-5"
                >

                    {Array.from({ length: 2 }, (_, index) => (

                        <div
                            key={index}
                            className="animate-pulse space-y-4"
                        >

                            <div className="flex items-center gap-3">

                                <div className="h-11 w-11 rounded-full bg-surface" />

                                <div className="space-y-2">

                                    <div className="h-3 w-28 rounded bg-surface" />

                                    <div className="h-3 w-20 rounded bg-surface" />

                                </div>

                            </div>

                            <div className="h-24 rounded-md bg-surface" />

                        </div>

                    ))}

                </div>

            ) : data.results.length === 0 ? (

                /* Empty profile */

                <div className="py-10 text-center">

                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="mx-auto h-9 w-9 text-muted"
                        aria-hidden="true"
                    >
                        <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
                    </svg>

                    <h3 className="mt-4 font-medium">
                        No posts yet
                    </h3>

                    <p className="mt-2 text-sm text-muted">

                        {isOwner
                            ? "Share your favorite cultural discoveries with your first post."
                            : "This user hasn't published anything yet."}

                    </p>

                </div>

            ) : (

                /* Publication list */

                <div className="mt-2">

                    {data.results.map(post => (

                        <PostCard
                            key={post.id}
                            post={post}
                        />

                    ))}

                    {/* Pagination */}

                    {data.total_pages > 1 && (

                        <nav
                            aria-label="Publication pages"
                            className="mt-4 flex items-center justify-between border-t border-border pt-4"
                        >

                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => changePage(page - 1)}
                                className="cursor-pointer text-sm text-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                ← Previous
                            </button>

                            <span className="text-xs text-muted">
                                {page} / {data.total_pages}
                            </span>

                            <button
                                type="button"
                                disabled={page >= data.total_pages}
                                onClick={() => changePage(page + 1)}
                                className="cursor-pointer text-sm text-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                Next →
                            </button>

                        </nav>

                    )}

                </div>

            )}

        </section>
    );
}