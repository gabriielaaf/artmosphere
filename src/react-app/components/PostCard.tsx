import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAlbumDetails, getTrackDetails } from "../services/music";
import { deletePost } from "../services/posts";
import CreatePostModal from "./CreatePostModal";
import type { Post, PostCulturalItem } from "../../shared/types/post.types";
import type { LibraryItemType } from "../../shared/types/library.types";

interface Props {
    post: Post;
    isOwner?: boolean;
}

const categoryLabels: Record<LibraryItemType, string> = {
    movie: "Movie",
    tv_show: "Series",
    album: "Album",
    track: "Track",
    book: "Book",
};

// Get cultural item route

function getItemPath(item: PostCulturalItem): string {
    const id = encodeURIComponent(item.id);

    switch (item.type) {
        case "movie":
            return `/movies/${id}`;

        case "tv_show":
            return `/series/${id}`;

        case "album":
            return `/music/albums/${id}`;

        case "track":
            return `/music/tracks/${id}`;

        case "book":
            return `/books/${id}`;
    }
}

// Format publication date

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

    return new Date(timestamp * 1000).toLocaleDateString(
        "en-GB",
        {
            day: "numeric",
            month: "short",
            year: "numeric",
        }
    );
}

// Associated cultural item

function CulturalAttachment({
    item,
}: {
    item: PostCulturalItem;
}) {
    const [metadata, setMetadata] = useState<{
        title: string;
        imageUrl: string | null;
    } | null>(null);

    const isMusic =
        item.type === "album" ||
        item.type === "track";

    // Retrieve missing Spotify metadata

    useEffect(() => {
        if (!isMusic || (item.title && item.image_url)) {
            return;
        }

        const controller = new AbortController();

        async function loadMetadata() {
            try {
                const result = item.type === "album"
                    ? await getAlbumDetails(
                        item.id,
                        controller.signal
                    )
                    : await getTrackDetails(
                        item.id,
                        controller.signal
                    );

                if (!controller.signal.aborted) {
                    setMetadata({
                        title: result.title,
                        imageUrl: result.image_url,
                    });
                }

            } catch {
                // Keep the original cultural reference
            }
        }

        void loadMetadata();

        return () => controller.abort();

    }, [item.id, item.type, item.title, item.image_url, isMusic]);

    const title =
        metadata?.title ??
        item.title ??
        categoryLabels[item.type];

    const imageUrl =
        metadata?.imageUrl ??
        item.image_url;

    return (
        <div className="mt-4 overflow-hidden rounded-lg border border-border bg-surface">

            <Link
                to={getItemPath(item)}
                className="group flex items-center gap-4 p-4 transition-colors hover:bg-surface-hover"
            >

                {/* Cultural artwork */}

                <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-sm bg-background ${isMusic
                        ? "h-24 w-24"
                        : "h-28 w-20"
                    }`}>

                    {imageUrl ? (

                        <img
                            src={imageUrl}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-contain"
                        />

                    ) : (

                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-8 w-8 text-muted"
                            aria-hidden="true"
                        >
                            <rect
                                x="3"
                                y="3"
                                width="18"
                                height="18"
                                rx="2"
                            />

                            <circle
                                cx="8.5"
                                cy="8.5"
                                r="1.5"
                            />

                            <path d="m21 15-5-5L5 21" />

                        </svg>

                    )}

                </div>

                {/* Cultural information */}

                <div className="min-w-0 flex-1">

                    <p className="text-xs font-medium uppercase tracking-wide text-primary">
                        {categoryLabels[item.type]}
                    </p>

                    <h3 className="mt-2 break-words text-base font-semibold transition-colors group-hover:text-primary">
                        {title}
                    </h3>

                    <span className="mt-3 inline-flex items-center gap-2 text-xs text-muted">

                        View details

                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-4 w-4"
                            aria-hidden="true"
                        >
                            <path d="M5 12h14" />
                            <path d="m12 5 7 7-7 7" />
                        </svg>

                    </span>

                </div>

            </Link>

            {/* Spotify attribution */}

            {isMusic && (

                <a
                    href={`https://open.spotify.com/${item.type}/${encodeURIComponent(item.id)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-end gap-2 border-t border-border px-4 py-2 text-xs text-muted transition-colors hover:text-foreground"
                >

                    Open on

                    <img
                        src="/spotify-logo-white.svg"
                        alt="Spotify"
                        className="h-6 w-auto"
                    />

                </a>

            )}

        </div>
    );
}

// Publication card

export default function PostCard({
    post,
    isOwner = false,
}: Props) {
    const { author } = post;

    const [editing, setEditing] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState("");

    // Delete publication

    async function handleDelete() {
        if (!isOwner || deleting) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete this post? This action cannot be undone."
        );

        if (!confirmed) return;

        setDeleting(true);
        setDeleteError("");

        try {
            await deletePost(post.id);

            window.dispatchEvent(
                new CustomEvent<number>("artmosphere:post-deleted", {
                    detail: post.id,
                })
            );

        } catch (error) {
            setDeleteError(
                error instanceof Error
                    ? error.message
                    : "Unable to delete your post."
            );

        } finally {
            setDeleting(false);
        }
    }

    return (
        <article className="border-b border-border py-5 last:border-b-0">

            {/* Publication author */}

            <header className="flex items-start gap-3">

                <Link
                    to={`/profile/${encodeURIComponent(author.username)}`}
                    aria-label={`View ${author.username}'s profile`}
                    className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-base font-semibold text-black"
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

                <div className="min-w-0 flex-1">

                    <Link
                        to={`/profile/${encodeURIComponent(author.username)}`}
                        className="block truncate text-sm font-semibold transition-colors hover:text-primary"
                    >
                        {author.display_name}
                    </Link>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">

                        <span>
                            @{author.username}
                        </span>

                        <span aria-hidden="true">
                            ·
                        </span>

                        <time
                            dateTime={new Date(
                                post.created_at * 1000
                            ).toISOString()}
                        >
                            {formatDate(post.created_at)}
                        </time>

                        {post.updated_at > post.created_at && (

                            <span>
                                · Edited
                            </span>

                        )}

                    </div>

                </div>

                {/* Publication actions */}

                {isOwner && (

                    <details className="relative shrink-0">

                        <summary
                            aria-label="Post options"
                            className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-md text-muted transition-colors hover:bg-surface hover:text-foreground [&::-webkit-details-marker]:hidden"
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

                        <div className="absolute right-0 top-full z-20 mt-2 w-44 overflow-hidden rounded-md border border-border bg-surface shadow-xl">

                            {/* Edit publication */}

                            <button
                                type="button"
                                disabled={deleting}
                                onClick={event => {
                                    event.currentTarget
                                        .closest("details")
                                        ?.removeAttribute("open");

                                    setDeleteError("");
                                    setEditing(true);
                                }}
                                className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left text-sm text-foreground transition-colors hover:bg-surface-hover disabled:opacity-40"
                            >

                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.7"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                >
                                    <path d="m16 3 5 5L8 21H3v-5L16 3Z" />
                                    <path d="m13 6 5 5" />
                                </svg>

                                Edit post

                            </button>

                            {/* Delete publication */}

                            <button
                                type="button"
                                disabled={deleting}
                                onClick={event => {
                                    event.currentTarget
                                        .closest("details")
                                        ?.removeAttribute("open");

                                    void handleDelete();
                                }}
                                className="flex w-full cursor-pointer items-center gap-3 border-t border-border px-4 py-3 text-left text-sm text-red-400 transition-colors hover:bg-surface-hover disabled:opacity-40"
                            >

                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.7"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                >
                                    <path d="M3 6h18M8 6V3h8v3" />
                                    <path d="m5 6 1 15h12l1-15" />
                                    <path d="M10 10v7M14 10v7" />
                                </svg>

                                {deleting
                                    ? "Deleting..."
                                    : "Delete post"}

                            </button>

                        </div>

                    </details>

                )}

            </header>

            {/* Publication content */}

            {post.content && (

                <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground sm:text-base">
                    {post.content}
                </p>

            )}

            {/* Publication image */}

            {post.image_url && (

                <div className="mt-4 overflow-hidden rounded-lg border border-border">

                    <img
                        src={post.image_url}
                        alt="Publication attachment"
                        loading="lazy"
                        className="max-h-[480px] w-full object-contain"
                    />

                </div>

            )}

            {/* Cultural attachment */}

            {post.item && (

                <CulturalAttachment
                    key={`${post.item.type}:${post.item.id}`}
                    item={post.item}
                />

            )}

            {/* Delete status */}

            {deleting && (

                <p
                    role="status"
                    className="mt-3 text-sm text-muted"
                >
                    Deleting post...
                </p>

            )}

            {/* Delete error */}

            {deleteError && (

                <p
                    role="alert"
                    className="mt-3 text-sm text-red-400"
                >
                    {deleteError}
                </p>

            )}

            {/* Edit publication modal */}

            {editing && isOwner && (

                <CreatePostModal
                    post={post}
                    onClose={() => setEditing(false)}
                />

            )}

        </article>
    );
}