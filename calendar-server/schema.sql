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
