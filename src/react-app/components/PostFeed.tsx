import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getFollowingFeed, getForYouFeed } from "../services/posts";
import PostCard from "./PostCard";
import type { PostFeedResponse } from "../../shared/types/post.types";

const PAGE_SIZE = 10;

interface Props {
    feed: "for-you" | "following";
}

export default function PostFeed({ feed }: Props) {
    const [data, setData] = useState<PostFeedResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const requestRef = useRef<AbortController | null>(null);
    const sentinelRef = useRef<HTMLDivElement | null>(null);

    const isFollowing = feed === "following";

    // Load feed publications

    const loadPosts = useCallback(async (cursor: string | null = null) => {
        if (requestRef.current) return;

        const controller = new AbortController();

        requestRef.current = controller;

        setLoading(true);
        setError("");

        try {
            const getFeed = feed === "following"
                ? getFollowingFeed
                : getForYouFeed;

            const result = await getFeed(
                cursor,
                PAGE_SIZE,
                controller.signal
            );

            if (controller.signal.aborted) return;

            setData(previous => {
                if (cursor === null || previous === null) {
                    return result;
                }

                const existingIds = new Set(
                    previous.results.map(post => post.id)
                );

                return {
                    results: [
                        ...previous.results,
                        ...result.results.filter(
                            post => !existingIds.has(post.id)
                        ),
                    ],

                    next_cursor: result.next_cursor,
                };
            });

        } catch (error) {
            if (!controller.signal.aborted) {
                setError(
                    error instanceof Error
                        ? error.message
                        : "Unable to load your feed."
                );
            }

        } finally {
            if (requestRef.current === controller) {
                requestRef.current = null;

                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }
    }, [feed]);

    // Load initial feed

    useEffect(() => {
        void loadPosts();

        return () => {
            requestRef.current?.abort();
            requestRef.current = null;
        };
    }, [loadPosts]);

    const posts = data?.results ?? [];
    const nextCursor = data?.next_cursor ?? null;

    // Automatically load the next page

    useEffect(() => {
        const sentinel = sentinelRef.current;

        if (
            !sentinel ||
            loading ||
            error ||
            nextCursor === null
        ) {
            return;
        }

        const observer = new IntersectionObserver(
            entries => {
                if (entries.some(entry => entry.isIntersecting)) {
                    observer.disconnect();

                    void loadPosts(nextCursor);
                }
            },
            {
                root: null,
                rootMargin: "0px 0px 400px 0px",
                threshold: 0,
            }
        );

        observer.observe(sentinel);

        return () => observer.disconnect();

    }, [loading, error, nextCursor, loadPosts]);

    return (
        <div>

            {/* Publications */}

            {posts.map(post => (
                <PostCard
                    key={post.id}
                    post={post}
                    isOwner={false}
                />
            ))}

            {/* Loading indicator */}

            {loading && (

                <div
                    role="status"
                    aria-label="Loading publications"
                    className="flex justify-center py-10"
                >
                    <div className="h-7 w-7 animate-spin rounded-full border-2 border-border border-t-primary" />
                </div>

            )}

            {/* Error state */}

            {error && (

                <div className="py-8 text-center">

                    <p role="alert" className="text-sm text-red-400">
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={() => void loadPosts(nextCursor)}
                        className="mt-4 cursor-pointer text-sm font-medium text-primary hover:text-primary-hover"
                    >
                        Try again
                    </button>

                </div>

            )}

            {/* Empty feed */}

            {!loading && !error && data && posts.length === 0 && (

                <div className="border-b border-border py-12 text-center">

                    <h2 className="text-lg font-semibold">
                        Your feed is quiet for now
                    </h2>

                    <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">
                        {isFollowing
                            ? "Follow people who share your interests and discover what they are watching, reading and listening to."
                            : "There are no publications matching your cultural interests yet. Explore new interests and connect with other people."}
                    </p>

                    {isFollowing ? (

                        <Link
                            to="/discover/people"
                            className="mt-5 inline-block text-sm font-medium text-primary transition-colors hover:text-primary-hover"
                        >
                            Discover people
                        </Link>

                    ) : (

                        <Link
                            to="/preferences"
                            className="mt-5 inline-block text-sm font-medium text-primary transition-colors hover:text-primary-hover"
                        >
                            Edit interests
                        </Link>

                    )}

                </div>

            )}

            {/* Infinite scroll sentinel */}

            {!loading && !error && nextCursor !== null && (

                <div
                    ref={sentinelRef}
                    className="h-1"
                    aria-hidden="true"
                />

            )}

            {/* End of feed */}

            {!loading && !error && posts.length > 0 && nextCursor === null && (

                <p className="py-8 text-center text-xs text-muted">
                    You're all caught up.
                </p>

            )}

        </div>
    );
}