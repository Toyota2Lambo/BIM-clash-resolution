import type { Database } from 'node-sqlite3-wasm'

// All DDL lives here. Each table maps 1-to-1 with a kernel domain type.
// Migrations run these in order; never edit existing statements — add new ones.

export const SCHEMA_VERSION = 1

export function applySchema(db: Database): void {
  db.exec(`PRAGMA journal_mode = WAL;`)
  db.exec(`PRAGMA foreign_keys = ON;`)

  // ── Users (local profiles) ─────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id           TEXT PRIMARY KEY,
      name         TEXT NOT NULL,
      email        TEXT NOT NULL DEFAULT '',
      role         TEXT NOT NULL DEFAULT 'coordinator',
      avatar_color TEXT NOT NULL DEFAULT '#4fc3f7',
      created_at   INTEGER NOT NULL
    );
  `)

  // ── Models ────────────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS models (
      id            TEXT PRIMARY KEY,
      name          TEXT NOT NULL,
      file_path     TEXT NOT NULL,
      format        TEXT NOT NULL DEFAULT 'ifc',
      discipline    TEXT NOT NULL DEFAULT 'other',
      color         TEXT NOT NULL DEFAULT '#4fc3f7',
      visible       INTEGER NOT NULL DEFAULT 1,
      element_count INTEGER NOT NULL DEFAULT 0,
      created_at    INTEGER NOT NULL
    );
  `)

  // ── Elements ──────────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS elements (
      id           INTEGER NOT NULL,
      federated_id TEXT PRIMARY KEY,
      model_id     TEXT NOT NULL REFERENCES models(id) ON DELETE CASCADE,
      global_id    TEXT NOT NULL DEFAULT '',
      name         TEXT NOT NULL DEFAULT '',
      type         TEXT NOT NULL DEFAULT '',
      discipline   TEXT NOT NULL DEFAULT 'other',
      properties   TEXT NOT NULL DEFAULT '{}'
    );
    CREATE INDEX IF NOT EXISTS idx_elements_model ON elements(model_id);
  `)

  // ── Element bounding boxes (kept separate — clash engine reads only this) ──
  db.exec(`
    CREATE TABLE IF NOT EXISTS elements_bbox (
      federated_id TEXT PRIMARY KEY REFERENCES elements(federated_id) ON DELETE CASCADE,
      min_x REAL NOT NULL,
      min_y REAL NOT NULL,
      min_z REAL NOT NULL,
      max_x REAL NOT NULL,
      max_y REAL NOT NULL,
      max_z REAL NOT NULL
    );
  `)

  // ── Clash rules ───────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS clash_rules (
      id         TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      model_a    TEXT NOT NULL REFERENCES models(id) ON DELETE CASCADE,
      model_b    TEXT NOT NULL REFERENCES models(id) ON DELETE CASCADE,
      type       TEXT NOT NULL DEFAULT 'hard',
      tolerance  REAL NOT NULL DEFAULT 0,
      enabled    INTEGER NOT NULL DEFAULT 1
    );
  `)

  // ── Clashes ───────────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS clashes (
      id                TEXT PRIMARY KEY,
      rule_id           TEXT REFERENCES clash_rules(id) ON DELETE SET NULL,
      group_id          TEXT REFERENCES clash_groups(id) ON DELETE SET NULL,
      element_a         TEXT NOT NULL,
      element_b         TEXT NOT NULL,
      point_x           REAL NOT NULL,
      point_y           REAL NOT NULL,
      point_z           REAL NOT NULL,
      penetration_depth REAL,
      severity          TEXT NOT NULL DEFAULT 'hard',
      status            TEXT NOT NULL DEFAULT 'new',
      assigned_to       TEXT REFERENCES users(id) ON DELETE SET NULL,
      description       TEXT NOT NULL DEFAULT '',
      created_at        INTEGER NOT NULL,
      updated_at        INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_clashes_status   ON clashes(status);
    CREATE INDEX IF NOT EXISTS idx_clashes_severity ON clashes(severity);
  `)

  // ── Clash groups ──────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS clash_groups (
      id        TEXT PRIMARY KEY,
      name      TEXT NOT NULL,
      clash_ids TEXT NOT NULL DEFAULT '[]'
    );
  `)

  // ── Viewpoints ────────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS viewpoints (
      id              TEXT PRIMARY KEY,
      name            TEXT NOT NULL,
      camera          TEXT NOT NULL DEFAULT '{}',
      section_planes  TEXT NOT NULL DEFAULT '[]',
      markup_ids      TEXT NOT NULL DEFAULT '[]',
      linked_clash_id TEXT REFERENCES clashes(id) ON DELETE SET NULL,
      thumbnail       TEXT,
      created_at      INTEGER NOT NULL
    );
  `)

  // ── Markups ───────────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS markups (
      id           TEXT PRIMARY KEY,
      viewpoint_id TEXT NOT NULL REFERENCES viewpoints(id) ON DELETE CASCADE,
      shape        TEXT NOT NULL DEFAULT 'arrow',
      color        TEXT NOT NULL DEFAULT '#ff0000',
      data         TEXT NOT NULL DEFAULT '{}',
      label        TEXT NOT NULL DEFAULT '',
      created_by   TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at   INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_markups_viewpoint ON markups(viewpoint_id);
  `)

  // ── Selection sets ────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS selection_sets (
      id           TEXT PRIMARY KEY,
      name         TEXT NOT NULL,
      query        TEXT NOT NULL DEFAULT '[]',
      explicit_ids TEXT NOT NULL DEFAULT '[]',
      color        TEXT,
      created_at   INTEGER NOT NULL
    );
  `)

  // ── Schedule tasks (4D) ───────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS schedule_tasks (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      start_date  INTEGER NOT NULL,
      end_date    INTEGER NOT NULL,
      element_ids TEXT NOT NULL DEFAULT '[]',
      status      TEXT NOT NULL DEFAULT 'planned',
      color       TEXT
    );
  `)

  // ── Audit log ─────────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS audit_log (
      id         TEXT PRIMARY KEY,
      timestamp  INTEGER NOT NULL,
      user_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
      action     TEXT NOT NULL,
      entity     TEXT NOT NULL DEFAULT '',
      entity_id  TEXT NOT NULL DEFAULT '',
      payload    TEXT NOT NULL DEFAULT '{}'
    );
    CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_log(timestamp);
    CREATE INDEX IF NOT EXISTS idx_audit_entity    ON audit_log(entity, entity_id);
  `)

  // ── Schema version ────────────────────────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_meta (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `)
  db.run(
    `INSERT OR IGNORE INTO schema_meta VALUES ('version', :v)`,
    { ':v': String(SCHEMA_VERSION) }
  )
}
