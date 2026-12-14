CREATE TABLE IF NOT EXISTS feeds (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL,
  events TEXT NOT NULL DEFAULT '[]',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Wie (gehashte IP) wanneer een agenda-link aanmaakte, voor de rate limit
CREATE TABLE IF NOT EXISTS feed_creations (
  ip_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS feed_creations_created_at ON feed_creations (created_at);

CREATE TABLE IF NOT EXISTS calendar_jobs (
  feed_id TEXT PRIMARY KEY REFERENCES feeds(id) ON DELETE CASCADE,
  host TEXT NOT NULL, secret TEXT, status TEXT NOT NULL,
  next_run INTEGER NOT NULL, last_ok INTEGER,
  last_attempt INTEGER NOT NULL DEFAULT 0, lease TEXT,
  locked_until INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS calendar_jobs_due ON calendar_jobs(next_run) WHERE secret IS NOT NULL;
