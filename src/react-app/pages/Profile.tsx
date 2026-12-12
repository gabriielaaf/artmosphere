import { useEffect, useState } from "react";
import { Link, Navigate, useParams, useLocation } from "react-router-dom";
import { getProfile, getUserProfile, updateProfile, uploadProfileImage, removeProfileImage, getProfileImageUrl, PROFILE_IMAGE_KEYS } from "../services/profile";
import type { FormEvent } from "react";
import type { PublicProfile, ProfileImageKind } from "../services/profile";
import type { RelationshipStatus } from "../services/follow";
import FollowButton from "../components/FollowButton";
import ProfileImageActions from "../components/ProfileImageActions";
import ProfilePosts from "../components/ProfilePosts";

interface ImageOperation {
    kind: ProfileImageKind;
    action: "upload" | "remove";
}

type ProfileStatus =
    | "loading"
    | "ready"
    | "not-found"
    | "unauthenticated"
    | "own-profile"
    | "error";

interface ProfileContentProps {
    username?: string;
}

function ProfileContent({ username }: ProfileContentProps) {
    // Navigation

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

    // Profile state

    const [profile, setProfile] = useState<PublicProfile | null>(null);
    const [status, setStatus] = useState<ProfileStatus>("loading");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [canViewContent, setCanViewContent] = useState(false);

    // Profile editing

    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [displayName, setDisplayName] = useState("");
    const [bio, setBio] = useState("");
    const [isPublic, setIsPublic] = useState(true);

    // Image management

    const [imageOperation, setImageOperation] =
        useState<ImageOperation | null>(null);

    const imageBusy = imageOperation !== null;
    const isOwner = username === undefined;

    // Load profile

    useEffect(() => {
        let cancelled = false;

        async function loadProfile() {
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

                setError("Unable to load profile");
                setStatus("error");
            }
        }

        loadProfile();

        return () => {
            cancelled = true;
        };
    }, [username]);

    // Upload profile image

    async function handleImageUpload(
        kind: ProfileImageKind,
        file: File
    ) {
        if (!isOwner || imageBusy || editing || saving) return;

        setError("");
        setSuccess("");

        if (file.size > 5 * 1024 * 1024) {
            setError("Image must not exceed 5 MiB");
            return;
        }

        setImageOperation({ kind, action: "upload" });

        try {
            const imageKey = await uploadProfileImage(kind, file);

            if (imageKey === null) {
                setStatus("unauthenticated");
                return;
            }

            setProfile(current =>
                current
                    ? {
                        ...current,
                        [PROFILE_IMAGE_KEYS[kind]]: imageKey,
                    }
                    : current
            );

            setSuccess(
                kind === "avatar"
                    ? "Profile picture updated successfully"
                    : "Cover image updated successfully"
            );

        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong"
            );
        } finally {
            setImageOperation(null);
        }
    }

    // Remove profile image

    async function handleImageRemove(kind: ProfileImageKind) {
        if (
            !isOwner ||
            !profile?.[PROFILE_IMAGE_KEYS[kind]] ||
            imageBusy ||
            editing ||
            saving
        ) {
            return;
        }

        setError("");
        setSuccess("");
        setImageOperation({ kind, action: "remove" });

        try {
            const removed = await removeProfileImage(kind);

            if (!removed) {
                setStatus("unauthenticated");
                return;
            }

            setProfile(current =>
                current
                    ? {
                        ...current,
                        [PROFILE_IMAGE_KEYS[kind]]: null,
                    }
                    : current
            );

            setSuccess(
                kind === "avatar"
                    ? "Profile picture removed successfully"
                    : "Cover image removed successfully"
            );

        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong"
            );
        } finally {
            setImageOperation(null);
        }
    }

    // Start editing

    function handleEdit() {
        if (!isOwner || !profile || imageBusy) return;

        setDisplayName(profile.display_name);
        setBio(profile.bio);
        setIsPublic(profile.is_public === 1);

        setError("");
        setSuccess("");
        setEditing(true);
    }

    // Cancel editing

    function handleCancel() {
        setEditing(false);
        setError("");
        setSuccess("");
    }

    // Save profile changes

    async function handleSave(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (
            !isOwner ||
            saving ||
            imageBusy ||
            !displayName.trim()
        ) {
            return;
        }

        setError("");
        setSuccess("");
        setSaving(true);

        try {
            const updatedProfile = await updateProfile({
                display_name: displayName,
                bio,
                is_public: isPublic,
            });

            if (!updatedProfile) {
                setStatus("unauthenticated");
                return;
            }

            setProfile(updatedProfile);
            setEditing(false);
            setSuccess("Profile updated successfully");

        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Something went wrong"
            );
        } finally {
            setSaving(false);
        }
    }

    // Refresh profile after follow status changes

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
            setError("Unable to refresh profile information");
        }
    }

    // Authentication and owner redirection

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

    // Loading state

    if (status === "loading") {
        return (
            <main className="min-h-screen bg-neutral-950 p-8 text-white">
                <p role="status">Loading profile...</p>
            </main>
        );
    }

    // Unavailable profiles

    if (status !== "ready" || !profile) {
        const title =
            status === "not-found"
                ? "Profile not found"
                : "Unable to load profile";

        const description =
            status === "not-found"
                ? "The requested user does not exist."
                : error || "Something went wrong.";

        return (
            <main className="min-h-screen bg-neutral-950 text-white">

                <div className="mx-auto max-w-3xl p-8">

                    <Link
                        to={backPath}
                        className="text-orange-500"
                    >
                        {backLabel}
                    </Link>

                    <div className="mt-8 rounded-lg border border-neutral-800 p-12 text-center">

                        <h1 className="text-2xl font-bold">
                            {title}
                        </h1>

                        <p className="mt-4 text-neutral-400">
                            {description}
                        </p>

                    </div>

                </div>

            </main>
        );
    }

    return (
        <main className="min-h-screen bg-neutral-950 text-white">

            <div className="mx-auto max-w-3xl p-8">

                {/* Back navigation */}

                <Link
                    to={backPath}
                    className="text-orange-500"
                >
                    {backLabel}
                </Link>

                <div className="mt-8 overflow-hidden rounded-lg border border-neutral-800">

                    {/* Cover image */}

                    <div className="relative h-40 bg-neutral-800">

                        {profile.cover_key && (
                            <img
                                src={getProfileImageUrl(
                                    "cover",
                                    profile.cover_key,
                                    username
                                )}
                                alt="Profile cover"
                                className="h-full w-full object-cover"
                            />
                        )}

                        {isOwner && !editing && (
                            <div className="absolute right-3 top-3">

                                <ProfileImageActions
                                    kind="cover"
                                    imageKey={profile.cover_key}
                                    busy={imageBusy}
                                    operation={
                                        imageOperation?.kind === "cover"
                                            ? imageOperation.action
                                            : undefined
                                    }
                                    onUpload={file =>
                                        handleImageUpload("cover", file)
                                    }
                                    onRemove={() =>
                                        handleImageRemove("cover")
                                    }
                                />

                            </div>
                        )}

                        {/* Follow actions */}

                        {!isOwner && (
                            <div className="ml-auto flex justify-end">

                                <FollowButton
                                    key={profile.username}
                                    username={profile.username}
                                    onStatusChange={handleFollowStatusChange}
                                />

                            </div>
                        )}

                    </div>

                    <div className="p-6">

                        {/* Avatar and profile actions */}

                        <div className="flex items-start justify-between gap-4">

                            {/* Avatar */}

                            <div className="relative -mt-16 flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-neutral-950 bg-orange-500 text-3xl font-bold text-black">

                                {profile.avatar_key ? (
                                    <img
                                        src={getProfileImageUrl(
                                            "avatar",
                                            profile.avatar_key,
                                            username
                                        )}
                                        alt="Profile picture"
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    profile.display_name
                                        .charAt(0)
                                        .toUpperCase()
                                )}

                            </div>

                            {/* Owner actions */}

                            {isOwner && !editing && (
                                <div className="flex flex-wrap justify-end gap-3">

                                    <ProfileImageActions
                                        kind="avatar"
                                        imageKey={profile.avatar_key}
                                        busy={imageBusy}
                                        operation={
                                            imageOperation?.kind === "avatar"
                                                ? imageOperation.action
                                                : undefined
                                        }
                                        onUpload={file =>
                                            handleImageUpload("avatar", file)
                                        }
                                        onRemove={() =>
                                            handleImageRemove("avatar")
                                        }
                                    />

                                    <button
                                        type="button"
                                        onClick={handleEdit}
                                        disabled={imageBusy}
                                        className="rounded border border-neutral-700 px-4 py-2 hover:bg-neutral-800 disabled:opacity-50"
                                    >
                                        Edit Profile
                                    </button>

                                    <Link
                                        to="/preferences"
                                        className="inline-flex items-center gap-2 rounded border border-neutral-700 px-4 py-2 transition-colors hover:border-primary hover:text-primary"
                                    >

                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.7"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            className="h-4 w-4"
                                            aria-hidden="true"
                                        >
                                            <path d="M4 7h16M4 17h16" />
                                            <circle cx="8" cy="7" r="2" fill="currentColor" />
                                            <circle cx="16" cy="17" r="2" fill="currentColor" />
                                        </svg>

                                        Edit interests

                                    </Link>

                                </div>
                            )}

                        </div>

                        {isOwner && editing ? (

                            /* Edit profile form */

                            <form
                                onSubmit={handleSave}
                                className="mt-6 space-y-4"
                            >

                                {/* Display name */}

                                <div>

                                    <label htmlFor="display-name">
                                        Display name
                                    </label>

                                    <input
                                        id="display-name"
                                        value={displayName}
                                        onChange={event =>
                                            setDisplayName(event.target.value)
                                        }
                                        maxLength={50}
                                        required
                                        disabled={saving}
                                        className="mt-1 w-full rounded border border-neutral-700 bg-neutral-900 p-3"
                                    />

                                </div>

                                {/* Biography */}

                                <div>

                                    <label htmlFor="bio">
                                        Biography
                                    </label>

                                    <textarea
                                        id="bio"
                                        value={bio}
                                        onChange={event =>
                                            setBio(event.target.value)
                                        }
                                        maxLength={500}
                                        rows={5}
                                        disabled={saving}
                                        className="mt-1 w-full resize-none rounded border border-neutral-700 bg-neutral-900 p-3"
                                    />

                                    <p className="text-right text-sm text-neutral-500">
                                        {bio.length}/500
                                    </p>

                                </div>

                                {/* Profile visibility */}

                                <fieldset
                                    disabled={saving}
                                    className="space-y-3"
                                >

                                    <legend className="mb-3">
                                        Profile visibility
                                    </legend>

                                    <label className="flex cursor-pointer items-start gap-3 rounded border border-neutral-700 p-4 hover:bg-neutral-900">

                                        <input
                                            type="radio"
                                            name="visibility"
                                            value="public"
                                            checked={isPublic}
                                            onChange={() => setIsPublic(true)}
                                            className="mt-1 accent-orange-500"
                                        />

                                        <span>

                                            <span className="block font-medium">
                                                Public profile
                                            </span>

                                            <span className="block text-sm text-neutral-400">
                                                Other Artmosphere users can view
                                                your profile and shared cultural
                                                content.
                                            </span>

                                        </span>

                                    </label>

                                    <label className="flex cursor-pointer items-start gap-3 rounded border border-neutral-700 p-4 hover:bg-neutral-900">

                                        <input
                                            type="radio"
                                            name="visibility"
                                            value="private"
                                            checked={!isPublic}
                                            onChange={() => setIsPublic(false)}
                                            className="mt-1 accent-orange-500"
                                        />

                                        <span>

                                            <span className="block font-medium">
                                                Private profile
                                            </span>

                                            <span className="block text-sm text-neutral-400">
                                                Your basic profile information
                                                remains visible, but access to
                                                your cultural content is restricted.
                                            </span>

                                        </span>

                                    </label>

                                </fieldset>

                                {/* Form buttons */}

                                <div className="flex justify-end gap-3">

                                    <button
                                        type="button"
                                        onClick={handleCancel}
                                        disabled={saving}
                                        className="rounded border border-neutral-700 px-4 py-2 disabled:opacity-50"
                                    >
                                        Cancel
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={
                                            saving || !displayName.trim()
                                        }
                                        className="rounded bg-orange-500 px-4 py-2 font-medium text-black disabled:opacity-50"
                                    >
                                        {saving
                                            ? "Saving..."
                                            : "Save changes"}
                                    </button>

                                </div>

                            </form>

                        ) : (

                            /* Basic profile information */

                            <>

                                <h1 className="mt-4 text-2xl font-bold">
                                    {profile.display_name}
                                </h1>

                                <p className="text-neutral-400">
                                    @{profile.username}
                                </p>

                                {/* Visibility indicator */}

                                {isOwner && (
                                    <span className="mt-3 inline-block rounded-full border border-neutral-700 px-3 py-1 text-xs text-neutral-400">
                                        {profile.is_public === 1
                                            ? "Public profile"
                                            : "Private profile"}
                                    </span>
                                )}

                                {/* Social connections */}

                                <div className="mt-4 flex gap-6">

                                    {canViewContent ? (
                                        <>
                                            <Link
                                                to={`/profile/${encodeURIComponent(profile.username)}/connections/followers`}
                                                state={{ from: backPath }}
                                                className="text-sm hover:text-orange-500"
                                            >
                                                <strong>
                                                    {profile.followers_count}
                                                </strong> Followers
                                            </Link>

                                            <Link
                                                to={`/profile/${encodeURIComponent(profile.username)}/connections/following`}
                                                state={{ from: backPath }}
                                                className="text-sm hover:text-orange-500"
                                            >
                                                <strong>
                                                    {profile.following_count}
                                                </strong> Following
                                            </Link>
                                        </>
                                    ) : (
                                        <>
                                            <span className="text-sm">
                                                <strong>
                                                    {profile.followers_count}
                                                </strong> Followers
                                            </span>

                                            <span className="text-sm">
                                                <strong>
                                                    {profile.following_count}
                                                </strong> Following
                                            </span>
                                        </>
                                    )}

                                </div>

                                <p className="mt-4 whitespace-pre-wrap break-words">
                                    {profile.bio || "No biography yet."}
                                </p>

                            </>

                        )}

                        {/* Membership date */}

                        <p className="mt-6 text-sm text-neutral-500">
                            Member since{" "}
                            {new Date(
                                profile.created_at * 1000
                            ).toLocaleDateString("en-GB", {
                                month: "long",
                                year: "numeric",
                            })}
                        </p>

                        {/* Cultural favorites */}

                        {canViewContent && !editing && (
                            <section className="mt-8 border-t border-neutral-800 pt-8">

                                <div className="flex flex-wrap items-center justify-between gap-4">

                                    <div>

                                        <h2 className="text-xl font-bold">
                                            Favorites
                                        </h2>

                                        <p className="mt-2 text-sm text-neutral-400">
                                            {isOwner
                                                ? "Explore the cultural content you love."
                                                : `Discover ${profile.display_name}'s favorite cultural content.`}
                                        </p>

                                    </div>

                                    <Link
                                        to={`/profile/${encodeURIComponent(profile.username)}/favorites`}
                                        className="rounded-lg border border-neutral-700 px-4 py-2 text-sm font-medium transition-colors hover:border-orange-500 hover:text-orange-500"
                                    >
                                        View favorites →
                                    </Link>

                                </div>

                                {/* Favorite categories */}

                                <div className="mt-5 flex flex-wrap gap-2">

                                    {[
                                        "Movies",
                                        "Series",
                                        "Books",
                                        "Albums",
                                        "Tracks",
                                        "Artists",
                                        "Authors",
                                    ].map(category => (
                                        <span
                                            key={category}
                                            className="rounded-full bg-neutral-800 px-3 py-1.5 text-xs text-neutral-400"
                                        >
                                            {category}
                                        </span>
                                    ))}

                                </div>

                                {/* Personal library access */}

                                {isOwner && (
                                    <div className="mt-6">

                                        <Link
                                            to="/library"
                                            className="inline-block rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-orange-400"
                                        >
                                            My Library
                                        </Link>

                                    </div>
                                )}

                            </section>
                        )}

                        {/* Profile publications */}

                        {canViewContent && !editing && (

                            <ProfilePosts
                                key={profile.username}
                                username={profile.username}
                                isOwner={isOwner}
                            />

                        )}

                        {/* Protected profile content */}

                        {!canViewContent && (
                            <section className="mt-8 border-t border-neutral-800 pb-4 pt-8 text-center">

                                <div
                                    className="mb-4 text-3xl"
                                    aria-hidden="true"
                                >
                                    🔒
                                </div>

                                <h2 className="text-xl font-bold">
                                    This profile is private
                                </h2>

                                <p className="mt-3 text-sm text-neutral-400">
                                    This user's cultural content is private.
                                </p>

                            </section>
                        )}

                        {/* Feedback messages */}

                        {error && (
                            <p
                                role="alert"
                                className="mt-4 text-sm text-red-400"
                            >
                                {error}
                            </p>
                        )}

                        {success && (
                            <p
                                role="status"
                                className="mt-4 text-sm text-green-400"
                            >
                                {success}
                            </p>
                        )}

                    </div>

                </div>

            </div>

        </main>
    );
}

function ProfilePage() {
    const { username } = useParams();

    return (
        <ProfileContent
            key={username ?? ""}
            username={username}
        />
    );
}

export default ProfilePage;