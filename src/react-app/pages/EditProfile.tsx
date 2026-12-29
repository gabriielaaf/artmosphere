import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { getProfile, updateProfile, uploadProfileImage, removeProfileImage, getProfileImageUrl, PROFILE_IMAGE_KEYS } from "../services/profile";
import type { FormEvent } from "react";
import type { Profile, ProfileImageKind } from "../services/profile";
import ProfileImageActions from "../components/ProfileImageActions";

interface ImageOperation {
    kind: ProfileImageKind;
    action: "upload" | "remove";
}

export default function EditProfile() {
    const navigate = useNavigate();

    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);
    const [unauthenticated, setUnauthenticated] = useState(false);

    const [displayName, setDisplayName] = useState("");
    const [bio, setBio] = useState("");
    const [isPublic, setIsPublic] = useState(true);

    const [saving, setSaving] = useState(false);
    const [imageOperation, setImageOperation] = useState<ImageOperation | null>(null);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const imageBusy = imageOperation !== null;

    // ==========================================
    // LOAD PROFILE
    // ==========================================

    useEffect(() => {
        let cancelled = false;

        async function loadProfile() {
            try {
                const result = await getProfile();

                if (cancelled) return;

                if (!result) {
                    setUnauthenticated(true);
                    return;
                }

                setProfile(result);
                setDisplayName(result.display_name);
                setBio(result.bio);
                setIsPublic(result.is_public === 1);
            } catch {
                if (!cancelled) {
                    setError("Unable to load your profile.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadProfile();

        return () => {
            cancelled = true;
        };
    }, []);

    // ==========================================
    // UPLOAD IMAGE
    // ==========================================

    async function handleImageUpload(
        kind: ProfileImageKind,
        file: File
    ) {
        if (!profile || saving || imageBusy) return;

        setError("");
        setSuccess("");

        if (file.size > 5 * 1024 * 1024) {
            setError("Image must not exceed 5 MiB.");
            return;
        }

        setImageOperation({ kind, action: "upload" });

        try {
            const imageKey = await uploadProfileImage(kind, file);

            if (imageKey === null) {
                setUnauthenticated(true);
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
                    ? "Profile picture updated."
                    : "Cover image updated."
            );
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to upload image."
            );
        } finally {
            setImageOperation(null);
        }
    }

    // ==========================================
    // REMOVE IMAGE
    // ==========================================

    async function handleImageRemove(kind: ProfileImageKind) {
        if (
            !profile ||
            !profile[PROFILE_IMAGE_KEYS[kind]] ||
            saving ||
            imageBusy
        ) {
            return;
        }

        setError("");
        setSuccess("");
        setImageOperation({ kind, action: "remove" });

        try {
            const removed = await removeProfileImage(kind);

            if (!removed) {
                setUnauthenticated(true);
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
                    ? "Profile picture removed."
                    : "Cover image removed."
            );
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to remove image."
            );
        } finally {
            setImageOperation(null);
        }
    }

    // ==========================================
    // SAVE PROFILE
    // ==========================================

    async function handleSave(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (saving || imageBusy || !displayName.trim()) return;

        setError("");
        setSuccess("");
        setSaving(true);

        try {
            const result = await updateProfile({
                display_name: displayName.trim(),
                bio,
                is_public: isPublic,
            });

            if (!result) {
                setUnauthenticated(true);
                return;
            }

            navigate("/profile", { replace: true });
        } catch (error) {
            setError(
                error instanceof Error
                    ? error.message
                    : "Unable to save profile."
            );
        } finally {
            setSaving(false);
        }
    }

    // ==========================================
    // PAGE STATES
    // ==========================================

    if (unauthenticated) {
        return <Navigate to="/login" replace />;
    }

    if (loading) {
        return (
            <main className="min-h-screen bg-background px-6 py-10 text-muted">
                <p role="status">Loading profile...</p>
            </main>
        );
    }

    if (!profile) {
        return (
            <main className="min-h-screen bg-background px-6 py-10 text-foreground">
                <div className="mx-auto max-w-[800px]">
                    <Link to="/profile" className="text-sm text-primary">
                        ← Back to profile
                    </Link>

                    <p role="alert" className="mt-8 text-sm text-red-400">
                        {error || "Unable to load profile."}
                    </p>
                </div>
            </main>
        );
    }

    const avatarUrl = profile.avatar_key
        ? getProfileImageUrl("avatar", profile.avatar_key)
        : null;

    const coverUrl = profile.cover_key
        ? getProfileImageUrl("cover", profile.cover_key)
        : null;

    // ==========================================
    // EDIT PROFILE PAGE
    // ==========================================

    return (
        <main className="min-h-screen bg-background px-5 pb-16 pt-10 text-foreground sm:px-8">

            <div className="mx-auto w-full max-w-[850px]">

                {/* Navigation */}

                <Link
                    to="/profile"
                    className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-primary"
                >
                    <span aria-hidden="true">←</span>
                    Back to profile
                </Link>

                {/* Heading */}

                <div className="mt-8 mb-8">

                    <h1 className="text-3xl font-semibold tracking-tight">
                        Edit profile
                    </h1>

                    <p className="mt-2 text-sm text-muted">
                        Personalize how others see you on Artmosphere.
                    </p>

                </div>

                <form
                    onSubmit={handleSave}
                    className="overflow-hidden rounded-xl border border-border bg-surface"
                >

                    {/* ==================================
                        COVER PREVIEW
                    ================================== */}

                    <div className="relative h-40 overflow-hidden bg-surface-hover sm:h-52">

                        {coverUrl ? (
                            <img
                                src={coverUrl}
                                alt="Current cover"
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <div className="absolute inset-0 bg-gradient-to-br from-surface-hover via-background to-surface" />
                        )}

                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface via-transparent to-transparent" />

                    </div>

                    <div className="px-5 pb-7 sm:px-8">

                        {/* ==================================
                            AVATAR PREVIEW
                        ================================== */}

                        <div className="relative -mt-14 flex items-end justify-between gap-5">

                            <div className="relative z-10 flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-primary bg-surface-hover text-3xl font-semibold sm:h-32 sm:w-32">

                                {avatarUrl ? (
                                    <img
                                        src={avatarUrl}
                                        alt="Current profile picture"
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    profile.display_name
                                        .charAt(0)
                                        .toUpperCase()
                                )}

                            </div>

                            <span className="pb-2 text-xs text-muted">
                                @{profile.username}
                            </span>

                        </div>

                        {/* ==================================
                            IMAGE ACTIONS
                        ================================== */}

                        <div className="mt-8 grid gap-7 border-b border-border pb-8 sm:grid-cols-2">

                            <div>
                                <h2 className="mb-1 text-sm font-medium">
                                    Profile picture
                                </h2>

                                <p className="mb-4 text-xs text-muted">
                                    Choose a photo that represents you.
                                </p>

                                <ProfileImageActions
                                    kind="avatar"
                                    imageKey={profile.avatar_key}
                                    busy={saving || imageBusy}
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
                            </div>

                            <div>
                                <h2 className="mb-1 text-sm font-medium">
                                    Cover image
                                </h2>

                                <p className="mb-4 text-xs text-muted">
                                    Add a personal touch to your profile.
                                </p>

                                <ProfileImageActions
                                    kind="cover"
                                    imageKey={profile.cover_key}
                                    busy={saving || imageBusy}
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

                        </div>

                        {/* ==================================
                            PERSONAL INFORMATION
                        ================================== */}

                        <div className="space-y-6 border-b border-border py-8">

                            <div>
                                <h2 className="text-lg font-semibold">
                                    Personal information
                                </h2>

                                <p className="mt-1 text-sm text-muted">
                                    Tell the community a little about yourself.
                                </p>
                            </div>

                            {/* Display name */}

                            <div>
                                <label
                                    htmlFor="display-name"
                                    className="block text-sm font-medium"
                                >
                                    Display name
                                </label>

                                <input
                                    id="display-name"
                                    type="text"
                                    value={displayName}
                                    onChange={event =>
                                        setDisplayName(event.target.value)
                                    }
                                    maxLength={50}
                                    required
                                    disabled={saving || imageBusy}
                                    className="mt-2 w-full rounded-md border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors focus:border-primary disabled:opacity-50"
                                />
                            </div>

                            {/* Biography */}

                            <div>
                                <label
                                    htmlFor="bio"
                                    className="block text-sm font-medium"
                                >
                                    Biography
                                </label>

                                <textarea
                                    id="bio"
                                    value={bio}
                                    onChange={event =>
                                        setBio(event.target.value)
                                    }
                                    rows={4}
                                    maxLength={500}
                                    disabled={saving || imageBusy}
                                    placeholder="Tell people about your cultural interests..."
                                    className="mt-2 w-full resize-y rounded-md border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors focus:border-primary disabled:opacity-50"
                                />

                                <p className="mt-2 text-right text-xs text-muted">
                                    {bio.length}/500
                                </p>
                            </div>

                        </div>

                        {/* ==================================
                            PRIVACY
                        ================================== */}

                        <fieldset
                            disabled={saving || imageBusy}
                            className="space-y-4 border-b border-border py-8"
                        >
                            <legend className="text-lg font-semibold">
                                Profile visibility
                            </legend>

                            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-4 transition-colors hover:border-primary/40">

                                <input
                                    type="radio"
                                    name="visibility"
                                    checked={isPublic}
                                    onChange={() => setIsPublic(true)}
                                    className="mt-1 accent-orange-500"
                                />

                                <span>
                                    <span className="block text-sm font-medium">
                                        Public profile
                                    </span>

                                    <span className="mt-1 block text-xs leading-relaxed text-muted">
                                        Everyone can view your public cultural content.
                                    </span>
                                </span>

                            </label>

                            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-4 transition-colors hover:border-primary/40">

                                <input
                                    type="radio"
                                    name="visibility"
                                    checked={!isPublic}
                                    onChange={() => setIsPublic(false)}
                                    className="mt-1 accent-orange-500"
                                />

                                <span>
                                    <span className="block text-sm font-medium">
                                        Private profile
                                    </span>

                                    <span className="mt-1 block text-xs leading-relaxed text-muted">
                                        Only approved followers can view your cultural content.
                                    </span>
                                </span>

                            </label>

                        </fieldset>

                        {/* ==================================
                            FEEDBACK
                        ================================== */}

                        {error && (
                            <p role="alert" className="mt-5 text-sm text-red-400">
                                {error}
                            </p>
                        )}

                        {success && (
                            <p role="status" className="mt-5 text-sm text-green-400">
                                {success}
                            </p>
                        )}

                        {/* ==================================
                            ACTIONS
                        ================================== */}

                        <div className="flex flex-col-reverse gap-3 pt-7 sm:flex-row sm:justify-end">

                            <button
                                type="button"
                                onClick={() => navigate("/profile")}
                                disabled={saving || imageBusy}
                                className="cursor-pointer rounded-md border border-border px-6 py-2.5 text-sm font-medium transition-colors hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={
                                    saving ||
                                    imageBusy ||
                                    !displayName.trim()
                                }
                                className="cursor-pointer rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {saving ? "Saving..." : "Save changes"}
                            </button>

                        </div>

                        <p className="mt-4 text-right text-xs text-muted">
                            Photo and cover changes are saved immediately.
                        </p>

                    </div>
                </form>

            </div>
        </main>
    );
}