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
        <div className="mt-6">
            <div className="flex flex-wrap items-center gap-3">

                {/* Favorite button */}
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
                    title={
                        isFavorite
                            ? "Remove from favorites"
                            : "Add to favorites"
                    }
                    className={`flex h-11 w-11 items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed
                        ${isFavorite
                            ? "border-orange-500 bg-orange-500/10 text-orange-500"
                            : "border-neutral-700 bg-neutral-900/80 text-neutral-300 hover:border-orange-500 hover:text-orange-500"
                        }`}
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill={isFavorite ? "currentColor" : "none"}
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z" />
                    </svg>
                </button>

                {/* Consumption status */}

                {availableStatuses && (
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
                        className="h-11 min-w-44 rounded-lg border border-neutral-700 bg-neutral-900 px-4 text-sm text-white transition-colors hover:border-orange-500 focus:border-orange-500 focus:outline-none disabled:cursor-not-allowed"
                    >
                        <option value="">
                            {state === null && !error
                                ? "Loading library..."
                                : "Add to library"}
                        </option>

                        {Object.entries(availableStatuses).map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                )}
            </div>

            {error && (
                <p role="alert" className="mt-2 text-sm text-red-400">
                    {error}
                </p>
            )}
        </div>
    );
}