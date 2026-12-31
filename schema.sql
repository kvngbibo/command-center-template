-- File sharing. Run once: npx wrangler d1 execute command-center --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS files (
  id         TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  size       INTEGER NOT NULL,
  parts      INTEGER NOT NULL,
  state      TEXT NOT NULL CHECK (state IN ('uploading', 'ready', 'deleting')),
  by_email   TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS file_parts (
  file_id TEXT NOT NULL,
  part    INTEGER NOT NULL,
  PRIMARY KEY (file_id, part)
);
