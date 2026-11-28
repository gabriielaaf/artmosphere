import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { getProfile } from "../services/profile";
import type { Profile } from "../services/profile";

function ProfilePage() {
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        getProfile()
            .then(setProfile)
            .catch(() => setError("Unable to load profile"))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return <p>Loading...</p>;
    }

    if (error) {
        return <p role="alert">{error}</p>;
    }

    if (!profile) {
        return <Navigate to="/login" replace />;
    }

    return (
        <main className="min-h-screen bg-neutral-950 text-white">
            <div className="max-w-3xl mx-auto p-8">

                <Link to="/" className="text-orange-500">
                    Back to home
                </Link>

                <div className="mt-8 rounded-lg border border-neutral-800 overflow-hidden">

                    {/* Cover image */}
                    <div className="h-40 bg-neutral-800" />

                    <div className="p-6">

                        {/* Profile picture */}
                        <div className="w-24 h-24 -mt-16 rounded-full bg-orange-500 border-4 border-neutral-950 flex items-center justify-center text-3xl font-bold text-black">
                            {profile.display_name.charAt(0).toUpperCase()}
                        </div>

                        {/* Display name */}
                        <h1 className="text-2xl font-bold mt-4">
                            {profile.display_name}
                        </h1>

                        {/* Username */}
                        <p className="text-neutral-400">
                            @{profile.username}
                        </p>

                        {/* Biography */}
                        <p className="mt-4 whitespace-pre-wrap break-words">
                            {profile.bio || "No biography yet."}
                        </p>

                        {/* Account creation date */}
                        <p className="mt-6 text-sm text-neutral-500">
                            Member since{" "}
                            {new Date(
                                profile.created_at * 1000
                            ).toLocaleDateString("en-GB", {
                                month: "long",
                                year: "numeric",
                            })}
                        </p>

                    </div>
                </div>
            </div>
        </main>
    );
}

export default ProfilePage;