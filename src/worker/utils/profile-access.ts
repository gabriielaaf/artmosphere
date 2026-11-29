import { getFollowStatus } from "../repositories/follow.repository";
import type { Profile } from "../repositories/profile.repository";

export async function canViewProfileContent(
    database: D1Database,
    profile: Profile,
    viewerId: number
): Promise<boolean> {
    if (profile.user_id === viewerId) {
        return true;
    }

    if (profile.is_public === 1) {
        return true;
    }

    const status = await getFollowStatus(
        database,
        viewerId,
        profile.user_id
    );

    return status === "accepted";
}