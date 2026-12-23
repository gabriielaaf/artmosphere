import { Hono } from "hono";
import { requireAuth } from "../middleware/auth.middleware";
import { searchSpotify, getSpotifyArtistDetails, getSpotifyArtistAlbums, getSpotifyAlbumDetails, getSpotifyAlbumTracks, getSpotifyTrackDetails, SpotifyRequestError } from "../clients/spotify.client";
import { mapSpotifyArtist, mapSpotifyAlbum, mapSpotifyTrack, mapSpotifyTrackReference, mapSpotifyPage } from "../mappers/spotify.mapper";
import { musicIdSchema, musicCategorySchema, musicPaginationSchema, musicSearchSchema } from "../schemas/music.schemas";
import { getMusicGenreArtwork } from "../services/music-genres.service";
import { getArtistBiography } from "../services/artist-biography.service";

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

music.use("*", requireAuth);

// Genre artwork

music.get("/genres/artwork", async c => {
    const genres = await getMusicGenreArtwork(c.env);

    return c.json({ genres });
});

// Search

music.get("/:category/search", async c => {
    const categoryValidation = musicCategorySchema.safeParse(
        c.req.param("category")
    );

    const queryValidation = musicSearchSchema.safeParse(
        c.req.query()
    );

    if (!categoryValidation.success || !queryValidation.success) {
        return c.json({
            error: "Invalid search parameters.",
        }, 400);
    }

    const category = categoryValidation.data;
    const { query, page } = queryValidation.data;

    switch (category) {
        case "artists": {
            const response = await searchSpotify(
                c.env, query, "artist", page
            );

            if (!response.artists) {
                throw new SpotifyRequestError(null);
            }

            return c.json(
                mapSpotifyPage(response.artists, mapSpotifyArtist)
            );
        }

        case "albums": {
            const response = await searchSpotify(
                c.env, query, "album", page
            );

            if (!response.albums) {
                throw new SpotifyRequestError(null);
            }

            return c.json(
                mapSpotifyPage(response.albums, mapSpotifyAlbum)
            );
        }

        case "tracks": {
            const response = await searchSpotify(
                c.env, query, "track", page
            );

            if (!response.tracks) {
                throw new SpotifyRequestError(null);
            }

            return c.json(
                mapSpotifyPage(response.tracks, mapSpotifyTrack)
            );
        }
    }
});

// Artist details

music.get("/artists/:id", async c => {
    const validation = musicIdSchema.safeParse(
        c.req.param("id")
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid artist identifier.",
        }, 400);
    }

    const artist = await getSpotifyArtistDetails(
        c.env,
        validation.data
    );

    return c.json(mapSpotifyArtist(artist));
});

// Artist biography

music.get("/artists/:id/biography", async c => {
    const validation = musicIdSchema.safeParse(
        c.req.param("id")
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid artist identifier.",
        }, 400);
    }

    try {
        const biography = await getArtistBiography(
            c.env,
            validation.data
        );

        return c.json({ biography });

    } catch (error) {
        console.warn(
            "Artist biography unavailable",
            error
        );

        return c.json({
            error: "Biography temporarily unavailable.",
        }, 503);
    }
});

// Artist albums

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

    const albums = await getSpotifyArtistAlbums(
        c.env,
        idValidation.data,
        queryValidation.data.page
    );

    return c.json(
        mapSpotifyPage(albums, mapSpotifyAlbum)
    );
});

// Album details

music.get("/albums/:id", async c => {
    const validation = musicIdSchema.safeParse(
        c.req.param("id")
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid album identifier.",
        }, 400);
    }

    const album = await getSpotifyAlbumDetails(
        c.env,
        validation.data
    );

    return c.json(mapSpotifyAlbum(album));
});

// Album tracks

music.get("/albums/:id/tracks", async c => {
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

    const tracks = await getSpotifyAlbumTracks(
        c.env,
        idValidation.data,
        queryValidation.data.page
    );

    return c.json({
        id: idValidation.data,
        ...mapSpotifyPage(tracks, mapSpotifyTrackReference),
    });
});

// Track details

music.get("/tracks/:id", async c => {
    const validation = musicIdSchema.safeParse(
        c.req.param("id")
    );

    if (!validation.success) {
        return c.json({
            error: "Invalid track identifier.",
        }, 400);
    }

    const track = await getSpotifyTrackDetails(
        c.env,
        validation.data
    );

    return c.json(mapSpotifyTrack(track));
});

// Error handling

music.onError((error, c) => {
    console.error("Music API error:", error);

    if (error instanceof SpotifyRequestError) {
        if (error.status === 404) {
            return c.json({
                error: "Resource not found.",
            }, 404);
        }

        if (error.status === 429) {
            return c.json({
                error: "Too many requests. Please try again later.",
            }, 429);
        }

        if (
            error.status === 503 ||
            error.status === null
        ) {
            return c.json({
                error: "Music service temporarily unavailable.",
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