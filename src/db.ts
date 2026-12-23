import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const SYNTHETIC_DEMO_DATE = '2026-12-15';
export const SYNTHETIC_DATA_SOURCE = 'synthetic-demo';

export interface SeedArtist {
  slug: string;
  name: string;
  genre: string;
  location: string;
  spotifyId: string;
  listeners: number;
  followers: number;
  topTrack: string;
  topStreams: number;
}

export type ArtistStatus = 'approved' | 'hidden';
export type ArtistSource = 'seed' | 'intake';
export type ApplicationStatus = 'pending' | 'approved' | 'rejected';
export type DataMode = 'synthetic-demo' | 'synthetic-demo+intake' | 'live';
export type StoreErrorCode = 'not_found' | 'already_reviewed' | 'already_listed';

export interface StoreError extends Error {
  code: StoreErrorCode;
}

export interface Artist {
  id: number;
  slug: string;
  name: string;
  genre: string;
  location: string;
  spotifyId: string | null;
  spotifyUrl: string | null;
  imageUrl: string | null;
  monthlyListeners: number;
  followers: number;
  topTrack: string | null;
  topTrackStreams: number;
  dataSource: string;
  metricsSource: string;
  metricsDate: string | null;
  verified: boolean;
  isSynthetic: boolean;
  status: ArtistStatus;
  source: ArtistSource;
  createdAt: string;
  updatedAt: string;
}

export interface Application {
  id: number;
  reference: string;
  artistName: string;
  email: string;
  phone: string | null;
  city: string | null;
  genre: string | null;
  spotifyUrl: string;
  spotifyId: string;
  monthlyListeners: number | null;
  socials: string | null;
  bio: string | null;
  consent: boolean;
  status: ApplicationStatus;
  adminNote: string | null;
  reviewedAt: string | null;
  artistId: number | null;
  artistSlug: string | null;
  createdAt: string;
}

export interface ApplicationInput {
  artistName: string;
  email: string;
  phone: string;
  city: string;
  genre: string;
  spotifyUrl: string;
  spotifyId: string;
  monthlyListeners: number | null;
  socials: string;
  bio: string;
  consent: boolean;
}

export interface ApplicationCounts {
  pending: number;
  approved: number;
  rejected: number;
}

export interface PublicStats {
  artists: number;
  verifiedArtists: number;
  syntheticArtists: number;
  selfReportedArtists: number;
  verifiedMonthlyListeners: number;
  syntheticMonthlyListeners: number;
  selfReportedMonthlyListeners: number;
  totalMonthlyListeners: number;
  latestMetricsDate: string | null;
  dataMode: DataMode;
}

export interface OpenDatabaseResult {
  db: DatabaseSync;
  dbPath: string;
}

export interface ApprovalResult {
  application: Application;
  artist: Artist;
}

interface UserVersionRow {
  user_version?: number | bigint;
}

interface TableInfoRow {
  name: string;
}

interface CountRow {
  n: number | bigint;
}

interface StatusCountRow {
  status: string;
  n: number | bigint;
}

interface ArtistRow {
  id: number | bigint;
  slug: string;
  name: string;
  genre: string;
  location: string;
  spotify_id: string | null;
  spotify_url: string | null;
  image_url: string | null;
  monthly_listeners: number | bigint;
  followers: number | bigint;
  top_track: string | null;
  top_track_streams: number | bigint;
  data_source: string | null;
  metrics_source: string;
  metrics_date: string | null;
  verified: number | bigint;
  status: ArtistStatus;
  source: ArtistSource;
  created_at: string;
  updated_at: string;
}

interface ApplicationRow {
  id: number | bigint;
  artist_name: string;
  email: string;
  phone: string | null;
  city: string | null;
  genre: string | null;
  spotify_url: string;
  spotify_id: string;
  monthly_listeners: number | bigint | null;
  socials: string | null;
  bio: string | null;
  consent: number | bigint;
  status: ApplicationStatus;
  admin_note: string | null;
  reviewed_at: string | null;
  artist_id: number | bigint | null;
  artist_slug?: string | null;
  created_at: string;
}

interface PublicStatsRow {
  artists: number | bigint;
  verified_artists: number | bigint;
  synthetic_artists: number | bigint;
  self_reported_artists: number | bigint;
  verified_listeners: number | bigint;
  synthetic_listeners: number | bigint;
  self_reported_listeners: number | bigint;
  total_listeners: number | bigint;
  latest_verified_date: string | null;
}

/**
 * Clearly fictional synthetic Nigerian underground / Alté demo artists
 * seeded for the UG Market Phase 0 demo.
 * Zero real artist profiles, streaming snapshots, or third-party photos.
 */
export const SEED_ARTISTS: SeedArtist[] = [
  {
    slug: 'kolavibe',
    name: 'KolaVibe',
    genre: 'Alté · Afro-fusion',
    location: 'Lagos',
    spotifyId: '0000000000000000000001',
    listeners: 412800,
    followers: 38400,
    topTrack: 'THIRD MAINLAND ECHO',
    topStreams: 3420000
  },
  {
    slug: 'zuri-echo',
    name: 'Zuri Echo',
    genre: 'Alté · Synth-R&B',
    location: 'Abuja',
    spotifyId: '0000000000000000000002',
    listeners: 358400,
    followers: 61200,
    topTrack: 'HARMATTAN STATIC',
    topStreams: 4890000
  },
  {
    slug: 'oluwasynth',
    name: 'OluwaSynth',
    genre: 'Afro-electronic · Cyber-phunk',
    location: 'Lagos',
    spotifyId: '0000000000000000000003',
    listeners: 294600,
    followers: 29800,
    topTrack: 'IKEJA CIRCUIT',
    topStreams: 2760000
  },
  {
    slug: 'teniola-dusk',
    name: 'Teniola Dusk',
    genre: 'Alté · Soul-rap',
    location: 'Ibadan',
    spotifyId: '0000000000000000000004',
    listeners: 226100,
    followers: 24900,
    topTrack: 'BODIJA RAIN',
    topStreams: 1940000
  },
  {
    slug: 'boma-static',
    name: 'Boma Static',
    genre: 'Street-hop · Afro-grime',
    location: 'Port Harcourt',
    spotifyId: '0000000000000000000005',
    listeners: 189500,
    followers: 15200,
    topTrack: 'GARDEN CITY FREQUENCY',
    topStreams: 1510000
  },
  {
    slug: 'nadia-alte',
    name: 'Nadia Alté',
    genre: 'Alté · Indie Afro-pop',
    location: 'Benin City',
    spotifyId: '0000000000000000000006',
    listeners: 148200,
    followers: 21400,
    topTrack: 'BRONZE HOUR',
    topStreams: 1280000
  },
  {
    slug: 'seyi-drift',
    name: 'Seyi Drift',
    genre: 'Amapiano-trap · Street-hop',
    location: 'Enugu',
    spotifyId: '0000000000000000000007',
    listeners: 112400,
    followers: 11800,
    topTrack: 'COAL CITY NIGHTLINE',
    topStreams: 865000
  },
  {
    slug: 'dami-pulse',
    name: 'Dami Pulse',
    genre: 'Experimental rap · Lo-fi Afro',
    location: 'Abeokuta',
    spotifyId: '0000000000000000000008',
    listeners: 43400,
    followers: 7900,
    topTrack: 'OLUMO TAPE 04',
    topStreams: 410000
  }
];

function nowIso(): string {
  return new Date().toISOString();
}

function storeError(code: StoreErrorCode, message: string): StoreError {
  const error = new Error(message) as StoreError;
  error.code = code;
  return error;
}

export function slugify(value: unknown): string {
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

function migrate(db: DatabaseSync): void {
  const row = db.prepare('PRAGMA user_version').get() as unknown as
    | UserVersionRow
    | undefined;
  const version = Number(row?.user_version || 0);
  if (version > 2) {
    throw new Error(
      `This database was created by a newer version of UG Market (schema ${version}).`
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
        data_source TEXT NOT NULL DEFAULT 'self-reported',
        metrics_source TEXT NOT NULL DEFAULT 'self-reported',
        metrics_date TEXT,
        verified INTEGER NOT NULL DEFAULT 0
          CHECK (verified IN (0, 1)),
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
    db.exec('PRAGMA user_version = 2;');
    return;
  }
  if (version < 2) {
    const infoRows = db
      .prepare('PRAGMA table_info(artists)')
      .all() as unknown as TableInfoRow[];
    const columns = new Set(infoRows.map((c) => c.name));
    db.exec('BEGIN;');
    try {
      if (!columns.has('data_source')) {
        db.exec(
          "ALTER TABLE artists ADD COLUMN data_source TEXT NOT NULL DEFAULT 'self-reported';"
        );
      }
      if (!columns.has('verified')) {
        db.exec(
          'ALTER TABLE artists ADD COLUMN verified INTEGER NOT NULL DEFAULT 0;'
        );
      }
      db.exec(`
        UPDATE artists
        SET data_source = CASE
          WHEN source = 'seed' THEN 'synthetic-demo'
          ELSE COALESCE(metrics_source, 'self-reported')
        END,
        verified = 0;
      `);
      db.exec('COMMIT;');
    } catch (error: unknown) {
      db.exec('ROLLBACK;');
      throw error;
    }
    db.exec('PRAGMA user_version = 2;');
  }
}

function seed(db: DatabaseSync): void {
  const row = db.prepare('SELECT COUNT(*) AS n FROM artists').get() as unknown as
    | CountRow
    | undefined;
  if (Number(row?.n ?? 0) > 0) return;

  const insert = db.prepare(`
    INSERT INTO artists (
      slug, name, genre, location, spotify_id, spotify_url, image_url,
      monthly_listeners, followers, top_track, top_track_streams,
      data_source, metrics_source, metrics_date, verified,
      status, source, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
        null,
        null,
        artist.listeners,
        artist.followers,
        artist.topTrack,
        artist.topStreams,
        SYNTHETIC_DATA_SOURCE,
        SYNTHETIC_DATA_SOURCE,
        SYNTHETIC_DEMO_DATE,
        0,
        'approved',
        'seed',
        timestamp,
        timestamp
      );
    }
    db.exec('COMMIT');
  } catch (error: unknown) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function openDatabase(dataDir: string): OpenDatabaseResult {
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.join(dataDir, 'ugmarket.db');
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  migrate(db);
  seed(db);
  return { db, dbPath };
}

function mapArtistRow(row: ArtistRow): Artist {
  const dataSource = row.data_source || row.metrics_source || 'self-reported';
  const isSynthetic = dataSource === SYNTHETIC_DATA_SOURCE;
  const verified =
    Number(row.verified) === 1 &&
    !isSynthetic &&
    dataSource !== 'self-reported';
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
    dataSource,
    metricsSource: row.metrics_source,
    metricsDate: row.metrics_date,
    verified,
    isSynthetic,
    status: row.status,
    source: row.source,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapArtist(row: ArtistRow | undefined): Artist | null {
  return row ? mapArtistRow(row) : null;
}

function mapApplicationRow(row: ApplicationRow): Application {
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

function mapApplication(row: ApplicationRow | undefined): Application | null {
  return row ? mapApplicationRow(row) : null;
}

export function listArtists(db: DatabaseSync): Artist[] {
  const rows = db
    .prepare(`
      SELECT * FROM artists
      WHERE status = 'approved'
      ORDER BY monthly_listeners DESC, name COLLATE NOCASE ASC
    `)
    .all() as unknown as ArtistRow[];
  return rows.map(mapArtistRow);
}

export function getArtistBySlug(db: DatabaseSync, slug: string): Artist | null {
  const row = db
    .prepare("SELECT * FROM artists WHERE slug = ? AND status = 'approved'")
    .get(slug) as unknown as ArtistRow | undefined;
  return mapArtist(row);
}

export function getArtistBySpotifyId(
  db: DatabaseSync,
  spotifyId: string
): Artist | null {
  const row = db
    .prepare('SELECT * FROM artists WHERE spotify_id = ?')
    .get(spotifyId) as unknown as ArtistRow | undefined;
  return mapArtist(row);
}

export function getPublicStats(db: DatabaseSync): PublicStats {
  const row = db
    .prepare(`
      SELECT
        COUNT(*) AS artists,
        COALESCE(SUM(
          CASE WHEN verified = 1 AND data_source NOT IN ('synthetic-demo', 'self-reported') THEN 1 ELSE 0 END
        ), 0) AS verified_artists,
        COALESCE(SUM(
          CASE WHEN data_source = 'synthetic-demo' THEN 1 ELSE 0 END
        ), 0) AS synthetic_artists,
        COALESCE(SUM(
          CASE WHEN data_source = 'self-reported' THEN 1 ELSE 0 END
        ), 0) AS self_reported_artists,
        COALESCE(SUM(
          CASE WHEN verified = 1 AND data_source NOT IN ('synthetic-demo', 'self-reported') THEN monthly_listeners ELSE 0 END
        ), 0) AS verified_listeners,
        COALESCE(SUM(
          CASE WHEN data_source = 'synthetic-demo' THEN monthly_listeners ELSE 0 END
        ), 0) AS synthetic_listeners,
        COALESCE(SUM(
          CASE WHEN data_source = 'self-reported' THEN monthly_listeners ELSE 0 END
        ), 0) AS self_reported_listeners,
        COALESCE(SUM(monthly_listeners), 0) AS total_listeners,
        MAX(
          CASE WHEN verified = 1 AND data_source NOT IN ('synthetic-demo', 'self-reported') THEN metrics_date END
        ) AS latest_verified_date
      FROM artists
      WHERE status = 'approved'
    `)
    .get() as unknown as PublicStatsRow | undefined;

  const verifiedArtists = Number(row?.verified_artists ?? 0);
  const syntheticArtists = Number(row?.synthetic_artists ?? 0);
  const selfReportedArtists = Number(row?.self_reported_artists ?? 0);

  return {
    artists: Number(row?.artists ?? 0),
    verifiedArtists,
    syntheticArtists,
    selfReportedArtists,
    verifiedMonthlyListeners: Number(row?.verified_listeners ?? 0),
    syntheticMonthlyListeners: Number(row?.synthetic_listeners ?? 0),
    selfReportedMonthlyListeners: Number(row?.self_reported_listeners ?? 0),
    totalMonthlyListeners: Number(row?.total_listeners ?? 0),
    latestMetricsDate: row?.latest_verified_date || null,
    dataMode:
      verifiedArtists === 0 && syntheticArtists > 0
        ? selfReportedArtists > 0
          ? 'synthetic-demo+intake'
          : 'synthetic-demo'
        : 'live'
  };
}

export function findPendingApplicationBySpotifyId(
  db: DatabaseSync,
  spotifyId: string
): Application | null {
  const row = db
    .prepare(
      "SELECT * FROM applications WHERE spotify_id = ? AND status = 'pending' LIMIT 1"
    )
    .get(spotifyId) as unknown as ApplicationRow | undefined;
  return mapApplication(row);
}

export function createApplication(
  db: DatabaseSync,
  data: ApplicationInput
): Application {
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

  const row = db
    .prepare('SELECT * FROM applications WHERE id = ?')
    .get(Number(info.lastInsertRowid)) as unknown as ApplicationRow | undefined;
  const created = mapApplication(row);
  if (!created) {
    throw new Error('Failed to load newly created application.');
  }
  return created;
}

export function listApplications(
  db: DatabaseSync,
  status: ApplicationStatus | null
): Application[] {
  const params: string[] = [];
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
  const rows = db.prepare(sql).all(...params) as unknown as ApplicationRow[];
  return rows.map(mapApplicationRow);
}

export function applicationCounts(db: DatabaseSync): ApplicationCounts {
  const counts: ApplicationCounts = { pending: 0, approved: 0, rejected: 0 };
  const rows = db
    .prepare('SELECT status, COUNT(*) AS n FROM applications GROUP BY status')
    .all() as unknown as StatusCountRow[];
  for (const row of rows) {
    if (
      row.status === 'pending' ||
      row.status === 'approved' ||
      row.status === 'rejected'
    ) {
      counts[row.status] = Number(row.n);
    }
  }
  return counts;
}

export function getApplication(
  db: DatabaseSync,
  id: number
): Application | null {
  const row = db
    .prepare(`
      SELECT applications.*, artists.slug AS artist_slug
      FROM applications
      LEFT JOIN artists ON artists.id = applications.artist_id
      WHERE applications.id = ?
    `)
    .get(id) as unknown as ApplicationRow | undefined;
  return mapApplication(row);
}

function uniqueSlug(db: DatabaseSync, base: string): string {
  const exists = db.prepare('SELECT 1 AS hit FROM artists WHERE slug = ?');
  let slug = base;
  let suffix = 2;
  while (exists.get(slug)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}

export function approveApplication(
  db: DatabaseSync,
  id: number,
  note: string
): ApprovalResult {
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
          data_source, metrics_source, metrics_date, verified,
          status, source, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, 0, NULL, 0,
          'self-reported', 'self-reported', NULL, 0,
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
    const updatedApplication = getApplication(db, id);
    const artistRow = db
      .prepare('SELECT * FROM artists WHERE id = ?')
      .get(artistId) as unknown as ArtistRow | undefined;
    const artist = mapArtist(artistRow);
    if (!updatedApplication || !artist) {
      throw new Error('Failed to load approved application or artist.');
    }
    return {
      application: updatedApplication,
      artist
    };
  } catch (error: unknown) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function rejectApplication(
  db: DatabaseSync,
  id: number,
  note: string
): Application {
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

  const updated = getApplication(db, id);
  if (!updated) {
    throw new Error('Failed to load rejected application.');
  }
  return updated;
}
