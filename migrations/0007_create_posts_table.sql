-- Publications

CREATE TABLE posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    user_id INTEGER NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    cultural_item_id INTEGER
        REFERENCES cultural_items(id) ON DELETE RESTRICT,

    content TEXT NOT NULL DEFAULT '',
    image_key TEXT UNIQUE,

    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),

    CHECK (length(content) <= 2000),

    CHECK (
        image_key IS NULL
        OR length(trim(image_key)) > 0
    ),

    CHECK (
        length(trim(
            content,
            char(9) || char(10) || char(11) ||
            char(12) || char(13) || ' '
        )) > 0
        OR cultural_item_id IS NOT NULL
        OR image_key IS NOT NULL
    ),

    CHECK (updated_at >= created_at)
);


-- Publication indexes

CREATE INDEX idx_posts_user_created
ON posts(user_id, created_at DESC, id DESC);

CREATE INDEX idx_posts_created
ON posts(created_at DESC, id DESC);

CREATE INDEX idx_posts_cultural_item
ON posts(cultural_item_id);