import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { getMovieGenres } from "../services/movies";
import { getSeriesGenres } from "../services/series";
import { updatePreferences } from "../services/preferences";
import { logout } from "../services/auth";
import { PREFERENCE_CATEGORIES, MUSIC_PREFERENCE_GENRES, BOOK_PREFERENCE_GENRES } from "../../shared/types/preferences.types";
import type { CulturalPreferences, PreferenceCategory } from "../../shared/types/preferences.types";
import type { OnboardingContext } from "../components/OnboardingGate";

const steps = [
    {
        label: "Movies",
        title: "What kind of movies do you enjoy?",
        description: "Choose the genres you love watching.",
    },
    {
        label: "Series",
        title: "What kind of series do you enjoy?",
        description: "Tell us what keeps you coming back for another episode.",
    },
    {
        label: "Music",
        title: "What kind of music do you listen to?",
        description: "Choose the sounds that are part of your everyday life.",
    },
    {
        label: "Books",
        title: "What kind of books do you enjoy?",
        description: "Choose the stories and subjects you love reading.",
    },
];

interface GenreOption {
    value: string;
    label: string;
}

// Format genre labels

function formatGenre(value: string) {
    if (value === "r&b") return "R&B";
    if (value === "hip-hop") return "Hip-Hop";

    return value
        .replace(/_/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

// Load available genres

async function getGenreOptions(
    category: PreferenceCategory,
    signal: AbortSignal
): Promise<GenreOption[]> {
    if (category === "music" || category === "book") {
        const genres = category === "music"
            ? MUSIC_PREFERENCE_GENRES
            : BOOK_PREFERENCE_GENRES;

        return genres.map(value => ({
            value,
            label: formatGenre(value),
        }));
    }

    const genres = category === "movie"
        ? await getMovieGenres(signal)
        : await getSeriesGenres(signal);

    return genres.map(genre => ({
        value: String(genre.id),
        label: genre.name,
    }));
}

// Genre selection step

interface StepProps {
    category: PreferenceCategory;
    selected: string[];
    busy: boolean;
    last: boolean;
    first: boolean;
    onToggle: (value: string) => void;
    onSave: (genres: string[]) => void;
    onBack: () => void;
}

function GenreStep({
    category,
    selected,
    busy,
    last,
    first,
    onToggle,
    onSave,
    onBack,
}: StepProps) {
    const [options, setOptions] = useState<GenreOption[] | null>(null);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);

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

            {/* Available genres */}

            <div className="mt-8 min-h-56">

                {error ? (
                    <div className="rounded-md border border-border p-5">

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
                            className="mt-3 cursor-pointer text-sm text-primary"
                        >
                            Try again
                        </button>

                    </div>
                ) : options === null ? (
                    <p role="status" className="text-sm text-muted">
                        Loading genres...
                    </p>
                ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">

                        {options.map(genre => {
                            const active = selected.includes(genre.value);

                            return (
                                <button
                                    key={genre.value}
                                    type="button"
                                    aria-pressed={active}
                                    disabled={busy}
                                    onClick={() => onToggle(genre.value)}
                                    className={`flex min-h-20 cursor-pointer items-center justify-between gap-2 rounded-md border p-4 text-left text-sm font-medium transition-colors disabled:cursor-not-allowed ${
                                        active
                                            ? "border-primary bg-primary/10 text-primary"
                                            : "border-border bg-surface text-foreground hover:border-muted"
                                    }`}
                                >

                                    <span>
                                        {genre.label}
                                    </span>

                                    <span
                                        aria-hidden="true"
                                        className="shrink-0 text-lg"
                                    >
                                        {active ? "✓" : "+"}
                                    </span>

                                </button>
                            );
                        })}

                    </div>
                )}

            </div>

            {/* Selection counter */}

            <p
                className="mt-5 text-sm text-muted"
                aria-live="polite"
            >
                {selected.length} selected
            </p>

            {/* Navigation */}

            <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6">

                <button
                    type="button"
                    onClick={onBack}
                    disabled={first || busy}
                    className="cursor-pointer text-sm text-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                >
                    ← Back
                </button>

                <div className="flex items-center gap-5">

                    <button
                        type="button"
                        onClick={() => onSave([])}
                        disabled={busy}
                        className="cursor-pointer text-sm text-muted hover:text-foreground disabled:opacity-40"
                    >
                        {selected.length ? "Skip and clear" : "Skip"}
                    </button>

                    <button
                        type="button"
                        onClick={() => onSave(selected)}
                        disabled={
                            busy ||
                            options === null ||
                            selected.length === 0
                        }
                        className="cursor-pointer rounded-md bg-primary px-6 py-3 text-sm font-semibold text-black hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {busy
                            ? "Saving..."
                            : last
                                ? "Finish"
                                : "Continue →"}
                    </button>

                </div>

            </footer>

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
        <main className="min-h-screen bg-background font-sans text-foreground">

            {/* Header */}

            <header className="flex items-center justify-between border-b border-border px-6 py-5 sm:px-10">

                <span className="font-brand text-2xl font-extrabold tracking-tight">
                    artmosphere<span className="text-primary">.</span>
                </span>

                <button
                    type="button"
                    onClick={handleLogout}
                    disabled={busy}
                    className="cursor-pointer text-sm text-muted hover:text-foreground disabled:opacity-40"
                >
                    Log out
                </button>

            </header>

            {/* Onboarding content */}

            <div className="mx-auto max-w-5xl px-6 py-12 sm:px-10 sm:py-16">

                {/* Progress */}

                <div className="flex items-center justify-between text-xs font-medium uppercase tracking-widest text-muted">

                    <span>Make it yours</span>

                    <span>
                        Step {step + 1} of {total}
                    </span>

                </div>

                <div
                    className="mt-4 grid grid-cols-4 gap-3"
                    aria-label={`Step ${step + 1} of ${total}`}
                >

                    {steps.map((item, index) => (
                        <div key={item.label}>

                            <div
                                className={`h-1 rounded-full ${
                                    index <= step
                                        ? "bg-primary"
                                        : "bg-border"
                                }`}
                            />

                            <span
                                className={`mt-2 block text-xs ${
                                    index === step
                                        ? "text-primary"
                                        : "text-muted"
                                }`}
                            >
                                {item.label}
                            </span>

                        </div>
                    ))}

                </div>

                {/* Step heading */}

                <div className="mt-12">

                    <h1 className="font-brand text-3xl font-semibold tracking-tight sm:text-4xl">
                        {current.title}
                    </h1>

                    <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                        {current.description} Select as many as you like.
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

                {/* Genre selection */}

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

                <p className="mt-6 text-xs text-muted">
                    You can change your preferences later.
                </p>

            </div>

        </main>
    );
}