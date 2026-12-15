// Database schema, applied by the Worker itself (see migrate in db.js).
// Add new migrations to the end; never edit one that has shipped.
export const MIGRATIONS = [
  {
    id: 1,
    name: 'init',
    sql: [
      `CREATE TABLE IF NOT EXISTS people (
        id TEXT PRIMARY KEY,
        n INTEGER,
        company TEXT NOT NULL,
        role TEXT DEFAULT '',
        location TEXT DEFAULT '',
        region TEXT DEFAULT '',
        applied TEXT DEFAULT '',
        apply_platform TEXT DEFAULT '',
        person TEXT DEFAULT '',
        title TEXT DEFAULT '',
        persona TEXT DEFAULT '',
        linkedin_url TEXT DEFAULT '',
        email TEXT DEFAULT '',
        job_link TEXT DEFAULT '',
        channel TEXT DEFAULT '',
        stage TEXT DEFAULT '',
        emailed TEXT DEFAULT '',
        emails_sent INTEGER DEFAULT 0,
        emails_bounced INTEGER DEFAULT 0,
        email_status TEXT DEFAULT '',
        linkedin TEXT DEFAULT '',
        replied TEXT DEFAULT 'No',
        reply_channel TEXT DEFAULT '',
        reply_date TEXT DEFAULT '',
        call_booked TEXT DEFAULT 'No',
        call_date TEXT DEFAULT '',
        next_followup TEXT DEFAULT '',
        status TEXT DEFAULT '',
        updated_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS people_company ON people(company)`,
      `CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        person_id TEXT,
        company TEXT NOT NULL,
        direction TEXT NOT NULL CHECK (direction IN ('out','in')),
        channel TEXT DEFAULT '',
        kind TEXT DEFAULT '',
        subject TEXT DEFAULT '',
        body TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('draft','sent','failed')),
        at TEXT DEFAULT '',
        created_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS messages_person ON messages(person_id, at)`,
      `CREATE INDEX IF NOT EXISTS messages_company ON messages(company, at)`,
      `CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        at TEXT NOT NULL,
        company TEXT DEFAULT '',
        person TEXT DEFAULT '',
        person_id TEXT DEFAULT '',
        action TEXT NOT NULL,
        channel TEXT DEFAULT '',
        detail TEXT DEFAULT '',
        by TEXT DEFAULT ''
      )`,
      `CREATE INDEX IF NOT EXISTS events_at ON events(at)`,
      `CREATE INDEX IF NOT EXISTS events_company ON events(company, at)`,
      `CREATE TABLE IF NOT EXISTS pending (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL,
        company TEXT DEFAULT '',
        role TEXT DEFAULT '',
        person_id TEXT DEFAULT '',
        action TEXT NOT NULL,
        needs TEXT DEFAULT '',
        created_at TEXT NOT NULL,
        closed_at TEXT DEFAULT ''
      )`,
      `CREATE TABLE IF NOT EXISTS approvals (
        id TEXT PRIMARY KEY,
        item TEXT DEFAULT '',
        kind TEXT DEFAULT '',
        company TEXT DEFAULT '',
        choice TEXT DEFAULT '',
        note TEXT DEFAULT '',
        at TEXT DEFAULT '',
        done INTEGER NOT NULL DEFAULT 0
      )`,
      `CREATE TABLE IF NOT EXISTS decisions (
        id TEXT PRIMARY KEY,
        person TEXT DEFAULT '',
        company TEXT DEFAULT '',
        choice TEXT DEFAULT '',
        note TEXT DEFAULT '',
        at TEXT DEFAULT '',
        done INTEGER NOT NULL DEFAULT 0
      )`,
      `CREATE TABLE IF NOT EXISTS meta (
        key TEXT PRIMARY KEY,
        value TEXT
      )`
    ]
  }
];
