import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getPostLikes } from "../services/posts";
import type { PostLikeListResponse } from "../../shared/types/post.types";

interface Props {
    postId: number;
    onClose: () => void;
}

const PAGE_SIZE = 20;

export default function PostLikesModal({
    postId,
    onClose,
}: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    const [data, setData] = useState<PostLikeListResponse | null>(null);
    const [page, setPage] = useState(1);
    const [error, setError] = useState("");
    const [refresh, setRefresh] = useState(0);

    // Open native dialog

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) return;

        if (!dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog.open) {
                dialog.close();
            }
        };
    }, []);

    // Load publication likes

    useEffect(() => {
        const controller = new AbortController();

        getPostLikes(
            postId,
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
                            : "Unable to load likes."
                    );
                }
            });

        return () => controller.abort();

    }, [postId, page, refresh]);

    // Change page

    function changePage(value: number) {
        setData(null);
        setError("");
        setPage(value);
    }

    // Retry request

    function retry() {
        setData(null);
        setError("");
        setRefresh(previous => previous + 1);
    }

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            onCancel={event => {
                event.preventDefault();
                onClose();
            }}
            className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-xl border border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/70"
        >

            {/* Header */}

            <header className="flex items-center justify-between border-b border-border px-6 py-5">

                <h2 id={titleId} className="text-lg font-semibold">
                    Likes
                </h2>

                <button
                    type="button"
                    aria-label="Close"
                    onClick={onClose}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center text-muted hover:text-foreground"
                >
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        className="h-5 w-5"
                        aria-hidden="true"
                    >
                        <path d="m6 6 12 12M18 6 6 18" />
                    </svg>
                </button>

            </header>

            {/* User list */}

            <div className="max-h-[55dvh] overflow-y-auto">

                {error ? (

                    <div className="px-6 py-8">

                        <p role="alert" className="text-sm text-red-400">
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

                ) : data === null ? (

                    <div
                        role="status"
                        aria-label="Loading likes"
                        className="flex justify-center py-10"
                    >
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-primary" />
                    </div>

                ) : data.results.length === 0 ? (

                    <div className="px-6 py-10 text-center">

                        <p className="font-medium">
                            No likes yet
                        </p>

                        <p className="mt-2 text-sm text-muted">
                            Be the first to like this post.
                        </p>

                    </div>

                ) : (

                    data.results.map(({ user }) => (

                        <Link
                            key={user.user_id}
                            to={`/profile/${encodeURIComponent(user.username)}`}
                            onClick={onClose}
                            className="flex items-center gap-3 border-b border-border px-6 py-4 transition-colors last:border-b-0 hover:bg-surface"
                        >

                            {/* User avatar */}

                            <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-semibold text-black">

                                {user.avatar_url ? (

                                    <img
                                        src={user.avatar_url}
                                        alt=""
                                        loading="lazy"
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

                                <p className="truncate text-sm font-semibold">
                                    {user.display_name || user.username}
                                </p>

                                <p className="mt-1 truncate text-xs text-muted">
                                    @{user.username}
                                </p>

                            </div>

                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.7"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-5 w-5 text-muted"
                                aria-hidden="true"
                            >
                                <path d="m9 18 6-6-6-6" />
                            </svg>

                        </Link>

                    ))

                )}

            </div>

            {/* Pagination */}

            {data && data.total_pages > 1 && (

                <nav
                    aria-label="Like pages"
                    className="flex items-center justify-between border-t border-border px-6 py-4"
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

        </dialog>
    );
}