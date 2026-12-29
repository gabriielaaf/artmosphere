import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { logout } from "../services/auth";
import { getProfile, getProfileImageUrl } from "../services/profile";
import CreatePostModal from "./CreatePostModal";
import type { Profile } from "../services/profile";

type IconName =
    | "home"
    | "people"
    | "explore"
    | "search"
    | "library"
    | "logout"
    | "plus";

const icons: Record<IconName, string[]> = {
    home: [
        "M3 10.5 12 3l9 7.5",
        "M5 9v12h5v-7h4v7h5V9",
    ],
    people: [
        "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",
        "M22 21v-2a4 4 0 0 0-3-3.87",
        "M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
        "M16 3.13a4 4 0 0 1 0 7.75",
    ],
    explore: [
        "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
        "m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z",
    ],
    search: [
        "M21 21l-4.35-4.35",
        "M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    ],
    library: [
        "M12 6v15",
        "M12 6C8 3 4 3 2 4v15c4-1 7 0 10 2",
        "M12 6c4-3 8-3 10-2v15c-4-1-7 0-10 2",
    ],
    logout: [
        "M10 17l5-5-5-5",
        "M15 12H3",
        "M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7",
    ],
    plus: [
        "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z",
        "M12 7v10M7 12h10",
    ],
};

function Icon({
    name,
    className = "h-6 w-6",
}: {
    name: IconName;
    className?: string;
}) {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
            aria-hidden="true"
        >
            {icons[name].map((path, index) => (
                <path key={index} d={path} />
            ))}
        </svg>
    );
}

const navigation: {
    path: string;
    label: string;
    icon: IconName;
}[] = [
        { path: "/", label: "For You", icon: "home" },
        { path: "/following", label: "Following", icon: "people" },
        { path: "/discover", label: "Explore", icon: "explore" },
        { path: "/search", label: "Search", icon: "search" },
        { path: "/library", label: "My Library", icon: "library" },
    ];

const categories = [
    { path: "/discover", label: "All" },
    { path: "/discover/movies", label: "Movies" },
    { path: "/discover/series", label: "Series" },
    { path: "/discover/music", label: "Music" },
    { path: "/discover/books", label: "Books" },
];

function Avatar({
    profile,
    className = "h-9 w-9",
}: {
    profile: Profile;
    className?: string;
}) {
    return (
        <div
            className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-hover text-sm font-semibold ${className}`}
        >
            {profile.avatar_key ? (
                <img
                    src={getProfileImageUrl("avatar", profile.avatar_key)}
                    alt=""
                    className="h-full w-full object-cover"
                />
            ) : (
                (profile.display_name || profile.username)
                    .charAt(0)
                    .toUpperCase()
            )}
        </div>
    );
}

export default function Navbar() {
    const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
    const [error, setError] = useState("");
    const [logoutError, setLogoutError] = useState("");
    const [loggingOut, setLoggingOut] = useState(false);
    const [showCreatePost, setShowCreatePost] = useState(false);

    const location = useLocation();
    const navigate = useNavigate();

    const pathname = location.pathname;

    // ==========================================
    // PAGE IDENTIFICATION
    // ==========================================

    const isFeed =
        pathname === "/" ||
        pathname === "/following";

    const isMovieDetails =
        pathname.startsWith("/movies/");

    const isSeriesDetails =
        pathname.startsWith("/series/");

    const isMusicDetails =
        pathname.startsWith("/music/artists/") ||
        pathname.startsWith("/music/albums/") ||
        pathname.startsWith("/music/tracks/");

    const isMusicDiscovery =
        pathname === "/discover/music" ||
        pathname.startsWith("/discover/music/");

    // Book Details and Author Details

    const isBookDetails =
        pathname.startsWith("/books/");

    const isBookDiscovery =
        pathname === "/discover/books" ||
        pathname.startsWith("/discover/books/");

    const isLibrary =
        pathname === "/library";

    const isSearch =
        pathname === "/search";

    // Discovery pages, library and search share the centered layout

    const isMediaDiscovery =
        pathname === "/discover" ||
        pathname === "/discover/movies" ||
        pathname === "/discover/series" ||
        isMovieDetails ||
        isSeriesDetails ||
        isMusicDiscovery ||
        isMusicDetails ||
        isBookDiscovery ||
        isBookDetails ||
        isLibrary ||
        isSearch;

    const isExplore =
        pathname === "/discover" ||
        pathname.startsWith("/discover/");

    const isProfilePage =
        pathname.startsWith("/profile");

    const isCulturalDetail =
        isMovieDetails ||
        isSeriesDetails ||
        isMusicDetails ||
        isBookDetails;

    // Show cultural navigation on discovery and detail pages

    const showCulturalNavigation =
        isExplore ||
        isCulturalDetail;

    // ==========================================
    // LOAD ACCOUNT INFORMATION
    // ==========================================

    useEffect(() => {
        let cancelled = false;

        getProfile()
            .then(result => {
                if (!cancelled) {
                    setProfile(result);
                    setError("");
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setError("Unable to load your profile.");
                }
            });

        return () => {
            cancelled = true;
        };
    }, [isProfilePage]);

    // ==========================================
    // LOGOUT
    // ==========================================

    async function handleLogout() {
        setLogoutError("");
        setLoggingOut(true);

        try {
            await logout();

            navigate("/login", { replace: true });
        } catch {
            setLogoutError("Unable to log out.");
        } finally {
            setLoggingOut(false);
        }
    }

    // ==========================================
    // AUTHENTICATION STATES
    // ==========================================

    if (error) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-background text-red-400">
                <p role="alert">{error}</p>
            </main>
        );
    }

    if (profile === undefined) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-background text-muted">
                <p role="status">Loading...</p>
            </main>
        );
    }

    if (profile === null) {
        return <Navigate to="/login" replace />;
    }

    const account = profile;

    // ==========================================
    // ACCOUNT MENU
    // ==========================================

    function renderAccountMenu(mobile = false) {
        return (
            <details
                key={pathname}
                className="relative min-w-0"
            >
                <summary
                    aria-label="Account options"
                    className="flex cursor-pointer list-none items-center gap-3 rounded-md p-2 transition-colors hover:bg-surface [&::-webkit-details-marker]:hidden"
                >
                    <Avatar profile={account} />

                    {!mobile && (
                        <span className="hidden min-w-0 flex-1 truncate text-sm font-medium xl:block">
                            @{account.username}
                        </span>
                    )}
                </summary>

                <div
                    className={`absolute z-50 w-48 rounded-md border border-border bg-surface shadow-lg ${mobile
                        ? "right-0 top-full mt-2"
                        : "bottom-full left-0 mb-2"
                        }`}
                >
                    <Link
                        to="/profile"
                        className="block px-4 py-3 text-sm hover:bg-surface-hover"
                    >
                        My profile
                    </Link>

                    {account.is_public === 0 && (
                        <Link
                            to="/requests"
                            className="block px-4 py-3 text-sm hover:bg-surface-hover"
                        >
                            Follow requests
                        </Link>
                    )}

                    <button
                        type="button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        className="flex w-full cursor-pointer items-center justify-between border-t border-border px-4 py-3 text-left text-sm text-red-400 hover:bg-surface-hover disabled:opacity-50"
                    >
                        {loggingOut ? "Logging out..." : "Log out"}

                        <Icon
                            name="logout"
                            className="h-5 w-5"
                        />
                    </button>
                </div>
            </details>
        );
    }

    // ==========================================
    // MAIN LAYOUT
    // ==========================================

    return (
        <div className="min-h-screen bg-background font-sans text-foreground antialiased">

            {/* ==================================
                SIDEBAR
            ================================== */}

            <aside className="fixed inset-x-0 bottom-0 z-50 flex items-center border-t border-border bg-background md:inset-y-0 md:left-0 md:right-auto md:grid md:w-20 md:grid-rows-[1fr_auto_1fr] md:items-stretch md:border-0 xl:w-56">

                {/* Brand */}

                <Link
                    to="/"
                    aria-label="Artmosphere home"
                    className="hidden items-start justify-center pt-14 md:flex xl:justify-start xl:px-8"
                >
                    <span className="font-brand text-2xl font-extrabold tracking-tight xl:hidden">
                        a<span className="text-primary">.</span>
                    </span>

                    <span className="hidden font-brand text-2xl font-extrabold tracking-tight xl:block">
                        artmosphere<span className="text-primary">.</span>
                    </span>
                </Link>

                {/* Main navigation */}

                <nav
                    aria-label="Main navigation"
                    className="flex min-w-0 flex-1 justify-around md:flex-col md:gap-1"
                >
                    {navigation.map(item => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/"}
                            aria-label={item.label}
                            title={item.label}
                            className={({ isActive }) =>
                                `flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-md px-2 py-3 text-sm transition-colors md:flex-none md:flex-row md:gap-4 xl:justify-start xl:px-8 ${isActive ||
                                    (item.path === "/discover" && isCulturalDetail)
                                    ? "font-semibold text-primary"
                                    : "text-muted hover:bg-surface hover:text-foreground"
                                }`
                            }
                        >
                            <Icon
                                name={item.icon}
                                className="h-6 w-6 shrink-0"
                            />

                            <span className="hidden sm:block sm:text-xs md:hidden xl:block xl:text-sm">
                                {item.label}
                            </span>
                        </NavLink>
                    ))}

                    {/* Create post */}

                    <button
                        type="button"
                        title="Create post"
                        aria-label="Create post"
                        aria-haspopup="dialog"
                        onClick={() => setShowCreatePost(true)}
                        className="flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-md px-2 py-3 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground md:flex-none md:flex-row md:gap-4 xl:justify-start xl:px-8"
                    >
                        <Icon
                            name="plus"
                            className="h-6 w-6 shrink-0 text-primary"
                        />

                        <span className="hidden sm:block sm:text-xs md:hidden xl:block xl:text-sm">
                            Create post
                        </span>
                    </button>
                </nav>

                {/* Account */}

                <div className="hidden self-end px-3 pb-14 md:block xl:px-6">
                    {renderAccountMenu()}
                </div>
            </aside>

            {/* ==================================
                MAIN APPLICATION
            ================================== */}

            <div
                className={`min-w-0 pb-20 md:pb-0 ${isFeed || isMediaDiscovery
                    ? "md:px-20 xl:px-56"
                    : "md:ml-20 xl:ml-56"
                    }`}
            >

                {/* ==================================
                    FEED HEADER
                ================================== */}

                {isProfilePage ? null : isFeed ? (
                    <header className="sticky top-0 z-40 bg-background pt-6 sm:pt-8">

                        <div className="mx-auto flex w-full max-w-[1080px] justify-center gap-12 px-4 sm:px-6 xl:gap-16">

                            {/* Feed navigation */}

                            <div className="flex h-14 w-full max-w-[560px] items-center justify-between border-b border-border">

                                <nav
                                    aria-label="Feed navigation"
                                    className="flex h-full items-center gap-7"
                                >
                                    {navigation.slice(0, 2).map(item => (
                                        <NavLink
                                            key={item.path}
                                            to={item.path}
                                            end
                                            className={({ isActive }) =>
                                                `relative flex h-full items-center text-sm transition-colors ${isActive
                                                    ? "font-semibold text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
                                                    : "text-muted hover:text-foreground"
                                                }`
                                            }
                                        >
                                            {item.label}
                                        </NavLink>
                                    ))}
                                </nav>

                                {/* Mobile account */}

                                <div className="md:hidden">
                                    {renderAccountMenu(true)}
                                </div>

                            </div>

                            {/* Space for right suggestions panel */}

                            <div
                                className="hidden w-[280px] shrink-0 xl:block"
                                aria-hidden="true"
                            />

                        </div>

                    </header>
                ) : (

                    /* ==================================
                    DISCOVERY HEADER
                    ================================== */

                    <header
                        className={`sticky top-0 z-40 bg-background ${isMediaDiscovery
                            ? "px-4 pt-6 sm:px-6 sm:pt-8"
                            : "border-b border-border"
                            }`}
                    >

                        {/* Mobile header */}

                        <div
                            className={`flex h-[72px] items-center justify-between px-6 md:justify-end lg:px-10 ${isMediaDiscovery ? "md:hidden" : ""
                                }`}
                        >
                            <Link
                                to="/"
                                className="font-brand text-xl font-extrabold tracking-tight md:hidden"
                            >
                                artmosphere
                                <span className="text-primary">.</span>
                            </Link>

                            {renderAccountMenu(true)}
                        </div>

                        {/* Cultural categories */}

                        {showCulturalNavigation && (
                            <nav
                                aria-label="Cultural categories"
                                className={`flex items-center gap-8 overflow-x-auto ${isMediaDiscovery
                                    ? "mx-auto w-full max-w-[1100px] border-b border-border"
                                    : "border-t border-border px-6 lg:px-10"
                                    }`}
                            >
                                {categories.map(category => (
                                    <NavLink
                                        key={category.path}
                                        to={category.path}
                                        end={category.path === "/discover"}
                                        className={({ isActive }) => {
                                            const isSelected =
                                                isActive ||
                                                (isMovieDetails &&
                                                    category.path === "/discover/movies") ||
                                                (isSeriesDetails &&
                                                    category.path === "/discover/series") ||
                                                (isMusicDetails &&
                                                    category.path === "/discover/music") ||
                                                (isBookDetails &&
                                                    category.path === "/discover/books");

                                            return `relative shrink-0 py-4 text-sm transition-colors ${isSelected
                                                ? "font-semibold text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
                                                : "text-muted hover:text-foreground"
                                                }`;
                                        }}
                                    >
                                        {category.label}
                                    </NavLink>
                                ))}
                            </nav>
                        )}
                    </header>
                )}

                {/* Logout error */}

                {logoutError && (
                    <p
                        role="alert"
                        className="px-8 py-4 text-sm text-red-400"
                    >
                        {logoutError}
                    </p>
                )}

                {/* Current page */}

                <Outlet context={profile} />
            </div>

            {/* ==================================
                CREATE POST MODAL
            ================================== */}

            {showCreatePost && (
                <CreatePostModal
                    profile={profile}
                    onClose={() => setShowCreatePost(false)}
                />
            )}
        </div>
    );
}