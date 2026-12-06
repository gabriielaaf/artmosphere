-- Preserve cultural records and their dependent relationships

CREATE TABLE _backup_cultural_items AS SELECT * FROM cultural_items;
CREATE TABLE _backup_movies AS SELECT * FROM movies;
CREATE TABLE _backup_tv_shows AS SELECT * FROM tv_shows;
CREATE TABLE _backup_books AS SELECT * FROM books;
CREATE TABLE _backup_albums AS SELECT * FROM albums;
CREATE TABLE _backup_tracks AS SELECT * FROM tracks;
CREATE TABLE _backup_cultural_item_genres AS SELECT * FROM cultural_item_genres;
CREATE TABLE _backup_contributions AS SELECT * FROM contributions;
CREATE TABLE _backup_album_tracks AS SELECT * FROM album_tracks;
CREATE TABLE _backup_external_references AS SELECT * FROM external_references;
CREATE TABLE _backup_contributors AS SELECT * FROM contributors;
CREATE TABLE _backup_contributor_external_references AS SELECT * FROM contributor_external_references;


-- Allow reference-only cultural items

DROP TABLE cultural_items;

CREATE TABLE cultural_items (
    id INTEGER PRIMARY KEY,
    type TEXT NOT NULL,
    title TEXT,
    description TEXT,
    image_url TEXT,
    release_date TEXT,

    CHECK (type IN ('movie', 'tv_show', 'album', 'track', 'book')),
    CHECK (title IS NOT NULL OR type IN ('album', 'track')),
    CHECK (title IS NULL OR length(trim(title)) > 0)
);


-- Allow reference-only contributors

DROP TABLE contributors;

CREATE TABLE contributors (
    id INTEGER PRIMARY KEY,
    name TEXT,
    description TEXT,
    image_url TEXT,
    type TEXT NOT NULL,

    CHECK (type IN ('person', 'group', 'other')),
    CHECK (name IS NULL OR length(trim(name)) > 0)
);


-- Restore cultural item index and trigger

CREATE INDEX idx_cultural_items_type
ON cultural_items(type);

CREATE TRIGGER cultural_items_type_immutable
BEFORE UPDATE OF type ON cultural_items
WHEN NEW.type <> OLD.type
BEGIN
    SELECT RAISE(ABORT, 'Cultural item type cannot be changed');
END;


-- Restore cultural records

INSERT INTO cultural_items SELECT * FROM _backup_cultural_items;
INSERT INTO contributors SELECT * FROM _backup_contributors;
INSERT INTO movies SELECT * FROM _backup_movies;
INSERT INTO tv_shows SELECT * FROM _backup_tv_shows;
INSERT INTO books SELECT * FROM _backup_books;
INSERT INTO albums SELECT * FROM _backup_albums;
INSERT INTO tracks SELECT * FROM _backup_tracks;
INSERT INTO cultural_item_genres SELECT * FROM _backup_cultural_item_genres;
INSERT INTO contributions SELECT * FROM _backup_contributions;
INSERT INTO album_tracks SELECT * FROM _backup_album_tracks;
INSERT INTO external_references SELECT * FROM _backup_external_references;
INSERT INTO contributor_external_references SELECT * FROM _backup_contributor_external_references;


-- Remove backup tables

DROP TABLE _backup_cultural_items;
DROP TABLE _backup_movies;
DROP TABLE _backup_tv_shows;
DROP TABLE _backup_books;
DROP TABLE _backup_albums;
DROP TABLE _backup_tracks;
DROP TABLE _backup_cultural_item_genres;
DROP TABLE _backup_contributions;
DROP TABLE _backup_album_tracks;
DROP TABLE _backup_external_references;
DROP TABLE _backup_contributors;
DROP TABLE _backup_contributor_external_references;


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


-- Personal library indexes

CREATE INDEX idx_user_library_items_cultural_item
ON user_library_items(cultural_item_id);

CREATE INDEX idx_user_library_items_favorites
ON user_library_items(user_id, is_favorite);


-- Contributor favorites

CREATE TABLE user_contributor_favorites (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    contributor_id INTEGER NOT NULL REFERENCES contributors(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),

    PRIMARY KEY (user_id, contributor_id)
);


-- Contributor favorites indexes

CREATE INDEX idx_user_contributor_favorites_contributor
ON user_contributor_favorites(contributor_id);