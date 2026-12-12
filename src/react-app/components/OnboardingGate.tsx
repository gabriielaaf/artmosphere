import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getPreferences } from "../services/preferences";
import { PREFERENCE_CATEGORIES } from "../../shared/types/preferences.types";
import type { PreferencesState } from "../../shared/types/preferences.types";

export interface OnboardingContext {
    state: PreferencesState;
    setState: (state: PreferencesState) => void;
}

export default function OnboardingGate() {
    const [state, setState] = useState<PreferencesState | null | undefined>(undefined);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);

    const location = useLocation();

    useEffect(() => {
        const controller = new AbortController();

        getPreferences(controller.signal)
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
                            : "Unable to load preferences."
                    );
                }
            });

        return () => controller.abort();
    }, [retry]);

    if (error) {
        return (
            <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background p-6 text-center text-foreground">

                <h1 className="text-xl font-semibold">
                    Unable to load your account
                </h1>

                <p role="alert" className="text-sm text-muted">
                    {error}
                </p>

                <button
                    type="button"
                    onClick={() => {
                        setError("");
                        setState(undefined);
                        setRetry(previous => previous + 1);
                    }}
                    className="cursor-pointer rounded-md bg-primary px-6 py-3 text-sm font-medium text-black hover:bg-primary-hover"
                >
                    Try again
                </button>

            </main>
        );
    }

    if (state === undefined) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-background text-foreground">

                <p role="status" className="text-sm text-muted">
                    Loading your experience...
                </p>

            </main>
        );
    }

    if (state === null) {
        return <Navigate to="/login" replace />;
    }

    const completed =
        state.onboarding_step >= PREFERENCE_CATEGORIES.length;

    const isOnboarding =
        location.pathname.replace(/\/+$/, "") === "/onboarding";

    if (!completed && !isOnboarding) {
        return <Navigate to="/onboarding" replace />;
    }

    if (completed && isOnboarding) {
        return <Navigate to="/" replace />;
    }

    return (
        <Outlet
            context={{
                state,
                setState,
            } satisfies OnboardingContext}
        />
    );
}