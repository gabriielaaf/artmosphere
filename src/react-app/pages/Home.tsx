import { useEffect, useState } from "react";
import { Navigate, useNavigate, Link } from "react-router-dom";
import { getCurrentUser, logout } from "../services/auth";
import { getProfile } from "../services/profile";
import type { AuthUser } from "../services/auth";

function Home() {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [logoutError, setLogoutError] = useState("");
    const [loggingOut, setLoggingOut] = useState(false);
    const [showFollowRequests, setShowFollowRequests] = useState(false);

    const navigate = useNavigate();

    // Load authenticated user and profile visibility
    useEffect(() => {
        let cancelled = false;

        async function loadUser() {
            try {
                const currentUser = await getCurrentUser();

                if (cancelled) return;

                if (!currentUser) {
                    setUser(null);
                    return;
                }

                const profile = await getProfile();

                if (cancelled) return;

                if (!profile) {
                    setUser(null);
                    return;
                }

                setUser(currentUser);
                setShowFollowRequests(profile.is_public === 0);
            } catch {
                if (!cancelled) {
                    setError("Unable to load your profile");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadUser();

        return () => {
            cancelled = true;
        };
    }, []);

    // Logout
    async function handleLogout() {
        setLogoutError("");
        setLoggingOut(true);

        try {
            await logout();
            setUser(null);
            navigate("/login", { replace: true });
        } catch {
            setLogoutError("Unable to log out");
        } finally {
            setLoggingOut(false);
        }
    }

    // Loading state
    if (loading) {
        return <p>Loading...</p>;
    }

    // Error state
    if (error) {
        return <p role="alert">{error}</p>;
    }

    // Authentication
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return (
        <main className="min-h-screen bg-neutral-950 text-white p-8">

            {/* Header */}
            <header className="flex items-center justify-between">

                <h1 className="text-3xl font-bold">
                    artmosphere
                    <span className="text-orange-500">.</span>
                </h1>

                <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="rounded bg-orange-500 px-4 py-2 text-black disabled:opacity-50"
                >
                    {loggingOut ? "Logging out..." : "Logout"}
                </button>

            </header>

            {/* Welcome message */}
            <h2 className="text-2xl mt-8">
                Welcome, {user.username}!
            </h2>

            {/* Navigation */}
            <nav className="flex flex-wrap items-center gap-6 mt-6">

                <Link
                    to="/profile"
                    className="rounded bg-orange-500 px-4 py-2 text-black"
                >
                    My Profile
                </Link>

                <Link
                    to="/library"
                    className="rounded bg-orange-500 px-4 py-2 text-black hover:bg-orange-600"
                >
                    My Library
                </Link>

                <Link
                    to="/discover/people"
                    className="text-orange-500 hover:underline"
                >
                    Discover People
                </Link>

                <Link
                    to="/discover/movies"
                    className="rounded bg-orange-500 px-4 py-2 text-black hover:bg-orange-600"
                >
                    Discover Movies
                </Link>

                <Link
                    to="/discover/series"
                    className="rounded bg-orange-500 px-4 py-2 text-black hover:bg-orange-600"
                >
                    Discover Series
                </Link>

                <Link
                    to="/discover/music"
                    className="rounded bg-orange-500 px-4 py-2 text-black hover:bg-orange-600"
                >
                    Discover Music
                </Link>

                <Link
                    to="/discover/books"
                    className="rounded bg-orange-500 px-4 py-2 text-black hover:bg-orange-600"
                >
                    Discover Books
                </Link>

                {showFollowRequests && (
                    <Link
                        to="/requests"
                        className="text-orange-500 hover:underline"
                    >
                        Follow Requests
                    </Link>
                )}

            </nav>

            {/* Description */}
            <p className="text-neutral-400 mt-4">
                Connecting people through culture.
            </p>

            {/* Logout error */}
            {logoutError && (
                <p role="alert" className="text-red-400 mt-4">
                    {logoutError}
                </p>
            )}

        </main>
    );
}

export default Home;