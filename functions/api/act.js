// POST { id, action }: hide or bring back one alert card. It never touches the thing the alert is about.
import { call, fail, isId, out, readJson, signedIn } from '../_lib/http.js';

export const onRequestPost = signedIn(async ({ request, env, data }) => {
  const b = await readJson(request);
  if (!b || !['done', 'later', 'undo', 'showall'].includes(b.action)) return fail(400, 'bad request');
  if (b.action !== 'showall' && !isId(b.id)) return fail(400, 'bad request');
  const r = await call(env, 'ACT', { body: { id: b.action === 'showall' ? 'all' : b.id, action: b.action, by: data.who } });
  return r.response || out(200, { ok: true });
});
