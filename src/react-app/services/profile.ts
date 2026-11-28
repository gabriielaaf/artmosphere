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