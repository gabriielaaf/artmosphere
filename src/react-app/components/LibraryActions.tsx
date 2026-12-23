import { useLibraryState } from "../hooks/useLibraryState";
import { isContributorType } from "../services/library";
import type { LibraryActionType, SupportedLibraryType, LibraryStatus } from "../services/library";

interface LibraryActionsProps {
    type: LibraryActionType;
    id: number | string;
}

const statusLabels: Record<SupportedLibraryType, Partial<Record<LibraryStatus, string>>> = {
    movie: {
        planned: "Want to watch",
        in_progress: "Watching",
        completed: "Watched",
        dropped: "Dropped",
    },
    tv_show: {
        planned: "Want to watch",
        in_progress: "Watching",
        completed: "Watched",
        dropped: "Dropped",
    },
    book: {
        planned: "Want to read",
        in_progress: "Reading",
        completed: "Read",
        dropped: "Dropped",
    },
    album: {
        planned: "Want to listen",
        in_progress: "Listening",
        completed: "Listened",
        dropped: "Dropped",
    },
    track: {
        planned: "Want to listen",
        completed: "Listened",
    },
};

export default function LibraryActions({
    type,
    id,
}: LibraryActionsProps) {
    const {
        state,
        busy,
        error,
        toggleFavorite,
        changeStatus,
    } = useLibraryState(type, id);

    const isFavorite = state?.is_favorite ?? false;

    const disabled = state === null || busy;

    const availableStatuses = isContributorType(type)
        ? null
        : statusLabels[type];

    return (
        <div className="mt-5">

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">

                {/* Favorite */}

                <button
                    type="button"
                    disabled={disabled}
                    onClick={() => void toggleFavorite()}
                    aria-pressed={isFavorite}
                    aria-label={
                        isFavorite
                            ? "Remove from favorites"
                            : "Add to favorites"
                    }
                    className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-sm text-sm font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
                >

                    <svg
                        viewBox="0 0 24 24"
                        fill={isFavorite ? "currentColor" : "none"}
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-5 w-5 shrink-0 text-primary"
                        aria-hidden="true"
                    >
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78Z" />
                    </svg>

                    <span>
                        {isFavorite ? "Favorited" : "Favorite"}
                    </span>

                </button>

                {/* Consumption status */}

                {availableStatuses && (

                    <div className="relative inline-flex min-w-0 max-w-full items-center">

                        {/* Library icon */}

                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="pointer-events-none absolute left-0 h-5 w-5 text-primary"
                            aria-hidden="true"
                        >

                            {state?.status ? (
                                <path d="m5 12 4 4L19 6" />
                            ) : (
                                <path d="M12 5v14M5 12h14" />
                            )}

                        </svg>

                        {/* Status selector */}

                        <select
                            value={state?.status ?? ""}
                            disabled={disabled}
                            aria-label="Consumption status"
                            onChange={event => {
                                const value = event.target.value;

                                void changeStatus(
                                    value
                                        ? value as LibraryStatus
                                        : null
                                );
                            }}
                            className="h-10 max-w-full cursor-pointer appearance-none rounded-sm bg-transparent pl-7 pr-7 text-sm font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
                        >

                            <option
                                value=""
                                className="bg-surface text-foreground"
                            >
                                {state === null && !error
                                    ? "Loading library..."
                                    : "Add to library"}
                            </option>

                            {Object.entries(availableStatuses).map(([value, label]) => (
                                <option
                                    key={value}
                                    value={value}
                                    className="bg-surface text-foreground"
                                >
                                    {label}
                                </option>
                            ))}

                        </select>

                        {/* Dropdown arrow */}

                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="pointer-events-none absolute right-0 h-4 w-4 text-foreground"
                            aria-hidden="true"
                        >
                            <path d="m6 9 6 6 6-6" />
                        </svg>

                    </div>

                )}

            </div>

            {/* Errors */}

            {error && (
                <p
                    role="alert"
                    className="mt-2 text-sm text-red-400"
                >
                    {error}
                </p>
            )}

        </div>
    );
}