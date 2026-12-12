import { Link } from "react-router-dom";
import type { PostComment } from "../../shared/types/post.types";

interface Props {
    comment: PostComment;
    isOwner: boolean;
    disabled: boolean;
    onEdit: () => void;
    onDelete: () => void;
    onOpenProfile: () => void;
}

// Format comment date

function formatDate(timestamp: number): string {
    const seconds = Math.max(
        0,
        Math.floor(Date.now() / 1000 - timestamp)
    );

    if (seconds < 60) return "Just now";

    const minutes = Math.floor(seconds / 60);

    if (minutes < 60) return `${minutes}m ago`;

    const hours = Math.floor(minutes / 60);

    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);

    if (days < 7) return `${days}d ago`;

    return new Date(timestamp * 1000).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}

export default function CommentCard({
    comment,
    isOwner,
    disabled,
    onEdit,
    onDelete,
    onOpenProfile,
}: Props) {
    const { author } = comment;

    const profilePath =
        `/profile/${encodeURIComponent(author.username)}`;

    return (
        <article className="flex items-start gap-3 py-4">

            {/* Author avatar */}

            <Link
                to={profilePath}
                onClick={onOpenProfile}
                aria-label={`View ${author.username}'s profile`}
                className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-sm font-semibold text-black"
            >

                {author.avatar_url ? (

                    <img
                        src={author.avatar_url}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                    />

                ) : (

                    (author.display_name || author.username)
                        .charAt(0)
                        .toUpperCase()

                )}

            </Link>

            {/* Comment content */}

            <div className="min-w-0 flex-1">

                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">

                    <Link
                        to={profilePath}
                        onClick={onOpenProfile}
                        className="mr-2 font-semibold hover:text-primary"
                    >
                        {author.username}
                    </Link>

                    {comment.content}

                </p>

                <div className="mt-1 flex items-center gap-2 text-xs text-muted">

                    <time dateTime={new Date(comment.created_at * 1000).toISOString()}>
                        {formatDate(comment.created_at)}
                    </time>

                    {comment.updated_at > comment.created_at && (
                        <span>· Edited</span>
                    )}

                </div>

            </div>

            {/* Comment actions */}

            {isOwner && (

                <details className="relative shrink-0">

                    <summary
                        aria-label="Comment options"
                        className="flex h-7 w-7 cursor-pointer list-none items-center justify-center text-muted hover:text-foreground [&::-webkit-details-marker]:hidden"
                    >

                        <svg
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            className="h-5 w-5"
                            aria-hidden="true"
                        >
                            <circle cx="5" cy="12" r="1.7" />
                            <circle cx="12" cy="12" r="1.7" />
                            <circle cx="19" cy="12" r="1.7" />
                        </svg>

                    </summary>

                    <div className="absolute right-0 top-full z-20 mt-1 w-40 overflow-hidden rounded-md border border-border bg-surface shadow-xl">

                        <button
                            type="button"
                            disabled={disabled}
                            onClick={event => {
                                event.currentTarget
                                    .closest("details")
                                    ?.removeAttribute("open");

                                onEdit();
                            }}
                            className="block w-full cursor-pointer px-4 py-3 text-left text-sm hover:bg-surface-hover disabled:opacity-40"
                        >
                            Edit comment
                        </button>

                        <button
                            type="button"
                            disabled={disabled}
                            onClick={event => {
                                event.currentTarget
                                    .closest("details")
                                    ?.removeAttribute("open");

                                onDelete();
                            }}
                            className="block w-full cursor-pointer border-t border-border px-4 py-3 text-left text-sm text-red-400 hover:bg-surface-hover disabled:opacity-40"
                        >
                            Delete comment
                        </button>

                    </div>

                </details>

            )}

        </article>
    );
}