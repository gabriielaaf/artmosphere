import { useEffect, useRef, useState } from "react";
import { createPost, updatePost } from "../services/posts";
import { searchMovies } from "../services/movies";
import { searchSeries } from "../services/series";
import { searchMusic, formatArtists } from "../services/music";
import { searchBooks, formatAuthors } from "../services/books";
import { getProfileImageUrl } from "../services/profile";
import { POST_MAX_CONTENT_LENGTH, POST_MAX_IMAGE_SIZE } from "../../shared/types/post.types";
import type { Post, PostCulturalReference } from "../../shared/types/post.types";
import type { LibraryItemType } from "../../shared/types/library.types";
import type { Profile } from "../services/profile";

type Props = {
    onClose: () => void;
} & (
    {
        profile: Profile;
        post?: never;
    } |
    {
        profile?: never;
        post: Post;
    }
);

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

const IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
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

// Create and edit post modal

export default function CreatePostModal(props: Props) {
    const { post, onClose } = props;

    const isEditing = post !== undefined;

    const author = props.post !== undefined
        ? props.post.author
        : {
            username: props.profile.username,
            display_name: props.profile.display_name || props.profile.username,
            avatar_url: props.profile.avatar_key
                ? getProfileImageUrl("avatar", props.profile.avatar_key)
                : null,
        };

    const dialogRef = useRef<HTMLDialogElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);

    // Publication content

    const [content, setContent] = useState(post?.content ?? "");

    // Image state

    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [removeExistingImage, setRemoveExistingImage] = useState(false);
    const [imageError, setImageError] = useState("");

    // Cultural attachment

    const [category, setCategory] = useState<LibraryItemType>(
        post?.item?.type ?? "movie"
    );

    const [query, setQuery] = useState("");

    const [results, setResults] =
        useState<SearchResult[] | null>(null);

    const [selected, setSelected] = useState<SearchResult | null>(
        post?.item
            ? {
                type: post.item.type,
                id: post.item.id,
                title: post.item.title ?? "Attached cultural item",
                subtitle: categories.find(
                    category => category.value === post.item?.type
                )?.label ?? "",
                imageUrl: post.item.image_url,
                externalUrl:
                    post.item.type === "album" ||
                    post.item.type === "track"
                        ? `https://open.spotify.com/${post.item.type}/${encodeURIComponent(post.item.id)}`
                        : undefined,
            }
            : null
    );

    const [searchError, setSearchError] = useState("");
    const [publishError, setPublishError] = useState("");

    const [publishing, setPublishing] = useState(false);
    const [published, setPublished] = useState(false);

    // Current image

    const existingImage = post?.image_url ?? null;

    const currentImage = imageFile
        ? imagePreview
        : removeExistingImage
            ? null
            : existingImage;

    const hasImage =
        imageFile !== null ||
        (
            existingImage !== null &&
            !removeExistingImage
        );

    // Detect publication changes

    const itemChanged =
        selected?.type !== post?.item?.type ||
        selected?.id !== post?.item?.id;

    const imageChanged =
        imageFile !== null ||
        (
            existingImage !== null &&
            removeExistingImage
        );

    const hasChanges =
        content.trim() !== post?.content ||
        itemChanged ||
        imageChanged;

    const canPublish =
        !publishing &&
        !published &&
        (!isEditing || hasChanges) &&
        (
            content.trim().length > 0 ||
            selected !== null ||
            hasImage
        ) &&
        content.trim().length <= POST_MAX_CONTENT_LENGTH;

    const activeCategory = selected?.type ?? category;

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

    // Generate temporary local image preview

    useEffect(() => {
        if (!imageFile) {
            setImagePreview(null);
            return;
        }

        const url = URL.createObjectURL(imageFile);

        setImagePreview(url);

        return () => {
            URL.revokeObjectURL(url);
        };
    }, [imageFile]);

    // Search with debounce

    useEffect(() => {
        const normalized = query.trim();

        if (normalized.length < 2 || selected || published) {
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
    }, [category, query, selected, published]);

    // Select image

    function selectImage(file: File) {
        if (publishing) return;

        setImageError("");
        setPublishError("");

        if (!IMAGE_TYPES.includes(file.type)) {
            setImageError(
                "Please select a JPEG, PNG or WebP image."
            );

            return;
        }

        if (file.size === 0) {
            setImageError("The selected image is empty.");

            return;
        }

        if (file.size > POST_MAX_IMAGE_SIZE) {
            setImageError(
                "The image cannot exceed 5 MB."
            );

            return;
        }

        setImageFile(file);
        setRemoveExistingImage(false);
    }

    // Remove image

    function removeImage() {
        if (publishing) return;

        setImageFile(null);
        setRemoveExistingImage(Boolean(existingImage));
        setImageError("");
        setPublishError("");

        if (imageInputRef.current) {
            imageInputRef.current.value = "";
        }
    }

    // Restore the original image

    function restoreImage() {
        if (publishing || !existingImage) return;

        setImageFile(null);
        setRemoveExistingImage(false);
        setImageError("");
        setPublishError("");

        if (imageInputRef.current) {
            imageInputRef.current.value = "";
        }
    }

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
        setPublishError("");
    }

    // Close dialog

    function handleClose() {
        if (publishing) return;

        onClose();
    }

    // Create or update publication

    async function handlePublish() {
        if (!canPublish) return;

        setPublishing(true);
        setPublishError("");

        const item = selected
            ? {
                type: selected.type,
                id: selected.id,
            }
            : null;

        try {
            if (post) {

                // Update only modified fields

                const updated = await updatePost(
                    post.id,
                    {
                        ...(content.trim() !== post.content && {
                            content: content.trim(),
                        }),

                        ...(itemChanged && {
                            item,
                        }),

                        ...(removeExistingImage &&
                            existingImage &&
                            !imageFile && {
                                remove_image: true as const,
                            }),
                    },
                    imageFile ?? undefined
                );

                window.dispatchEvent(
                    new CustomEvent<Post>("artmosphere:post-updated", {
                        detail: updated,
                    })
                );

                onClose();

            } else {

                // Create new publication

                const created = await createPost(
                    {
                        content: content.trim(),
                        item,
                    },
                    imageFile ?? undefined
                );

                window.dispatchEvent(
                    new CustomEvent<Post>("artmosphere:post-created", {
                        detail: created,
                    })
                );

                setImageFile(null);
                setPublished(true);
            }

        } catch (error) {
            setPublishError(
                error instanceof Error
                    ? error.message
                    : isEditing
                        ? "Unable to update your post."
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
                    {isEditing ? "Edit post" : "Create post"}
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

                                {author.avatar_url ? (

                                    <img
                                        src={author.avatar_url}
                                        alt=""
                                        className="h-full w-full object-cover"
                                    />

                                ) : (

                                    (author.display_name || author.username)
                                        .charAt(0)
                                        .toUpperCase()

                                )}

                            </div>

                            <div className="min-w-0">

                                <p className="truncate font-semibold">
                                    {author.display_name || author.username}
                                </p>

                                <p className="text-sm text-muted">
                                    @{author.username}
                                </p>

                                {props.profile && (
                                    <p className="mt-1 text-xs text-muted">
                                        {props.profile.is_public
                                            ? "Public post"
                                            : "Visible to approved followers"}
                                    </p>
                                )}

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

                        {/* Publication photo */}

                        <section className="border-t border-border pt-5">

                            <div className="flex items-center justify-between gap-3">

                                <h3 className="text-sm font-semibold">
                                    Add photo
                                </h3>

                                <span className="text-xs text-muted">
                                    Optional
                                </span>

                            </div>

                            {/* Hidden file input */}

                            <input
                                ref={imageInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                disabled={publishing}
                                aria-label="Select publication photo"
                                className="hidden"
                                onChange={event => {
                                    const file = event.target.files?.[0];

                                    if (file) {
                                        selectImage(file);
                                    }

                                    event.target.value = "";
                                }}
                            />

                            {hasImage ? (

                                /* Image preview */

                                <div className="mt-4 overflow-hidden rounded-md border border-border bg-surface">

                                    {currentImage && (

                                        <img
                                            src={currentImage}
                                            alt="Publication photo preview"
                                            className="max-h-80 w-full bg-background object-contain"
                                        />

                                    )}

                                    <div className="flex items-center justify-between gap-4 border-t border-border px-4 py-3">

                                        <div className="min-w-0">

                                            <p className="truncate text-sm font-medium">

                                                {imageFile
                                                    ? imageFile.name
                                                    : "Attached photo"}

                                            </p>

                                            {imageFile && (
                                                <p className="mt-1 text-xs text-muted">
                                                    {(imageFile.size / 1024 / 1024).toFixed(2)} MB
                                                </p>
                                            )}

                                        </div>

                                        <div className="flex shrink-0 items-center gap-4">

                                            <button
                                                type="button"
                                                disabled={publishing}
                                                onClick={() => imageInputRef.current?.click()}
                                                className="cursor-pointer text-sm text-muted transition-colors hover:text-foreground disabled:opacity-40"
                                            >
                                                Replace
                                            </button>

                                            <button
                                                type="button"
                                                disabled={publishing}
                                                onClick={removeImage}
                                                className="cursor-pointer text-sm text-red-400 transition-colors hover:text-red-300 disabled:opacity-40"
                                            >
                                                Remove
                                            </button>

                                        </div>

                                    </div>

                                </div>

                            ) : (

                                /* Select photo */

                                <button
                                    type="button"
                                    disabled={publishing}
                                    onClick={() => imageInputRef.current?.click()}
                                    className="mt-4 flex w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-md border border-dashed border-border bg-surface px-4 py-6 transition-colors hover:border-primary hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40"
                                >

                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        className="h-8 w-8 text-primary"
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

                                    <span className="text-sm font-medium">
                                        Select a photo
                                    </span>

                                    <span className="text-xs text-muted">
                                        JPEG, PNG, WebP · Max. 5 MB
                                    </span>

                                </button>

                            )}

                            {/* Restore original photo */}

                            {existingImage &&
                                (removeExistingImage || imageFile) && (

                                <button
                                    type="button"
                                    disabled={publishing}
                                    onClick={restoreImage}
                                    className="mt-3 cursor-pointer text-sm text-primary transition-colors hover:text-primary-hover disabled:opacity-40"
                                >
                                    Restore original photo
                                </button>

                            )}

                            {/* Image validation error */}

                            {imageError && (

                                <p
                                    role="alert"
                                    className="mt-3 text-sm text-red-400"
                                >
                                    {imageError}
                                </p>

                            )}

                        </section>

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
                                                className={`shrink-0 cursor-pointer border-b-2 pb-3 text-sm transition-colors ${
                                                    category === item.value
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
                                            onKeyDown={event => {
                                                if (event.key === "Enter") {
                                                    event.preventDefault();
                                                }
                                            }}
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

                                {(activeCategory === "movie" ||
                                    activeCategory === "tv_show") && (

                                    <span>
                                        Content provided by TMDB
                                    </span>

                                )}

                                {activeCategory === "book" && (

                                    <span>
                                        Content provided by Hardcover
                                    </span>

                                )}

                                {(activeCategory === "album" ||
                                    activeCategory === "track") && (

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

                            {publishing
                                ? isEditing
                                    ? "Saving..."
                                    : "Publishing..."
                                : isEditing
                                    ? "Save changes"
                                    : "Publish"}

                        </button>

                    </footer>

                </form>

            )}

        </dialog>
    );
}