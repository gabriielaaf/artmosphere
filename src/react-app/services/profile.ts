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

interface UpdateProfileData {
    display_name: string;
    bio: string;
}

export async function updateProfile(
    data: UpdateProfileData
): Promise<Profile | null> {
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
        throw new Error(result.error || "Unable to update profile");
    }

    return result.profile;
}

export async function uploadAvatar(
    file: File
): Promise<string | null> {
    const formData = new FormData();

    formData.append("file", file);

    const response = await fetch("/api/profile/me/avatar", {
        method: "PUT",
        body: formData,
    });

    if (response.status === 401) {
        return null;
    }

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.error || "Unable to upload image");
    }

    return result.avatar_key;
}

export async function removeAvatar(): Promise<boolean> {
    const response = await fetch("/api/profile/me/avatar", {
        method: "DELETE",
    });

    if (response.status === 401) {
        return false;
    }

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.error || "Unable to remove profile picture"
        );
    }

    return true;
}