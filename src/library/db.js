import { openDatabaseSync } from 'expo-sqlite';
let db = null;
function getDb() {
    if (db)
        return db;
    db = openDatabaseSync('tinvia.db');
    db.execSync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS tracks (
      id TEXT PRIMARY KEY NOT NULL,
      uri TEXT NOT NULL,
      title TEXT NOT NULL,
      artist TEXT NOT NULL,
      album TEXT NOT NULL,
      album_id TEXT,
      artist_id TEXT,
      duration_ms INTEGER NOT NULL DEFAULT 0,
      artwork_uri TEXT,
      track_number INTEGER,
      year INTEGER,
      mime TEXT,
      size INTEGER,
      date_added INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_tracks_title ON tracks(title);
    CREATE INDEX IF NOT EXISTS idx_tracks_artist ON tracks(artist);
    CREATE INDEX IF NOT EXISTS idx_tracks_album ON tracks(album);
  `);
    return db;
}
export function loadTracksFromDb() {
    const d = getDb();
    const rows = d.getAllSync('SELECT * FROM tracks ORDER BY title COLLATE NOCASE ASC');
    return rows.map((r) => ({
        id: String(r.id),
        uri: String(r.uri),
        title: String(r.title || 'Unknown Track'),
        artist: String(r.artist || 'Unknown Artist'),
        album: String(r.album || 'Unknown Album'),
        albumId: r.album_id ?? null,
        artistId: r.artist_id ?? null,
        durationMs: Number(r.duration_ms || 0),
        artworkUri: r.artwork_uri ?? null,
        trackNumber: r.track_number ?? null,
        year: r.year ?? null,
        mime: r.mime ?? null,
        size: r.size ?? null,
        dateAdded: r.date_added ?? null,
    }));
}
export function clearTracksDb() {
    const d = getDb();
    d.execSync('DELETE FROM tracks');
}
export function replaceTracksInDb(tracks) {
    const d = getDb();
    d.withTransactionSync(() => {
        d.execSync('DELETE FROM tracks');
        const stmt = d.prepareSync(`INSERT OR REPLACE INTO tracks
      (id, uri, title, artist, album, album_id, artist_id, duration_ms, artwork_uri, track_number, year, mime, size, date_added)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
        try {
            for (const t of tracks) {
                stmt.executeSync([
                    t.id,
                    t.uri,
                    t.title,
                    t.artist,
                    t.album,
                    t.albumId ?? null,
                    t.artistId ?? null,
                    t.durationMs ?? 0,
                    t.artworkUri ?? null,
                    t.trackNumber ?? null,
                    t.year ?? null,
                    t.mime ?? null,
                    t.size ?? null,
                    t.dateAdded ?? null,
                ]);
            }
        }
        finally {
            stmt.finalizeSync();
        }
    });
}
