// قاعدة بيانات «عزيمة»:
//  - إذا DATABASE_URL موجود ← PostgreSQL (Supabase)
//  - غير ذلك ← SQLite محلي (للتطوير والتجربة)
// نفس الواجهة للاثنين: one / all / run / tx — وكلها async
const path = require('path');
const fs = require('fs');

const SQLITE_SCHEMA = `
CREATE TABLE IF NOT EXISTS az_users (
  id INTEGER PRIMARY KEY, phone TEXT UNIQUE NOT NULL, name TEXT NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'host',
  created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS az_push_tokens (
  token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES az_users(id) ON DELETE CASCADE,
  created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS az_packages (
  id INTEGER PRIMARY KEY, owner_id INTEGER NOT NULL REFERENCES az_users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('single','bundle','business')), title TEXT NOT NULL, paid INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS az_events (
  id INTEGER PRIMARY KEY, package_id INTEGER NOT NULL REFERENCES az_packages(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL, kind TEXT NOT NULL, audience TEXT NOT NULL DEFAULT 'all', lang TEXT NOT NULL DEFAULT 'ar',
  design TEXT NOT NULL, header TEXT, text_id TEXT, custom_text TEXT, fields TEXT NOT NULL DEFAULT '{}',
  photo_url TEXT, music TEXT, rsvp INTEGER NOT NULL DEFAULT 1, views INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS az_rsvps (
  id INTEGER PRIMARY KEY, event_id INTEGER NOT NULL REFERENCES az_events(id) ON DELETE CASCADE,
  name TEXT NOT NULL, phone TEXT, attending INTEGER NOT NULL DEFAULT 1, count INTEGER NOT NULL DEFAULT 1,
  message TEXT, device TEXT, created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS az_rsvps_event ON az_rsvps(event_id);
CREATE TABLE IF NOT EXISTS az_guests (
  id INTEGER PRIMARY KEY, event_id INTEGER NOT NULL REFERENCES az_events(id) ON DELETE CASCADE,
  name TEXT NOT NULL, phone TEXT, token TEXT UNIQUE NOT NULL, seats INTEGER NOT NULL DEFAULT 1,
  opened_at TEXT, rsvp_id INTEGER, created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS az_guests_event ON az_guests(event_id);
CREATE TABLE IF NOT EXISTS az_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS az_payments (
  id INTEGER PRIMARY KEY, package_id INTEGER NOT NULL REFERENCES az_packages(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL, method TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', external_id TEXT,
  created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
`;

function makeSqlite() {
  const { DatabaseSync } = require('node:sqlite');
  const dir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
  fs.mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(path.join(dir, 'azima.db'));
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  db.exec(SQLITE_SCHEMA);
  // ترقيات المخطط لقواعد قديمة
  try { db.exec("ALTER TABLE az_users ADD COLUMN role TEXT NOT NULL DEFAULT 'host'"); } catch {}
  try { db.exec('ALTER TABLE az_payments ADD COLUMN note TEXT'); } catch {}
  let depth = 0;
  return {
    kind: 'sqlite',
    async one(sql, ...a) { return db.prepare(sql).get(...a) || null; },
    async all(sql, ...a) { return db.prepare(sql).all(...a); },
    async run(sql, ...a) { const r = db.prepare(sql).run(...a); return { id: Number(r.lastInsertRowid), changes: Number(r.changes) }; },
    async tx(fn) {
      // SQLite متزامن، فنعامل المعاملة كمقطع واحد
      if (depth) return fn(this);
      depth++; db.exec('BEGIN');
      try { const r = await fn(this); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } finally { depth--; }
    },
  };
}

function makePg(url) {
  const { Pool, types } = require('pg');
  types.setTypeParser(20, (v) => parseInt(v, 10)); // bigint
  types.setTypeParser(1700, (v) => parseFloat(v)); // numeric
  const pool = new Pool({ connectionString: url, ssl: url.includes('localhost') ? false : { rejectUnauthorized: false }, max: 10 });
  const conv = (sql) => { let i = 0; return sql.replace(/\?/g, () => `$${++i}`); };
  const wrap = (q) => ({
    kind: 'pg',
    async one(sql, ...a) { return (await q.query(conv(sql), a)).rows[0] || null; },
    async all(sql, ...a) { return (await q.query(conv(sql), a)).rows; },
    async run(sql, ...a) {
      // جداول بدون عمود id ما نطلب منها RETURNING
      const isInsert = /^\s*insert/i.test(sql) && !/returning/i.test(sql) && !/into\s+(az_settings|az_push_tokens)\b/i.test(sql);
      const r = await q.query(conv(sql) + (isInsert ? ' RETURNING id' : ''), a);
      return { id: r.rows?.[0]?.id ?? null, changes: r.rowCount };
    },
  });
  const api = wrap(pool);
  api.tx = async (fn) => {
    const client = await pool.connect();
    try { await client.query('BEGIN'); const r = await fn(wrap(client)); await client.query('COMMIT'); return r; }
    catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
  };
  api.pool = pool;
  return api;
}

const azdb = process.env.DATABASE_URL ? makePg(process.env.DATABASE_URL) : makeSqlite();
module.exports = azdb;
