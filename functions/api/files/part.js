// PUT ?id=&part=: one part of a file that was started with POST /api/files.
import { fail, out } from '../../_lib/http.js';
import { isFileId, now, partKey, partSize, withStorage } from '../../_lib/files.js';

// Stops reading as soon as the part is too long, whatever Content-Length says.
async function readExactly(request, want) {
  const claimed = request.headers.get('content-length');
  if ((claimed !== null && Number(claimed) !== want) || !request.body) return null;
  const whole = new Uint8Array(want);
  const reader = request.body.getReader();
  let at = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return at === want ? whole.buffer : null;
    if (at + value.byteLength > want) { await reader.cancel(); return null; }
    whole.set(value, at);
    at += value.byteLength;
  }
}

export const onRequestPut = withStorage(async ({ request, env }) => {
  const q = new URL(request.url).searchParams;
  const id = q.get('id');
  const part = /^\d{1,3}$/.test(q.get('part') || '') ? Number(q.get('part')) : -1;
  if (!isFileId(id) || part < 0) return fail(400, 'bad request');
  const f = await env.DB.prepare("SELECT size, parts, expires_at FROM files WHERE id = ?1 AND state = 'uploading' AND expires_at > ?2").bind(id, now() + 120).first();
  if (!f || part >= f.parts) return fail(404, 'Start the upload again');

  const want = partSize(f.size, f.parts, part);
  const body = await readExactly(request, want);
  if (!body) return fail(400, 'This part has the wrong size');

  await env.FILES.put(partKey(id, part), body, { expiration: f.expires_at });
  const r = await env.DB.prepare(
    `INSERT INTO file_parts (file_id, part) SELECT ?1, ?2
     WHERE EXISTS (SELECT 1 FROM files WHERE id = ?1 AND state = 'uploading')
     ON CONFLICT (file_id, part) DO UPDATE SET part = excluded.part`,
  ).bind(id, part).run();
  if (r.meta.changes === 1) return out(200, { ok: true });
  // The file was finished or deleted while this part was on its way.
  const still = await env.DB.prepare('SELECT state FROM files WHERE id = ?1').bind(id).first();
  if (!still || still.state === 'deleting') await env.FILES.delete(partKey(id, part));
  return fail(409, 'This upload is closed');
});
