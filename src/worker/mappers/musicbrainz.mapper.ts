import type { Contributor, ExternalReference } from "../types/cultural.types";
import type { Artist, MusicContribution, AlbumDetails, AlbumType, TrackDetails, TrackAlbumReference, AlbumTracklist } from "../types/music.types";
import type { MusicBrainzArtistReference, MusicBrainzArtistCredit, MusicBrainzGenre, MusicBrainzArtist, MusicBrainzReleaseGroup, MusicBrainzRecording, MusicBrainzRecordingRelease, MusicBrainzReleaseSummary, MusicBrainzReleaseDetails } from "../types/musicbrainz.types";
import { getAlbumCoverUrl, getReleaseCoverUrl } from "../clients/cover-art-archive.client";

// Shared helpers

export function normalizeOptionalText(value?: string | null): string | null {
    return value?.trim() || null;
}

export function mapMusicBrainzReference(
    id: string,
    type: "artist" | "release-group" | "recording"
): ExternalReference {
    return {
        external_id: id,
        external_type: type,
        source: "musicbrainz",
    };
}

export function mapMusicBrainzDate(date?: string | null): string | null {
    const value = normalizeOptionalText(date);

    if (!value || !/^\d{4}(-\d{2}){0,2}$/.test(value)) {
        return null;
    }

    return value;
}

export function mapMusicBrainzGenres(genres?: MusicBrainzGenre[]): string[] {
    const uniqueGenres = new Map<string, string>();

    for (const genre of genres ?? []) {
        const name = genre.name.trim();

        if (!name || (genre.count !== undefined && genre.count <= 0)) {
            continue;
        }

        uniqueGenres.set(name.toLowerCase(), name);
    }

    return Array.from(uniqueGenres.values());
}

// Artists

export function mapMusicBrainzContributorType(
    type?: string | null
): Contributor["type"] {
    switch (type?.toLowerCase()) {
        case "person":
            return "person";

        case "group":
        case "orchestra":
        case "choir":
            return "group";

        default:
            return "other";
    }
}

export function mapMusicBrainzContributor(
    artist: MusicBrainzArtistReference
): Contributor {
    return {
        name: artist.name,
        description: null,
        image_url: null,
        type: mapMusicBrainzContributorType(artist.type),
        external_reference: mapMusicBrainzReference(artist.id, "artist"),
    };
}

export function mapMusicBrainzArtistCredits(
    credits?: MusicBrainzArtistCredit[]
): MusicContribution[] {
    return (credits ?? []).map((credit) => ({
        contributor: mapMusicBrainzContributor(credit.artist),
        role: "artist",
        credited_name: normalizeOptionalText(credit.name) ?? credit.artist.name,
        join_phrase: credit.joinphrase ?? "",
    }));
}

export function mapMusicBrainzArtist(artist: MusicBrainzArtist): Artist {
    return {
        ...mapMusicBrainzContributor(artist),
        country: normalizeOptionalText(artist.country),
        disambiguation: normalizeOptionalText(artist.disambiguation),
        genres: mapMusicBrainzGenres(artist.genres),
    };
}

// Albums

export function mapMusicBrainzAlbumType(
    type?: string | null
): AlbumType | null {
    if (!type?.trim()) {
        return null;
    }

    switch (type.toLowerCase()) {
        case "album":
            return "album";

        case "single":
            return "single";

        case "ep":
            return "ep";

        default:
            return "other";
    }
}

export function mapMusicBrainzAlbum(
    album: MusicBrainzReleaseGroup
): AlbumDetails {
    return {
        type: "album",
        title: album.title,
        description: null,
        image_url: getAlbumCoverUrl(album.id),
        release_date: mapMusicBrainzDate(album["first-release-date"]),
        genres: mapMusicBrainzGenres(album.genres),
        album_type: mapMusicBrainzAlbumType(album["primary-type"]),
        external_reference: mapMusicBrainzReference(album.id, "release-group"),
        artists: mapMusicBrainzArtistCredits(album["artist-credit"]),
    };
}

// Tracks

function mapDuration(duration?: number | null): number | null {
    if (
        duration === undefined ||
        duration === null ||
        !Number.isSafeInteger(duration) ||
        duration <= 0
    ) {
        return null;
    }

    return duration;
}

function mapAssociatedAlbums(
    releases?: MusicBrainzRecordingRelease[]
): TrackAlbumReference[] {
    const albums = new Map<string, TrackAlbumReference>();

    for (const release of releases ?? []) {
        const group = release["release-group"];

        if (!group || albums.has(group.id)) {
            continue;
        }

        albums.set(group.id, {
            title: group.title || release.title,
            image_url: getAlbumCoverUrl(group.id),
            external_reference: mapMusicBrainzReference(group.id, "release-group"),
        });
    }

    return Array.from(albums.values());
}

function selectTrackCover(
    releases?: MusicBrainzRecordingRelease[]
): string | null {
    if (!releases?.length) {
        return null;
    }

    const preferredRelease = releases.find((release) => {
        const group = release["release-group"];

        return release.status === "Official"
            && group?.["primary-type"] === "Album"
            && (group["secondary-types"] ?? []).length === 0;
    });

    const release = preferredRelease
        ?? releases.find((item) => item.status === "Official")
        ?? releases[0];

    const releaseGroupId = release["release-group"]?.id;

    if (releaseGroupId) {
        return getAlbumCoverUrl(releaseGroupId);
    }

    return getReleaseCoverUrl(release.id);
}

export function mapMusicBrainzTrack(track: MusicBrainzRecording): TrackDetails {
    return {
        type: "track",
        title: track.title,
        description: null,
        image_url: selectTrackCover(track.releases),
        release_date: mapMusicBrainzDate(track["first-release-date"]),
        genres: mapMusicBrainzGenres(track.genres),
        duration: mapDuration(track.length),
        version: normalizeOptionalText(track.disambiguation),
        external_reference: mapMusicBrainzReference(track.id, "recording"),
        artists: mapMusicBrainzArtistCredits(track["artist-credit"]),
        albums: mapAssociatedAlbums(track.releases),
    };
}

export function selectMusicBrainzAlbumRelease(
    album: MusicBrainzReleaseGroup
): MusicBrainzReleaseSummary | null {
    const releases = album.releases ?? [];

    const officialReleases = releases.filter(
        (release) => release.status?.toLowerCase() === "official"
    );

    if (officialReleases.length === 0) {
        return null;
    }

    return officialReleases.sort((a, b) => {
        const dateA = mapMusicBrainzDate(a.date) ?? "9999";
        const dateB = mapMusicBrainzDate(b.date) ?? "9999";

        return dateA.localeCompare(dateB) || a.id.localeCompare(b.id);
    })[0];
}

export function mapMusicBrainzAlbumTracklist(
    release: MusicBrainzReleaseDetails
): AlbumTracklist {
    const media = [...(release.media ?? [])].sort(
        (a, b) => a.position - b.position
    );

    const tracks = media.flatMap((medium) => {
        const mediumTracks = [...(medium.tracks ?? [])].sort(
            (a, b) => a.position - b.position
        );

        return mediumTracks.map((track) => ({
            release_track_id: track.id,
            external_reference: mapMusicBrainzReference(
                track.recording.id,
                "recording"
            ),
            title: track.title || track.recording.title,
            duration: mapDuration(track.length)
                ?? mapDuration(track.recording.length),
            disc_number: medium.position,
            position: track.position,
            number: track.number,
            artists: mapMusicBrainzArtistCredits(
                track["artist-credit"] ?? track.recording["artist-credit"]
            ),
        }));
    });

    return {
        release_id: release.id,
        tracks,
    };
}