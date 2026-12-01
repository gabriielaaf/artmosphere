const COVER_ART_ARCHIVE_BASE_URL = "https://coverartarchive.org";

export type CoverArtSize = 250 | 500 | 1200 | "original";

export type CoverArtEntity = "release-group" | "release";

function buildCoverArtUrl(
    mbid: string | null | undefined,
    entity: CoverArtEntity,
    size: CoverArtSize
): string | null {
    if (!mbid) {
        return null;
    }

    const imagePath = size === "original"
        ? "front"
        : `front-${size}`;

    return `${COVER_ART_ARCHIVE_BASE_URL}/${entity}/${encodeURIComponent(mbid)}/${imagePath}`;
}

export function getAlbumCoverUrl(
    releaseGroupId: string | null | undefined,
    size: CoverArtSize = 500
): string | null {
    return buildCoverArtUrl(
        releaseGroupId,
        "release-group",
        size
    );
}

export function getReleaseCoverUrl(
    releaseId: string | null | undefined,
    size: CoverArtSize = 500
): string | null {
    return buildCoverArtUrl(
        releaseId,
        "release",
        size
    );
}