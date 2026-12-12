-- Publication likes

CREATE TABLE post_likes (
    post_id INTEGER NOT NULL
        REFERENCES posts(id) ON DELETE CASCADE,

    user_id INTEGER NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    created_at INTEGER NOT NULL DEFAULT (unixepoch()),

    PRIMARY KEY (post_id, user_id)
);

CREATE INDEX idx_post_likes_user
ON post_likes(user_id);


-- Publication comments

CREATE TABLE post_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    post_id INTEGER NOT NULL
        REFERENCES posts(id) ON DELETE CASCADE,

    user_id INTEGER NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    content TEXT NOT NULL,

    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    updated_at INTEGER NOT NULL DEFAULT (unixepoch()),

    CHECK (length(content) <= 1000),

    CHECK (
        length(trim(
            content,
            char(9) || char(10) || char(11) ||
            char(12) || char(13) || ' '
        )) > 0
    ),

    CHECK (updated_at >= created_at)
);


-- Comment indexes

CREATE INDEX idx_post_comments_post_created
ON post_comments(post_id, created_at ASC, id ASC);

CREATE INDEX idx_post_comments_user
ON post_comments(user_id);