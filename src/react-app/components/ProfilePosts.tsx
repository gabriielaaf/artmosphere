import { useEffect, useState } from "react";
import { getProfilePosts } from "../services/posts";
import PostCard from "./PostCard";
import type { Post, PostListResponse } from "../../shared/types/post.types";

interface Props {
    username: string;
    isOwner: boolean;
}

const PAGE_SIZE = 12;

export default function ProfilePosts({ username, isOwner }: Props) {
    const [data, setData] = useState<PostListResponse | null>(null);
    const [page, setPage] = useState(1);
    const [refresh, setRefresh] = useState(0);
    const [error, setError] = useState("");

    const [selectedPostId, setSelectedPostId] = useState<number | null>(null);

    const selectedPost =
        data?.results.find(post => post.id === selectedPostId) ?? null;

    // ==========================================
    // LOAD POSTS
    // ==========================================

    useEffect(() => {
        const controller = new AbortController();

        setData(null);
        setError("");

        getProfilePosts(username, page, PAGE_SIZE, controller.signal)
            .then(result => {
                if (controller.signal.aborted) return;

                setData(result);
            })
            .catch(error => {
                if (controller.signal.aborted) return;

                setError(
                    error instanceof Error
                        ? error.message
                        : "Unable to load publications."
                );
            });

        return () => controller.abort();
    }, [username, page, refresh]);

    // ==========================================
    // SYNCHRONIZE POSTS
    // ==========================================

    useEffect(() => {
        if (!isOwner) return;

        function handlePostCreated(event: Event) {
            const post = (event as CustomEvent<Post>).detail;

            if (!post || post.author.username !== username) return;

            setSelectedPostId(null);

            if (page !== 1) {
                setPage(1);
            } else {
                setRefresh(value => value + 1);
            }
        }

        function handlePostUpdated(event: Event) {
            const updated = (event as CustomEvent<Post>).detail;

            if (!updated || updated.author.username !== username) return;

            setData(current => {
                if (!current) return current;

                return {
                    ...current,
                    results: current.results.map(post =>
                        post.id === updated.id ? updated : post
                    ),
                };
            });

            setRefresh(value => value + 1);
        }

        function handlePostDeleted(event: Event) {
            const postId = (event as CustomEvent<number>).detail;

            if (!Number.isSafeInteger(postId)) return;

            setSelectedPostId(current =>
                current === postId ? null : current
            );

            setRefresh(value => value + 1);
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
    }, [username, isOwner, page]);

    // ==========================================
    // POST MODAL
    // ==========================================

    useEffect(() => {
        if (!selectedPost) return;

        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setSelectedPostId(null);
            }
        }

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [selectedPost]);

    // ==========================================
    // PAGINATION
    // ==========================================

    function changePage(nextPage: number) {
        setSelectedPostId(null);
        setPage(nextPage);
    }

    function retry() {
        setRefresh(value => value + 1);
    }

    // ==========================================
    // RENDER
    // ==========================================

    return (
        <section className="w-full pt-7">

            {/* Loading */}

            {!data && !error && (
                <div
                    role="status"
                    aria-label="Loading publications"
                    className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4"
                >
                    {Array.from({ length: 8 }, (_, index) => (
                        <div
                            key={index}
                            className="aspect-square animate-pulse rounded-lg bg-surface"
                        />
                    ))}
                </div>
            )}

            {/* Error */}

            {error && (
                <div className="py-12 text-center">
                    <p role="alert" className="text-sm text-red-400">
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={retry}
                        className="mt-4 cursor-pointer text-sm font-medium text-primary hover:text-primary-hover"
                    >
                        Try again
                    </button>
                </div>
            )}

            {/* Empty profile */}

            {data && !error && data.results.length === 0 && (
                <div className="py-20 text-center">

                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-border bg-surface text-primary">
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            className="h-7 w-7"
                            aria-hidden="true"
                        >
                            <rect x="3" y="3" width="7" height="7" rx="1" />
                            <rect x="14" y="3" width="7" height="7" rx="1" />
                            <rect x="3" y="14" width="7" height="7" rx="1" />
                            <rect x="14" y="14" width="7" height="7" rx="1" />
                        </svg>
                    </div>

                    <h2 className="mt-5 text-lg font-semibold">
                        No publications yet
                    </h2>

                    <p className="mt-2 text-sm text-muted">
                        {isOwner
                            ? "Your cultural discoveries will appear here."
                            : "This user hasn't shared any publications yet."}
                    </p>

                </div>
            )}

            {/* ==================================
                PUBLICATIONS GRID
            ================================== */}

            {data && !error && data.results.length > 0 && (
                <>
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4 xl:gap-4">

                        {data.results.map(post => {
                            const imageUrl =
                                post.image_url ?? post.item?.image_url ?? null;

                            return (
                                <button
                                    key={post.id}
                                    type="button"
                                    onClick={() => setSelectedPostId(post.id)}
                                    aria-label={`Open publication by @${post.author.username}`}
                                    className="group relative aspect-square cursor-pointer overflow-hidden rounded-lg border border-border/60 bg-surface text-left transition-all duration-300 hover:border-primary/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                                >

                                    {/* Publication image */}

                                    {imageUrl ? (
                                        <img
                                            src={imageUrl}
                                            alt=""
                                            loading="lazy"
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-surface to-background p-5">

                                            <p className="line-clamp-6 break-words text-center text-sm leading-relaxed text-foreground sm:text-base">
                                                {post.content || "Cultural publication"}
                                            </p>

                                        </div>
                                    )}

                                    {/* Subtle bottom gradient */}

                                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/50 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />

                                    {/* Hover information */}

                                    <div className="absolute inset-0 flex items-center justify-center gap-6 bg-black/55 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">

                                        {/* Likes */}

                                        <span className="flex items-center gap-2 text-sm font-semibold text-white">

                                            <svg
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="1.8"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className="h-5 w-5"
                                                aria-hidden="true"
                                            >
                                                <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
                                            </svg>

                                            {post.likes_count}

                                        </span>

                                        {/* Comments */}

                                        <span className="flex items-center gap-2 text-sm font-semibold text-white">

                                            <svg
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="1.8"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className="h-5 w-5"
                                                aria-hidden="true"
                                            >
                                                <path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.6A8.5 8.5 0 1 1 21 11.5Z" />
                                            </svg>

                                            {post.comments_count}

                                        </span>

                                    </div>

                                </button>
                            );
                        })}

                    </div>

                    {/* ==================================
                        PAGINATION
                    ================================== */}

                    {data.total_pages > 1 && (
                        <nav
                            aria-label="Publication pages"
                            className="mt-9 flex items-center justify-between border-t border-border pt-5"
                        >

                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => changePage(page - 1)}
                                className="cursor-pointer text-sm text-muted transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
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
                                className="cursor-pointer text-sm text-muted transition-colors hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                            >
                                Next →
                            </button>

                        </nav>
                    )}
                </>
            )}

            {/* ==================================
                PUBLICATION MODAL
            ================================== */}

            {selectedPost && (
                <div
                    className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm sm:p-8"
                    onMouseDown={event => {
                        if (event.target === event.currentTarget) {
                            setSelectedPostId(null);
                        }
                    }}
                >

                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Publication details"
                        className="relative max-h-[90dvh] w-full max-w-[680px] overflow-y-auto rounded-xl border border-border bg-background p-4 shadow-2xl sm:p-6"
                    >

                        <button
                            type="button"
                            onClick={() => setSelectedPostId(null)}
                            aria-label="Close publication"
                            className="absolute right-3 top-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-surface text-xl text-foreground transition-colors hover:bg-surface-hover"
                        >
                            ×
                        </button>

                        <div className="pt-8">
                            <PostCard
                                post={selectedPost}
                                isOwner={isOwner}
                            />
                        </div>

                    </div>

                </div>
            )}

        </section>
    );
}