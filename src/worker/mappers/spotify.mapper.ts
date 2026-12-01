import type { SpotifyImage, SpotifyArtistReference, SpotifyArtist, SpotifyAlbum, SpotifyTrack, SpotifyTrackReference, SpotifyPaging } from "../types/spotify.types";

// Images

function getImageUrl(images?: SpotifyImage[]): string | null {
    return images?.[0]?.url ?? null;
}

// Artists

export function mapSpotifyArtistReference(
    artist: SpotifyArtistReference
) {
    return {
        id: artist.id,
        name: artist.name,
        type: "artist" as const,
        spotify_url: artist.external_urls.spotify,
    };
}

export function mapSpotifyArtist(artist: SpotifyArtist) {
    return {
        ...mapSpotifyArtistReference(artist),
        image_url: getImageUrl(artist.images),
        genres: artist.genres ?? [],
    };
}

// Albums

export function mapSpotifyAlbum(album: SpotifyAlbum) {
    return {
        id: album.id,
        type: "album" as const,
        title: album.name,
        album_type: album.album_type,
        image_url: getImageUrl(album.images),
        release_date: album.release_date,
        release_date_precision: album.release_date_precision,
        total_tracks: album.total_tracks,
        artists: album.artists.map(mapSpotifyArtistReference),
        spotify_url: album.external_urls.spotify,
    };
}

// Tracks

export function mapSpotifyTrackReference(
    track: SpotifyTrackReference
) {
    return {
        id: track.id,
        type: "track" as const,
        title: track.name,
        duration: track.duration_ms,
        explicit: track.explicit,
        disc_number: track.disc_number,
        track_number: track.track_number,
        artists: track.artists.map(mapSpotifyArtistReference),
        spotify_url: track.external_urls.spotify,
    };
}

export function mapSpotifyTrack(track: SpotifyTrack) {
    return {
        ...mapSpotifyTrackReference(track),
        image_url: getImageUrl(track.album.images),
        release_date: track.album.release_date,
        album: {
            id: track.album.id,
            title: track.album.name,
            image_url: getImageUrl(track.album.images),
            spotify_url: track.album.external_urls.spotify,
        },
    };
}

// Pagination

export function mapSpotifyPage<T, R>(
    response: SpotifyPaging<T>,
    mapper: (item: T) => R
) {
    return {
        page: Math.floor(response.offset / response.limit) + 1,
        total_pages: Math.min(
            Math.ceil(response.total / response.limit),
            Math.floor(1000 / response.limit) + 1
        ),
        total_results: response.total,
        results: response.items.map(mapper),
    };
}