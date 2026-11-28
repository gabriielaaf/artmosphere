import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";

import ProfileImageActions from "../components/ProfileImageActions";

import {
    getProfile,
    updateProfile,
    uploadProfileImage,
    removeProfileImage,
    getProfileImageUrl,
    PROFILE_IMAGE_KEYS,
} from "../services/profile";

import type {
    Profile,
    ProfileImageKind,
} from "../services/profile";

interface ImageOperation {
    kind: ProfileImageKind;
    action: "upload" | "remove";
}

function ProfilePage() {
    // Profile state
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Profile editing
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [displayName, setDisplayName] = useState("");
    const [bio, setBio] = useState("");

    // Image management
    const [imageOperation, setImageOperation] =
        useState<ImageOperation | null>(null);

    const imageBusy = imageOperation !== null;

    // Load profile
    useEffect(() => {
        getProfile()
            .then(setProfile)
            .catch(() => setError("Unable to load profile"))
            .finally(() => setLoading(false));
    }, []);

    // Upload profile image
    async function handleImageUpload(
        kind: ProfileImageKind,
        file: File
    ) {
        if (imageBusy || editing || saving) return;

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
                setProfile(null);
                return;
            }

            setProfile((current) =>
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
                setProfile(null);
                return;
            }

            setProfile((current) =>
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
        if (!profile || imageBusy) return;

        setDisplayName(profile.display_name);
        setBio(profile.bio);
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

        if (saving || imageBusy || !displayName.trim()) return;

        setError("");
        setSuccess("");
        setSaving(true);

        try {
            const updatedProfile = await updateProfile({
                display_name: displayName,
                bio,
            });

            setProfile(updatedProfile);
            setEditing(false);

            if (updatedProfile) {
                setSuccess("Profile updated successfully");
            }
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

    if (loading) {
        return <p>Loading...</p>;
    }

    if (!profile && error) {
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
                    <div className="relative h-40 bg-neutral-800">

                        {profile.cover_key && (
                            <img
                                src={getProfileImageUrl(
                                    "cover",
                                    profile.cover_key
                                )}
                                alt="Profile cover"
                                className="w-full h-full object-cover"
                            />
                        )}

                        {!editing && (
                            <div className="absolute top-3 right-3">
                                <ProfileImageActions
                                    kind="cover"
                                    imageKey={profile.cover_key}
                                    busy={imageBusy}
                                    operation={
                                        imageOperation?.kind === "cover"
                                            ? imageOperation.action
                                            : undefined
                                    }
                                    onUpload={(file) =>
                                        handleImageUpload("cover", file)
                                    }
                                    onRemove={() =>
                                        handleImageRemove("cover")
                                    }
                                />
                            </div>
                        )}

                    </div>

                    <div className="p-6">

                        {/* Avatar and profile actions */}
                        <div className="flex justify-between items-start gap-4">

                            {/* Avatar */}
                            <div className="relative w-24 h-24 -mt-16 shrink-0 rounded-full bg-orange-500 border-4 border-neutral-950 flex items-center justify-center text-3xl font-bold text-black overflow-hidden">

                                {profile.avatar_key ? (
                                    <img
                                        src={getProfileImageUrl(
                                            "avatar",
                                            profile.avatar_key
                                        )}
                                        alt="Profile picture"
                                        className="w-full h-full object-cover"
                                    />
                                ) : (
                                    profile.display_name
                                        .charAt(0)
                                        .toUpperCase()
                                )}

                            </div>

                            {!editing && (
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
                                        onUpload={(file) =>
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

                                </div>
                            )}

                        </div>

                        {editing ? (

                            /* Edit profile form */
                            <form
                                onSubmit={handleSave}
                                className="mt-6 space-y-4"
                            >
                                <div>
                                    <label htmlFor="display-name">
                                        Display name
                                    </label>

                                    <input
                                        id="display-name"
                                        value={displayName}
                                        onChange={(e) =>
                                            setDisplayName(e.target.value)
                                        }
                                        maxLength={50}
                                        required
                                        disabled={saving}
                                        className="w-full mt-1 p-3 rounded border border-neutral-700 bg-neutral-900"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="bio">
                                        Biography
                                    </label>

                                    <textarea
                                        id="bio"
                                        value={bio}
                                        onChange={(e) =>
                                            setBio(e.target.value)
                                        }
                                        maxLength={500}
                                        rows={5}
                                        disabled={saving}
                                        className="w-full mt-1 p-3 rounded border border-neutral-700 bg-neutral-900 resize-none"
                                    />

                                    <p className="text-sm text-neutral-500 text-right">
                                        {bio.length}/500
                                    </p>
                                </div>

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
                                        className="rounded bg-orange-500 px-4 py-2 text-black font-medium disabled:opacity-50"
                                    >
                                        {saving
                                            ? "Saving..."
                                            : "Save changes"}
                                    </button>

                                </div>
                            </form>

                        ) : (

                            /* Profile information */
                            <>
                                <h1 className="text-2xl font-bold mt-4">
                                    {profile.display_name}
                                </h1>

                                <p className="text-neutral-400">
                                    @{profile.username}
                                </p>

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

                        {/* Feedback messages */}
                        {error && (
                            <p
                                role="alert"
                                className="mt-4 text-red-400 text-sm"
                            >
                                {error}
                            </p>
                        )}

                        {success && (
                            <p
                                role="status"
                                className="mt-4 text-green-400 text-sm"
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

export default ProfilePage;