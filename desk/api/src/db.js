import { MIGRATIONS } from './schema.js';

let migrated = false;

export async function migrate(db) {
  if (migrated) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS _migrations (id INTEGER PRIMARY KEY, name TEXT, at TEXT)').run();
  const done = new Set(((await db.prepare('SELECT id FROM _migrations').all()).results || []).map(r => r.id));
  for (const m of MIGRATIONS) {
    if (done.has(m.id)) continue;
    const stmts = m.sql.map(s => db.prepare(s));
    stmts.push(db.prepare('INSERT INTO _migrations (id, name, at) VALUES (?, ?, ?)').bind(m.id, m.name, new Date().toISOString()));
    await db.batch(stmts);
  }
  migrated = true;
}

// Column whitelists. Only these names are ever placed in SQL text.
export const COLS = {
  people: ['n', 'company', 'role', 'location', 'region', 'applied', 'apply_platform', 'person', 'title', 'persona', 'linkedin_url', 'email', 'job_link', 'channel', 'stage', 'emailed', 'emails_sent', 'emails_bounced', 'email_status', 'linkedin', 'replied', 'reply_channel', 'reply_date', 'call_booked', 'call_date', 'next_followup', 'status'],
  messages: ['person_id', 'company', 'direction', 'channel', 'kind', 'subject', 'body', 'status', 'at'],
  events: ['at', 'company', 'person', 'person_id', 'action', 'channel', 'detail', 'by'],
  pending: ['kind', 'company', 'role', 'person_id', 'action', 'needs', 'closed_at'],
  approvals: ['item', 'kind', 'company', 'choice', 'note', 'at', 'done'],
  decisions: ['person', 'company', 'choice', 'note', 'at', 'done']
};
const INTS = new Set(['n', 'emails_sent', 'emails_bounced', 'done']);
const LONG = new Set(['body', 'detail', 'status', 'note', 'action']);
const ID_RE = /^[A-Za-z0-9_.:@-]{1,120}$/;

export function clean(table, row, { partial = true } = {}) {
  if (!row || typeof row !== 'object') throw new Error('row must be an object');
  const id = String(row.id || '');
  if (!ID_RE.test(id)) throw new Error('bad id');
  const out = { id };
  for (const c of COLS[table]) {
    if (!(c in row)) continue;
    let v = row[c];
    if (INTS.has(c)) {
      if (c === 'done') v = v === true || v === 1 || v === '1' ? 1 : 0;
      else { v = Number(v || 0); if (!Number.isFinite(v)) throw new Error('bad number: ' + c); v = Math.trunc(v); }
    } else {
      v = v == null ? '' : String(v);
      if (v.length > (LONG.has(c) ? 20000 : 2000)) throw new Error('too long: ' + c);
    }
    out[c] = v;
  }
  if (!partial && Object.keys(out).length === 1) throw new Error('empty row');
  const en = ENUMS[table] || {};
  for (const c in en) if (c in out && !en[c].includes(out[c])) throw new Error('bad value: ' + c);
  return out;
}

const ENUMS = { messages: { direction: ['out', 'in'], status: ['draft', 'sent', 'failed'] } };
export const REQUIRED = { people: ['company'], messages: ['company', 'direction'], pending: ['kind', 'action'] };

// Insert new rows (all required fields present) or update only the given fields of existing rows.
export async function writeRows(db, table, rows, extra) {
  rows = Object.values(Object.fromEntries(rows.map(r => [r.id, r]))); // one write per id, last wins
  const ids = rows.map(r => r.id);
  const have = new Set();
  for (let i = 0; i < ids.length; i += 90) {
    const chunk = ids.slice(i, i + 90);
    (await db.prepare(`SELECT id FROM ${table} WHERE id IN (${chunk.map(() => '?').join(',')})`).bind(...chunk).all()).results.forEach(r => have.add(r.id));
  }
  const stmts = rows.map(r0 => {
    const r = Object.assign({}, r0, extra ? extra(r0) : {});
    if (have.has(r.id)) {
      const cols = Object.keys(r).filter(c => c !== 'id' && c !== 'created_at');
      if (!cols.length) return null;
      return db.prepare(`UPDATE ${table} SET ${cols.map(c => c + ' = ?').join(', ')} WHERE id = ?`).bind(...cols.map(c => r[c]), r.id);
    }
    (REQUIRED[table] || []).forEach(c => { if (!r[c]) throw new Error('missing field for new row: ' + c); });
    const cols = Object.keys(r);
    return db.prepare(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`).bind(...cols.map(c => r[c]));
  }).filter(Boolean);
  await runBatches(db, stmts);
  return stmts.length;
}

export function upsertStmt(db, table, row, extra = {}) {
  const r = Object.assign({}, row, extra);
  const cols = Object.keys(r);
  const ph = cols.map(() => '?').join(', ');
  const upd = cols.filter(c => c !== 'id').map(c => `${c} = excluded.${c}`).join(', ');
  const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${ph}) ON CONFLICT(id) DO ${upd ? 'UPDATE SET ' + upd : 'NOTHING'}`;
  return db.prepare(sql).bind(...cols.map(c => r[c]));
}

export async function runBatches(db, stmts) {
  for (let i = 0; i < stmts.length; i += 50) await db.batch(stmts.slice(i, i + 50));
}

export async function touch(db) {
  await db.prepare("INSERT INTO meta (key, value) VALUES ('updated_at', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(new Date().toISOString()).run();
}

export async function all(db, sql, ...args) {
  return (await db.prepare(sql).bind(...args).all()).results || [];
}
