-- Cultural content

CREATE TABLE cultural_items (
    id INTEGER PRIMARY KEY,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    release_date TEXT,

    CHECK (type IN ('movie', 'tv_show', 'album', 'track', 'book')),
    CHECK (length(trim(title)) > 0)
);

CREATE TABLE movies (
    id INTEGER PRIMARY KEY REFERENCES cultural_items(id) ON DELETE CASCADE,
    runtime INTEGER CHECK (runtime > 0),
    backdrop_url TEXT
);

CREATE TABLE tv_shows (
    id INTEGER PRIMARY KEY REFERENCES cultural_items(id) ON DELETE CASCADE,
    runtime INTEGER CHECK (runtime > 0),
    seasons INTEGER CHECK (seasons >= 0),
    episodes INTEGER CHECK (episodes >= 0),
    status TEXT,
    backdrop_url TEXT
);

CREATE TABLE albums (
    id INTEGER PRIMARY KEY REFERENCES cultural_items(id) ON DELETE CASCADE,
    album_type TEXT CHECK (album_type IN ('album', 'single', 'ep', 'other'))
);

CREATE TABLE tracks (
    id INTEGER PRIMARY KEY REFERENCES cultural_items(id) ON DELETE CASCADE,
    duration INTEGER CHECK (duration > 0),
    version TEXT
);

CREATE TABLE books (
    id INTEGER PRIMARY KEY REFERENCES cultural_items(id) ON DELETE CASCADE
);


-- Genres

CREATE TABLE cultural_item_genres (
    cultural_item_id INTEGER NOT NULL REFERENCES cultural_items(id) ON DELETE CASCADE,
    genre TEXT NOT NULL COLLATE NOCASE,

    PRIMARY KEY (cultural_item_id, genre),
    CHECK (length(trim(genre)) > 0)
);


-- Contributors

CREATE TABLE contributors (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    type TEXT NOT NULL,

    CHECK (type IN ('person', 'group', 'other')),
    CHECK (length(trim(name)) > 0)
);

CREATE TABLE contributions (
    cultural_item_id INTEGER NOT NULL REFERENCES cultural_items(id) ON DELETE CASCADE,
    contributor_id INTEGER NOT NULL REFERENCES contributors(id) ON DELETE CASCADE,
    role TEXT NOT NULL,

    PRIMARY KEY (cultural_item_id, contributor_id, role),
    CHECK (length(trim(role)) > 0)
);


-- Album and track relationship

CREATE TABLE album_tracks (
    album_id INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
    track_id INTEGER NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,

    PRIMARY KEY (album_id, track_id)
);


-- External references

CREATE TABLE external_references (
    id INTEGER PRIMARY KEY,
    cultural_item_id INTEGER NOT NULL REFERENCES cultural_items(id) ON DELETE CASCADE,
    external_id TEXT NOT NULL,
    external_type TEXT NOT NULL,
    source TEXT NOT NULL,

    UNIQUE (source, external_type, external_id),
    CHECK (length(trim(external_id)) > 0),
    CHECK (length(trim(external_type)) > 0),
    CHECK (length(trim(source)) > 0)
);

CREATE TABLE contributor_external_references (
    id INTEGER PRIMARY KEY,
    contributor_id INTEGER NOT NULL REFERENCES contributors(id) ON DELETE CASCADE,
    external_id TEXT NOT NULL,
    external_type TEXT NOT NULL,
    source TEXT NOT NULL,

    UNIQUE (source, external_type, external_id),
    CHECK (length(trim(external_id)) > 0),
    CHECK (length(trim(external_type)) > 0),
    CHECK (length(trim(source)) > 0)
);


-- Indexes

CREATE INDEX idx_cultural_items_type
ON cultural_items(type);

CREATE INDEX idx_cultural_item_genres_genre
ON cultural_item_genres(genre);

CREATE INDEX idx_contributions_contributor
ON contributions(contributor_id);

CREATE INDEX idx_album_tracks_track
ON album_tracks(track_id);

CREATE INDEX idx_external_references_item
ON external_references(cultural_item_id);

CREATE INDEX idx_contributor_external_references_contributor
ON contributor_external_references(contributor_id);


-- Prevent cultural item type changes

CREATE TRIGGER cultural_items_type_immutable
BEFORE UPDATE OF type ON cultural_items
WHEN NEW.type <> OLD.type
BEGIN
    SELECT RAISE(ABORT, 'Cultural item type cannot be changed');
END;


-- Validate movie specialization

CREATE TRIGGER movies_validate_type_insert
BEFORE INSERT ON movies
WHEN NOT EXISTS (
    SELECT 1
    FROM cultural_items
    WHERE id = NEW.id AND type = 'movie'
)
BEGIN
    SELECT RAISE(ABORT, 'Expected cultural item type: movie');
END;

CREATE TRIGGER movies_validate_type_update
BEFORE UPDATE OF id ON movies
WHEN NOT EXISTS (
    SELECT 1
    FROM cultural_items
    WHERE id = NEW.id AND type = 'movie'
)
BEGIN
    SELECT RAISE(ABORT, 'Expected cultural item type: movie');
END;


-- Validate TV show specialization

CREATE TRIGGER tv_shows_validate_type_insert
BEFORE INSERT ON tv_shows
WHEN NOT EXISTS (
    SELECT 1
    FROM cultural_items
    WHERE id = NEW.id AND type = 'tv_show'
)
BEGIN
    SELECT RAISE(ABORT, 'Expected cultural item type: tv_show');
END;

CREATE TRIGGER tv_shows_validate_type_update
BEFORE UPDATE OF id ON tv_shows
WHEN NOT EXISTS (
    SELECT 1
    FROM cultural_items
    WHERE id = NEW.id AND type = 'tv_show'
)
BEGIN
    SELECT RAISE(ABORT, 'Expected cultural item type: tv_show');
END;


-- Validate album specialization

CREATE TRIGGER albums_validate_type_insert
BEFORE INSERT ON albums
WHEN NOT EXISTS (
    SELECT 1
    FROM cultural_items
    WHERE id = NEW.id AND type = 'album'
)
BEGIN
    SELECT RAISE(ABORT, 'Expected cultural item type: album');
END;

CREATE TRIGGER albums_validate_type_update
BEFORE UPDATE OF id ON albums
WHEN NOT EXISTS (
    SELECT 1
    FROM cultural_items
    WHERE id = NEW.id AND type = 'album'
)
BEGIN
    SELECT RAISE(ABORT, 'Expected cultural item type: album');
END;


-- Validate track specialization

CREATE TRIGGER tracks_validate_type_insert
BEFORE INSERT ON tracks
WHEN NOT EXISTS (
    SELECT 1
    FROM cultural_items
    WHERE id = NEW.id AND type = 'track'
)
BEGIN
    SELECT RAISE(ABORT, 'Expected cultural item type: track');
END;

CREATE TRIGGER tracks_validate_type_update
BEFORE UPDATE OF id ON tracks
WHEN NOT EXISTS (
    SELECT 1
    FROM cultural_items
    WHERE id = NEW.id AND type = 'track'
)
BEGIN
    SELECT RAISE(ABORT, 'Expected cultural item type: track');
END;


-- Validate book specialization

CREATE TRIGGER books_validate_type_insert
BEFORE INSERT ON books
WHEN NOT EXISTS (
    SELECT 1
    FROM cultural_items
    WHERE id = NEW.id AND type = 'book'
)
BEGIN
    SELECT RAISE(ABORT, 'Expected cultural item type: book');
END;

CREATE TRIGGER books_validate_type_update
BEFORE UPDATE OF id ON books
WHEN NOT EXISTS (
    SELECT 1
    FROM cultural_items
    WHERE id = NEW.id AND type = 'book'
)
BEGIN
    SELECT RAISE(ABORT, 'Expected cultural item type: book');
END;