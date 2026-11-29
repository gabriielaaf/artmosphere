import { useEffect, useState } from "react";
import { Navigate, useNavigate, Link } from "react-router-dom";
import { getCurrentUser, logout } from "../services/auth";
import type { AuthUser } from "../services/auth";


function Home() {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [logoutError, setLogoutError] = useState("");
    const [loggingOut, setLoggingOut] = useState(false);

    const navigate = useNavigate();

    useEffect(() => {
        getCurrentUser()
            .then(setUser)
            .catch(() => setError("Unable to load your session"))
            .finally(() => setLoading(false));
    }, []);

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

    if (loading) {
        return <p>Loading...</p>;
    }

    if (error) {
        return <p role="alert">{error}</p>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return (
        <main className="min-h-screen bg-neutral-950 text-white p-8">

            <header className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">
                    artmosphere
                    <span className="text-orange-500">.</span>
                </h1>

                <button
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="rounded bg-orange-500 px-4 py-2 text-black disabled:opacity-50"
                >
                    {loggingOut ? "Logging out..." : "Logout"}
                </button>
            </header>

            <h2 className="text-2xl mt-8">
                Welcome, {user.username}!
            </h2>

            <Link to="/profile" className="inline-block mt-6 rounded bg-orange-500 px-4 py-2 text-black" >
                My Profile
            </Link>

            <Link to="/discover/people" className="text-orange-500 hover:underline" >
                Discover People
            </Link>

            <Link to="/requests" className="text-orange-500">
                Follow Requests
            </Link>

            <p className="text-neutral-400 mt-2">
                Connecting people through culture.
            </p>

            {logoutError && (
                <p role="alert" className="text-red-400 mt-4">
                    {logoutError}
                </p>
            )}

        </main>
    );
}

export default Home;