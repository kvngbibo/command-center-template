// Small stand-ins for the two Cloudflare storage bindings, for local use only.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

export function localD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  const prepare = (sql) => {
    const stmt = db.prepare(sql);
    let args = [];
    return {
      bind(...v) { args = v; return this; },
      async run() { const r = stmt.run(...args); return { meta: { changes: Number(r.changes) } }; },
      async first() { const r = stmt.get(...args); return r ? { ...r } : null; },
      async all() { return { results: stmt.all(...args).map((r) => ({ ...r })) }; },
    };
  };
  return { prepare, async batch(list) { const done = []; for (const s of list) done.push(await s.run()); return done; } };
}

export function localKV() {
  const m = new Map();
  return {
    async put(k, v, { expiration } = {}) { m.set(k, { v, until: expiration || Infinity }); },
    async get(k) { const x = m.get(k); return x && x.until > Date.now() / 1000 ? x.v : null; },
    async delete(k) { m.delete(k); },
    size: () => m.size,
  };
}
