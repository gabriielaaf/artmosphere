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
    | "library"
    | "search"
    | "settings"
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
    library: [
        "M12 6v15",
        "M12 6C8 3 4 3 2 4v15c4-1 7 0 10 2",
        "M12 6c4-3 8-3 10-2v15c-4-1-7 0-10 2",
    ],
    search: [
        "M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
        "m17 17 4 4",
    ],
    settings: [
        "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z",
        "M10 2h4l.6 2.5 2 .9 2.3-1.3 2.8 2.8-1.3 2.3.9 2L24 12l-2.7.8-.9 2 1.3 2.3-2.8 2.8-2.3-1.3-2 .9L14 22h-4l-.6-2.5-2-.9-2.3 1.3-2.8-2.8 1.3-2.3-.9-2L0 12l2.7-.8.9-2-1.3-2.3 2.8-2.8 2.3 1.3 2-.9L10 2Z",
    ],
    logout: [
        "M10 17l5-5-5-5",
        "M15 12H3",
        "M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7",
    ],
    plus: [
        "M12 5v14",
        "M5 12h14",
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
    className = "h-11 w-11",
}: {
    profile: Profile;
    className?: string;
}) {
    return (
        <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-hover text-base font-semibold ${className}`}>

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

    const isFeed =
        pathname === "/" ||
        pathname === "/following";

    const isExplore =
        pathname === "/discover" ||
        pathname.startsWith("/discover/");

    const isProfilePage =
        pathname.startsWith("/profile");

    const isCulturalDetail =
        /^\/(movies|series|music|books)\//.test(pathname);

    // Load account information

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

    // Logout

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

    // Profile loading error

    if (error) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-background text-red-400">

                <p role="alert">
                    {error}
                </p>

            </main>
        );
    }

    // Loading profile

    if (profile === undefined) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-background text-muted">

                <p role="status">
                    Loading...
                </p>

            </main>
        );
    }

    // Redirect unauthenticated users

    if (profile === null) {
        return <Navigate to="/login" replace />;
    }

    return (
        <div className="min-h-screen bg-background font-sans text-foreground antialiased">

            {/* Sidebar */}

            <aside className="fixed inset-x-0 bottom-0 z-50 flex items-center border-t border-border bg-sidebar md:inset-y-0 md:left-0 md:right-auto md:w-20 md:flex-col md:items-stretch md:border-r md:border-t-0 xl:w-[clamp(16rem,18vw,23rem)]">

                {/* Brand */}

                <Link
                    to="/"
                    aria-label="Artmosphere home"
                    className="hidden h-28 shrink-0 items-center justify-center md:flex xl:justify-start xl:px-9 2xl:px-12"
                >

                    <span className="font-brand text-3xl font-extrabold tracking-tight xl:hidden">
                        a<span className="text-primary">.</span>
                    </span>

                    <span className="hidden font-brand text-2xl font-extrabold tracking-[-0.06em] xl:block 2xl:text-[30px]">
                        artmosphere<span className="text-primary">.</span>
                    </span>

                </Link>

                {/* Navigation */}

                <nav
                    aria-label="Main navigation"
                    className="flex min-w-0 flex-1 justify-around md:w-full md:flex-none md:flex-col md:gap-1"
                >

                    {navigation.map(item => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/"}
                            aria-label={item.label}
                            title={item.label}
                            className={({ isActive }) => {
                                const active =
                                    isActive ||
                                    (item.path === "/discover" && isCulturalDetail);

                                return `relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-2 py-4 transition-colors md:min-h-16 md:flex-row md:gap-5 xl:justify-start xl:px-9 2xl:px-12 ${
                                    active
                                        ? "font-semibold text-foreground before:absolute before:left-0 before:top-1/4 before:hidden before:h-1/2 before:w-[3px] before:bg-primary md:before:block"
                                        : "font-medium text-muted hover:bg-surface hover:text-foreground"
                                }`;
                            }}
                        >

                            {({ isActive }) => (
                                <>

                                    <Icon
                                        name={item.icon}
                                        className={`h-6 w-6 shrink-0 2xl:h-7 2xl:w-7 ${
                                            isActive ||
                                            (item.path === "/discover" && isCulturalDetail)
                                                ? "text-primary"
                                                : ""
                                        }`}
                                    />

                                    <span className="text-center text-xs md:hidden xl:block xl:text-base 2xl:text-lg">
                                        {item.label}
                                    </span>

                                </>
                            )}

                        </NavLink>
                    ))}

                </nav>

                {/* Create post */}

                <div className="flex shrink-0 items-center justify-center px-2 md:mt-6 xl:px-9 2xl:px-12">

                    <button
                        type="button"
                        title="Create post"
                        aria-label="Create post"
                        aria-haspopup="dialog"
                        onClick={() => setShowCreatePost(true)}
                        className="flex h-11 w-11 cursor-pointer items-center justify-center gap-3 rounded-md bg-primary font-semibold text-black transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary xl:h-12 xl:w-full"
                    >

                        <Icon
                            name="plus"
                            className="h-6 w-6 shrink-0"
                        />

                        <span className="hidden text-base xl:block">
                            Create post
                        </span>

                    </button>

                </div>

                <div className="mx-9 my-6 hidden border-t border-border xl:block" />

                {/* Follow requests */}

                {profile.is_public === 0 && (

                    <Link
                        to="/requests"
                        aria-label="Follow requests"
                        title="Follow requests"
                        className="hidden items-center justify-center gap-5 py-4 text-muted transition-colors hover:text-foreground md:flex xl:justify-start xl:px-9 2xl:px-12"
                    >

                        <Icon name="people" />

                        <span className="hidden text-base xl:block">
                            Follow requests
                        </span>

                    </Link>

                )}

                {/* Account */}

                <div className="mt-auto hidden px-3 pb-8 md:block xl:px-7">

                    <div className="flex items-center gap-3">

                        <Link
                            to="/profile"
                            aria-label="My profile"
                            className="flex min-w-0 flex-1 items-center justify-center gap-3 rounded-md p-2 transition-colors hover:bg-surface xl:justify-start"
                        >

                            <Avatar profile={profile} />

                            <div className="hidden min-w-0 flex-1 xl:block">

                                <p className="truncate text-base font-semibold">
                                    {profile.display_name || profile.username}
                                </p>

                                <p className="truncate text-sm text-muted">
                                    @{profile.username}
                                </p>

                            </div>

                        </Link>

                        <Link
                            to="/profile"
                            aria-label="Profile settings"
                            title="Profile settings"
                            className="hidden p-2 text-muted transition-colors hover:text-primary xl:block"
                        >

                            <Icon
                                name="settings"
                                className="h-5 w-5"
                            />

                        </Link>

                    </div>

                </div>

            </aside>

            {/* Main application */}

            <div className="min-w-0 pb-20 md:ml-20 md:pb-0 xl:ml-[clamp(16rem,18vw,23rem)]">

                {/* Top navigation */}

                <header className="sticky top-0 z-40 border-b border-border bg-background">

                    <div className="flex h-[72px] items-center justify-between gap-5 px-6 lg:px-10">

                        {isFeed ? (

                            <nav
                                aria-label="Feed navigation"
                                className="flex h-full items-center gap-10"
                            >

                                {navigation.slice(0, 2).map(item => (
                                    <NavLink
                                        key={item.path}
                                        to={item.path}
                                        end
                                        className={({ isActive }) =>
                                            `relative flex h-full items-center whitespace-nowrap text-base transition-colors 2xl:text-lg ${
                                                isActive
                                                    ? "font-semibold text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
                                                    : "text-muted hover:text-foreground"
                                            }`
                                        }
                                    >
                                        {item.label}
                                    </NavLink>
                                ))}

                            </nav>

                        ) : (

                            <Link
                                to="/"
                                className="font-brand text-xl font-extrabold tracking-tight md:hidden"
                            >
                                artmosphere<span className="text-primary">.</span>
                            </Link>

                        )}

                        {/* Account actions */}

                        <div className="ml-auto flex items-center gap-6 lg:gap-8">

                            <Link
                                to="/discover"
                                aria-label="Explore culture"
                                title="Explore culture"
                                className="text-foreground transition-colors hover:text-primary"
                            >

                                <Icon
                                    name="search"
                                    className="h-7 w-7"
                                />

                            </Link>

                            {profile.is_public === 0 && (

                                <Link
                                    to="/requests"
                                    aria-label="Follow requests"
                                    title="Follow requests"
                                    className="text-foreground transition-colors hover:text-primary"
                                >

                                    <Icon name="people" />

                                </Link>

                            )}

                            {/* Account menu */}

                            <details
                                key={pathname}
                                className="relative"
                            >

                                <summary
                                    aria-label="Account options"
                                    className="cursor-pointer list-none [&::-webkit-details-marker]:hidden"
                                >

                                    <Avatar
                                        profile={profile}
                                        className="h-11 w-11"
                                    />

                                </summary>

                                <div className="absolute right-0 top-full mt-4 w-56 rounded-md border border-border bg-surface">

                                    <div className="border-b border-border px-5 py-4">

                                        <p className="truncate text-base font-semibold">
                                            {profile.display_name || profile.username}
                                        </p>

                                        <p className="mt-1 truncate text-sm text-muted">
                                            @{profile.username}
                                        </p>

                                    </div>

                                    <Link
                                        to="/profile"
                                        className="block px-5 py-3 text-sm transition-colors hover:bg-surface-hover"
                                    >
                                        My profile
                                    </Link>

                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        disabled={loggingOut}
                                        className="flex w-full cursor-pointer items-center justify-between px-5 py-3 text-left text-sm text-red-400 transition-colors hover:bg-surface-hover disabled:opacity-50"
                                    >

                                        {loggingOut
                                            ? "Logging out..."
                                            : "Log out"}

                                        <Icon
                                            name="logout"
                                            className="h-5 w-5"
                                        />

                                    </button>

                                </div>

                            </details>

                        </div>

                    </div>

                    {/* Explore categories */}

                    {isExplore && (

                        <nav
                            aria-label="Cultural categories"
                            className="flex items-center gap-9 overflow-x-auto border-t border-border px-6 lg:px-10"
                        >

                            {categories.map(category => (
                                <NavLink
                                    key={category.path}
                                    to={category.path}
                                    end={category.path === "/discover"}
                                    className={({ isActive }) =>
                                        `relative shrink-0 py-4 text-base transition-colors ${
                                            isActive
                                                ? "font-semibold text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary"
                                                : "text-muted hover:text-foreground"
                                        }`
                                    }
                                >
                                    {category.label}
                                </NavLink>
                            ))}

                        </nav>

                    )}

                </header>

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

            {/* Create post modal */}

            {showCreatePost && (

                <CreatePostModal
                    profile={profile}
                    onClose={() => setShowCreatePost(false)}
                />

            )}

        </div>
    );
}   