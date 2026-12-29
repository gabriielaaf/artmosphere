import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { getProfile, getUserProfile, getProfileImageUrl } from "../services/profile";
import { getProfilePosts } from "../services/posts";
import type { PublicProfile } from "../services/profile";
import type { RelationshipStatus } from "../services/follow";
import FollowButton from "../components/FollowButton";
import ProfilePosts from "../components/ProfilePosts";

type ProfileStatus =
    | "loading"
    | "ready"
    | "not-found"
    | "unauthenticated"
    | "own-profile"
    | "error";

type ProfileTab = "posts" | "favorites";

interface ProfileContentProps {
    username?: string;
}

interface ProfileStatisticProps {
    value: number | string;
    label: string;
    to?: string;
    state?: object;
}

function ProfileStatistic({
    value,
    label,
    to,
    state,
}: ProfileStatisticProps) {
    const content = (
        <>
            <span className="block text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {value}
            </span>

            <span className="mt-1 block text-xs text-muted sm:text-sm">
                {label}
            </span>
        </>
    );

    if (to) {
        return (
            <Link
                to={to}
                state={state}
                className="min-w-[75px] text-center transition-opacity hover:opacity-70"
            >
                {content}
            </Link>
        );
    }

    return (
        <div className="min-w-[75px] text-center">
            {content}
        </div>
    );
}

function ProfileTabButton({
    tab,
    activeTab,
    onClick,
}: {
    tab: ProfileTab;
    activeTab: ProfileTab;
    onClick: () => void;
}) {
    const active = tab === activeTab;

    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={`relative flex cursor-pointer items-center gap-3 px-2 py-5 text-sm font-medium transition-colors sm:text-base ${
                active
                    ? "text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-primary"
                    : "text-muted hover:text-foreground"
            }`}
        >
            {tab === "posts" ? (
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6"
                    aria-hidden="true"
                >
                    <rect x="3" y="3" width="7" height="7" rx="1" />
                    <rect x="14" y="3" width="7" height="7" rx="1" />
                    <rect x="3" y="14" width="7" height="7" rx="1" />
                    <rect x="14" y="14" width="7" height="7" rx="1" />
                </svg>
            ) : (
                <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6"
                    aria-hidden="true"
                >
                    <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
                </svg>
            )}

            <span>
                {tab === "posts" ? "Posts" : "Favorites"}
            </span>
        </button>
    );
}

function ProfileContent({ username }: ProfileContentProps) {
    const location = useLocation();

    const from = location.state?.from;

    const backPath =
        typeof from === "string" &&
        (
            from === "/" ||
            from.startsWith("/?") ||
            from === "/following" ||
            from.startsWith("/following?") ||
            from === "/discover/people" ||
            from.startsWith("/discover/people?") ||
            from === "/search" ||
            from.startsWith("/search?") ||
            from === "/requests" ||
            /^\/profile\/[a-zA-Z0-9_]+\/connections\/(followers|following)$/.test(from)
        )
            ? from
            : "/";

    const backLabel =
        backPath === "/"
            ? "Back to home"
            : backPath === "/following"
                ? "Back to following"
                : backPath === "/requests"
                    ? "Back to requests"
                    : backPath.startsWith("/profile/")
                        ? "Back to connections"
                        : "Back to search";

    const [profile, setProfile] = useState<PublicProfile | null>(null);
    const [status, setStatus] = useState<ProfileStatus>("loading");
    const [error, setError] = useState("");
    const [canViewContent, setCanViewContent] = useState(false);
    const [activeTab, setActiveTab] = useState<ProfileTab>("posts");
    const [publicationsCount, setPublicationsCount] = useState<number | null>(null);

    const isOwner = username === undefined;

    // ==========================================
    // LOAD PROFILE
    // ==========================================

    useEffect(() => {
        let cancelled = false;

        async function loadProfile() {
            setStatus("loading");
            setError("");
            setProfile(null);

            try {
                if (!username) {
                    const result = await getProfile();

                    if (cancelled) return;

                    if (!result) {
                        setStatus("unauthenticated");
                        return;
                    }

                    setProfile(result);
                    setCanViewContent(true);
                    setStatus("ready");
                    return;
                }

                const result = await getUserProfile(username);

                if (cancelled) return;

                if (result.status !== "ok") {
                    setStatus(result.status);
                    return;
                }

                if (result.is_owner) {
                    setStatus("own-profile");
                    return;
                }

                setProfile(result.profile);
                setCanViewContent(result.can_view_content);
                setStatus("ready");
            } catch {
                if (cancelled) return;

                setError("Unable to load profile.");
                setStatus("error");
            }
        }

        void loadProfile();

        return () => {
            cancelled = true;
        };
    }, [username]);

    // ==========================================
    // PUBLICATIONS COUNT
    // ==========================================

    const profileUsername = profile?.username;

    useEffect(() => {
        setPublicationsCount(null);

        if (
            status !== "ready" ||
            !profileUsername ||
            !canViewContent
        ) {
            return;
        }

        let cancelled = false;
        const controller = new AbortController();

        async function loadCount() {
            try {
                const result = await getProfilePosts(
                    profileUsername!,
                    1,
                    1,
                    controller.signal
                );

                if (!cancelled) {
                    setPublicationsCount(result.total_results);
                }
            } catch {
                if (!cancelled) {
                    setPublicationsCount(null);
                }
            }
        }

        void loadCount();

        function handlePostChange() {
            void loadCount();
        }

        window.addEventListener(
            "artmosphere:post-created",
            handlePostChange
        );

        window.addEventListener(
            "artmosphere:post-deleted",
            handlePostChange
        );

        return () => {
            cancelled = true;
            controller.abort();

            window.removeEventListener(
                "artmosphere:post-created",
                handlePostChange
            );

            window.removeEventListener(
                "artmosphere:post-deleted",
                handlePostChange
            );
        };
    }, [profileUsername, canViewContent, status]);

    // ==========================================
    // FOLLOW STATUS
    // ==========================================

    async function handleFollowStatusChange(
        relationshipStatus: RelationshipStatus
    ) {
        if (!profile) return;

        setCanViewContent(
            profile.is_public === 1 ||
            relationshipStatus === "accepted"
        );

        setError("");

        try {
            const result = await getUserProfile(profile.username);

            if (result.status === "unauthenticated") {
                setStatus("unauthenticated");
                return;
            }

            if (result.status === "not-found") {
                setStatus("not-found");
                return;
            }

            setProfile(result.profile);
            setCanViewContent(result.can_view_content);
        } catch {
            setError("Unable to refresh profile information.");
        }
    }

    // ==========================================
    // PAGE STATES
    // ==========================================

    if (status === "unauthenticated") {
        return <Navigate to="/login" replace />;
    }

    if (status === "own-profile") {
        return (
            <Navigate
                to="/profile"
                state={location.state}
                replace
            />
        );
    }

    if (status === "loading") {
        return (
            <main className="min-h-screen bg-background px-6 py-10 text-muted">
                <p role="status">Loading profile...</p>
            </main>
        );
    }

    if (status !== "ready" || !profile) {
        return (
            <main className="min-h-screen bg-background px-6 py-10 text-foreground">
                <div className="mx-auto max-w-[1200px]">
                    <Link
                        to={backPath}
                        className="text-sm text-primary hover:opacity-80"
                    >
                        ← {backLabel}
                    </Link>

                    <div className="mt-8 rounded-lg border border-border bg-surface p-10 text-center">
                        <h1 className="text-2xl font-semibold">
                            {status === "not-found"
                                ? "Profile not found"
                                : "Unable to load profile"}
                        </h1>

                        <p className="mt-3 text-sm text-muted">
                            {status === "not-found"
                                ? "The requested user does not exist."
                                : error || "Something went wrong."}
                        </p>
                    </div>
                </div>
            </main>
        );
    }

    // ==========================================
    // PROFILE DATA
    // ==========================================

    const profilePath =
        `/profile/${encodeURIComponent(profile.username)}`;

    const avatarUrl = profile.avatar_key
        ? getProfileImageUrl(
            "avatar",
            profile.avatar_key,
            username
        )
        : null;

    const coverUrl = profile.cover_key
        ? getProfileImageUrl(
            "cover",
            profile.cover_key,
            username
        )
        : null;

    const memberSince = new Date(
        profile.created_at * 1000
    ).toLocaleDateString("en-GB", {
        month: "long",
        year: "numeric",
    });

    // ==========================================
    // PROFILE PAGE
    // ==========================================

    return (
        <main className="min-h-screen w-full bg-background text-foreground">

            {/* ==================================
                CINEMATIC PROFILE HEADER
            ================================== */}

            <header className="relative isolate w-full overflow-hidden">

                {/* Cover photograph */}

                <div className="pointer-events-none absolute inset-x-0 top-0 h-[370px] overflow-hidden sm:h-[420px]">

                    {coverUrl ? (
                        <img
                            src={coverUrl}
                            alt=""
                            className="h-full w-full object-cover object-center"
                        />
                    ) : (
                        <div className="h-full w-full bg-[radial-gradient(ellipse_at_75%_15%,rgba(249,115,22,0.22),transparent_55%),linear-gradient(115deg,#291b17_0%,#171310_55%,#111111_100%)]" />
                    )}

                    {/* Darken cover for text contrast */}

                    <div className="absolute inset-0 bg-black/20" />

                    {/* Gradual transition to background */}

                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/40 via-45% to-background" />

                    {/* Strong bottom fade */}

                    <div className="absolute inset-x-0 bottom-0 h-[170px] bg-gradient-to-t from-background to-transparent" />

                </div>

                {/* Header content */}

                <div className="relative mx-auto w-full max-w-[1440px] px-5 pb-8 pt-[135px] sm:px-8 sm:pt-[165px] lg:px-11 lg:pt-[175px]">

                    <div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:gap-9">

                        {/* Avatar */}

                        <div className="relative z-10 shrink-0">

                            <div className="flex h-36 w-36 items-center justify-center overflow-hidden rounded-full border-[3px] border-primary bg-surface-hover text-4xl font-semibold shadow-[0_8px_35px_rgba(0,0,0,0.4)] sm:h-44 sm:w-44 lg:h-48 lg:w-48">

                                {avatarUrl ? (
                                    <img
                                        src={avatarUrl}
                                        alt={`${profile.display_name}'s profile picture`}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    profile.display_name
                                        .charAt(0)
                                        .toUpperCase()
                                )}

                            </div>

                        </div>

                        {/* Name and biography */}

                        <div className="min-w-0 flex-1">

                            <h1 className="break-words text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
                                {profile.display_name}
                            </h1>

                            <p className="mt-1 break-words text-sm text-neutral-300 sm:text-base">
                                @{profile.username}
                            </p>

                            {profile.bio ? (
                                <p className="mt-4 max-w-xl whitespace-pre-wrap break-words text-sm leading-relaxed text-neutral-100 sm:text-base">
                                    {profile.bio}
                                </p>
                            ) : (
                                isOwner && (
                                    <p className="mt-4 text-sm text-neutral-300">
                                        Add a biography to introduce yourself.
                                    </p>
                                )
                            )}

                            <p className="mt-3 text-xs text-neutral-400">
                                Member since {memberSince}
                            </p>

                        </div>

                        {/* Statistics and actions */}

                        <div className="flex shrink-0 flex-col gap-7 lg:items-end">

                            {/* Statistics */}

                            <div className="flex items-center gap-5 sm:gap-8">

                                <ProfileStatistic
                                    value={publicationsCount ?? "—"}
                                    label="Publications"
                                />

                                <div
                                    aria-hidden="true"
                                    className="h-10 w-px bg-white/20"
                                />

                                <ProfileStatistic
                                    value={profile.followers_count}
                                    label="Followers"
                                    to={
                                        canViewContent
                                            ? `${profilePath}/connections/followers`
                                            : undefined
                                    }
                                    state={{ from: backPath }}
                                />

                                <div
                                    aria-hidden="true"
                                    className="h-10 w-px bg-white/20"
                                />

                                <ProfileStatistic
                                    value={profile.following_count}
                                    label="Following"
                                    to={
                                        canViewContent
                                            ? `${profilePath}/connections/following`
                                            : undefined
                                    }
                                    state={{ from: backPath }}
                                />

                            </div>

                            {/* Actions */}

                            <div className="flex flex-wrap items-center gap-3">

                                {isOwner ? (
                                    <>
                                        <Link
                                            to="/profile/edit"
                                            className="inline-flex min-w-[135px] items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-black transition-opacity hover:opacity-90"
                                        >
                                            Edit profile
                                        </Link>

                                        <Link
                                            to="/preferences"
                                            className="inline-flex items-center justify-center rounded-full border border-white/15 bg-surface/80 px-6 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                                        >
                                            Edit interests
                                        </Link>
                                    </>
                                ) : (
                                    <FollowButton
                                        key={profile.username}
                                        username={profile.username}
                                        onStatusChange={handleFollowStatusChange}
                                    />
                                )}

                            </div>

                        </div>

                    </div>

                </div>

            </header>

            {/* ==================================
                MAIN PROFILE CONTENT
            ================================== */}

            <div className="mx-auto w-full max-w-[1440px] px-5 pb-16 sm:px-8 lg:px-11">

                {error && (
                    <p role="alert" className="mb-5 text-sm text-red-400">
                        {error}
                    </p>
                )}

                {/* ==================================
                    POSTS AND FAVORITES
                ================================== */}

                {canViewContent && (
                    <section className="mt-2">

                        {/* Tabs */}

                        <div className="flex items-center gap-10 border-b border-border sm:gap-14">

                            <ProfileTabButton
                                tab="posts"
                                activeTab={activeTab}
                                onClick={() => setActiveTab("posts")}
                            />

                            <ProfileTabButton
                                tab="favorites"
                                activeTab={activeTab}
                                onClick={() => setActiveTab("favorites")}
                            />

                        </div>

                        {/* Posts */}

                        {activeTab === "posts" && (
                            <ProfilePosts
                                key={profile.username}
                                username={profile.username}
                                isOwner={isOwner}
                            />
                        )}

                        {/* Favorites */}

                        {activeTab === "favorites" && (
                            <div className="py-14 text-center">

                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-primary">

                                    <svg
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        className="h-7 w-7"
                                        aria-hidden="true"
                                    >
                                        <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
                                    </svg>

                                </div>

                                <h2 className="mt-5 text-xl font-semibold">
                                    Cultural favorites
                                </h2>

                                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted">
                                    {isOwner
                                        ? "Explore the movies, series, music, and books you love."
                                        : `Discover ${profile.display_name}'s favorite cultural content.`}
                                </p>

                                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">

                                    <Link
                                        to={`${profilePath}/favorites`}
                                        className="inline-flex items-center gap-2 rounded-md border border-border px-5 py-2.5 text-sm font-medium transition-colors hover:border-primary hover:text-primary"
                                    >
                                        View favorites
                                        <span aria-hidden="true">→</span>
                                    </Link>

                                    {isOwner && (
                                        <Link
                                            to="/library"
                                            className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-black transition-opacity hover:opacity-90"
                                        >
                                            My Library
                                        </Link>
                                    )}

                                </div>

                            </div>
                        )}

                    </section>
                )}

                {/* ==================================
                    PRIVATE PROFILE
                ================================== */}

                {!canViewContent && (
                    <section className="mt-8 border-t border-border py-16 text-center">

                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-border bg-surface">

                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-8 w-8 text-muted"
                                aria-hidden="true"
                            >
                                <rect
                                    x="5"
                                    y="10"
                                    width="14"
                                    height="11"
                                    rx="2"
                                />

                                <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                            </svg>

                        </div>

                        <h2 className="mt-5 text-lg font-semibold">
                            This profile is private
                        </h2>

                        <p className="mt-2 text-sm text-muted">
                            Follow this user to see their cultural content.
                        </p>

                    </section>
                )}

            </div>

        </main>
    );
}

export default function ProfilePage() {
    const { username } = useParams();

    return (
        <ProfileContent
            key={username ?? ""}
            username={username}
        />
    );
}