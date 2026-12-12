import { useEffect, useState } from "react";
import { getProfilePosts } from "../services/posts";
import PostCard from "./PostCard";
import type { Post, PostListResponse } from "../../shared/types/post.types";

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

    // Update publications without reloading the page

    useEffect(() => {
        if (!isOwner) return;

        // Create publication

        function handlePostCreated(event: Event) {
            const post = (event as CustomEvent<Post>).detail;

            if (!post || post.author.username !== username) {
                return;
            }

            setError("");

            if (page !== 1) {
                setData(null);
                setPage(1);
                setRefresh(previous => previous + 1);
                return;
            }

            setData(previous => {
                if (!previous) return previous;

                const exists = previous.results.some(
                    item => item.id === post.id
                );

                const total = previous.total_results +
                    (exists ? 0 : 1);

                return {
                    ...previous,

                    results: [
                        post,
                        ...previous.results.filter(
                            item => item.id !== post.id
                        ),
                    ].slice(0, PAGE_SIZE),

                    total_results: total,
                    total_pages: Math.ceil(total / PAGE_SIZE),
                };
            });

            // Synchronize pagination with the backend

            setRefresh(previous => previous + 1);
        }

        // Edit publication

        function handlePostUpdated(event: Event) {
            const updated = (event as CustomEvent<Post>).detail;

            if (!updated || updated.author.username !== username) {
                return;
            }

            setError("");

            setData(previous => {
                if (!previous) return previous;

                return {
                    ...previous,

                    results: previous.results.map(post =>
                        post.id === updated.id
                            ? updated
                            : post
                    ),
                };
            });

            // Synchronize with the backend

            setRefresh(previous => previous + 1);
        }

        // Delete publication

        function handlePostDeleted(event: Event) {
            const postId = (event as CustomEvent<number>).detail;

            if (!Number.isSafeInteger(postId)) return;

            setError("");

            if (page !== 1) {
                setData(null);
                setPage(1);
                setRefresh(previous => previous + 1);
                return;
            }

            setData(previous => {
                if (!previous) return previous;

                const exists = previous.results.some(
                    post => post.id === postId
                );

                if (!exists) return previous;

                const total = Math.max(
                    0,
                    previous.total_results - 1
                );

                return {
                    ...previous,

                    results: previous.results.filter(
                        post => post.id !== postId
                    ),

                    total_results: total,
                    total_pages: Math.ceil(total / PAGE_SIZE),
                };
            });

            // Fill the page if more publications exist

            setRefresh(previous => previous + 1);
        }

        window.addEventListener(
            "artmosphere:post-created",
            handlePostCreated
        );

        window.addEventListener(
            "artmosphere:post-updated",
            handlePostUpdated
        );

        window.addEventListener(
            "artmosphere:post-deleted",
            handlePostDeleted
        );

        return () => {
            window.removeEventListener(
                "artmosphere:post-created",
                handlePostCreated
            );

            window.removeEventListener(
                "artmosphere:post-updated",
                handlePostUpdated
            );

            window.removeEventListener(
                "artmosphere:post-deleted",
                handlePostDeleted
            );
        };

    }, [isOwner, username, page]);

    // Change page

    function changePage(value: number) {
        setData(null);
        setError("");
        setPage(value);
    }

    // Retry loading publications

    function retry() {
        setError("");
        setRefresh(previous => previous + 1);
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

            {/* Errors */}

            {error && (
                <div className="py-4">

                    <p
                        role="alert"
                        className="text-sm text-red-400"
                    >
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={retry}
                        className="mt-3 cursor-pointer text-sm text-primary hover:text-primary-hover"
                    >
                        Try again
                    </button>

                </div>
            )}

            {data === null ? (

                !error && (

                    /* Loading skeleton */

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

                )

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
                            isOwner={isOwner}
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