import { NavLink, Outlet } from "react-router-dom";

const categories = [
    { path: "artists", label: "Artists" },
    { path: "albums", label: "Albums" },
    { path: "tracks", label: "Tracks" },
];

export default function Music() {
    return (
        <main className="min-h-[calc(100dvh-72px)] bg-background text-foreground">
            <div className="mx-auto w-full max-w-[1600px] px-5 py-7 sm:px-6 lg:px-10">

                <h1 className="text-2xl font-semibold tracking-tight">
                    Music
                </h1>

                {/* Categories */}

                <nav
                    aria-label="Music categories"
                    className="mt-4 flex flex-wrap gap-7 border-b border-border"
                >
                    {categories.map(category => (
                        <NavLink
                            key={category.path}
                            to={category.path}
                            end
                            className={({ isActive }) =>
                                `border-b-2 px-1 py-3 text-sm font-medium transition-colors ${
                                    isActive
                                        ? "border-primary text-primary"
                                        : "border-transparent text-muted hover:text-foreground"
                                }`
                            }
                        >
                            {category.label}
                        </NavLink>
                    ))}
                </nav>

                {/* Spotify attribution */}

                <div className="mt-4 flex items-center gap-4">
                    <span className="text-xs text-muted">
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