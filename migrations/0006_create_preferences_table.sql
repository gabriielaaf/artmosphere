-- Onboarding progress

ALTER TABLE users
ADD COLUMN onboarding_step INTEGER NOT NULL DEFAULT 0
CHECK (onboarding_step IN (0, 1, 2, 3, 4));


-- User cultural preferences

CREATE TABLE user_genre_preferences (
    user_id INTEGER NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    category TEXT NOT NULL,

    genre TEXT NOT NULL COLLATE NOCASE,

    created_at INTEGER NOT NULL DEFAULT (unixepoch()),

    PRIMARY KEY (user_id, category, genre),

    CHECK (category IN ('movie', 'tv_show', 'music', 'book')),
    CHECK (length(genre) BETWEEN 1 AND 100 AND genre = trim(genre))
);