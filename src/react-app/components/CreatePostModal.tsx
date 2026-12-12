import { useEffect, useRef, useState } from "react";
import { createPost } from "../services/posts";
import { searchMovies } from "../services/movies";
import { searchSeries } from "../services/series";
import { searchMusic, formatArtists } from "../services/music";
import { searchBooks, formatAuthors } from "../services/books";
import { getProfileImageUrl } from "../services/profile";
import { POST_MAX_CONTENT_LENGTH } from "../../shared/types/post.types";
import type { PostCulturalReference } from "../../shared/types/post.types";
import type { LibraryItemType } from "../../shared/types/library.types";
import type { Profile } from "../services/profile";

interface Props {
    profile: Profile;
    onClose: () => void;
}

interface SearchResult extends PostCulturalReference {
    title: string;
    subtitle: string;
    imageUrl: string | null;
    externalUrl?: string;
}

const categories: {
    value: LibraryItemType;
    label: string;
}[] = [
        { value: "movie", label: "Movies" },
        { value: "tv_show", label: "Series" },
        { value: "album", label: "Albums" },
        { value: "track", label: "Tracks" },
        { value: "book", label: "Books" },
    ];

// Search cultural content

async function searchCulturalItems(
    category: LibraryItemType,
    query: string,
    signal: AbortSignal
): Promise<SearchResult[]> {

    if (category === "movie") {
        const response = await searchMovies(query, 1, signal);

        return response.results.map(item => ({
            type: item.type,
            id: String(item.id),
            title: item.title,
            subtitle: item.release_date?.slice(0, 4) ?? "Movie",
            imageUrl: item.image_url,
        }));
    }

    if (category === "tv_show") {
        const response = await searchSeries(query, 1, signal);

        return response.results.map(item => ({
            type: item.type,
            id: String(item.id),
            title: item.title,
            subtitle: item.release_date?.slice(0, 4) ?? "Series",
            imageUrl: item.image_url,
        }));
    }

    if (category === "book") {
        const response = await searchBooks(
            { query },
            1,
            signal
        );

        return response.results.map(item => ({
            type: item.type,
            id: item.id,
            title: item.title,
            subtitle: formatAuthors(item.authors),
            imageUrl: item.image_url,
        }));
    }

    const response = await searchMusic(
        category === "album" ? "albums" : "tracks",
        query,
        1,
        signal
    );

    return response.results.flatMap(item => {
        if (item.type !== "album" && item.type !== "track") {
            return [];
        }

        return [{
            type: item.type,
            id: item.id,
            title: item.title,
            subtitle: formatArtists(item.artists),
            imageUrl: item.image_url,
            externalUrl: item.spotify_url,
        }];
    });
}

// Cultural item preview

function ItemPreview({ item }: { item: SearchResult }) {
    return (
        <div className="flex min-w-0 items-center gap-3">

            <div className="flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-background">

                {item.imageUrl ? (
                    <img
                        src={item.imageUrl}
                        alt=""
                        className="h-full w-full object-contain"
                        loading="lazy"
                    />
                ) : (
                    <span className="text-xl text-muted">
                        ♫
                    </span>
                )}

            </div>

            <div className="min-w-0">

                <p className="truncate text-sm font-medium text-foreground">
                    {item.title}
                </p>

                <p className="mt-1 truncate text-xs text-muted">
                    {item.subtitle}
                </p>

            </div>

        </div>
    );
}

// Create post modal

export default function CreatePostModal({
    profile,
    onClose,
}: Props) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    const [content, setContent] = useState("");

    const [category, setCategory] =
        useState<LibraryItemType>("movie");

    const [query, setQuery] = useState("");

    const [results, setResults] =
        useState<SearchResult[] | null>(null);

    const [selected, setSelected] =
        useState<SearchResult | null>(null);

    const [searchError, setSearchError] = useState("");
    const [publishError, setPublishError] = useState("");

    const [publishing, setPublishing] = useState(false);
    const [published, setPublished] = useState(false);

    const canPublish =
        !publishing &&
        !published &&
        (
            content.trim().length > 0 ||
            selected !== null
        ) &&
        content.trim().length <= POST_MAX_CONTENT_LENGTH;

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

    // Search with debounce

    useEffect(() => {
        const normalized = query.trim();

        if (normalized.length < 2 || selected) {
            return;
        }

        const controller = new AbortController();

        const timeout = window.setTimeout(async () => {
            try {
                const items = await searchCulturalItems(
                    category,
                    normalized,
                    controller.signal
                );

                if (!controller.signal.aborted) {
                    setResults(items.slice(0, 10));
                }

            } catch (error) {
                if (!controller.signal.aborted) {
                    setSearchError(
                        error instanceof Error
                            ? error.message
                            : "Unable to search cultural items."
                    );
                }
            }
        }, 400);

        return () => {
            window.clearTimeout(timeout);
            controller.abort();
        };
    }, [category, query, selected]);

    // Change search category

    function changeCategory(value: LibraryItemType) {
        if (value === category || publishing) return;

        setCategory(value);
        setQuery("");
        setResults(null);
        setSearchError("");
    }

    // Update search query

    function changeQuery(value: string) {
        setQuery(value);
        setResults(null);
        setSearchError("");
    }

    // Select cultural item

    function selectItem(item: SearchResult) {
        setSelected(item);
        setQuery("");
        setResults(null);
        setSearchError("");
        setPublishError("");
    }

    // Remove cultural attachment

    function removeItem() {
        setSelected(null);
        setQuery("");
        setResults(null);
        setSearchError("");
    }

    // Close dialog

    function handleClose() {
        if (publishing) return;

        onClose();
    }

    // Publish

    async function handlePublish() {
        if (!canPublish) return;

        setPublishing(true);
        setPublishError("");

        try {
            await createPost({
                content: content.trim(),
                item: selected
                    ? {
                        type: selected.type,
                        id: selected.id,
                    }
                    : null,
            });

            window.dispatchEvent(
                new Event("artmosphere:post-created")
            );

            setPublished(true);

        } catch (error) {
            setPublishError(
                error instanceof Error
                    ? error.message
                    : "Unable to publish your post."
            );

        } finally {
            setPublishing(false);
        }
    }

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="create-post-title"
            onCancel={event => {
                event.preventDefault();
                handleClose();
            }}
            className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[680px] overflow-y-auto rounded-xl border border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/70"
        >

            {/* Header */}

            <header className="flex items-center justify-between border-b border-border px-6 py-5">

                <h2
                    id="create-post-title"
                    className="font-brand text-xl font-semibold"
                >
                    Create post
                </h2>

                <button
                    type="button"
                    aria-label="Close"
                    disabled={publishing}
                    onClick={handleClose}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center text-muted transition-colors hover:text-foreground disabled:opacity-40"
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

            {published ? (

                /* Publication confirmation */

                <div className="px-8 py-12 text-center">

                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">

                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-7 w-7"
                            aria-hidden="true"
                        >
                            <path d="m5 12 4 4L19 6" />
                        </svg>

                    </div>

                    <h3
                        role="status"
                        className="mt-5 text-xl font-semibold"
                    >
                        Post published!
                    </h3>

                    <p className="mt-2 text-sm text-muted">
                        Your post has been published successfully.
                    </p>

                    <button
                        type="button"
                        onClick={handleClose}
                        className="mt-7 cursor-pointer rounded-md bg-primary px-8 py-3 text-sm font-semibold text-black transition-colors hover:bg-primary-hover"
                    >
                        Done
                    </button>

                </div>

            ) : (

                <form
                    onSubmit={event => {
                        event.preventDefault();
                        void handlePublish();
                    }}
                >

                    <div className="space-y-6 p-6">

                        {/* Author */}

                        <div className="flex items-center gap-3">

                            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-lg font-semibold text-black">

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

                                <p className="truncate font-semibold">
                                    {profile.display_name || profile.username}
                                </p>

                                <p className="text-sm text-muted">
                                    @{profile.username}
                                </p>

                                <p className="mt-1 text-xs text-muted">
                                    {profile.is_public
                                        ? "Public post"
                                        : "Visible to approved followers"}
                                </p>

                            </div>

                        </div>

                        {/* Post content */}

                        <div>

                            <label
                                htmlFor="post-content"
                                className="sr-only"
                            >
                                Post content
                            </label>

                            <textarea
                                id="post-content"
                                value={content}
                                maxLength={POST_MAX_CONTENT_LENGTH}
                                disabled={publishing}
                                onChange={event => {
                                    setContent(event.target.value);
                                    setPublishError("");
                                }}
                                placeholder="What would you like to share?"
                                className="min-h-36 w-full resize-y rounded-md border border-border bg-surface px-4 py-3 text-base leading-relaxed outline-none transition-colors placeholder:text-muted focus:border-primary disabled:opacity-60"
                            />

                            <p className="mt-2 text-right text-xs text-muted">
                                {content.length} / {POST_MAX_CONTENT_LENGTH}
                            </p>

                        </div>

                        {/* Cultural attachment */}

                        <section className="border-t border-border pt-5">

                            <div className="flex items-center justify-between gap-3">

                                <h3 className="text-sm font-semibold">
                                    Attach cultural content
                                </h3>

                                <span className="text-xs text-muted">
                                    Optional
                                </span>

                            </div>

                            {selected ? (

                                /* Selected cultural item */

                                <div className="mt-4 rounded-md border border-border bg-surface p-3">

                                    <div className="flex items-center justify-between gap-3">

                                        <ItemPreview item={selected} />

                                        <button
                                            type="button"
                                            aria-label="Remove attached item"
                                            disabled={publishing}
                                            onClick={removeItem}
                                            className="shrink-0 cursor-pointer p-2 text-muted transition-colors hover:text-red-400 disabled:opacity-40"
                                        >
                                            Remove
                                        </button>

                                    </div>

                                    {selected.externalUrl && (
                                        <a
                                            href={selected.externalUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="mt-3 inline-flex text-xs text-muted hover:text-foreground"
                                        >
                                            Open on Spotify ↗
                                        </a>
                                    )}

                                </div>

                            ) : (

                                <>

                                    {/* Cultural categories */}

                                    <nav
                                        aria-label="Cultural content categories"
                                        className="mt-4 flex gap-5 overflow-x-auto border-b border-border"
                                    >

                                        {categories.map(item => (
                                            <button
                                                key={item.value}
                                                type="button"
                                                aria-pressed={category === item.value}
                                                disabled={publishing}
                                                onClick={() => changeCategory(item.value)}
                                                className={`shrink-0 cursor-pointer border-b-2 pb-3 text-sm transition-colors ${category === item.value
                                                        ? "border-primary font-semibold text-primary"
                                                        : "border-transparent text-muted hover:text-foreground"
                                                    }`}
                                            >
                                                {item.label}
                                            </button>
                                        ))}

                                    </nav>

                                    {/* Search input */}

                                    <div className="mt-4 flex items-center gap-3 rounded-md border border-border bg-surface px-3 focus-within:border-primary">

                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.7"
                                            strokeLinecap="round"
                                            className="h-5 w-5 shrink-0 text-muted"
                                            aria-hidden="true"
                                        >
                                            <circle cx="11" cy="11" r="7" />
                                            <path d="m16 16 4 4" />
                                        </svg>

                                        <input
                                            type="search"
                                            aria-label="Search cultural content"
                                            value={query}
                                            disabled={publishing}
                                            onChange={event => changeQuery(event.target.value)}
                                            placeholder="Search for a cultural item..."
                                            className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-muted"
                                        />

                                    </div>

                                    {/* Search results */}

                                    {query.trim().length >= 2 && (

                                        <div className="mt-3 max-h-64 overflow-y-auto rounded-md border border-border">

                                            {searchError ? (

                                                <p
                                                    role="alert"
                                                    className="p-4 text-sm text-red-400"
                                                >
                                                    {searchError}
                                                </p>

                                            ) : results === null ? (

                                                <p
                                                    role="status"
                                                    className="p-4 text-sm text-muted"
                                                >
                                                    Searching...
                                                </p>

                                            ) : results.length === 0 ? (

                                                <p className="p-4 text-sm text-muted">
                                                    No results found.
                                                </p>

                                            ) : (

                                                results.map(item => (
                                                    <div
                                                        key={`${item.type}:${item.id}`}
                                                        className="border-b border-border last:border-b-0"
                                                    >

                                                        <button
                                                            type="button"
                                                            disabled={publishing}
                                                            onClick={() => selectItem(item)}
                                                            className="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2 text-left transition-colors hover:bg-surface-hover"
                                                        >

                                                            <ItemPreview item={item} />

                                                            <span
                                                                aria-hidden="true"
                                                                className="shrink-0 text-lg text-primary"
                                                            >
                                                                +
                                                            </span>

                                                        </button>

                                                        {item.externalUrl && (
                                                            <a
                                                                href={item.externalUrl}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="block px-3 pb-2 text-xs text-muted hover:text-foreground"
                                                            >
                                                                Open on Spotify ↗
                                                            </a>
                                                        )}

                                                    </div>
                                                ))

                                            )}

                                        </div>

                                    )}

                                </>

                            )}

                            {/* Content attribution */}

                            <div className="mt-3 text-xs text-muted">

                                {(
                                    selected?.type === "movie" ||
                                    selected?.type === "tv_show" ||
                                    (!selected && (
                                        category === "movie" ||
                                        category === "tv_show"
                                    ))
                                ) && (
                                        <span>Content provided by TMDB</span>
                                    )}

                                {(
                                    selected?.type === "book" ||
                                    (!selected && category === "book")
                                ) && (
                                        <span>Content provided by Hardcover</span>
                                    )}

                                {(
                                    selected?.externalUrl ||
                                    (!selected && (
                                        category === "album" ||
                                        category === "track"
                                    ))
                                ) && (
                                        <div className="flex items-center gap-2">

                                            <span>Content provided by</span>

                                            <img
                                                src="/spotify-logo-white.svg"
                                                alt="Spotify"
                                                className="h-6 w-auto"
                                            />

                                        </div>
                                    )}

                            </div>

                        </section>

                        {/* Publication error */}

                        {publishError && (
                            <p
                                role="alert"
                                className="text-sm text-red-400"
                            >
                                {publishError}
                            </p>
                        )}

                    </div>

                    {/* Footer */}

                    <footer className="flex items-center justify-end gap-6 border-t border-border px-6 py-4">

                        <button
                            type="button"
                            disabled={publishing}
                            onClick={handleClose}
                            className="cursor-pointer text-sm text-muted transition-colors hover:text-foreground disabled:opacity-40"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={!canPublish}
                            className="min-w-28 cursor-pointer rounded-md bg-primary px-6 py-3 text-sm font-semibold text-black transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            {publishing ? "Publishing..." : "Publish"}
                        </button>

                    </footer>

                </form>

            )}

        </dialog>
    );
}