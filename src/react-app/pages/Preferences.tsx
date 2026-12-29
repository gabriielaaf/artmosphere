import { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { GenreStep } from "./Onboarding";
import { updatePreferences } from "../services/preferences";
import { PREFERENCE_CATEGORIES } from "../../shared/types/preferences.types";
import type { PreferenceCategory } from "../../shared/types/preferences.types";
import type { OnboardingContext } from "../components/OnboardingGate";

const categories: Record<PreferenceCategory, {
    label: string;
    description: string;
}> = {
    movie: {
        label: "Movies",
        description: "Choose the movie genres you enjoy watching.",
    },
    tv_show: {
        label: "Series",
        description: "Choose the series genres you enjoy watching.",
    },
    music: {
        label: "Music",
        description: "Choose the music genres you enjoy listening to.",
    },
    book: {
        label: "Books",
        description: "Choose the book genres you enjoy reading.",
    },
};

// Compare genre selections independently of order

function sameSelection(first: string[], second: string[]) {
    return (
        first.length === second.length &&
        first.every(value => second.includes(value))
    );
}

export default function Preferences() {
    const { state, setState } = useOutletContext<OnboardingContext>();

    const navigate = useNavigate();

    const [category, setCategory] =
        useState<PreferenceCategory>("movie");

    const [selected, setSelected] = useState<string[]>(
        state.preferences.movie
    );

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const dirty = !sameSelection(
        selected,
        state.preferences[category]
    );

    // Change active category

    function changeCategory(value: PreferenceCategory) {
        if (busy || dirty || value === category) return;

        setCategory(value);
        setSelected(state.preferences[value]);

        setError("");
        setSuccess("");
    }

    // Select or deselect a genre

    function toggleGenre(value: string) {
        if (busy) return;

        setError("");
        setSuccess("");

        setSelected(previous =>
            previous.includes(value)
                ? previous.filter(genre => genre !== value)
                : [...previous, value]
        );
    }

    // Discard unsaved changes

    function discardChanges() {
        if (busy) return;

        setSelected(state.preferences[category]);

        setError("");
        setSuccess("");
    }

    // Save current category

    async function savePreferences() {
        if (busy || !dirty) return;

        setBusy(true);
        setError("");
        setSuccess("");

        try {
            const result = await updatePreferences(
                category,
                selected
            );

            if (result === null) {
                navigate("/login", { replace: true });
                return;
            }

            setState(result);

            setSelected(
                result.preferences[category]
            );

            setSuccess("Preferences saved successfully.");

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

    return (
        <main className="min-h-dvh bg-background font-sans text-foreground antialiased">

            {/* Header */}

            <header className="flex h-[72px] items-center justify-between border-b border-border px-6 md:h-auto md:items-start md:border-0 md:pt-14 xl:px-8">

                <span className="font-brand text-xl font-extrabold tracking-tight md:text-2xl">
                    artmosphere<span className="text-primary">.</span>
                </span>

                <button
                    type="button"
                    disabled={busy || dirty}
                    onClick={() => navigate("/profile")}
                    className="flex cursor-pointer items-center gap-2 text-sm text-muted transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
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

                    Back to profile

                </button>

            </header>

            {/* Main content */}

            <div className="mx-auto w-full max-w-[1480px] px-5 py-6 sm:px-8 sm:py-7 lg:px-12">

                {/* Page heading */}

                <div>

                    <h1 className="text-2xl font-semibold tracking-tight">
                        Your interests
                    </h1>

                    <p className="mt-2 text-sm text-muted">
                        Personalize your Artmosphere experience by choosing the genres you love.
                    </p>

                </div>

                {/* Category navigation */}

                <nav
                    aria-label="Preference categories"
                    className="mt-3 flex items-center gap-6 overflow-x-auto border-b border-border sm:gap-8"
                >

                    {PREFERENCE_CATEGORIES.map(value => {
                        const active = category === value;

                        return (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={active}
                                disabled={busy || (dirty && !active)}
                                onClick={() => changeCategory(value)}
                                className={`relative flex shrink-0 cursor-pointer items-center gap-2 py-4 text-sm transition-colors disabled:cursor-not-allowed ${
                                    active
                                        ? "font-semibold text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
                                        : "text-muted hover:text-foreground disabled:opacity-50"
                                }`}
                            >

                                {categories[value].label}

                                <span className="text-xs font-normal">
                                    ({active
                                        ? selected.length
                                        : state.preferences[value].length})
                                </span>

                            </button>
                        );
                    })}

                </nav>

                {/* Current category */}

                <p className="mt-5 text-sm text-muted">
                    {categories[category].description}
                </p>

                {/* Reusable genre cards */}

                <GenreStep
                    key={category}
                    category={category}
                    selected={selected}
                    busy={busy}
                    onToggle={toggleGenre}
                    showNavigation={false}
                />

                {/* Save actions */}

                <footer className="mt-6 flex flex-wrap items-center justify-between gap-5 border-t border-border pt-6">

                    <div className="min-w-0 flex-1">

                        {error ? (
                            <p
                                role="alert"
                                className="text-sm text-red-400"
                            >
                                {error}
                            </p>

                        ) : success ? (

                            <p
                                role="status"
                                className="text-sm text-primary"
                            >
                                {success}
                            </p>

                        ) : dirty ? (

                            <p
                                role="status"
                                className="text-sm text-muted"
                            >
                                Save or discard your changes before switching categories.
                            </p>

                        ) : (

                            <p className="text-sm text-muted">
                                Your preferences are up to date.
                            </p>

                        )}

                    </div>

                    <div className="flex items-center gap-5 sm:gap-8">

                        <button
                            type="button"
                            disabled={!dirty || busy}
                            onClick={discardChanges}
                            className="cursor-pointer text-sm text-muted transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Discard changes
                        </button>

                        <button
                            type="button"
                            disabled={!dirty || busy}
                            onClick={savePreferences}
                            className="flex min-w-32 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
                        >

                            {busy ? "Saving..." : "Save changes"}

                            {!busy && (
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                >
                                    <path d="m5 12 4 4L19 6" />
                                </svg>
                            )}

                        </button>

                    </div>

                </footer>

                {/* Image attribution */}

                <div className="mt-5 flex justify-end text-xs text-muted">

                    {(category === "movie" || category === "tv_show") && (
                        <a
                            href="https://www.themoviedb.org/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="transition-colors hover:text-foreground"
                        >
                            Images provided by TMDB
                        </a>
                    )}

                    {category === "music" && (
                        <a
                            href="https://open.spotify.com/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-3 transition-colors hover:text-foreground"
                        >
                            Artist images provided by

                            <img
                                src="/spotify-logo-white.svg"
                                alt="Spotify"
                                className="h-auto w-20"
                            />
                        </a>
                    )}

                    {category === "book" && (
                        <a
                            href="https://hardcover.app/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="transition-colors hover:text-foreground"
                        >
                            Book covers provided by Hardcover
                        </a>
                    )}

                </div>

            </div>

        </main>
    );
}