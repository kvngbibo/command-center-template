// POST { op: sent | skip | undo, id } marks one lead. POST { op: more } asks the backend to prepare more.
// Nothing here sends a message to anybody.
import { call, fail, isId, out, readJson, signedIn } from '../_lib/http.js';

export const onRequestPost = signedIn(async ({ request, env, data }) => {
  const b = await readJson(request);
  if (!b || !['sent', 'skip', 'undo', 'more'].includes(b.op)) return fail(400, 'bad request');
  if (b.op !== 'more' && !isId(b.id)) return fail(400, 'bad request');
  const body = b.op === 'more' ? { op: 'more', by: data.who } : { op: b.op, id: b.id, by: data.who };
  const r = await call(env, 'LEADS', { body });
  return r.response || out(200, { ok: true });
});
