CREATE TABLE follows (
    follower_id INTEGER NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    following_id INTEGER NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    status TEXT NOT NULL,

    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),

    PRIMARY KEY (follower_id, following_id),

    CHECK (follower_id != following_id),
    CHECK (status IN ('pending', 'accepted'))
);

CREATE INDEX idx_follows_follower_status
ON follows(follower_id, status);

CREATE INDEX idx_follows_following_status
ON follows(following_id, status);