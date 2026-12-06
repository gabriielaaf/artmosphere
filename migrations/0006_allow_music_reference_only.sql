-- Preserve dependent records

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
CREATE TABLE _backup_user_library_items AS SELECT * FROM user_library_items;


-- Rebuild cultural items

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


-- Restore indexes

CREATE INDEX idx_cultural_items_type
ON cultural_items(type);


-- Prevent cultural item type changes

CREATE TRIGGER cultural_items_type_immutable
BEFORE UPDATE OF type ON cultural_items
WHEN NEW.type <> OLD.type
BEGIN
    SELECT RAISE(ABORT, 'Cultural item type cannot be changed');
END;


-- Restore cultural records

INSERT INTO cultural_items SELECT * FROM _backup_cultural_items;
INSERT INTO movies SELECT * FROM _backup_movies;
INSERT INTO tv_shows SELECT * FROM _backup_tv_shows;
INSERT INTO books SELECT * FROM _backup_books;
INSERT INTO albums SELECT * FROM _backup_albums;
INSERT INTO tracks SELECT * FROM _backup_tracks;
INSERT INTO cultural_item_genres SELECT * FROM _backup_cultural_item_genres;
INSERT INTO contributions SELECT * FROM _backup_contributions;
INSERT INTO album_tracks SELECT * FROM _backup_album_tracks;
INSERT INTO external_references SELECT * FROM _backup_external_references;
INSERT INTO user_library_items SELECT * FROM _backup_user_library_items;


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
DROP TABLE _backup_user_library_items;