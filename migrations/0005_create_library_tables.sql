-- Personal library

CREATE TABLE user_library_items (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    cultural_item_id INTEGER NOT NULL REFERENCES cultural_items(id) ON DELETE CASCADE,
    status TEXT,
    is_favorite INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),

    PRIMARY KEY (user_id, cultural_item_id),

    CHECK (status IN ('planned', 'in_progress', 'completed', 'dropped')),
    CHECK (is_favorite IN (0, 1)),
    CHECK (status IS NOT NULL OR is_favorite = 1)
);


-- Indexes

CREATE INDEX idx_user_library_items_cultural_item
ON user_library_items(cultural_item_id);

CREATE INDEX idx_user_library_items_favorites
ON user_library_items(user_id, is_favorite);