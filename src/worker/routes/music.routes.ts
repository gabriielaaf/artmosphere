import { Hono } from "hono";
import { requireAuth } from "../middleware/auth.middleware";
import { MusicBrainzRequestError, searchMusicBrainzArtists, getMusicBrainzArtistDetails, getMusicBrainzArtistAlbums, getMusicBrainzArtistTracks, searchMusicBrainzAlbums, getMusicBrainzAlbumDetails, getMusicBrainzReleaseDetails, searchMusicBrainzTracks, getMusicBrainzTrackDetails } from "../clients/musicbrainz.client";
import { mapMusicBrainzArtist, mapMusicBrainzAlbum, mapMusicBrainzTrack, selectMusicBrainzAlbumRelease, mapMusicBrainzAlbumTracklist } from "../mappers/musicbrainz.mapper";
import { musicIdSchema, musicSearchSchema, musicPaginationSchema, trackSearchSchema } from "../schemas/music.schemas";
import type { ExternalReference } from "../types/cultural.types";
import type { AlbumDetails, TrackDetails, MusicContribution, AlbumTracklist } from "../types/music.types";

const music = new Hono<{
    Bindings: Env;
    Variables: {
        user: {
            id: number;
            username: string;
            email: string;
        };
    };
}>();

const PAGE_SIZE = 20;
const MAX_PAGES = 500;

music.use("*", requireAuth);

// Response helpers

function toPublicEntity<T extends { external_reference: ExternalReference }>(
    entity: T
) {
    const { external_reference, ...data } = entity;

    return {
        ...data,
        id: external_reference.external_id,
    };
}

function toContributionResponse(contribution: MusicContribution) {
    return {
        ...contribution,
        contributor: toPublicEntity(contribution.contributor),
    };
}

function toAlbumResponse(album: AlbumDetails) {
    const { artists, ...data } = toPublicEntity(album);

    return {
        ...data,
        artists: artists.map(toContributionResponse),
    };
}

function toTrackResponse(track: TrackDetails) {
    const { artists, albums, ...data } = toPublicEntity(track);

    return {
        ...data,
        artists: artists.map(toContributionResponse),
        albums: albums.map((album) => toPublicEntity(album)),
    };
}

function toTracklistResponse(tracklist: AlbumTracklist) {
    return tracklist.tracks.map((track) => {
        const { artists, release_track_id, ...data } = toPublicEntity(track);

        return {
            ...data,
            entry_id: release_track_id,
            artists: artists.map(toContributionResponse),
        };
    });
}

function buildListResponse<T>(
    results: T[],
    count: number,
    page: number
) {
    return {
        page,
        total_pages: Math.min(
            Math.ceil(count / PAGE_SIZE),
            MAX_PAGES
        ),
        total_results: count,
        results,
    };
}

// Artists

music.get("/artists/search", async (c) => {
    const result = musicSearchSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid search parameters" }, 400);
    }

    const { query, page } = result.data;

    const response = await searchMusicBrainzArtists(
        c.env,
        query,
        page,
        PAGE_SIZE
    );

    const artists = response.artists.map((artist) =>
        toPublicEntity(mapMusicBrainzArtist(artist))
    );

    return c.json(
        buildListResponse(artists, response.count, page)
    );
});

music.get("/artists/:id", async (c) => {
    const result = musicIdSchema.safeParse(c.req.param("id"));

    if (!result.success) {
        return c.json({ error: "Invalid artist ID" }, 400);
    }

    const artist = await getMusicBrainzArtistDetails(
        c.env,
        result.data
    );

    return c.json(
        toPublicEntity(mapMusicBrainzArtist(artist))
    );
});

music.get("/artists/:id/albums", async (c) => {
    const idResult = musicIdSchema.safeParse(c.req.param("id"));
    const queryResult = musicPaginationSchema.safeParse(c.req.query());

    if (!idResult.success) {
        return c.json({ error: "Invalid artist ID" }, 400);
    }

    if (!queryResult.success) {
        return c.json({ error: "Invalid pagination parameters" }, 400);
    }

    const { page } = queryResult.data;

    const response = await getMusicBrainzArtistAlbums(
        c.env,
        idResult.data,
        page,
        PAGE_SIZE
    );

    const albums = response["release-groups"].map((album) =>
        toAlbumResponse(mapMusicBrainzAlbum(album))
    );

    return c.json(
        buildListResponse(
            albums,
            response["release-group-count"],
            page
        )
    );
});

music.get("/artists/:id/tracks", async (c) => {
    const idResult = musicIdSchema.safeParse(c.req.param("id"));
    const queryResult = musicPaginationSchema.safeParse(c.req.query());

    if (!idResult.success) {
        return c.json({ error: "Invalid artist ID" }, 400);
    }

    if (!queryResult.success) {
        return c.json({ error: "Invalid pagination parameters" }, 400);
    }

    const { page } = queryResult.data;

    const response = await getMusicBrainzArtistTracks(
        c.env,
        idResult.data,
        page,
        PAGE_SIZE
    );

    const tracks = response.recordings.map((track) =>
        toTrackResponse(mapMusicBrainzTrack(track))
    );

    return c.json(
        buildListResponse(tracks, response.count, page)
    );
});

// Albums

music.get("/albums/search", async (c) => {
    const result = musicSearchSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid search parameters" }, 400);
    }

    const { query, page } = result.data;

    const response = await searchMusicBrainzAlbums(
        c.env,
        query,
        page,
        PAGE_SIZE
    );

    const albums = response["release-groups"].map((album) =>
        toAlbumResponse(mapMusicBrainzAlbum(album))
    );

    return c.json(
        buildListResponse(albums, response.count, page)
    );
});

music.get("/albums/:id", async (c) => {
    const result = musicIdSchema.safeParse(c.req.param("id"));

    if (!result.success) {
        return c.json({ error: "Invalid album ID" }, 400);
    }

    const album = await getMusicBrainzAlbumDetails(
        c.env,
        result.data
    );

    return c.json(
        toAlbumResponse(mapMusicBrainzAlbum(album))
    );
});

music.get("/albums/:id/tracks", async (c) => {
    const result = musicIdSchema.safeParse(c.req.param("id"));

    if (!result.success) {
        return c.json({ error: "Invalid album ID" }, 400);
    }

    const album = await getMusicBrainzAlbumDetails(
        c.env,
        result.data
    );

    const release = selectMusicBrainzAlbumRelease(album);

    if (!release) {
        return c.json({
            id: album.id,
            tracks: [],
        });
    }

    const releaseDetails = await getMusicBrainzReleaseDetails(
        c.env,
        release.id
    );

    const tracklist = mapMusicBrainzAlbumTracklist(releaseDetails);

    return c.json({
        id: album.id,
        tracks: toTracklistResponse(tracklist),
    });
});

// Tracks

music.get("/tracks/search", async (c) => {
    const result = trackSearchSchema.safeParse(c.req.query());

    if (!result.success) {
        return c.json({ error: "Invalid search parameters" }, 400);
    }

    const { query, artist, page } = result.data;

    const response = await searchMusicBrainzTracks(
        c.env,
        query,
        page,
        PAGE_SIZE,
        artist
    );

    const tracks = response.recordings.map((track) =>
        toTrackResponse(mapMusicBrainzTrack(track))
    );

    return c.json(
        buildListResponse(tracks, response.count, page)
    );
});

music.get("/tracks/:id", async (c) => {
    const result = musicIdSchema.safeParse(c.req.param("id"));

    if (!result.success) {
        return c.json({ error: "Invalid track ID" }, 400);
    }

    const track = await getMusicBrainzTrackDetails(
        c.env,
        result.data
    );

    return c.json(
        toTrackResponse(mapMusicBrainzTrack(track))
    );
});

// Error handling

music.onError((error, c) => {
    console.error("Music API error:", error);

    if (error instanceof MusicBrainzRequestError) {
        if (error.status === 404) {
            return c.json({
                error: "Resource not found",
            }, 404);
        }

        if (error.status === 429 || error.status === 503) {
            return c.json({
                error: "Music service temporarily unavailable. Please try again later.",
            }, 503);
        }

        return c.json({
            error: "Failed to retrieve music data",
        }, 502);
    }

    return c.json({
        error: "Internal server error",
    }, 500);
});

export default music;