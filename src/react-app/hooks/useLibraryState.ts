import { useEffect, useRef, useState } from "react";
import { getLibraryState, setFavorite, setLibraryStatus, isContributorType } from "../services/library";
import type { LibraryActionType, LibraryState, LibraryStatus } from "../services/library";

export function useLibraryState(
    type: LibraryActionType,
    id: number | string
) {
    const [state, setState] = useState<LibraryState | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const updating = useRef(false);

    // Load library state

    useEffect(() => {
        const controller = new AbortController();

        getLibraryState(type, id, controller.signal)
            .then(result => {
                if (!controller.signal.aborted) {
                    setState(result);
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load library state."
                    );
                }
            });

        return () => controller.abort();
    }, [type, id]);

    // Optimistic update

    async function updateState(
        nextState: LibraryState,
        request: () => Promise<LibraryState>
    ) {
        if (!state || updating.current) return;

        const previousState = state;

        updating.current = true;

        setBusy(true);
        setError("");
        setState(nextState);

        try {
            const result = await request();

            setState(result);

        } catch (error) {
            setState(previousState);

            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to update library."
            );
        } finally {
            updating.current = false;
            setBusy(false);
        }
    }

    // Toggle favorite

    async function toggleFavorite() {
        if (!state) return;

        const isFavorite = !state.is_favorite;

        await updateState(
            {
                ...state,
                is_favorite: isFavorite,
            },
            () => setFavorite(type, id, isFavorite)
        );
    }

    async function changeStatus(status: LibraryStatus | null) {
        if (isContributorType(type)) return;

        if (!state || state.status === status) return;

        await updateState(
            {
                ...state,
                status,
            },
            () => setLibraryStatus(type, id, status)
        );
    }

    return {
        state,
        busy,
        error,
        toggleFavorite,
        changeStatus,
    };
}