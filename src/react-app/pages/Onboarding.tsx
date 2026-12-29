import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { getMovieGenres, getMovieGenreArtwork } from "../services/movies";
import { getSeriesGenres, getSeriesGenreArtwork } from "../services/series";
import { getMusicGenreArtwork } from "../services/music";
import { getBookGenreArtwork } from "../services/books";
import { updatePreferences } from "../services/preferences";
import { logout } from "../services/auth";
import { PREFERENCE_CATEGORIES, MUSIC_PREFERENCE_GENRES, BOOK_PREFERENCE_GENRES, CUSTOM_SERIES_GENRES } from "../../shared/types/preferences.types";
import type { CulturalPreferences, PreferenceCategory } from "../../shared/types/preferences.types";
import type { OnboardingContext } from "../components/OnboardingGate";

const steps = [
    {
        label: "Movies",
        title: "What kind of movies do you enjoy?",
        description: "Select the genres you love watching.",
    },
    {
        label: "Series",
        title: "What kind of series do you enjoy?",
        description: "Select the genres you love watching.",
    },
    {
        label: "Music",
        title: "What kind of music do you listen to?",
        description: "Select the genres you love listening to.",
    },
    {
        label: "Books",
        title: "What kind of books do you enjoy?",
        description: "Select the genres you love reading.",
    },
];

interface GenreOption {
    value: string;
    label: string;
    imageUrl?: string | null;
    artworkTitle?: string | null;
    externalUrl?: string | null;
}

const categoryIcons: Record<PreferenceCategory, string[]> = {
    movie: [
        "M3 9h18v12H3z",
        "m3 9-1-5 18-3 1 5Z",
        "m7 3 3 5",
        "m14 2 3 5",
    ],
    tv_show: [
        "M2 3h20v14H2z",
        "M8 21h8",
        "M12 17v4",
    ],
    music: [
        "M9 18V5l12-3v13",
        "M9 18a3 3 0 1 1-3-3c1.7 0 3 1.3 3 3Z",
        "M21 15a3 3 0 1 1-3-3c1.7 0 3 1.3 3 3Z",
    ],
    book: [
        "M12 6v15",
        "M12 6C8 3 4 3 2 4v15c4-1 7 0 10 2",
        "M12 6c4-3 8-3 10-2v15c-4-1-7 0-10 2",
    ],
};

// Format genre labels

function formatGenre(value: string) {
    if (value === "r&b") return "R&B";
    if (value === "hip-hop") return "Hip-Hop";
    if (value === "k-pop") return "K-Pop";

    return value
        .replace(/_/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

// Load available genres

async function getGenreOptions(
    category: PreferenceCategory,
    signal: AbortSignal
): Promise<GenreOption[]> {

    // Movies

    if (category === "movie") {
        try {
            const genres = await getMovieGenreArtwork(signal);

            return genres.map(genre => ({
                value: String(genre.id),
                label: genre.name,
                imageUrl: genre.image_url,
                artworkTitle: genre.movie_title,
            }));

        } catch {
            signal.throwIfAborted();

            const genres = await getMovieGenres(signal);

            return genres.map(genre => ({
                value: String(genre.id),
                label: genre.name,
            }));
        }
    }

    // Series

    if (category === "tv_show") {
        try {
            const genres = await getSeriesGenreArtwork(signal);

            return genres.map(genre => ({
                value: String(genre.id),
                label: genre.name,
                imageUrl: genre.image_url,
                artworkTitle: genre.series_title,
            }));

        } catch {
            signal.throwIfAborted();

            const genres = await getSeriesGenres(signal);

            return [
                ...genres,
                ...CUSTOM_SERIES_GENRES,
            ]
                .map(genre => ({
                    value: String(genre.id),
                    label: genre.name,
                }))
                .sort((a, b) =>
                    a.label.localeCompare(b.label, "en")
                );
        }
    }

    // Music

    if (category === "music") {
        try {
            const genres = await getMusicGenreArtwork(signal);

            return MUSIC_PREFERENCE_GENRES.map(value => {
                const artwork = genres.find(
                    genre => genre.id === value
                );

                return {
                    value,
                    label: formatGenre(value),
                    imageUrl: artwork?.image_url,
                    artworkTitle: artwork?.artist_name,
                    externalUrl: artwork?.spotify_url,
                };
            });

        } catch {
            signal.throwIfAborted();

            return MUSIC_PREFERENCE_GENRES.map(value => ({
                value,
                label: formatGenre(value),
            }));
        }
    }

    // Books

    try {
        const genres = await getBookGenreArtwork(signal);

        return BOOK_PREFERENCE_GENRES.map(value => {
            const artwork = genres.find(
                genre => genre.id === value
            );

            return {
                value,
                label: formatGenre(value),
                imageUrl: artwork?.image_url,
                artworkTitle: artwork?.book_title,
            };
        });

    } catch {
        signal.throwIfAborted();

        return BOOK_PREFERENCE_GENRES.map(value => ({
            value,
            label: formatGenre(value),
        }));
    }
}

// Genre selection component properties

type StepProps = {
    category: PreferenceCategory;
    selected: string[];
    busy: boolean;
    onToggle: (value: string) => void;
} & (
    {
        showNavigation: false;
    } |
    {
        showNavigation?: true;
        last: boolean;
        first: boolean;
        onSave: (genres: string[]) => void;
        onBack: () => void;
    }
);

// Reusable genre selection component

export function GenreStep(props: StepProps) {
    const { category, selected, busy, onToggle } = props;

    const [options, setOptions] = useState<GenreOption[] | null>(null);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);

    const isMusic = category === "music";
    const isBook = category === "book";

    const gridStyle = isMusic || isBook
        ? "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 lg:gap-4"
        : "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4";

    const skeletonCount =
        category === "movie"
            ? 19
            : category === "tv_show"
                ? 18
                : isMusic
                    ? MUSIC_PREFERENCE_GENRES.length
                    : BOOK_PREFERENCE_GENRES.length;

    // Load genres

    useEffect(() => {
        const controller = new AbortController();

        getGenreOptions(category, controller.signal)
            .then(result => {
                if (!controller.signal.aborted) {
                    setOptions(result);
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load genres."
                    );
                }
            });

        return () => controller.abort();
    }, [category, retry]);

    return (
        <>

            {/* Genre selection */}

            <div className="mt-6">

                {error ? (

                    <div className="rounded-md border border-border p-6">

                        <p role="alert" className="text-sm text-red-400">
                            {error}
                        </p>

                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                                setError("");
                                setRetry(value => value + 1);
                            }}
                            className="mt-4 cursor-pointer text-sm text-primary hover:text-primary-hover"
                        >
                            Try again
                        </button>

                    </div>

                ) : options === null ? (

                    /* Loading skeleton */

                    <div
                        role="status"
                        aria-label="Loading genres"
                        className={gridStyle}
                    >

                        {Array.from({
                            length: skeletonCount,
                        }, (_, index) => (
                            <div
                                key={index}
                                className={`animate-pulse rounded-md border border-border bg-surface ${
                                    isBook
                                        ? "h-52 sm:h-56 lg:h-60"
                                        : isMusic
                                            ? "aspect-square"
                                            : "aspect-[16/10] lg:aspect-[2/1]"
                                }`}
                            />
                        ))}

                    </div>

                ) : (

                    <div className={gridStyle}>

                        {options.map(genre => {
                            const active = selected.includes(genre.value);

                            // Music and book cards

                            if (isMusic || isBook) {
                                return (
                                    <article
                                        key={genre.value}
                                        className={`overflow-hidden rounded-md border-2 bg-surface transition-colors ${
                                            active
                                                ? "border-primary"
                                                : "border-border hover:border-muted"
                                        }`}
                                    >

                                        <button
                                            type="button"
                                            aria-pressed={active}
                                            disabled={busy}
                                            onClick={() => onToggle(genre.value)}
                                            className="block w-full cursor-pointer text-left disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-primary"
                                        >

                                            {/* Artist photograph or book cover */}

                                            <div
                                                className={`flex items-center justify-center bg-background ${
                                                    isBook
                                                        ? "h-36 p-2 sm:h-40 lg:h-44"
                                                        : "aspect-square p-1.5 lg:aspect-[5/4]"
                                                }`}
                                            >

                                                {genre.imageUrl ? (

                                                    <img
                                                        src={genre.imageUrl}
                                                        alt={genre.artworkTitle ?? ""}
                                                        loading="lazy"
                                                        decoding="async"
                                                        draggable={false}
                                                        onError={event => {
                                                            event.currentTarget.style.display = "none";
                                                        }}
                                                        className={`object-contain ${
                                                            isBook
                                                                ? "h-full max-w-full rounded-sm shadow-lg"
                                                                : "h-full w-full rounded-sm"
                                                        }`}
                                                    />

                                                ) : (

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

                                                        {categoryIcons[category].map((path, index) => (
                                                            <path
                                                                key={index}
                                                                d={path}
                                                            />
                                                        ))}

                                                    </svg>

                                                )}

                                            </div>

                                            {/* Genre name */}

                                            <div className="flex items-center justify-between gap-2 px-3 pb-1 pt-2">

                                                <span className="text-sm font-medium leading-tight">
                                                    {genre.label}
                                                </span>

                                                {/* Selection indicator */}

                                                <span
                                                    aria-hidden="true"
                                                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                                        active
                                                            ? "border-primary bg-primary text-black"
                                                            : "border-muted/40 text-muted"
                                                    }`}
                                                >

                                                    {active ? (

                                                        <svg
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="2.5"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            className="h-3.5 w-3.5"
                                                        >
                                                            <path d="m5 12 4 4L19 6" />
                                                        </svg>

                                                    ) : (

                                                        <svg
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="1.7"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            className="h-3.5 w-3.5"
                                                        >
                                                            <path d="M12 5v14M5 12h14" />
                                                        </svg>

                                                    )}

                                                </span>

                                            </div>

                                            {/* Book title */}

                                            {isBook && (
                                                <div className="min-h-8 px-3 pb-2.5">

                                                    <p
                                                        title={genre.artworkTitle ?? undefined}
                                                        className="truncate text-xs text-muted"
                                                    >
                                                        {genre.artworkTitle}
                                                    </p>

                                                </div>
                                            )}

                                        </button>

                                        {/* Artist attribution */}

                                        {isMusic && (

                                            <div className="min-h-8 px-3 pb-2.5">

                                                {genre.externalUrl && genre.artworkTitle && (

                                                    <a
                                                        href={genre.externalUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        aria-label={`Open ${genre.artworkTitle} on Spotify`}
                                                        className="flex items-center gap-1 text-xs text-muted transition-colors hover:text-foreground hover:underline"
                                                    >

                                                        <span
                                                            className="truncate"
                                                            title={genre.artworkTitle}
                                                        >
                                                            {genre.artworkTitle}
                                                        </span>

                                                        <svg
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="1.5"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            className="h-3 w-3 shrink-0"
                                                            aria-hidden="true"
                                                        >
                                                            <path d="M7 17 17 7M7 7h10v10" />
                                                        </svg>

                                                    </a>

                                                )}

                                            </div>

                                        )}

                                    </article>
                                );
                            }

                            // Movie and series cards

                            return (
                                <button
                                    key={genre.value}
                                    type="button"
                                    aria-pressed={active}
                                    disabled={busy}
                                    title={genre.artworkTitle ?? undefined}
                                    onClick={() => onToggle(genre.value)}
                                    className={`group relative isolate aspect-[16/10] cursor-pointer overflow-hidden rounded-md border-2 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed lg:aspect-[2/1] ${
                                        active
                                            ? "border-primary bg-primary/10"
                                            : "border-border bg-surface hover:border-muted"
                                    }`}
                                >

                                    {/* Backdrop */}

                                    {genre.imageUrl && (

                                        <img
                                            src={genre.imageUrl}
                                            alt=""
                                            loading="lazy"
                                            decoding="async"
                                            draggable={false}
                                            onError={event => {
                                                event.currentTarget.style.display = "none";
                                            }}
                                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                                        />

                                    )}

                                    {/* Dark overlay */}

                                    {genre.imageUrl && (

                                        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/90 via-black/10 to-transparent" />

                                    )}

                                    {/* Genre name */}

                                    <span
                                        className={`absolute inset-x-0 bottom-0 z-10 block px-3 pb-3 pt-8 text-sm font-medium leading-tight ${
                                            genre.imageUrl
                                                ? "text-white"
                                                : active
                                                    ? "text-primary"
                                                    : "text-foreground"
                                        }`}
                                    >
                                        {genre.label}
                                    </span>

                                    {/* Selected indicator */}

                                    {active && (

                                        <span className="absolute right-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-black">

                                            <svg
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2.5"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className="h-4 w-4"
                                                aria-hidden="true"
                                            >
                                                <path d="m5 12 4 4L19 6" />
                                            </svg>

                                        </span>

                                    )}

                                </button>
                            );
                        })}

                    </div>

                )}

            </div>

            {/* Selection summary */}

            <div
                aria-live="polite"
                className="mt-6 flex items-center justify-between gap-4"
            >

                <div className="flex items-center gap-3">

                    {selected.length > 0 && (

                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-black">

                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-4 w-4"
                                aria-hidden="true"
                            >
                                <path d="m5 12 4 4L19 6" />
                            </svg>

                        </span>

                    )}

                    <span className="text-sm font-medium text-foreground">
                        {selected.length} selected
                    </span>

                </div>

                <span className="hidden text-sm text-muted sm:block">
                    You can select multiple genres
                </span>

            </div>

            {/* Onboarding navigation */}

            {props.showNavigation !== false && (

                <footer className="mt-6 flex flex-wrap items-center justify-between gap-5 border-t border-border pt-6">

                    <button
                        type="button"
                        onClick={props.onBack}
                        disabled={props.first || busy}
                        className="flex cursor-pointer items-center gap-3 text-sm text-muted transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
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
                            <path d="m12 19-7-7 7-7" />
                            <path d="M19 12H5" />
                        </svg>

                        Back

                    </button>

                    <p className="hidden text-sm text-muted lg:block">
                        You can change your preferences later.
                    </p>

                    <div className="flex items-center gap-6 sm:gap-8">

                        <button
                            type="button"
                            onClick={() => props.onSave([])}
                            disabled={busy}
                            className="cursor-pointer text-sm text-muted transition-colors hover:text-foreground disabled:opacity-40"
                        >
                            {selected.length
                                ? "Skip and clear"
                                : "Skip"}
                        </button>

                        <button
                            type="button"
                            onClick={() => props.onSave(selected)}
                            disabled={
                                busy ||
                                options === null ||
                                selected.length === 0
                            }
                            className="flex min-w-32 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
                        >

                            {busy
                                ? "Saving..."
                                : props.last
                                    ? "Finish"
                                    : "Continue"}

                            {!busy && (

                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                >

                                    {props.last ? (

                                        <path d="m5 12 4 4L19 6" />

                                    ) : (

                                        <>
                                            <path d="M5 12h14" />
                                            <path d="m12 5 7 7-7 7" />
                                        </>

                                    )}

                                </svg>

                            )}

                        </button>

                    </div>

                </footer>

            )}

        </>
    );
}

// Main onboarding page

export default function Onboarding() {
    const { state, setState } = useOutletContext<OnboardingContext>();

    const [step, setStep] = useState(state.onboarding_step);

    const [drafts, setDrafts] = useState<CulturalPreferences>(
        state.preferences
    );

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const navigate = useNavigate();

    const category = PREFERENCE_CATEGORIES[step];
    const current = steps[step];
    const total = PREFERENCE_CATEGORIES.length;

    // Select or deselect a genre

    function toggleGenre(value: string) {
        setDrafts(previous => {
            const genres = previous[category];

            return {
                ...previous,
                [category]: genres.includes(value)
                    ? genres.filter(genre => genre !== value)
                    : [...genres, value],
            };
        });
    }

    // Save preferences and continue

    async function saveStep(genres: string[]) {
        if (busy) return;

        setBusy(true);
        setError("");

        try {
            const result = await updatePreferences(
                category,
                genres
            );

            if (result === null) {
                navigate("/login", { replace: true });
                return;
            }

            setDrafts(previous => ({
                ...previous,
                [category]: result.preferences[category],
            }));

            setState(result);

            if (result.onboarding_step < total) {
                setStep(step + 1);
            }

        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to save preferences."
            );

        } finally {
            setBusy(false);
        }
    }

    // Logout

    async function handleLogout() {
        if (busy) return;

        setBusy(true);
        setError("");

        try {
            await logout();

            navigate("/login", { replace: true });

        } catch {
            setError("Unable to log out. Please try again.");

        } finally {
            setBusy(false);
        }
    }

    return (
        <main className="min-h-dvh bg-background font-sans text-foreground antialiased">

            {/* Header */}

            <header className="flex h-[72px] items-center justify-between border-b border-border px-6 md:h-auto md:items-start md:border-0 md:pt-14 xl:px-8">

                <span className="font-brand text-xl font-extrabold tracking-tight md:text-2xl">
                    artmosphere<span className="text-primary">.</span>
                </span>

                <button
                    type="button"
                    onClick={handleLogout}
                    disabled={busy}
                    className="cursor-pointer text-sm text-muted transition-colors hover:text-foreground disabled:opacity-40"
                >
                    Log out
                </button>

            </header>

            {/* Main content */}

            <div className="mx-auto w-full max-w-[1480px] px-5 pb-10 sm:px-8 lg:px-12">

                {/* Progress indicator */}

                <div className="mb-6 flex items-center justify-between gap-4 border-b border-border sm:mb-7">

                    <ol className="flex min-w-0 gap-6 overflow-x-auto sm:gap-8">
                        {steps.map((item, index) => (
                            <li
                                key={item.label}
                                aria-current={index === step ? "step" : undefined}
                                className={`relative shrink-0 py-4 text-sm ${index === step
                                    ? "font-semibold text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
                                    : index < step
                                        ? "text-foreground"
                                        : "text-muted"
                                    }`}
                            >
                                {item.label}
                            </li>
                        ))}
                    </ol>

                    <span className="hidden whitespace-nowrap text-sm text-muted sm:block">
                        Step {step + 1} of {total}
                    </span>

                </div>

                {/* Heading */}

                <div>

                    <h1 className="text-2xl font-semibold tracking-tight">
                        {current.title}
                    </h1>

                    <p className="mt-2 text-sm text-muted">
                        {current.description}
                    </p>

                </div>

                {/* Save errors */}

                {error && (

                    <p
                        role="alert"
                        className="mt-5 text-sm text-red-400"
                    >
                        {error}
                    </p>

                )}

                {/* Reusable genre selection */}

                <GenreStep
                    key={category}
                    category={category}
                    selected={drafts[category]}
                    busy={busy}
                    last={step === total - 1}
                    first={step === 0}
                    onToggle={toggleGenre}
                    onSave={saveStep}
                    onBack={() => {
                        setError("");
                        setStep(previous => previous - 1);
                    }}
                />

                {/* Footer information */}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">

                    <p className="lg:hidden">
                        You can change your preferences later.
                    </p>

                    {/* TMDB attribution */}

                    {(category === "movie" || category === "tv_show") && (

                        <a
                            href="https://www.themoviedb.org/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-auto transition-colors hover:text-foreground"
                        >
                            Images provided by TMDB
                        </a>

                    )}

                    {/* Spotify attribution */}

                    {category === "music" && (

                        <a
                            href="https://open.spotify.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-auto flex items-center gap-3 text-xs text-muted transition-colors hover:text-foreground"
                        >

                            Artist images provided by

                            <img
                                src="/spotify-logo-white.svg"
                                alt="Spotify"
                                className="h-auto w-20"
                            />

                        </a>

                    )}

                    {/* Hardcover attribution */}

                    {category === "book" && (

                        <a
                            href="https://hardcover.app/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-auto transition-colors hover:text-foreground"
                        >
                            Book covers provided by Hardcover
                        </a>

                    )}

                </div>

            </div>

        </main>
    );
}