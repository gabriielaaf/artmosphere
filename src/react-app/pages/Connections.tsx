import { useEffect, useState } from "react";
import { Link, Navigate, useParams, useLocation } from "react-router-dom";
import { getConnections } from "../services/follow";
import { getProfileImageUrl } from "../services/profile";
import type { Connection, ConnectionType } from "../services/follow";

interface ConnectionsContentProps {
    username: string;
    type: ConnectionType;
}

type ConnectionsStatus =
    | "loading"
    | "ready"
    | "private"
    | "not-found"
    | "unauthenticated"
    | "error";

function ConnectionsContent({
    username,
    type
}: ConnectionsContentProps) {
    const location = useLocation();

    const [connections, setConnections] = useState<Connection[]>([]);
    const [status, setStatus] = useState<ConnectionsStatus>("loading");

    const profilePath = `/profile/${encodeURIComponent(username)}`;
    const title = type === "followers" ? "Followers" : "Following";

    // Load connections
    useEffect(() => {
        const controller = new AbortController();

        async function loadConnections() {
            try {
                const result = await getConnections(
                    username,
                    type,
                    controller.signal
                );

                if (controller.signal.aborted) return;

                if (result.status !== "ok") {
                    setStatus(result.status);
                    return;
                }

                setConnections(result.connections);
                setStatus("ready");
            } catch {
                if (controller.signal.aborted) return;

                setStatus("error");
            }
        }

        loadConnections();

        return () => controller.abort();
    }, [username, type]);

    if (status === "unauthenticated") {
        return <Navigate to="/login" replace />;
    }

    const messages = {
        loading: "Loading connections...",
        private: "This profile is private.",
        "not-found": "Profile not found.",
        error: "Unable to load connections.",
        ready: "",
    };

    return (
        <main className="min-h-screen bg-neutral-950 text-white">
            <div className="max-w-3xl mx-auto p-8">

                <Link
                    to={profilePath}
                    state={{ from: location.state?.from }}
                    className="text-orange-500"
                >
                    Back to profile
                </Link>

                <h1 className="mt-8 text-2xl font-bold">
                    {title}
                </h1>

                <p className="mt-2 text-neutral-400">
                    @{username}
                </p>

                {/* Navigation tabs */}
                <div className="mt-6 flex gap-6 border-b border-neutral-800">

                    <Link
                        to={`${profilePath}/connections/followers`}
                        state={location.state}
                        className={`pb-3 ${
                            type === "followers"
                                ? "border-b-2 border-orange-500 text-orange-500"
                                : "text-neutral-400"
                        }`}
                    >
                        Followers
                    </Link>

                    <Link
                        to={`${profilePath}/connections/following`}
                        state={location.state}
                        className={`pb-3 ${
                            type === "following"
                                ? "border-b-2 border-orange-500 text-orange-500"
                                : "text-neutral-400"
                        }`}
                    >
                        Following
                    </Link>

                </div>

                {/* Connections list */}
                {status !== "ready" ? (
                    <p className="mt-8 text-neutral-400">
                        {messages[status]}
                    </p>
                ) : connections.length === 0 ? (
                    <div className="mt-8 rounded-lg border border-neutral-800 p-8 text-center">

                        <p className="font-medium">
                            {type === "followers"
                                ? "No followers yet"
                                : "Not following anyone yet"}
                        </p>

                    </div>
                ) : (
                    <div className="mt-8 space-y-3">

                        {connections.map((connection) => (
                            <Link
                                key={connection.username}
                                to={`/profile/${encodeURIComponent(connection.username)}`}
                                state={{ from: location.pathname }}
                                className="flex items-center gap-4 rounded-lg border border-neutral-800 p-4 hover:bg-neutral-900"
                            >

                                <div className="w-12 h-12 shrink-0 rounded-full bg-orange-500 flex items-center justify-center font-bold text-black overflow-hidden">

                                    {connection.avatar_key ? (
                                        <img
                                            src={getProfileImageUrl(
                                                "avatar",
                                                connection.avatar_key,
                                                connection.username
                                            )}
                                            alt="Profile picture"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        connection.display_name
                                            .charAt(0)
                                            .toUpperCase()
                                    )}

                                </div>

                                <div>
                                    <p className="font-medium">
                                        {connection.display_name}
                                    </p>

                                    <p className="text-sm text-neutral-400">
                                        @{connection.username}
                                    </p>
                                </div>

                                {connection.is_public === 0 && (
                                    <span className="ml-auto text-xs text-neutral-400">
                                        Private
                                    </span>
                                )}

                            </Link>
                        ))}

                    </div>
                )}

            </div>
        </main>
    );
}

function Connections() {
    const { username, type } = useParams();

    if (!username || (type !== "followers" && type !== "following")) {
        return <Navigate to="/" replace />;
    }

    return (
        <ConnectionsContent
            key={`${username}:${type}`}
            username={username}
            type={type}
        />
    );
}

export default Connections;