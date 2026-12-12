import { searchSpotify } from "../clients/spotify.client";
import { MUSIC_PREFERENCE_GENRES } from "../../shared/types/preferences.types";

type MusicGenre = typeof MUSIC_PREFERENCE_GENRES[number];

interface MusicGenreArtwork {
    id: MusicGenre;
    image_url: string | null;
    artist_id: string | null;
    artist_name: string | null;
    spotify_url: string | null;
}

const CACHE_KEY = "spotify:v2:music-genre-artwork:PT";
const CACHE_TTL = 24 * 60 * 60;
const RETRY_TTL = 5 * 60;

// Representative artists for each genre

const ARTISTS: Record<MusicGenre, string[]> = {
    pop: ["Taylor Swift", "Ariana Grande"],
    rock: ["Arctic Monkeys", "Queen"],
    "hip-hop": ["Kendrick Lamar", "Travis Scott"],
    rap: ["Eminem", "50 Cent"],
    indie: ["The Strokes", "Lana Del Rey"],
    jazz: ["Ella Fitzgerald", "Miles Davis"],
    electronic: ["Daft Punk", "Calvin Harris"],
    classical: ["Wolfgang Amadeus Mozart", "Ludovico Einaudi"],
    metal: ["Metallica", "Iron Maiden"],
    "r&b": ["The Weeknd", "SZA"],
    country: ["Dolly Parton", "Johnny Cash"],
    latin: ["Bad Bunny", "Shakira"],
    reggae: ["Bob Marley & The Wailers", "Bob Marley"],
    soul: ["Amy Winehouse", "Aretha Franklin"],
    funk: ["James Brown", "Parliament"],
    "k-pop": ["BTS", "BLACKPINK"],
    "portuguese pop": ["Bárbara Tinoco", "Carolina Deslandes"],
    fado: ["Amália Rodrigues", "Mariza"],
};

// Get artwork for a specific genre

async function getArtwork(
    env: Env,
    genre: MusicGenre
): Promise<MusicGenreArtwork> {

    for (const name of ARTISTS[genre]) {

        try {
            const response = await searchSpotify(
                env,
                `artist:${name}`,
                "artist"
            );

            const artist = response.artists?.items.find(item =>
                item.name.toLowerCase() === name.toLowerCase() &&
                item.images?.some(image => Boolean(image.url))
            );

            const image = artist?.images.find(
                item => Boolean(item.url)
            );

            if (artist && image && artist.external_urls?.spotify) {
                return {
                    id: genre,
                    image_url: image.url,
                    artist_id: artist.id,
                    artist_name: artist.name,
                    spotify_url: artist.external_urls.spotify,
                };
            }

        } catch (error) {
            console.warn(
                "Music genre artwork failed",
                genre,
                error
            );
        }
    }

    return {
        id: genre,
        image_url: null,
        artist_id: null,
        artist_name: null,
        spotify_url: null,
    };
}

// Get music genre artwork

export async function getMusicGenreArtwork(
    env: Env
): Promise<MusicGenreArtwork[]> {

    // Check cached artwork

    try {
        const cached = await env.CULTURAL_CACHE.get<MusicGenreArtwork[]>(
            CACHE_KEY,
            "json"
        );

        if (cached !== null) return cached;

    } catch (error) {
        console.warn(
            "Music genre artwork cache read failed",
            error
        );
    }

    // Retrieve artwork for each genre

    const artwork: MusicGenreArtwork[] = [];

    for (const genre of MUSIC_PREFERENCE_GENRES) {
        artwork.push(
            await getArtwork(env, genre)
        );
    }

    // Cache genre artwork

    try {
        await env.CULTURAL_CACHE.put(
            CACHE_KEY,
            JSON.stringify(artwork),
            {
                expirationTtl: artwork.some(item => !item.image_url)
                    ? RETRY_TTL
                    : CACHE_TTL,
            }
        );

    } catch (error) {
        console.warn(
            "Music genre artwork cache write failed",
            error
        );
    }

    return artwork;
}