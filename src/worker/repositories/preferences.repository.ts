import { PREFERENCE_CATEGORIES } from "../../shared/types/preferences.types";
import type { PreferenceCategory, PreferencesState } from "../../shared/types/preferences.types";

interface PreferenceRow {
    onboarding_step: number;
    category: PreferenceCategory | null;
    genre: string | null;
}

// Map database rows to preferences state

function mapPreferences(
    rows: PreferenceRow[]
): PreferencesState | null {
    if (rows.length === 0) return null;

    const state: PreferencesState = {
        onboarding_step: rows[0].onboarding_step,
        preferences: {
            movie: [],
            tv_show: [],
            music: [],
            book: [],
        },
    };

    for (const row of rows) {
        if (row.category !== null && row.genre !== null) {
            state.preferences[row.category].push(row.genre);
        }
    }

    return state;
}

// Select user preferences and onboarding progress

function selectPreferences(
    database: D1Database,
    userId: number
) {
    return database.prepare(`
        SELECT u.onboarding_step, p.category, p.genre
        FROM users u
        LEFT JOIN user_genre_preferences p
            ON p.user_id = u.id
        WHERE u.id = ?
        ORDER BY p.category, p.genre
    `).bind(userId);
}

// Get cultural preferences

export async function getPreferences(
    database: D1Database,
    userId: number
): Promise<PreferencesState | null> {
    const result = await selectPreferences(
        database,
        userId
    ).all<PreferenceRow>();

    return mapPreferences(result.results);
}

// Save category preferences

export async function savePreferences(
    database: D1Database,
    userId: number,
    category: PreferenceCategory,
    genres: string[]
): Promise<PreferencesState | null> {
    const step = PREFERENCE_CATEGORIES.indexOf(category);

    const statements = [
        database.prepare(`
            DELETE FROM user_genre_preferences
            WHERE user_id = ?
                AND category = ?
                AND EXISTS (
                    SELECT 1
                    FROM users
                    WHERE id = ?
                        AND onboarding_step >= ?
                )
        `).bind(userId, category, userId, step),

        ...genres.map(genre => database.prepare(`
            INSERT INTO user_genre_preferences (
                user_id,
                category,
                genre
            )
            SELECT id, ?, ?
            FROM users
            WHERE id = ?
                AND onboarding_step >= ?
        `).bind(category, genre, userId, step)),

        database.prepare(`
            UPDATE users
            SET onboarding_step = ?
            WHERE id = ?
                AND onboarding_step = ?
        `).bind(step + 1, userId, step),

        selectPreferences(database, userId),
    ];

    const results = await database.batch<PreferenceRow>(
        statements
    );

    return mapPreferences(
        results[results.length - 1].results
    );
}