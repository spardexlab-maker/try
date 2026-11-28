// قاعدة البيانات — SQLite مدمجة في Node (بدون مكتبات أصلية)
const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'wasl.db'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  phone TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','provider','collector','subscriber','doctor','secretary','host')),
  password_hash TEXT,
  provider_id INTEGER,
  clinic_id INTEGER,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS providers (
  id INTEGER PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('generator','internet','school_line','water','gym','school','other')),
  governorate TEXT NOT NULL,
  area TEXT,
  unit_label TEXT NOT NULL DEFAULT 'أمبير',
  unit_price INTEGER NOT NULL DEFAULT 0,
  plan TEXT NOT NULL DEFAULT 'trial',
  plan_until TEXT,
  zaincash_msisdn TEXT,
  fib_enabled INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY,
  provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id),
  name TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  units REAL NOT NULL DEFAULT 1,
  custom_price INTEGER,
  line TEXT DEFAULT 'عادي',
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY,
  provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  subscriber_id INTEGER NOT NULL REFERENCES subscribers(id) ON DELETE CASCADE,
  period TEXT NOT NULL,
  amount INTEGER NOT NULL,
  paid INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid','partial','paid')),
  code TEXT UNIQUE NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(subscriber_id, period)
);
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY,
  invoice_id INTEGER REFERENCES invoices(id) ON DELETE CASCADE,
  provider_id INTEGER,
  clinic_id INTEGER,
  purpose TEXT NOT NULL DEFAULT 'invoice' CHECK (purpose IN ('invoice','plan','clinic_plan','azima')),
  meta TEXT,
  amount INTEGER NOT NULL,
  fee INTEGER NOT NULL DEFAULT 0,
  method TEXT NOT NULL CHECK (method IN ('cash','zaincash','fib','qi','mock')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','success','failed')),
  external_id TEXT,
  collector_id INTEGER,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY,
  provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  amount INTEGER NOT NULL,
  note TEXT,
  date TEXT DEFAULT (date('now'))
);
CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY,
  provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY,
  provider_id INTEGER NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
  subscriber_id INTEGER NOT NULL REFERENCES subscribers(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  note TEXT,
  status TEXT DEFAULT 'open',
  created_at TEXT DEFAULT (datetime('now'))
);
-- ───── دوري: طابور العيادات ─────
CREATE TABLE IF NOT EXISTS clinics (
  id INTEGER PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES users(id),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  doctor_name TEXT NOT NULL,
  specialty TEXT NOT NULL,
  governorate TEXT NOT NULL,
  area TEXT,
  address TEXT,
  phone TEXT,
  hours TEXT,
  fee INTEGER DEFAULT 0,
  avg_minutes REAL NOT NULL DEFAULT 10,
  is_open INTEGER NOT NULL DEFAULT 0,
  online_booking INTEGER NOT NULL DEFAULT 1,
  max_online INTEGER NOT NULL DEFAULT 20,
  plan TEXT NOT NULL DEFAULT 'trial',
  plan_until TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS tickets (
  id INTEGER PRIMARY KEY,
  clinic_id INTEGER NOT NULL REFERENCES clinics(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  number INTEGER NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  source TEXT NOT NULL DEFAULT 'desk' CHECK (source IN ('desk','online')),
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting','called','done','skipped','cancelled')),
  token TEXT UNIQUE NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  called_at TEXT,
  done_at TEXT,
  UNIQUE(clinic_id, day, number)
);
CREATE INDEX IF NOT EXISTS tickets_day ON tickets(clinic_id, day, status);
-- ───── عزيمة: الدعوات الإلكترونية ─────
CREATE TABLE IF NOT EXISTS az_packages (
  id INTEGER PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES users(id),
  type TEXT NOT NULL CHECK (type IN ('single','bundle','business')),
  title TEXT NOT NULL,
  paid INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS az_events (
  id INTEGER PRIMARY KEY,
  package_id INTEGER NOT NULL REFERENCES az_packages(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,
  kind TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'all' CHECK (audience IN ('all','men','women')),
  lang TEXT NOT NULL DEFAULT 'ar' CHECK (lang IN ('ar','en','ku')),
  design TEXT NOT NULL,
  header TEXT,
  text_id TEXT,
  custom_text TEXT,
  fields TEXT NOT NULL DEFAULT '{}',
  photo_url TEXT,
  music TEXT,
  rsvp INTEGER NOT NULL DEFAULT 1,
  views INTEGER NOT NULL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS az_rsvps (
  id INTEGER PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES az_events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  attending INTEGER NOT NULL DEFAULT 1,
  count INTEGER NOT NULL DEFAULT 1,
  message TEXT,
  device TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS az_rsvps_event ON az_rsvps(event_id);
CREATE TABLE IF NOT EXISTS otps (
  phone TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  tries INTEGER DEFAULT 0
);
`);

function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pw, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}
function verifyPassword(pw, stored) {
  if (!stored) return false;
  const [salt, hash] = stored.split(':');
  const test = crypto.scryptSync(pw, salt, 32);
  return crypto.timingSafeEqual(test, Buffer.from(hash, 'hex'));
}
function invoiceCode() {
  // رمز قصير يُطبع على الوصل ويُستخدم للدفع
  return 'W' + crypto.randomBytes(4).toString('hex').toUpperCase();
}
function tx(fn) {
  db.exec('BEGIN');
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
}

module.exports = { db, hashPassword, verifyPassword, invoiceCode, tx };
