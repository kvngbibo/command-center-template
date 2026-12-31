// GET: files waiting. POST { op: start | finish | delete }.
// The storage limit is one SQL statement, so two uploads starting together cannot both take the last space.
import { fail, out, readJson } from '../../_lib/http.js';
import { BUDGET, KEEP, MAX_FILE, MAX_FILES, PART, cleanName, isFileId, now, partKey, withStorage } from '../../_lib/files.js';

export const onRequestGet = withStorage(async ({ env }) => {
  const { results } = await env.DB.prepare('SELECT id, name, size, state, by_email, created_at, expires_at FROM files WHERE expires_at > ?1 ORDER BY created_at DESC').bind(now()).all();
  return out(200, { ok: true, files: results, used: results.reduce((a, f) => a + f.size, 0), budget: BUDGET, max_file: MAX_FILE });
});

async function start({ env, data }, b) {
  if (typeof b.name !== 'string' || b.name.length > 400 || !Number.isInteger(b.size) || b.size < 1) return fail(400, 'bad request');
  if (b.size > MAX_FILE) return fail(413, `Files can be up to ${MAX_FILE / 1024 / 1024} MB`);
  const t = now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM file_parts WHERE file_id IN (SELECT id FROM files WHERE expires_at <= ?1)').bind(t),
    env.DB.prepare('DELETE FROM files WHERE expires_at <= ?1').bind(t),
  ]);
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, '0')).join('');
  const parts = Math.ceil(b.size / PART);
  const r = await env.DB.prepare(
    `INSERT INTO files (id, name, size, parts, state, by_email, created_at, expires_at)
     SELECT ?1, ?2, ?3, ?4, 'uploading', ?5, ?6, ?7
     WHERE (SELECT COALESCE(SUM(size), 0) FROM files) + ?3 <= ?8 AND (SELECT COUNT(*) FROM files) < ?9`,
  ).bind(id, cleanName(b.name), b.size, parts, data.who, t, t + KEEP, BUDGET, MAX_FILES).run();
  return r.meta.changes === 1 ? out(200, { ok: true, id, parts, part_size: PART }) : fail(507, 'Storage is full. Delete a file or wait for older ones to expire.');
}

async function finish({ env }, b) {
  const r = await env.DB.prepare(
    "UPDATE files SET state = 'ready' WHERE id = ?1 AND state = 'uploading' AND (SELECT COUNT(*) FROM file_parts WHERE file_id = ?1) = parts",
  ).bind(b.id).run();
  return r.meta.changes === 1 ? out(200, { ok: true }) : fail(409, 'The upload is not complete');
}

async function remove({ env }, b) {
  // Marked first, so a part still arriving is refused. The space counts as used until the bytes are gone.
  const f = await env.DB.prepare("UPDATE files SET state = 'deleting' WHERE id = ?1 RETURNING parts").bind(b.id).first();
  if (!f) return out(200, { ok: true });
  for (let i = 0; i < f.parts; i++) await env.FILES.delete(partKey(b.id, i));
  await env.DB.batch([
    env.DB.prepare('DELETE FROM file_parts WHERE file_id = ?1').bind(b.id),
    env.DB.prepare('DELETE FROM files WHERE id = ?1').bind(b.id),
  ]);
  return out(200, { ok: true });
}

export const onRequestPost = withStorage(async (ctx) => {
  const b = await readJson(ctx.request);
  if (b && b.op === 'start') return start(ctx, b);
  if (b && isFileId(b.id)) {
    if (b.op === 'finish') return finish(ctx, b);
    if (b.op === 'delete') return remove(ctx, b);
  }
  return fail(400, 'bad request');
});
