import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { getCurrentUser } from "../services/auth";
import type { AuthUser } from "../services/auth";

function Home() {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        getCurrentUser()
            .then(setUser)
            .catch(() => setError("Unable to load your session"))
            .finally(() => setLoading(false));
    }, []);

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
            <h1 className="text-3xl font-bold">
                artmosphere<span className="text-orange-500">.</span>
            </h1>

            <h2 className="text-2xl mt-8">
                Welcome, {user.username}!
            </h2>

            <p className="text-neutral-400 mt-2">
                Connecting people through culture.
            </p>
        </main>
    );
}

export default Home;