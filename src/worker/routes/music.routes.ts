import { Hono } from "hono";
import { requireAuth } from "../middleware/auth.middleware";
import { searchMusicBrainzArtists, getMusicBrainzArtistDetails, getMusicBrainzArtistAlbums, getMusicBrainzArtistTracks, searchMusicBrainzAlbums, getMusicBrainzAlbumDetails, getMusicBrainzReleaseDetails, searchMusicBrainzTracks, getMusicBrainzTrackDetails, MusicBrainzRequestError } from "../clients/musicbrainz.client";
import { getArtistImages } from "../clients/wikidata.client";
import { mapMusicBrainzArtist, mapMusicBrainzAlbum, mapMusicBrainzTrack, selectMusicBrainzAlbumRelease, mapMusicBrainzAlbumTracklist } from "../mappers/musicbrainz.mapper";
import { musicIdSchema, musicPaginationSchema, musicSearchSchema, trackSearchSchema } from "../schemas/music.schemas";
import type { Artist, AlbumDetails, TrackDetails, MusicContribution, AlbumTracklist } from "../types/music.types";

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
const MAX_PAGE = 500;

music.use("*", requireAuth);

// Response helpers

function toPublicEntity<T extends {
    external_reference: {
        external_id: string;
    };
}>(entity: T) {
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
    return {
        ...toPublicEntity(album),
        artists: album.artists.map(toContributionResponse),
    };
}

function toTrackResponse(track: TrackDetails) {
    return {
        ...toPublicEntity(track),
        artists: track.artists.map(toContributionResponse),
        albums: track.albums.map(toPublicEntity),
    };
}

function toTracklistResponse(tracklist: AlbumTracklist) {
    return tracklist.tracks.map(track => {
        const { release_track_id, ...data } = track;

        return {
            ...toPublicEntity(data),
            entry_id: release_track_id,
            artists: track.artists.map(toContributionResponse),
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
            MAX_PAGE
        ),
        total_results: count,
        results,
    };
}

// Artist image enrichment

async function enrichArtists(
    env: Env,
    artists: Artist[]
) {
    const results = artists.map(toPublicEntity);

    const images = await getArtistImages(
        env,
        results.map(artist => artist.id)
    );

    return results.map(artist => {
        const image = images.get(artist.id);

        return {
            ...artist,
            image_url: image?.url ?? artist.image_url,
            image_credit: image ?? null,
        };
    });
}

// Artists

music.get("/artists/search", async c => {
    const validation = musicSearchSchema.safeParse(
        c.req.query()
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid search parameters.",
        }, 400);
    }

    const { query, page } = validation.data;

    const response = await searchMusicBrainzArtists(
        c.env,
        query,
        page,
        PAGE_SIZE
    );

    const artists = response.artists.map(
        mapMusicBrainzArtist
    );

    const results = await enrichArtists(c.env, artists);

    return c.json(
        buildListResponse(results, response.count, page)
    );
});

music.get("/artists/:id", async c => {
    const validation = musicIdSchema.safeParse(
        c.req.param("id")
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid artist identifier.",
        }, 400);
    }

    const response = await getMusicBrainzArtistDetails(
        c.env,
        validation.data
    );

    const artist = mapMusicBrainzArtist(response);

    const [result] = await enrichArtists(c.env, [artist]);

    return c.json(result);
});

music.get("/artists/:id/albums", async c => {
    const idValidation = musicIdSchema.safeParse(
        c.req.param("id")
    );

    const queryValidation = musicPaginationSchema.safeParse(
        c.req.query()
    );

    if (!idValidation.success || !queryValidation.success) {
        return c.json({
            error: "Invalid request parameters.",
        }, 400);
    }

    const { page } = queryValidation.data;

    const response = await getMusicBrainzArtistAlbums(
        c.env,
        idValidation.data,
        page,
        PAGE_SIZE
    );

    const results = response["release-groups"]
        .map(mapMusicBrainzAlbum)
        .map(toAlbumResponse);

    return c.json(
        buildListResponse(
            results,
            response["release-group-count"],
            page
        )
    );
});

music.get("/artists/:id/tracks", async c => {
    const idValidation = musicIdSchema.safeParse(
        c.req.param("id")
    );

    const queryValidation = musicPaginationSchema.safeParse(
        c.req.query()
    );

    if (!idValidation.success || !queryValidation.success) {
        return c.json({
            error: "Invalid request parameters.",
        }, 400);
    }

    const { page } = queryValidation.data;

    const response = await getMusicBrainzArtistTracks(
        c.env,
        idValidation.data,
        page,
        PAGE_SIZE
    );

    const results = response.recordings
        .map(mapMusicBrainzTrack)
        .map(toTrackResponse);

    return c.json(
        buildListResponse(results, response.count, page)
    );
});

// Albums

music.get("/albums/search", async c => {
    const validation = musicSearchSchema.safeParse(
        c.req.query()
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid search parameters.",
        }, 400);
    }

    const { query, page } = validation.data;

    const response = await searchMusicBrainzAlbums(
        c.env,
        query,
        page,
        PAGE_SIZE
    );

    const results = response["release-groups"]
        .map(mapMusicBrainzAlbum)
        .map(toAlbumResponse);

    return c.json(
        buildListResponse(results, response.count, page)
    );
});

music.get("/albums/:id", async c => {
    const validation = musicIdSchema.safeParse(
        c.req.param("id")
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid album identifier.",
        }, 400);
    }

    const response = await getMusicBrainzAlbumDetails(
        c.env,
        validation.data
    );

    const album = mapMusicBrainzAlbum(response);

    return c.json(toAlbumResponse(album));
});

music.get("/albums/:id/tracks", async c => {
    const validation = musicIdSchema.safeParse(
        c.req.param("id")
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid album identifier.",
        }, 400);
    }

    const album = await getMusicBrainzAlbumDetails(
        c.env,
        validation.data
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

    const tracklist = mapMusicBrainzAlbumTracklist(
        releaseDetails
    );

    return c.json({
        id: album.id,
        tracks: toTracklistResponse(tracklist),
    });
});

// Tracks

music.get("/tracks/search", async c => {
    const validation = trackSearchSchema.safeParse(
        c.req.query()
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid search parameters.",
        }, 400);
    }

    const { query, page, artist } = validation.data;

    const response = await searchMusicBrainzTracks(
        c.env,
        query,
        page,
        PAGE_SIZE,
        artist
    );

    const results = response.recordings
        .map(mapMusicBrainzTrack)
        .map(toTrackResponse);

    return c.json(
        buildListResponse(results, response.count, page)
    );
});

music.get("/tracks/:id", async c => {
    const validation = musicIdSchema.safeParse(
        c.req.param("id")
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid track identifier.",
        }, 400);
    }

    const response = await getMusicBrainzTrackDetails(
        c.env,
        validation.data
    );

    const track = mapMusicBrainzTrack(response);

    return c.json(toTrackResponse(track));
});

// Error handling

music.onError((error, c) => {
    console.error("Music API error:", error);

    if (error instanceof MusicBrainzRequestError) {
        if (error.status === 404) {
            return c.json({
                error: "Resource not found.",
            }, 404);
        }

        if (error.status === 429 || error.status === 503) {
            return c.json({
                error: "Music service temporarily unavailable. Please try again later.",
            }, 503);
        }

        return c.json({
            error: "Failed to retrieve music data.",
        }, 502);
    }

    return c.json({
        error: "Internal server error.",
    }, 500);
});

export default music;