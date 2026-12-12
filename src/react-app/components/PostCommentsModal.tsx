import { useCallback, useEffect, useId, useRef, useState } from "react";
import { getPostComments, createComment, updateComment, deleteComment } from "../services/posts";
import { getProfileImageUrl } from "../services/profile";
import { POST_MAX_COMMENT_LENGTH } from "../../shared/types/post.types";
import CommentCard from "./CommentCard";
import type { PostComment, PostCommentState } from "../../shared/types/post.types";
import type { Profile } from "../services/profile";

interface Props {
    postId: number;
    viewer: Profile;
    onClose: () => void;
    onChange: (state: PostCommentState) => void;
}

const PAGE_SIZE = 20;

export default function PostCommentsModal({
    postId,
    viewer,
    onClose,
    onChange,
}: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const requestRef = useRef<AbortController | null>(null);
    const pendingRef = useRef(false);

    const titleId = useId();

    // Comments

    const [comments, setComments] = useState<PostComment[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(0);

    // Request state

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [actionError, setActionError] = useState("");

    // Composer state

    const [draft, setDraft] = useState("");
    const [editing, setEditing] = useState<PostComment | null>(null);
    const [editContent, setEditContent] = useState("");

    const content = editing ? editContent : draft;

    const canSubmit =
        !submitting &&
        !loading &&
        content.trim().length > 0 &&
        content.trim().length <= POST_MAX_COMMENT_LENGTH &&
        (!editing || content.trim() !== editing.content);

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

    // Load comments

    const loadPage = useCallback(async (requestedPage: number) => {
        requestRef.current?.abort();

        const controller = new AbortController();

        requestRef.current = controller;

        setLoading(true);
        setLoadError("");

        try {
            const result = await getPostComments(
                postId,
                requestedPage,
                PAGE_SIZE,
                controller.signal
            );

            if (controller.signal.aborted) return;

            if (requestedPage === 1) {

                setComments(result.results);

                onChange({
                    comments_count: result.total_results,
                    latest_comment: result.results[0] ?? null,
                });

            } else {

                setComments(previous => {
                    const existingIds = new Set(
                        previous.map(comment => comment.id)
                    );

                    return [
                        ...previous,
                        ...result.results.filter(
                            comment => !existingIds.has(comment.id)
                        ),
                    ];
                });

            }

            setPage(requestedPage);
            setTotal(result.total_results);
            setTotalPages(result.total_pages);

        } catch (error) {
            if (!controller.signal.aborted) {
                setLoadError(
                    error instanceof Error
                        ? error.message
                        : "Unable to load comments."
                );
            }

        } finally {
            if (!controller.signal.aborted) {
                setLoading(false);
            }
        }
    }, [postId, onChange]);

    // Initial comments request

    useEffect(() => {
        void loadPage(1);

        return () => {
            requestRef.current?.abort();
        };
    }, [loadPage]);

    // Load more comments

    function loadMore() {
        if (loading || submitting || page >= totalPages) return;

        void loadPage(page + 1);
    }

    // Close dialog

    function handleClose() {
        if (pendingRef.current) return;

        onClose();
    }

    // Start editing a comment

    function startEditing(comment: PostComment) {
        if (
            loading ||
            submitting ||
            comment.author.username !== viewer.username
        ) {
            return;
        }

        setEditing(comment);
        setEditContent(comment.content);
        setActionError("");

        inputRef.current?.focus();
    }

    // Cancel comment editing

    function cancelEditing() {
        if (submitting) return;

        setEditing(null);
        setEditContent("");
        setActionError("");
    }

    // Create or update comment

    async function handleSubmit() {
        if (!canSubmit || pendingRef.current) return;

        pendingRef.current = true;

        setSubmitting(true);
        setActionError("");

        try {
            const result = editing
                ? await updateComment(
                    postId,
                    editing.id,
                    { content: content.trim() }
                )
                : await createComment(
                    postId,
                    { content: content.trim() }
                );

            const savedComment = result.comment;

            if (!savedComment) {
                throw new Error("The server did not return the saved comment.");
            }

            if (editing) {

                // Update existing comment

                setComments(previous =>
                    previous.map(comment =>
                        comment.id === savedComment.id
                            ? savedComment
                            : comment
                    )
                );

                setEditing(null);
                setEditContent("");

            } else {

                // Insert newly created comment immediately

                setComments(previous => [
                    savedComment,
                    ...previous.filter(
                        comment => comment.id !== savedComment.id
                    ),
                ]);

                setDraft("");

                listRef.current?.scrollTo({
                    top: 0,
                    behavior: "smooth",
                });

            }

            setTotal(result.comments_count);

            onChange({
                comments_count: result.comments_count,
                latest_comment: result.latest_comment,
            });

            // Synchronize pagination after creating a comment

            if (!editing) {
                await loadPage(1);
            }

        } catch (error) {
            setActionError(
                error instanceof Error
                    ? error.message
                    : "Unable to save your comment."
            );

        } finally {
            pendingRef.current = false;
            setSubmitting(false);
        }
    }

    // Delete comment

    async function handleDelete(comment: PostComment) {
        if (
            pendingRef.current ||
            loading ||
            comment.author.username !== viewer.username
        ) {
            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to delete this comment?"
        );

        if (!confirmed) return;

        pendingRef.current = true;

        setSubmitting(true);
        setActionError("");

        try {
            const result = await deleteComment(
                postId,
                comment.id
            );

            setComments(previous =>
                previous.filter(item => item.id !== comment.id)
            );

            setTotal(result.comments_count);

            if (editing?.id === comment.id) {
                setEditing(null);
                setEditContent("");
            }

            onChange({
                comments_count: result.comments_count,
                latest_comment: result.latest_comment,
            });

            await loadPage(1);

        } catch (error) {
            setActionError(
                error instanceof Error
                    ? error.message
                    : "Unable to delete your comment."
            );

        } finally {
            pendingRef.current = false;
            setSubmitting(false);
        }
    }

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            onCancel={event => {
                event.preventDefault();
                handleClose();
            }}
            className="fixed inset-0 m-auto h-[min(680px,85dvh)] w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-xl border border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/70"
        >

            <div className="flex h-full flex-col">

                {/* Header */}

                <header className="flex shrink-0 items-center justify-between border-b border-border px-6 py-5">

                    <div>

                        <h2 id={titleId} className="text-lg font-semibold">
                            Comments
                        </h2>

                        <p className="mt-1 text-xs text-muted">
                            {total} {total === 1 ? "comment" : "comments"}
                        </p>

                    </div>

                    <button
                        type="button"
                        aria-label="Close comments"
                        disabled={submitting}
                        onClick={handleClose}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center text-muted hover:text-foreground disabled:opacity-40"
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

                {/* Scrollable comments */}

                <div
                    ref={listRef}
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6"
                >

                    {comments.map(comment => (

                        <CommentCard
                            key={comment.id}
                            comment={comment}
                            isOwner={comment.author.username === viewer.username}
                            disabled={submitting || loading}
                            onEdit={() => startEditing(comment)}
                            onDelete={() => void handleDelete(comment)}
                            onOpenProfile={onClose}
                        />

                    ))}

                    {/* Empty state */}

                    {!loading && !loadError && comments.length === 0 && (

                        <div className="flex h-full min-h-40 flex-col items-center justify-center py-10 text-center">

                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-10 w-10 text-muted"
                                aria-hidden="true"
                            >
                                <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" />
                            </svg>

                            <h3 className="mt-4 font-semibold">
                                No comments yet
                            </h3>

                            <p className="mt-2 text-sm text-muted">
                                Be the first to start the conversation.
                            </p>

                        </div>

                    )}

                    {/* Loading */}

                    {loading && (

                        <div
                            role="status"
                            aria-label="Loading comments"
                            className="flex justify-center py-8"
                        >
                            <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-primary" />
                        </div>

                    )}

                    {/* Loading error */}

                    {loadError && (

                        <div className="py-6">

                            <p role="alert" className="text-sm text-red-400">
                                {loadError}
                            </p>

                            <button
                                type="button"
                                disabled={submitting}
                                onClick={() => void loadPage(1)}
                                className="mt-3 cursor-pointer text-sm text-primary hover:text-primary-hover"
                            >
                                Try again
                            </button>

                        </div>

                    )}

                    {/* Load more comments */}

                    {!loading && !loadError && page < totalPages && (

                        <button
                            type="button"
                            disabled={submitting}
                            onClick={loadMore}
                            className="my-4 w-full cursor-pointer py-2 text-center text-sm text-muted transition-colors hover:text-primary disabled:opacity-40"
                        >
                            View more comments
                        </button>

                    )}

                </div>

                {/* Fixed comment composer */}

                <footer className="shrink-0 border-t border-border bg-background px-5 py-4">

                    {/* Editing indicator */}

                    {editing && (

                        <div className="mb-3 flex items-center justify-between gap-3">

                            <span className="text-xs font-medium text-primary">
                                Editing comment
                            </span>

                            <button
                                type="button"
                                disabled={submitting}
                                onClick={cancelEditing}
                                className="cursor-pointer text-xs text-muted hover:text-foreground"
                            >
                                Cancel
                            </button>

                        </div>

                    )}

                    {/* Comment form */}

                    <form
                        onSubmit={event => {
                            event.preventDefault();
                            void handleSubmit();
                        }}
                        className="flex items-center gap-3"
                    >

                        {/* Current user avatar */}

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-semibold text-black">

                            {viewer.avatar_key ? (

                                <img
                                    src={getProfileImageUrl("avatar", viewer.avatar_key)}
                                    alt=""
                                    className="h-full w-full object-cover"
                                />

                            ) : (

                                (viewer.display_name || viewer.username)
                                    .charAt(0)
                                    .toUpperCase()

                            )}

                        </div>

                        {/* Comment input */}

                        <textarea
                            ref={inputRef}
                            rows={1}
                            aria-label={editing ? "Edit comment" : "Write a comment"}
                            value={content}
                            maxLength={POST_MAX_COMMENT_LENGTH}
                            disabled={submitting}
                            onChange={event => {
                                if (editing) {
                                    setEditContent(event.target.value);
                                } else {
                                    setDraft(event.target.value);
                                }

                                setActionError("");
                            }}
                            onKeyDown={event => {
                                if (
                                    event.key === "Enter" &&
                                    !event.shiftKey &&
                                    !event.nativeEvent.isComposing
                                ) {
                                    event.preventDefault();
                                    void handleSubmit();
                                }
                            }}
                            placeholder="Write a comment..."
                            className="max-h-28 min-h-10 min-w-0 flex-1 resize-none rounded-md border border-border bg-surface px-3 py-2 text-sm leading-relaxed outline-none placeholder:text-muted focus:border-primary disabled:opacity-50"
                        />

                        {/* Submit comment */}

                        <button
                            type="submit"
                            disabled={!canSubmit}
                            className="shrink-0 cursor-pointer px-1 text-sm font-semibold text-primary transition-colors hover:text-primary-hover disabled:cursor-not-allowed disabled:opacity-30"
                        >
                            {submitting
                                ? "Saving..."
                                : editing
                                    ? "Save"
                                    : "Post"}
                        </button>

                    </form>

                    {content.length > 800 && (

                        <p className="mt-2 text-right text-xs text-muted">
                            {content.length} / {POST_MAX_COMMENT_LENGTH}
                        </p>

                    )}

                    {actionError && (

                        <p role="alert" className="mt-3 text-xs text-red-400">
                            {actionError}
                        </p>

                    )}

                </footer>

            </div>

        </dialog>
    );
}