import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { getFollowStatus, followUser, unfollowUser } from "../services/follow";
import type { RelationshipStatus } from "../services/follow";

interface FollowButtonProps {
    username: string;
    onStatusChange?: (status: RelationshipStatus) => void | Promise<void>;
}

function FollowButton({ username, onStatusChange }: FollowButtonProps) {
    const [status, setStatus] = useState<RelationshipStatus | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [unauthenticated, setUnauthenticated] = useState(false);

    // Load relationship status
    useEffect(() => {
        const controller = new AbortController();

        async function loadStatus() {
            try {
                const result = await getFollowStatus(
                    username,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (result === null) {
                    setUnauthenticated(true);
                    return;
                }

                setStatus(result);
                await onStatusChange?.(result);
                
            } catch (error) {
                if (controller.signal.aborted) return;

                setError(
                    error instanceof Error
                        ? error.message
                        : "Unable to load relationship"
                );
            }
        }

        loadStatus();

        return () => controller.abort();
    }, [username]);

    // Follow, unfollow or cancel request
    async function handleClick() {
        if (busy || status === null) return;

        setBusy(true);
        setError("");

        try {
            const result =
                status === "none"
                    ? await followUser(username)
                    : await unfollowUser(username);

            if (result === null) {
                setUnauthenticated(true);
                return;
            }

            setStatus(result);
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong"
            );
        } finally {
            setBusy(false);
        }
    }

    if (unauthenticated) {
        return <Navigate to="/login" replace />;
    }

    const label =
        status === null
            ? error ? "Unavailable" : "Loading..."
            : busy
                ? "Updating..."
                : status === "none"
                    ? "Follow"
                    : status === "pending"
                        ? "Requested"
                        : "Following";

    return (
        <div>
            <button
                type="button"
                onClick={handleClick}
                disabled={status === null || busy}
                className={`rounded px-4 py-2 font-medium transition-colors
                    disabled:opacity-50 disabled:cursor-not-allowed
                    ${status === "none"
                        ? "bg-orange-500 text-black hover:bg-orange-400"
                        : "border border-neutral-700 text-white hover:bg-neutral-800"
                    }`}
            >
                {label}
            </button>

            {error && (
                <p role="alert" className="mt-2 text-sm text-red-400">
                    {error}
                </p>
            )}
        </div>
    );
}

export default FollowButton;