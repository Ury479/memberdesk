import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export function openDatabase(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS schema_version(version INTEGER PRIMARY KEY);
    INSERT OR IGNORE INTO schema_version VALUES(1);
    CREATE TABLE IF NOT EXISTS users(
      id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL CHECK(length(name) BETWEEN 2 AND 60), bio TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('member','admin')),
      status TEXT NOT NULL CHECK(status IN ('pending','active','rejected','suspended')),
      version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      CHECK(role <> 'admin' OR status='active')
    );
    CREATE TABLE IF NOT EXISTS sessions(
      token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),
      expires_at INTEGER NOT NULL, created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
    CREATE TABLE IF NOT EXISTS audit_events(
      id INTEGER PRIMARY KEY AUTOINCREMENT, actor_id TEXT REFERENCES users(id),
      target_id TEXT NOT NULL REFERENCES users(id), action TEXT NOT NULL,
      before_status TEXT, after_status TEXT, reason TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS audit_target ON audit_events(target_id,id);
    CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit_events BEGIN
      SELECT RAISE(ABORT, 'Audit entries cannot be updated'); END;
    CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit_events BEGIN
      SELECT RAISE(ABORT, 'Audit entries cannot be deleted'); END;
    CREATE TABLE IF NOT EXISTS rate_limits(key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, reset_at INTEGER NOT NULL);
  `);
  return db;
}

export function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const result = fn(); db.exec('COMMIT'); return result; }
  catch (error) { db.exec('ROLLBACK'); throw error; }
}

export const publicUser = (u) => ({ id:u.id, email:u.email, name:u.name, bio:u.bio, role:u.role,
  status:u.status, version:u.version, createdAt:u.created_at, updatedAt:u.updated_at });

export function audit(db, actor, target, action, before = null, after = null, reason = '') {
  db.prepare('INSERT INTO audit_events(actor_id,target_id,action,before_status,after_status,reason,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(actor, target, action, before, after, reason, new Date().toISOString());
}
