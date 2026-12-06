import type { ExternalReference, StoredContributor, ContributionInput } from "../types/cultural.types";
import type { AlbumDetails, TrackDetails, StoredAlbum, StoredTrack, MusicContribution } from "../types/music.types";
import { saveContributor } from "./contributor.repository";
import { saveContributions } from "./contribution.repository";

type MusicItem = AlbumDetails | TrackDetails;

type AlbumRow = Omit<StoredAlbum, "genres" | "external_references">;
type TrackRow = Omit<StoredTrack, "genres" | "external_references">;

interface MusicMetadataRow {
    genres_json: string;
    references_json: string;
}

const MUSIC_ID_QUERY = `
    SELECT cultural_item_id
    FROM external_references
    WHERE source = ?
        AND external_type = ?
        AND external_id = ?
`;

const MUSIC_METADATA_QUERY = `
    (
        SELECT json_group_array(genre)
        FROM cultural_item_genres
        WHERE cultural_item_id = c.id
    ) AS genres_json,
    (
        SELECT json_group_array(
            json_object(
                'source', source,
                'external_type', external_type,
                'external_id', external_id
            )
        )
        FROM external_references
        WHERE cultural_item_id = c.id
    ) AS references_json
`;

const ALBUM_SELECT = `
    SELECT c.id, c.type, c.title, c.description,
        c.image_url, c.release_date, a.album_type,
        ${MUSIC_METADATA_QUERY}
    FROM cultural_items c
    JOIN albums a ON a.id = c.id
`;

const TRACK_SELECT = `
    SELECT c.id, c.type, c.title, c.description,
        c.image_url, c.release_date, t.duration, t.version,
        ${MUSIC_METADATA_QUERY}
    FROM cultural_items c
    JOIN tracks t ON t.id = c.id
`;

// Shared persistence helpers

function getReferenceParams(reference: ExternalReference) {
    return [
        reference.source,
        reference.external_type,
        reference.external_id,
    ] as const;
}

async function saveMusicItem(
    database: D1Database,
    item: MusicItem
): Promise<number> {
    const reference = getReferenceParams(item.external_reference);

    const specialization = item.type === "album"
        ? database.prepare(`
            INSERT INTO albums (id, album_type)
            SELECT cultural_item_id, ?
            FROM external_references
            WHERE source = ?
                AND external_type = ?
                AND external_id = ?
            ON CONFLICT(id) DO UPDATE SET
                album_type = excluded.album_type
        `).bind(item.album_type, ...reference)
        : database.prepare(`
            INSERT INTO tracks (id, duration, version)
            SELECT cultural_item_id, ?, ?
            FROM external_references
            WHERE source = ?
                AND external_type = ?
                AND external_id = ?
            ON CONFLICT(id) DO UPDATE SET
                duration = excluded.duration,
                version = excluded.version
        `).bind(item.duration, item.version, ...reference);

    const statements = [
        database.prepare(`
            INSERT INTO cultural_items (
                type, title, description, image_url, release_date
            )
            SELECT ?, ?, ?, ?, ?
            WHERE NOT EXISTS (${MUSIC_ID_QUERY})
        `).bind(
            item.type,
            item.title,
            item.description,
            item.image_url,
            item.release_date,
            ...reference
        ),

        database.prepare(`
            INSERT INTO external_references (
                source, external_type, external_id, cultural_item_id
            )
            SELECT ?, ?, ?, last_insert_rowid()
            WHERE NOT EXISTS (${MUSIC_ID_QUERY})
        `).bind(...reference, ...reference),

        database.prepare(`
            UPDATE cultural_items
            SET title = ?,
                description = ?,
                image_url = ?,
                release_date = ?
            WHERE id = (${MUSIC_ID_QUERY})
        `).bind(
            item.title,
            item.description,
            item.image_url,
            item.release_date,
            ...reference
        ),

        specialization,

        database.prepare(`
            DELETE FROM cultural_item_genres
            WHERE cultural_item_id = (${MUSIC_ID_QUERY})
        `).bind(...reference),
    ];

    for (const genre of item.genres) {
        statements.push(
            database.prepare(`
                INSERT INTO cultural_item_genres (
                    cultural_item_id, genre
                )
                VALUES ((${MUSIC_ID_QUERY}), ?)
                ON CONFLICT(cultural_item_id, genre) DO NOTHING
            `).bind(...reference, genre)
        );
    }

    statements.push(
        database.prepare(MUSIC_ID_QUERY).bind(...reference)
    );

    const results = await database.batch<{
        cultural_item_id: number;
    }>(statements);

    const result = results[results.length - 1].results[0];

    if (!result) {
        throw new Error("Failed to retrieve saved music item ID");
    }

    return result.cultural_item_id;
}

async function readMusicItems<T extends AlbumRow | TrackRow>(
    database: D1Database,
    query: string,
    params: (string | number)[]
) {
    const result = await database.prepare(query)
        .bind(...params)
        .all<T & MusicMetadataRow>();

    return result.results.map(({
        genres_json,
        references_json,
        ...item
    }) => ({
        ...item,
        genres: JSON.parse(genres_json) as string[],
        external_references: JSON.parse(references_json) as ExternalReference[],
    }));
}

// Albums

export async function saveAlbum(
    database: D1Database,
    album: AlbumDetails
): Promise<number> {
    return saveMusicItem(database, album);
}

export async function getAlbumById(
    database: D1Database,
    albumId: number
): Promise<StoredAlbum | null> {
    const albums = await readMusicItems<AlbumRow>(
        database,
        `
            ${ALBUM_SELECT}
            WHERE c.id = ?
                AND c.type = 'album'
        `,
        [albumId]
    );

    return albums[0] ?? null;
}

export async function getAlbumByExternalReference(
    database: D1Database,
    reference: ExternalReference
): Promise<StoredAlbum | null> {
    const albums = await readMusicItems<AlbumRow>(
        database,
        `
            ${ALBUM_SELECT}
            WHERE c.id = (${MUSIC_ID_QUERY})
                AND c.type = 'album'
        `,
        [...getReferenceParams(reference)]
    );

    return albums[0] ?? null;
}

// Tracks

export async function saveTrack(
    database: D1Database,
    track: TrackDetails
): Promise<number> {
    return saveMusicItem(database, track);
}

export async function getTrackById(
    database: D1Database,
    trackId: number
): Promise<StoredTrack | null> {
    const tracks = await readMusicItems<TrackRow>(
        database,
        `
            ${TRACK_SELECT}
            WHERE c.id = ?
                AND c.type = 'track'
        `,
        [trackId]
    );

    return tracks[0] ?? null;
}

export async function getTrackByExternalReference(
    database: D1Database,
    reference: ExternalReference
): Promise<StoredTrack | null> {
    const tracks = await readMusicItems<TrackRow>(
        database,
        `
            ${TRACK_SELECT}
            WHERE c.id = (${MUSIC_ID_QUERY})
                AND c.type = 'track'
        `,
        [...getReferenceParams(reference)]
    );

    return tracks[0] ?? null;
}

// Album-track relationships

export async function saveAlbumTracks(
    database: D1Database,
    albumId: number,
    trackIds: number[]
): Promise<void> {
    const uniqueTrackIds = [...new Set(trackIds)];

    if (uniqueTrackIds.length === 0) {
        return;
    }

    const statements = uniqueTrackIds.map((trackId) =>
        database.prepare(`
            INSERT INTO album_tracks (album_id, track_id)
            VALUES (?, ?)
            ON CONFLICT(album_id, track_id) DO NOTHING
        `).bind(albumId, trackId)
    );

    await database.batch(statements);
}

export async function getAlbumTracks(
    database: D1Database,
    albumId: number
): Promise<StoredTrack[]> {
    return readMusicItems<TrackRow>(
        database,
        `
            ${TRACK_SELECT}
            JOIN album_tracks at ON at.track_id = c.id
            WHERE at.album_id = ?
            ORDER BY c.title COLLATE NOCASE, c.id
        `,
        [albumId]
    );
}

export async function getTrackAlbums(
    database: D1Database,
    trackId: number
): Promise<StoredAlbum[]> {
    return readMusicItems<AlbumRow>(
        database,
        `
            ${ALBUM_SELECT}
            JOIN album_tracks at ON at.album_id = c.id
            WHERE at.track_id = ?
            ORDER BY c.release_date, c.title COLLATE NOCASE, c.id
        `,
        [trackId]
    );
}

// Music contributions

export async function saveMusicContributions(
    database: D1Database,
    culturalItemId: number,
    artists: MusicContribution[]
): Promise<void> {
    const contributions: ContributionInput[] = [];

    for (const artist of artists) {
        const contributorId = await saveContributor(
            database,
            artist.contributor
        );

        contributions.push({
            contributor_id: contributorId,
            role: artist.role,
        });
    }

    await saveContributions(
        database,
        culturalItemId,
        contributions
    );
}

export async function getMusicContributions(
    database: D1Database,
    culturalItemId: number
): Promise<StoredContributor[]> {
    const result = await database.prepare(`
        SELECT c.id, c.name, c.description, c.image_url, c.type
        FROM contributions co
        JOIN contributors c ON c.id = co.contributor_id
        JOIN cultural_items ci ON ci.id = co.cultural_item_id
        WHERE co.cultural_item_id = ?
            AND co.role = 'artist'
            AND ci.type IN ('album', 'track')
        ORDER BY c.name COLLATE NOCASE
    `).bind(culturalItemId).all<StoredContributor>();

    return result.results;
}

// Music references

export async function findMusicIdByExternalReference(
    database: D1Database,
    reference: ExternalReference
): Promise<number | null> {
    const result = await database.prepare(MUSIC_ID_QUERY)
        .bind(...getReferenceParams(reference))
        .first<{ cultural_item_id: number }>();

    return result?.cultural_item_id ?? null;
}

export async function saveMusicReference(
    database: D1Database,
    type: "album" | "track",
    spotifyId: string
): Promise<number> {
    const reference: ExternalReference = {
        source: "spotify",
        external_type: type,
        external_id: spotifyId,
    };

    const params = getReferenceParams(reference);

    const table = type === "album" ? "albums" : "tracks";

    const results = await database.batch<{
        cultural_item_id: number;
    }>([
        database.prepare(`
            INSERT INTO cultural_items (type)
            SELECT ?
            WHERE NOT EXISTS (${MUSIC_ID_QUERY})
        `).bind(type, ...params),

        database.prepare(`
            INSERT INTO external_references (
                source,
                external_type,
                external_id,
                cultural_item_id
            )
            SELECT ?, ?, ?, last_insert_rowid()
            WHERE NOT EXISTS (${MUSIC_ID_QUERY})
        `).bind(...params, ...params),

        database.prepare(`
            INSERT INTO ${table} (id)
            ${MUSIC_ID_QUERY}
            ON CONFLICT(id) DO NOTHING
        `).bind(...params),

        database.prepare(MUSIC_ID_QUERY)
            .bind(...params),
    ]);

    const result = results[results.length - 1].results[0];

    if (!result) {
        throw new Error("Failed to save music reference");
    }

    return result.cultural_item_id;
}