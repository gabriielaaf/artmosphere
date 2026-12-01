// Shared types

export interface MusicBrainzGenre {
    id?: string;
    name: string;
    count?: number;
}

export interface MusicBrainzArtistReference {
    id: string;
    name: string;
    "sort-name"?: string;
    type?: string | null;
    disambiguation?: string;
    country?: string | null;
}

export interface MusicBrainzArtistCredit {
    name?: string;
    joinphrase?: string;
    artist: MusicBrainzArtistReference;
}

export interface MusicBrainzSearchResponse {
    created?: string;
    count: number;
    offset: number;
}

// Artists

export interface MusicBrainzArtist extends MusicBrainzArtistReference {
    score?: number;
    genres?: MusicBrainzGenre[];
    "life-span"?: {
        begin?: string | null;
        end?: string | null;
        ended?: boolean | null;
    };
}

export interface MusicBrainzArtistSearchResponse extends MusicBrainzSearchResponse {
    artists: MusicBrainzArtist[];
}

// Albums

export interface MusicBrainzReleaseGroupReference {
    id: string;
    title?: string;
    "primary-type"?: string | null;
    "secondary-types"?: string[];
    "first-release-date"?: string | null;
}

export interface MusicBrainzReleaseGroup extends MusicBrainzReleaseGroupReference {
    title: string;
    disambiguation?: string;
    "artist-credit"?: MusicBrainzArtistCredit[];
    genres?: MusicBrainzGenre[];
    releases?: MusicBrainzReleaseSummary[];
    score?: number;
}

export interface MusicBrainzAlbumSearchResponse extends MusicBrainzSearchResponse {
    "release-groups": MusicBrainzReleaseGroup[];
}

// Tracks

export interface MusicBrainzRecordingRelease {
    id: string;
    title: string;
    date?: string | null;
    status?: string | null;
    "release-group"?: MusicBrainzReleaseGroupReference;
}

export interface MusicBrainzRecording {
    id: string;
    title: string;
    length?: number | null;
    disambiguation?: string;
    "first-release-date"?: string | null;
    "artist-credit"?: MusicBrainzArtistCredit[];
    releases?: MusicBrainzRecordingRelease[];
    genres?: MusicBrainzGenre[];
    score?: number;
}

export interface MusicBrainzTrackSearchResponse extends MusicBrainzSearchResponse {
    recordings: MusicBrainzRecording[];
}

export interface MusicBrainzAlbumBrowseResponse {
    "release-group-count": number;
    "release-group-offset": number;
    "release-groups": MusicBrainzReleaseGroup[];
}

// Releases and tracklists

export interface MusicBrainzReleaseSummary {
    id: string;
    title: string;
    date?: string | null;
    status?: string | null;
    country?: string | null;
    disambiguation?: string;
}

export interface MusicBrainzReleaseTrack {
    id: string;
    number: string;
    position: number;
    title?: string;
    length?: number | null;
    "artist-credit"?: MusicBrainzArtistCredit[];
    recording: MusicBrainzRecording;
}

export interface MusicBrainzMedium {
    position: number;
    format?: string | null;
    "track-count": number;
    tracks?: MusicBrainzReleaseTrack[];
}

export interface MusicBrainzReleaseDetails extends MusicBrainzReleaseSummary {
    media?: MusicBrainzMedium[];
}