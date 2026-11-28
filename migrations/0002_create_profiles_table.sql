CREATE TABLE profiles (
    user_id INTEGER PRIMARY KEY
        REFERENCES users(id) ON DELETE CASCADE,

    display_name TEXT NOT NULL,
    bio TEXT NOT NULL DEFAULT '',

    avatar_key TEXT,
    cover_key TEXT,

    is_public INTEGER NOT NULL DEFAULT 1,

    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),

    CHECK (length(display_name) BETWEEN 1 AND 50),
    CHECK (length(bio) <= 500),
    CHECK (is_public IN (0, 1))
);