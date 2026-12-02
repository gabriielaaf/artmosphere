import { Link, NavLink, Outlet } from "react-router-dom";

const categories = [
    { path: "artists", label: "Artists" },
    { path: "albums", label: "Albums" },
    { path: "tracks", label: "Tracks" },
];

export default function Music() {
    return (
        <main className="min-h-screen bg-neutral-950 text-white">

            {/* Header */}

            <header className="border-b border-neutral-800">
                <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
                    <Link to="/" className="text-xl font-bold">
                        artmosphere<span className="text-orange-500">.</span>
                    </Link>

                    <Link
                        to="/"
                        className="text-sm text-neutral-400 hover:text-white"
                    >
                        Back to Home
                    </Link>
                </div>
            </header>

            <div className="mx-auto max-w-7xl px-6 py-10">

                {/* Introduction */}

                <p className="text-sm font-semibold uppercase tracking-widest text-orange-500">
                    Discover
                </p>

                <h1 className="mt-2 text-4xl font-bold">
                    Music
                </h1>

                <p className="mt-3 text-neutral-400">
                    Explore artists, albums and tracks.
                </p>

                {/* Categories */}

                <nav
                    aria-label="Music categories"
                    className="mt-8 flex flex-wrap gap-3"
                >
                    {categories.map(category => (
                        <NavLink
                            key={category.path}
                            to={category.path}
                            end
                            className={({ isActive }) =>
                                `rounded-lg px-5 py-2 text-sm font-medium transition-colors ${
                                    isActive
                                        ? "bg-orange-500 text-black"
                                        : "bg-neutral-800 text-neutral-300 hover:bg-neutral-700"
                                }`
                            }
                        >
                            {category.label}
                        </NavLink>
                    ))}
                </nav>

                {/* Spotify attribution */}

                <div className="mt-4 flex items-center gap-4">
                    <span className="text-xs text-neutral-400">
                        Music content provided by
                    </span>

                    <img
                        src="/spotify-logo-white.svg"
                        alt="Spotify"
                        className="h-auto w-20"
                    />
                </div>

                {/* Category content */}

                <Outlet />
            </div>
        </main>
    );
}