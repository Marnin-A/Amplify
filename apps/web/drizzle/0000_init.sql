-- UG MARKET — Phase 2 Option A Initial PostgreSQL Migration (0000_init.sql)
-- Matches apps/web/src/db/schema.ts and docs/BLUEPRINT.md §7.1 1:1 (25 tables).

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. CORE IDENTITY (5 tables)
-- ============================================================================

CREATE TABLE IF NOT EXISTS "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "email" text NOT NULL UNIQUE,
  "auth_provider_id" text UNIQUE,
  "role" text NOT NULL DEFAULT 'fan' CHECK ("role" IN ('fan', 'artist', 'reviewer', 'admin')),
  "status" text NOT NULL DEFAULT 'active' CHECK ("status" IN ('active', 'suspended', 'deleted')),
  "mfa_enabled" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "last_login_at" timestamptz
);

CREATE INDEX IF NOT EXISTS "idx_users_role_status" ON "users" ("role", "status");

CREATE TABLE IF NOT EXISTS "artists" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "slug" text NOT NULL UNIQUE,
  "name" text NOT NULL,
  "aliases" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "bio" text,
  "city" text,
  "country" text NOT NULL DEFAULT 'NG',
  "genres" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "status" text NOT NULL DEFAULT 'pending' CHECK ("status" IN ('pending', 'approved', 'hidden', 'merged', 'opted_out')),
  "verified_at" timestamptz,
  "verified_identity" boolean NOT NULL DEFAULT false,
  "is_synthetic" boolean NOT NULL DEFAULT false,
  "merged_into_id" uuid REFERENCES "artists"("id") ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "idx_artists_status_city" ON "artists" ("status", "city");
CREATE INDEX IF NOT EXISTS "idx_artists_merged_into_id" ON "artists" ("merged_into_id");

CREATE TABLE IF NOT EXISTS "artist_members" (
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "artist_id" uuid NOT NULL REFERENCES "artists"("id") ON DELETE CASCADE,
  "role" text NOT NULL DEFAULT 'manager' CHECK ("role" IN ('owner', 'manager', 'label', 'viewer')),
  "verified_at" timestamptz,
  CONSTRAINT "pk_artist_members" PRIMARY KEY ("user_id", "artist_id")
);

CREATE INDEX IF NOT EXISTS "idx_artist_members_artist_id" ON "artist_members" ("artist_id");

CREATE TABLE IF NOT EXISTS "artist_platform_accounts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "artist_id" uuid NOT NULL REFERENCES "artists"("id") ON DELETE CASCADE,
  "platform" text NOT NULL,
  "external_id" text NOT NULL,
  "handle" text,
  "url" text NOT NULL,
  "ownership_status" text NOT NULL DEFAULT 'unverified' CHECK ("ownership_status" IN ('unverified', 'pending', 'verified', 'revoked')),
  "verified_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "verified_at" timestamptz,
  "is_primary" boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

-- Entity resolution invariant (BLUEPRINT.md §7.2): one platform account maps to one artist
CREATE UNIQUE INDEX IF NOT EXISTS "uq_artist_platform_accounts_platform_external_id"
  ON "artist_platform_accounts" ("platform", "external_id");
CREATE INDEX IF NOT EXISTS "idx_artist_platform_accounts_artist_id"
  ON "artist_platform_accounts" ("artist_id");

CREATE TABLE IF NOT EXISTS "applications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "artist_name" text NOT NULL,
  "email" text NOT NULL,
  "phone" text,
  "city" text,
  "genre" text,
  "spotify_url" text NOT NULL,
  "spotify_id" text NOT NULL,
  "monthly_listeners" integer,
  "socials" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "bio" text,
  "consent" boolean NOT NULL DEFAULT false,
  "consent_version" text NOT NULL DEFAULT 'ndpa-2026-v1',
  "evidence_status" text NOT NULL DEFAULT 'none' CHECK ("evidence_status" IN ('none', 'submitted', 'verified', 'rejected')),
  "status" text NOT NULL DEFAULT 'pending' CHECK ("status" IN ('pending', 'approved', 'rejected')),
  "reviewer_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "decision_reason" text,
  "admin_note" text,
  "reviewed_at" timestamptz,
  "artist_id" uuid REFERENCES "artists"("id") ON DELETE SET NULL,
  "retention_until" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "idx_applications_status_created" ON "applications" ("status", "created_at");
CREATE INDEX IF NOT EXISTS "idx_applications_spotify_id" ON "applications" ("spotify_id");

-- ============================================================================
-- 2. METRICS AND EVIDENCE (6 tables)
-- ============================================================================

CREATE TABLE IF NOT EXISTS "metric_sources" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "key" text NOT NULL UNIQUE,
  "name" text NOT NULL,
  "type" text NOT NULL,
  "licence_status" text NOT NULL,
  "terms_url" text,
  "reliability_tier" text NOT NULL CHECK ("reliability_tier" IN ('A', 'B', 'C', 'D')),
  "public_display_allowed" boolean NOT NULL DEFAULT false,
  "derivative_score_allowed" boolean NOT NULL DEFAULT false,
  "storage_days" integer,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "metric_definitions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "key" text NOT NULL UNIQUE,
  "label" text NOT NULL,
  "unit" text NOT NULL,
  "platform" text NOT NULL,
  "pillar" text NOT NULL DEFAULT 'context',
  "description" text NOT NULL,
  "what_it_is_not" text NOT NULL DEFAULT '',
  "direction" text NOT NULL DEFAULT 'higher_is_better',
  "aggregation" text NOT NULL DEFAULT 'latest',
  "freshness_hours" integer NOT NULL DEFAULT 168,
  "is_public" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "ingestion_runs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "provider" text NOT NULL,
  "status" text NOT NULL DEFAULT 'running' CHECK ("status" IN ('running', 'succeeded', 'failed', 'partial')),
  "started_at" timestamptz NOT NULL DEFAULT now(),
  "finished_at" timestamptz,
  "rows_read" integer NOT NULL DEFAULT 0,
  "rows_written" integer NOT NULL DEFAULT 0,
  "error" text,
  "idempotency_key" text NOT NULL UNIQUE
);

CREATE INDEX IF NOT EXISTS "idx_ingestion_runs_provider_started"
  ON "ingestion_runs" ("provider", "started_at");

CREATE TABLE IF NOT EXISTS "metric_snapshots" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "artist_id" uuid NOT NULL REFERENCES "artists"("id") ON DELETE CASCADE,
  "platform_account_id" uuid REFERENCES "artist_platform_accounts"("id") ON DELETE SET NULL,
  "metric_key" text NOT NULL REFERENCES "metric_definitions"("key") ON DELETE RESTRICT,
  "value" double precision NOT NULL CHECK ("value" >= 0),
  "unit" text NOT NULL,
  "period_start" timestamptz,
  "period_end" timestamptz,
  "observed_at" timestamptz NOT NULL,
  "captured_at" timestamptz NOT NULL DEFAULT now(),
  "source_id" uuid NOT NULL REFERENCES "metric_sources"("id") ON DELETE RESTRICT,
  "source_url" text,
  "method" text NOT NULL DEFAULT 'manual_evidence',
  "confidence" text NOT NULL CHECK ("confidence" IN ('A', 'B', 'C', 'D')),
  "is_estimate" boolean NOT NULL DEFAULT false,
  "public_display" text NOT NULL DEFAULT 'restricted' CHECK ("public_display" IN ('allowed', 'restricted')),
  "raw_payload_ref" text,
  "ingestion_run_id" uuid REFERENCES "ingestion_runs"("id") ON DELETE SET NULL,
  "supersedes_id" uuid REFERENCES "metric_snapshots"("id") ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS "idx_metric_snapshots_artist_metric_observed"
  ON "metric_snapshots" ("artist_id", "metric_key", "observed_at");
CREATE INDEX IF NOT EXISTS "idx_metric_snapshots_source_id"
  ON "metric_snapshots" ("source_id");
CREATE INDEX IF NOT EXISTS "idx_metric_snapshots_supersedes_id"
  ON "metric_snapshots" ("supersedes_id");

CREATE TABLE IF NOT EXISTS "evidence_files" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "artist_id" uuid REFERENCES "artists"("id") ON DELETE CASCADE,
  "application_id" uuid REFERENCES "applications"("id") ON DELETE SET NULL,
  "type" text NOT NULL,
  "storage_key" text NOT NULL UNIQUE,
  "mime_type" text NOT NULL,
  "size_bytes" integer NOT NULL CHECK ("size_bytes" > 0 AND "size_bytes" <= 10485760),
  "checksum" text NOT NULL,
  "uploaded_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "reviewed_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "status" text NOT NULL DEFAULT 'pending' CHECK ("status" IN ('pending', 'approved', 'rejected', 'expired')),
  "retention_until" timestamptz NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "idx_evidence_files_artist_status" ON "evidence_files" ("artist_id", "status");
CREATE INDEX IF NOT EXISTS "idx_evidence_files_retention" ON "evidence_files" ("retention_until");

CREATE TABLE IF NOT EXISTS "data_quality_issues" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "artist_id" uuid NOT NULL REFERENCES "artists"("id") ON DELETE CASCADE,
  "metric_key" text NOT NULL,
  "issue_type" text NOT NULL,
  "severity" text NOT NULL DEFAULT 'medium' CHECK ("severity" IN ('low', 'medium', 'high', 'critical')),
  "details" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "status" text NOT NULL DEFAULT 'open' CHECK ("status" IN ('open', 'acknowledged', 'resolved', 'dismissed')),
  "resolved_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "resolved_at" timestamptz
);

CREATE INDEX IF NOT EXISTS "idx_data_quality_issues_status_severity"
  ON "data_quality_issues" ("status", "severity");
CREATE INDEX IF NOT EXISTS "idx_data_quality_issues_artist_id"
  ON "data_quality_issues" ("artist_id");

-- ============================================================================
-- 3. SCORES AND COMMERCIAL VIEWS (4 tables)
-- ============================================================================

CREATE TABLE IF NOT EXISTS "score_models" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "version" text NOT NULL UNIQUE,
  "weights_json" jsonb NOT NULL,
  "cohort_rule" text NOT NULL,
  "min_coverage" double precision NOT NULL DEFAULT 0.6,
  "is_active" boolean NOT NULL DEFAULT false,
  "changelog" text NOT NULL DEFAULT '',
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "artist_scores" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "artist_id" uuid NOT NULL REFERENCES "artists"("id") ON DELETE CASCADE,
  "model_id" uuid NOT NULL REFERENCES "score_models"("id") ON DELETE RESTRICT,
  "score" double precision,
  "band" text,
  "coverage" double precision NOT NULL,
  "confidence" text NOT NULL CHECK ("confidence" IN ('A', 'B', 'C', 'D')),
  "status" text NOT NULL CHECK ("status" IN ('verified', 'provisional', 'insufficient_data', 'opted_out')),
  "is_self_reported" boolean NOT NULL DEFAULT false,
  "leaderboard_eligible" boolean NOT NULL DEFAULT false,
  "as_of" timestamptz NOT NULL,
  "breakdown_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "computed_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "idx_artist_scores_artist_as_of" ON "artist_scores" ("artist_id", "as_of");
CREATE INDEX IF NOT EXISTS "idx_artist_scores_model_status" ON "artist_scores" ("model_id", "status");

CREATE TABLE IF NOT EXISTS "commercial_valuations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "artist_id" uuid NOT NULL REFERENCES "artists"("id") ON DELETE CASCADE,
  "currency" text NOT NULL DEFAULT 'NGN',
  "range_low" bigint NOT NULL,
  "range_high" bigint NOT NULL,
  "method" text NOT NULL,
  "assumptions_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "evidence_refs" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "reviewer" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "status" text NOT NULL DEFAULT 'draft' CHECK ("status" IN ('draft', 'reviewed', 'private_published', 'archived')),
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "idx_commercial_valuations_artist_id"
  ON "commercial_valuations" ("artist_id");

CREATE TABLE IF NOT EXISTS "corrections" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "artist_id" uuid NOT NULL REFERENCES "artists"("id") ON DELETE CASCADE,
  "metric_key" text NOT NULL,
  "claim" text NOT NULL,
  "evidence_file_id" uuid REFERENCES "evidence_files"("id") ON DELETE SET NULL,
  "status" text NOT NULL DEFAULT 'open' CHECK ("status" IN ('open', 'under_review', 'accepted', 'rejected', 'appealed')),
  "resolution" text,
  "resolved_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "resolved_at" timestamptz
);

CREATE INDEX IF NOT EXISTS "idx_corrections_artist_status" ON "corrections" ("artist_id", "status");

-- ============================================================================
-- 4. FANS AND GAMIFICATION (6 tables)
-- ============================================================================

CREATE TABLE IF NOT EXISTS "fan_profiles" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL UNIQUE REFERENCES "users"("id") ON DELETE CASCADE,
  "display_name" text NOT NULL,
  "avatar_url" text,
  "level" integer NOT NULL DEFAULT 1,
  "xp" integer NOT NULL DEFAULT 0,
  "privacy_json" jsonb NOT NULL DEFAULT '{"publicProfile":false,"showWatchlist":false}'::jsonb,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "watchlists" (
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "artist_id" uuid NOT NULL REFERENCES "artists"("id") ON DELETE CASCADE,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "pk_watchlists" PRIMARY KEY ("user_id", "artist_id")
);

CREATE INDEX IF NOT EXISTS "idx_watchlists_artist_id" ON "watchlists" ("artist_id");

CREATE TABLE IF NOT EXISTS "fan_actions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "action_type" text NOT NULL,
  "artist_id" uuid REFERENCES "artists"("id") ON DELETE SET NULL,
  "points" integer NOT NULL DEFAULT 0,
  "idempotency_key" text NOT NULL UNIQUE,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "idx_fan_actions_user_created" ON "fan_actions" ("user_id", "created_at");

CREATE TABLE IF NOT EXISTS "achievements" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "key" text NOT NULL UNIQUE,
  "name" text NOT NULL,
  "criteria_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "points" integer NOT NULL DEFAULT 0,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "user_achievements" (
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "achievement_id" uuid NOT NULL REFERENCES "achievements"("id") ON DELETE CASCADE,
  "earned_at" timestamptz NOT NULL DEFAULT now(),
  "source_action_id" uuid REFERENCES "fan_actions"("id") ON DELETE SET NULL,
  CONSTRAINT "pk_user_achievements" PRIMARY KEY ("user_id", "achievement_id")
);

CREATE TABLE IF NOT EXISTS "leaderboard_snapshots" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "period" text NOT NULL,
  "cohort" text NOT NULL,
  "model_id" uuid NOT NULL REFERENCES "score_models"("id") ON DELETE RESTRICT,
  "generated_at" timestamptz NOT NULL DEFAULT now(),
  "rows_json" jsonb NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS "idx_leaderboard_snapshots_cohort_period"
  ON "leaderboard_snapshots" ("cohort", "period", "generated_at");

-- ============================================================================
-- 5. TRUST AND OPERATIONS (4 tables)
-- ============================================================================

CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "actor_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "action" text NOT NULL,
  "entity_type" text NOT NULL,
  "entity_id" text NOT NULL,
  "before_json" jsonb,
  "after_json" jsonb,
  "ip_hash" text,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "idx_audit_logs_entity" ON "audit_logs" ("entity_type", "entity_id");
CREATE INDEX IF NOT EXISTS "idx_audit_logs_actor_created" ON "audit_logs" ("actor_user_id", "created_at");

CREATE TABLE IF NOT EXISTS "consents" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "subject_email_hash" text,
  "purpose" text NOT NULL,
  "version" text NOT NULL,
  "granted_at" timestamptz NOT NULL DEFAULT now(),
  "withdrawn_at" timestamptz,
  "ip_hash" text
);

CREATE INDEX IF NOT EXISTS "idx_consents_user_purpose" ON "consents" ("user_id", "purpose");

CREATE TABLE IF NOT EXISTS "outbox" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "type" text NOT NULL,
  "payload_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "status" text NOT NULL DEFAULT 'pending' CHECK ("status" IN ('pending', 'processing', 'completed', 'failed', 'dead_letter')),
  "attempts" integer NOT NULL DEFAULT 0,
  "next_attempt_at" timestamptz NOT NULL DEFAULT now(),
  "last_error" text,
  "idempotency_key" text UNIQUE,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "processed_at" timestamptz
);

CREATE INDEX IF NOT EXISTS "idx_outbox_status_next_attempt"
  ON "outbox" ("status", "next_attempt_at");

CREATE TABLE IF NOT EXISTS "feature_flags" (
  "key" text PRIMARY KEY NOT NULL,
  "enabled" boolean NOT NULL DEFAULT false,
  "cohort" text NOT NULL DEFAULT 'all',
  "description" text NOT NULL DEFAULT '',
  "updated_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- APPEND-ONLY IMMUTABILITY GUARDS (metric_snapshots & audit_logs)
-- ============================================================================

CREATE OR REPLACE FUNCTION prevent_append_only_mutation()
RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'Table % is append-only; insert a superseding row instead of UPDATE/DELETE.', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_metric_snapshots_immutable ON "metric_snapshots";
CREATE TRIGGER trg_metric_snapshots_immutable
  BEFORE UPDATE OR DELETE ON "metric_snapshots"
  FOR EACH ROW EXECUTE FUNCTION prevent_append_only_mutation();

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON "audit_logs";
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH ROW EXECUTE FUNCTION prevent_append_only_mutation();
