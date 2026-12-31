// GET ?id=: the whole file, streamed part by part. Always a download, never shown inside the app.
import { fail } from '../../_lib/http.js';
import { isFileId, now, partKey, withStorage } from '../../_lib/files.js';

export const onRequestGet = withStorage(async ({ request, env }) => {
  const id = new URL(request.url).searchParams.get('id');
  if (!isFileId(id)) return fail(400, 'bad request');
  const f = await env.DB.prepare("SELECT name, parts FROM files WHERE id = ?1 AND state = 'ready' AND expires_at > ?2").bind(id, now()).first();
  if (!f) return fail(404, 'That file is gone');
  const first = await env.FILES.get(partKey(id, 0), 'arrayBuffer');
  if (!first) return fail(404, 'That file is not readable yet. Try again in a minute.');

  let next = 0;
  const body = new ReadableStream({
    async pull(c) {
      const buf = next === 0 ? first : await env.FILES.get(partKey(id, next), 'arrayBuffer');
      if (!buf) { c.error(new Error('part missing')); return; }
      c.enqueue(new Uint8Array(buf));
      next += 1;
      if (next === f.parts) c.close();
    },
  }, { highWaterMark: 0 });
  const ascii = f.name.replace(/[^A-Za-z0-9 ._()-]/g, '_');
  const utf8 = encodeURIComponent(f.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return new Response(body, {
    headers: { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="${ascii}"; filename*=UTF-8''${utf8}`, 'Cache-Control': 'no-store, private' },
  });
});
