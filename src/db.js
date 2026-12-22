'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const SNAPSHOT_DATE = '2026-12-03';

/**
 * The verified artists already in the UG MARKET demo.
 * Numbers are the archived Spotify page snapshots captured on 3 Dec 2026.
 */
const SEED_ARTISTS = [
  {
    slug: 'scottyolorin',
    name: 'scottyolorin',
    genre: 'Hip-hop · Street-hop',
    location: 'Nigeria',
    spotifyId: '3CyKLwlqtYmQxNt4cWflKx',
    imageUrl: 'https://i.scdn.co/image/ab6761610000e5ebd2f15ec28e3f9abe7933da50',
    listeners: 810577,
    followers: 64188,
    topTrack: 'GLACIER GIRL',
    topStreams: 8716528
  },
  {
    slug: 'egertton',
    name: 'Egertton',
    genre: 'Afrobeats · Punk-rap',
    location: 'Benin City',
    spotifyId: '4Hz1UttsadDCW4xA41XKoV',
    imageUrl: 'https://i.scdn.co/image/ab6761610000e5eb18bde92e1943afe5484189cf',
    listeners: 345955,
    followers: 20608,
    topTrack: 'MOLADE',
    topStreams: 2089913
  },
  {
    slug: 'monochrome',
    name: 'Monochrome',
    genre: 'Afrobeat · Trap · Amapiano',
    location: 'Abuja',
    spotifyId: '5CuyARGesDksvuWHiMQdX2',
    imageUrl: 'https://i.scdn.co/image/ab6761610000e5ebcd63dc0c333b36d062bb6cd4',
    listeners: 471524,
    followers: 44658,
    topTrack: 'HOW FAR',
    topStreams: 31289273
  },
  {
    slug: 'kobilou',
    name: 'Kobilou',
    genre: 'Afrobeats · Afro-fusion',
    location: 'Lagos',
    spotifyId: '2DL38TZNK8x8hxvnxNkQB5',
    imageUrl: 'https://i.scdn.co/image/ab6761610000e5eba5cc4e33e731174780247105',
    listeners: 473899,
    followers: 53680,
    topTrack: 'GLACIER GIRL',
    topStreams: 8716528
  },
  {
    slug: 'luwa-mp4',
    name: 'Luwa.Mp4',
    genre: 'Cyber-Phunk · Hip-hop',
    location: 'Ibadan',
    spotifyId: '6CS6NjMmo93ligNiiZ97LZ',
    imageUrl: 'https://i.scdn.co/image/ab6761610000e5eb0d66bf6883bb4b0cb1e70647',
    listeners: 54413,
    followers: 9087,
    topTrack: 'CYK BADDIE',
    topStreams: 1344409
  },
  {
    slug: 'zaylevelten',
    name: 'Zaylevelten',
    genre: 'Hip-hop · Street rap',
    location: 'Nigeria',
    spotifyId: '6eEW31SqGa8zKe3ibfTCdH',
    imageUrl: 'https://i.scdn.co/image/ab6761610000e5eb8cb6f41a7b13a707841505ba',
    listeners: 778497,
    followers: 187478,
    topTrack: 'Wuse Tu',
    topStreams: 17634781
  },
  {
    slug: 'davetheoracle',
    name: 'DaveTheOracle',
    genre: 'Hip-hop · Melodic rap',
    location: 'Nigeria',
    spotifyId: '5KbCVC6DvprtEp30AA093z',
    imageUrl: 'https://i.scdn.co/image/ab6761610000e5ebea5f4b436a2e60b521f49c0c',
    listeners: 587554,
    followers: 20700,
    topTrack: 'GLACIER GIRL',
    topStreams: 8716528
  },
  {
    slug: 'wavestar',
    name: 'WAVE$TAR',
    genre: 'Alternative rap · Street-hop',
    location: 'Nigeria',
    spotifyId: '35l6bXa97M4hhvQ3e058PZ',
    imageUrl: 'https://i.scdn.co/image/ab6761610000e5eb7d34e50e32f6894e29414e4f',
    listeners: 730620,
    followers: 77487,
    topTrack: 'Escaladizzy',
    topStreams: 27688151
  }
];

function nowIso() {
  return new Date().toISOString();
}

function storeError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function slugify(value) {
  const base = String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\$/g, 's')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/g, '');
  return base || 'artist';
}

function migrate(db) {
  const row = db.prepare('PRAGMA user_version').get();
  const version = Number(row.user_version || 0);
  if (version > 1) {
    throw new Error(
      `This database was created by a newer version of UG MARKET (schema ${version}).`
    );
  }
  if (version < 1) {
    db.exec(`
      BEGIN;

      CREATE TABLE IF NOT EXISTS artists (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        genre TEXT NOT NULL DEFAULT '',
        location TEXT NOT NULL DEFAULT '',
        spotify_id TEXT,
        spotify_url TEXT,
        image_url TEXT,
        monthly_listeners INTEGER NOT NULL DEFAULT 0,
        followers INTEGER NOT NULL DEFAULT 0,
        top_track TEXT,
        top_track_streams INTEGER NOT NULL DEFAULT 0,
        metrics_source TEXT NOT NULL DEFAULT 'self-reported',
        metrics_date TEXT,
        status TEXT NOT NULL DEFAULT 'approved'
          CHECK (status IN ('approved', 'hidden')),
        source TEXT NOT NULL DEFAULT 'seed'
          CHECK (source IN ('seed', 'intake')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE UNIQUE INDEX IF NOT EXISTS idx_artists_spotify_id
        ON artists(spotify_id) WHERE spotify_id IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_artists_status_listeners
        ON artists(status, monthly_listeners DESC);

      CREATE TABLE IF NOT EXISTS applications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        artist_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT,
        city TEXT,
        genre TEXT,
        spotify_url TEXT NOT NULL,
        spotify_id TEXT NOT NULL,
        monthly_listeners INTEGER,
        socials TEXT,
        bio TEXT,
        consent INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'pending'
          CHECK (status IN ('pending', 'approved', 'rejected')),
        admin_note TEXT,
        reviewed_at TEXT,
        artist_id INTEGER REFERENCES artists(id),
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_applications_status
        ON applications(status, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_applications_spotify
        ON applications(spotify_id);

      COMMIT;
    `);
    db.exec('PRAGMA user_version = 1;');
  }
}

function seed(db) {
  const row = db.prepare('SELECT COUNT(*) AS n FROM artists').get();
  if (Number(row.n) > 0) return;

  const insert = db.prepare(`
    INSERT INTO artists (
      slug, name, genre, location, spotify_id, spotify_url, image_url,
      monthly_listeners, followers, top_track, top_track_streams,
      metrics_source, metrics_date, status, source, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const timestamp = nowIso();
  db.exec('BEGIN');
  try {
    for (const artist of SEED_ARTISTS) {
      insert.run(
        artist.slug,
        artist.name,
        artist.genre,
        artist.location,
        artist.spotifyId,
        `https://open.spotify.com/artist/${artist.spotifyId}`,
        artist.imageUrl,
        artist.listeners,
        artist.followers,
        artist.topTrack,
        artist.topStreams,
        'spotify-snapshot',
        SNAPSHOT_DATE,
        'approved',
        'seed',
        timestamp,
        timestamp
      );
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function openDatabase(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'ugmarket.db');
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  migrate(db);
  seed(db);
  return { db, dbPath };
}

function mapArtist(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    slug: row.slug,
    name: row.name,
    genre: row.genre,
    location: row.location,
    spotifyId: row.spotify_id,
    spotifyUrl: row.spotify_url,
    imageUrl: row.image_url,
    monthlyListeners: Number(row.monthly_listeners),
    followers: Number(row.followers),
    topTrack: row.top_track,
    topTrackStreams: Number(row.top_track_streams),
    metricsSource: row.metrics_source,
    metricsDate: row.metrics_date,
    status: row.status,
    source: row.source,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapApplication(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    reference: `UG-${String(row.id).padStart(5, '0')}`,
    artistName: row.artist_name,
    email: row.email,
    phone: row.phone,
    city: row.city,
    genre: row.genre,
    spotifyUrl: row.spotify_url,
    spotifyId: row.spotify_id,
    monthlyListeners:
      row.monthly_listeners == null ? null : Number(row.monthly_listeners),
    socials: row.socials,
    bio: row.bio,
    consent: Number(row.consent) === 1,
    status: row.status,
    adminNote: row.admin_note,
    reviewedAt: row.reviewed_at,
    artistId: row.artist_id == null ? null : Number(row.artist_id),
    artistSlug: row.artist_slug || null,
    createdAt: row.created_at
  };
}

function listArtists(db) {
  return db
    .prepare(`
      SELECT * FROM artists
      WHERE status = 'approved'
      ORDER BY monthly_listeners DESC, name COLLATE NOCASE ASC
    `)
    .all()
    .map(mapArtist);
}

function getArtistBySlug(db, slug) {
  return mapArtist(
    db
      .prepare("SELECT * FROM artists WHERE slug = ? AND status = 'approved'")
      .get(slug)
  );
}

function getArtistBySpotifyId(db, spotifyId) {
  return mapArtist(
    db.prepare('SELECT * FROM artists WHERE spotify_id = ?').get(spotifyId)
  );
}

function getPublicStats(db) {
  const row = db
    .prepare(`
      SELECT
        COUNT(*) AS artists,
        COALESCE(SUM(
          CASE WHEN metrics_source <> 'self-reported' THEN 1 ELSE 0 END
        ), 0) AS verified_artists,
        COALESCE(SUM(
          CASE WHEN metrics_source <> 'self-reported' THEN monthly_listeners ELSE 0 END
        ), 0) AS verified_listeners,
        COALESCE(SUM(monthly_listeners), 0) AS total_listeners,
        MAX(
          CASE WHEN metrics_source <> 'self-reported' THEN metrics_date END
        ) AS latest_date
      FROM artists
      WHERE status = 'approved'
    `)
    .get();

  return {
    artists: Number(row.artists),
    verifiedArtists: Number(row.verified_artists),
    verifiedMonthlyListeners: Number(row.verified_listeners),
    totalMonthlyListeners: Number(row.total_listeners),
    latestMetricsDate: row.latest_date || null
  };
}

function findPendingApplicationBySpotifyId(db, spotifyId) {
  return db
    .prepare(
      "SELECT * FROM applications WHERE spotify_id = ? AND status = 'pending' LIMIT 1"
    )
    .get(spotifyId);
}

function createApplication(db, data) {
  const info = db
    .prepare(`
      INSERT INTO applications (
        artist_name, email, phone, city, genre, spotify_url, spotify_id,
        monthly_listeners, socials, bio, consent, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
    `)
    .run(
      data.artistName,
      data.email,
      data.phone || null,
      data.city || null,
      data.genre || null,
      data.spotifyUrl,
      data.spotifyId,
      data.monthlyListeners == null ? null : data.monthlyListeners,
      data.socials || null,
      data.bio || null,
      data.consent ? 1 : 0,
      nowIso()
    );

  return mapApplication(
    db
      .prepare('SELECT * FROM applications WHERE id = ?')
      .get(Number(info.lastInsertRowid))
  );
}

function listApplications(db, status) {
  const params = [];
  let sql = `
    SELECT applications.*, artists.slug AS artist_slug
    FROM applications
    LEFT JOIN artists ON artists.id = applications.artist_id
  `;
  if (status) {
    sql += ' WHERE applications.status = ?';
    params.push(status);
  }
  sql += ' ORDER BY applications.created_at DESC, applications.id DESC';
  return db.prepare(sql).all(...params).map(mapApplication);
}

function applicationCounts(db) {
  const counts = { pending: 0, approved: 0, rejected: 0 };
  const rows = db
    .prepare('SELECT status, COUNT(*) AS n FROM applications GROUP BY status')
    .all();
  for (const row of rows) {
    if (row.status in counts) counts[row.status] = Number(row.n);
  }
  return counts;
}

function getApplication(db, id) {
  return mapApplication(
    db
      .prepare(`
        SELECT applications.*, artists.slug AS artist_slug
        FROM applications
        LEFT JOIN artists ON artists.id = applications.artist_id
        WHERE applications.id = ?
      `)
      .get(id)
  );
}

function uniqueSlug(db, base) {
  const exists = db.prepare('SELECT 1 AS hit FROM artists WHERE slug = ?');
  let slug = base;
  let suffix = 2;
  while (exists.get(slug)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}

function approveApplication(db, id, note) {
  const application = getApplication(db, id);
  if (!application) {
    throw storeError('not_found', 'Application not found.');
  }
  if (application.status !== 'pending') {
    throw storeError(
      'already_reviewed',
      `This application was already ${application.status}.`
    );
  }
  if (getArtistBySpotifyId(db, application.spotifyId)) {
    throw storeError(
      'already_listed',
      'An artist with this Spotify profile is already listed.'
    );
  }

  const timestamp = nowIso();
  const slug = uniqueSlug(db, slugify(application.artistName));
  db.exec('BEGIN');
  try {
    const info = db
      .prepare(`
        INSERT INTO artists (
          slug, name, genre, location, spotify_id, spotify_url, image_url,
          monthly_listeners, followers, top_track, top_track_streams,
          metrics_source, metrics_date, status, source, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, 0, NULL, 0, 'self-reported', NULL,
          'approved', 'intake', ?, ?)
      `)
      .run(
        slug,
        application.artistName,
        application.genre || '',
        application.city || '',
        application.spotifyId,
        application.spotifyUrl,
        application.monthlyListeners == null ? 0 : application.monthlyListeners,
        timestamp,
        timestamp
      );

    const artistId = Number(info.lastInsertRowid);
    db.prepare(`
      UPDATE applications
      SET status = 'approved', admin_note = ?, reviewed_at = ?, artist_id = ?
      WHERE id = ?
    `).run(note || null, timestamp, artistId, id);

    db.exec('COMMIT');
    return {
      application: getApplication(db, id),
      artist: mapArtist(
        db.prepare('SELECT * FROM artists WHERE id = ?').get(artistId)
      )
    };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function rejectApplication(db, id, note) {
  const application = getApplication(db, id);
  if (!application) {
    throw storeError('not_found', 'Application not found.');
  }
  if (application.status !== 'pending') {
    throw storeError(
      'already_reviewed',
      `This application was already ${application.status}.`
    );
  }

  db.prepare(`
    UPDATE applications
    SET status = 'rejected', admin_note = ?, reviewed_at = ?
    WHERE id = ?
  `).run(note || null, nowIso(), id);

  return getApplication(db, id);
}

module.exports = {
  SNAPSHOT_DATE,
  openDatabase,
  listArtists,
  getArtistBySlug,
  getArtistBySpotifyId,
  getPublicStats,
  findPendingApplicationBySpotifyId,
  createApplication,
  listApplications,
  applicationCounts,
  getApplication,
  approveApplication,
  rejectApplication,
  slugify
};
