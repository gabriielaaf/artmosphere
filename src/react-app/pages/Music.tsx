import { NavLink, Outlet } from "react-router-dom";

const categories = [
    { path: "artists", label: "Artists" },
    { path: "albums", label: "Albums" },
    { path: "tracks", label: "Tracks" },
];

export default function Music() {
    return (
        <main className="bg-background px-4 py-6 text-foreground sm:px-6 sm:py-7">

            <div className="mx-auto w-full max-w-[1100px]">

                {/* Page header */}

                <header className="flex flex-wrap items-center justify-between gap-3">

                    <h1 className="text-2xl font-semibold tracking-tight">
                        Music
                    </h1>

                    {/* Spotify attribution */}

                    <div className="flex items-center gap-3">

                        <span className="text-xs text-muted">
                            Music content provided by
                        </span>

                        <img
                            src="/spotify-logo-white.svg"
                            alt="Spotify"
                            className="h-auto w-20"
                        />

                    </div>

                </header>

                {/* Music categories */}

                <nav
                    aria-label="Music categories"
                    className="mt-3 flex flex-wrap gap-7 border-b border-border"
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

                {/* Category content */}

                <Outlet />

            </div>

        </main>
    );
}