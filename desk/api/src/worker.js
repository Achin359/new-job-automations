import { identify } from './auth.js';
import { migrate, clean, upsertStmt, writeRows, runBatches, touch, all, COLS } from './db.js';

const HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer'
};
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: HEADERS });
const bad = (msg, status = 400) => json({ error: msg }, status);
const nowIso = () => new Date().toISOString();
const MAX_BODY = 2_000_000;

async function body(request) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_BODY) throw new Error('body too large');
  const t = await request.text();
  if (t.length > MAX_BODY) throw new Error('body too large');
  return t ? JSON.parse(t) : {};
}
const toBool = r => Object.assign({}, r, { done: r.done === 1 });
const keyed = rows => Object.fromEntries(rows.map(r => [r.id, toBool(r)]));

async function snapshot(db) {
  const r = await all(db, "SELECT value FROM meta WHERE key = 'updated_at'");
  return r[0] ? r[0].value : null;
}

// ---- reads ----
async function overview(db) {
  const [people, pending, events, approvals, decisions, snap] = await Promise.all([
    all(db, 'SELECT * FROM people ORDER BY n, id'),
    all(db, "SELECT * FROM pending WHERE closed_at = '' ORDER BY created_at"),
    all(db, 'SELECT id, at, company, person, person_id, action, channel FROM events ORDER BY at'),
    all(db, 'SELECT * FROM approvals'),
    all(db, 'SELECT * FROM decisions'),
    snapshot(db)
  ]);
  return { people, pending, events, approvals: keyed(approvals), decisions: keyed(decisions), snapshot: snap };
}

async function thread(db, url) {
  const pid = url.searchParams.get('person');
  const company = url.searchParams.get('company');
  if (pid) {
    const p = (await all(db, 'SELECT * FROM people WHERE id = ?', pid))[0];
    if (!p) return bad('not found', 404);
    const [events, messages] = await Promise.all([
      all(db, "SELECT * FROM events WHERE company = ? AND (person_id = ? OR person = ? OR (person = '' AND action LIKE 'Appl%')) ORDER BY at", p.company, p.id, p.person),
      all(db, 'SELECT * FROM messages WHERE person_id = ? ORDER BY at, id', p.id)
    ]);
    return json({ person: p, events, messages });
  }
  if (company) {
    const [events, messages, pending] = await Promise.all([
      all(db, 'SELECT * FROM events WHERE company = ? ORDER BY at', company),
      all(db, 'SELECT * FROM messages WHERE company = ? ORDER BY at, id', company),
      all(db, "SELECT * FROM pending WHERE company = ? AND closed_at = ''", company)
    ]);
    return json({ company, events, messages, pending });
  }
  return bad('person or company required');
}

async function eventsPage(db, url) {
  const before = url.searchParams.get('before') || '9999';
  const limit = Math.min(200, Math.max(1, Number(url.searchParams.get('limit') || 40)));
  return json({ events: await all(db, 'SELECT * FROM events WHERE at < ? ORDER BY at DESC LIMIT ?', before, limit) });
}

// Old shape, kept so runs written for the KV version keep working during the switch.
async function legacyData(db) {
  const o = await overview(db);
  const log = await all(db, 'SELECT * FROM events ORDER BY at');
  return { contacts: o.people, log, pending: o.pending, snapshot: o.snapshot };
}

function csvCell(v) { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
async function exportCsv(db) {
  const people = await all(db, 'SELECT * FROM people ORDER BY n, id');
  const msgs = await all(db, "SELECT person_id, kind, status, subject, body FROM messages WHERE direction = 'out'");
  const by = {};
  msgs.forEach(m => { (by[m.person_id] = by[m.person_id] || {})[m.kind] = m; });
  const head = COLS.people.concat(['day0_subject', 'day0_body', 'linkedin_note', 'followup_1', 'followup_2', 'followup_3']);
  const lines = [['id'].concat(head).join(',')];
  people.forEach(p => {
    const m = by[p.id] || {};
    const row = [p.id].concat(COLS.people.map(c => p[c]), [m.day0 && m.day0.subject, m.day0 && m.day0.body, m.linkedin_note && m.linkedin_note.body, m.followup_1 && m.followup_1.body, m.followup_2 && m.followup_2.body, m.followup_3 && m.followup_3.body]);
    lines.push(row.map(csvCell).join(','));
  });
  return new Response(lines.join('\n'), { headers: Object.assign({}, HEADERS, { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="desk-export.csv"' }) });
}

// ---- writes ----
async function upsertMany(db, table, rows, extra) {
  if (!Array.isArray(rows) || !rows.length) throw new Error(table + ' must be a non-empty array');
  if (rows.length > 2000) throw new Error('too many rows');
  const cleaned = rows.map(r => clean(table, r));
  await writeRows(db, table, cleaned, extra);
  await touch(db);
  return cleaned.length;
}

async function insertEvents(db, rows) {
  if (!Array.isArray(rows) || !rows.length) throw new Error('events must be a non-empty array');
  const cleaned = rows.map(r => clean('events', r));
  cleaned.forEach(r => { if (!r.at || !r.action) throw new Error('event needs at and action'); });
  const stmts = cleaned.map(r => {
    const cols = Object.keys(r);
    return db.prepare(`INSERT INTO events (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')}) ON CONFLICT(id) DO NOTHING`).bind(...cols.map(c => r[c]));
  });
  await runBatches(db, stmts);
  await touch(db);
  return cleaned.length;
}

async function saveState(db, b) {
  const type = b && b.type;
  if (type !== 'approvals' && type !== 'decisions') throw new Error('type must be approvals or decisions');
  const row = clean(type, Object.assign({}, b.doc || {}, { id: b.id }));
  await upsertStmt(db, type, row).run();
  const [a, d] = await Promise.all([all(db, 'SELECT * FROM approvals'), all(db, 'SELECT * FROM decisions')]);
  return { approvals: keyed(a), decisions: keyed(d) };
}

async function counts(db) {
  const tables = ['people', 'messages', 'events', 'pending', 'approvals', 'decisions'];
  const r = await Promise.all(tables.map(t => all(db, `SELECT COUNT(*) AS n FROM ${t}`)));
  return Object.fromEntries(tables.map((t, i) => [t, r[i][0].n]));
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const me = await identify(request, env).catch(() => null);
    if (!me) return bad('forbidden', 403);
    const method = request.method;
    if (method !== 'GET') {
      const origin = request.headers.get('origin');
      if (request.headers.get('x-desk') !== '1' || (origin && origin !== url.origin)) return bad('bad request');
    }
    const db = env.DB;
    await migrate(db);
    const path = url.pathname;
    try {
      if (method === 'GET') {
        if (path === '/api/overview') return json(await overview(db));
        if (path === '/api/thread') return await thread(db, url);
        if (path === '/api/events') return await eventsPage(db, url);
        if (path === '/api/state') { const [a, d] = await Promise.all([all(db, 'SELECT * FROM approvals'), all(db, 'SELECT * FROM decisions')]); return json({ approvals: keyed(a), decisions: keyed(d) }); }
        if (path === '/api/data') return json(await legacyData(db));
        if (path === '/api/export.csv') return await exportCsv(db);
        if (path === '/api/health') return json({ ok: true, who: me.who, counts: await counts(db), snapshot: await snapshot(db) });
        return bad('not found', 404);
      }
      if (method === 'POST') {
        const b = await body(request);
        if (path === '/api/state') return json(await saveState(db, b));
        if (path === '/api/people') return json({ ok: true, people: await upsertMany(db, 'people', b.people, () => ({ updated_at: nowIso() })) });
        if (path === '/api/messages') return json({ ok: true, messages: await upsertMany(db, 'messages', b.messages, () => ({ created_at: nowIso() })) });
        if (path === '/api/events') return json({ ok: true, events: await insertEvents(db, b.events) });
        if (path === '/api/pending') return json({ ok: true, pending: await upsertMany(db, 'pending', b.pending, () => ({ created_at: nowIso() })) });
        if (path === '/api/pending/close') {
          const ids = (b.ids || []).filter(i => typeof i === 'string' && i.length <= 120);
          if (!ids.length) return bad('ids required');
          await runBatches(db, ids.map(i => db.prepare('UPDATE pending SET closed_at = ? WHERE id = ?').bind(nowIso(), i)));
          await touch(db);
          return json({ ok: true, closed: ids.length });
        }
        return bad('not found', 404);
      }
      return bad('method not allowed', 405);
    } catch (e) {
      const msg = String(e && e.message || e);
      const client = /^(bad |too |empty|row |type |ids |body |event |missing |[a-z_]+ must)/.test(msg) || e instanceof SyntaxError;
      return client ? bad(msg) : (console.error(msg), bad('server error', 500));
    }
  }
};
