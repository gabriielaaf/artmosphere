import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { getFollowRequests } from "../services/follow";
import { getProfileImageUrl } from "../services/profile";
import type { FollowRequest } from "../services/follow";

function FollowRequests() {
    const [requests, setRequests] = useState<FollowRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [unauthenticated, setUnauthenticated] = useState(false);

    // Load received follow requests
    useEffect(() => {
        const controller = new AbortController();

        async function loadRequests() {
            try {
                const result = await getFollowRequests(
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (result === null) {
                    setUnauthenticated(true);
                    return;
                }

                setRequests(result);
            } catch (error) {
                if (controller.signal.aborted) return;

                setError(
                    error instanceof Error
                        ? error.message
                        : "Unable to load follow requests"
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        loadRequests();

        return () => controller.abort();
    }, []);

    if (unauthenticated) {
        return <Navigate to="/login" replace />;
    }

    return (
        <main className="min-h-screen bg-neutral-950 text-white">
            <div className="max-w-3xl mx-auto p-8">

                <Link to="/" className="text-orange-500">
                    Back to home
                </Link>

                <h1 className="mt-8 text-2xl font-bold">
                    Follow Requests
                </h1>

                <p className="mt-2 text-neutral-400">
                    Manage the people who want to follow you.
                </p>

                {loading ? (
                    <p role="status" className="mt-8 text-neutral-400">
                        Loading requests...
                    </p>
                ) : error ? (
                    <p role="alert" className="mt-8 text-red-400">
                        {error}
                    </p>
                ) : requests.length === 0 ? (
                    <div className="mt-8 rounded-lg border border-neutral-800 p-8 text-center">
                        <h2 className="font-medium">
                            No follow requests
                        </h2>

                        <p className="mt-2 text-sm text-neutral-400">
                            New follow requests will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="mt-8 space-y-3">

                        {requests.map((request) => (
                            <div
                                key={request.username}
                                className="flex items-center gap-4 rounded-lg border border-neutral-800 p-4"
                            >
                                <Link
                                    to={`/profile/${encodeURIComponent(request.username)}`}
                                    state={{ from: "/requests" }}
                                    className="flex items-center gap-4"
                                >
                                    <div className="w-12 h-12 shrink-0 rounded-full bg-orange-500 flex items-center justify-center font-bold text-black overflow-hidden">

                                        {request.avatar_key ? (
                                            <img
                                                src={getProfileImageUrl(
                                                    "avatar",
                                                    request.avatar_key,
                                                    request.username
                                                )}
                                                alt="Profile picture"
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            request.display_name
                                                .charAt(0)
                                                .toUpperCase()
                                        )}

                                    </div>

                                    <div>
                                        <p className="font-medium">
                                            {request.display_name}
                                        </p>

                                        <p className="text-sm text-neutral-400">
                                            @{request.username}
                                        </p>
                                    </div>
                                </Link>

                                <span className="ml-auto text-sm text-neutral-400">
                                    Pending
                                </span>

                            </div>
                        ))}

                    </div>
                )}

            </div>
        </main>
    );
}

export default FollowRequests;