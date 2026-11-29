export interface Profile {
    user_id: number;
    username: string;
    display_name: string;
    bio: string;
    avatar_key: string | null;
    cover_key: string | null;
    is_public: number;
    created_at: number;
    updated_at: number;
    followers_count: number;
    following_count: number;
}

export async function getProfile(): Promise<Profile | null> {
    const response = await fetch("/api/profile/me");

    if (response.status === 401) {
        return null;
    }

    if (!response.ok) {
        throw new Error("Unable to load profile");
    }

    const result = await response.json();

    return result.profile;
}

export async function updateProfile(data: {
    display_name: string;
    bio: string;
    is_public: boolean;
}): Promise<Profile | null> {
    const response = await fetch("/api/profile/me", {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    });

    if (response.status === 401) {
        return null;
    }

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.error || "Unable to update profile"
        );
    }

    return result.profile;
}

export type ProfileImageKind = "avatar" | "cover";

export const PROFILE_IMAGE_KEYS = {
    avatar: "avatar_key",
    cover: "cover_key",
} as const;

export async function uploadProfileImage(
    kind: ProfileImageKind,
    file: File
): Promise<string | null> {
    const formData = new FormData();

    formData.append("file", file);

    const response = await fetch(`/api/profile/me/${kind}`, {
        method: "PUT",
        body: formData,
    });

    if (response.status === 401) {
        return null;
    }

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(result.error || "Unable to upload image");
    }

    return result[PROFILE_IMAGE_KEYS[kind]];
}

export async function removeProfileImage(
    kind: ProfileImageKind
): Promise<boolean> {
    const response = await fetch(`/api/profile/me/${kind}`, {
        method: "DELETE",
    });

    if (response.status === 401) {
        return false;
    }

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(result.error || "Unable to remove image");
    }

    return true;
}

export function getProfileImageUrl(
    kind: ProfileImageKind,
    imageKey: string,
    username?: string
): string {
    const path = username
        ? `/api/profile/users/${encodeURIComponent(username)}/${kind}`
        : `/api/profile/me/${kind}`;

    return `${path}?v=${encodeURIComponent(imageKey)}`;
}

export type PublicProfile = Omit<
    Profile,
    "user_id" | "updated_at"
>;

export type UserProfileResult =
    | {
        status: "ok";
        profile: PublicProfile;
        is_owner: boolean;
        can_view_content: boolean;
    }
    | { status: "not-found" }
    | { status: "unauthenticated" };

export async function getUserProfile(
    username: string
): Promise<UserProfileResult> {
    const response = await fetch(
        `/api/profile/users/${encodeURIComponent(username)}`,
        { cache: "no-store" }
    );

    if (response.status === 401) {
        return { status: "unauthenticated" };
    }

    if (response.status === 404) {
        return { status: "not-found" };
    }

    if (!response.ok) {
        throw new Error("Unable to load profile");
    }

    const result = await response.json();

    return {
        status: "ok",
        profile: result.profile,
        is_owner: result.is_owner,
        can_view_content: result.can_view_content,
    };
}