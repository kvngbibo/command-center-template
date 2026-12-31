// GET: the goal, what has been received so far, and the daily ticks.
// POST { day, key, done }: save one tick, for today or yesterday only.
import { call, fail, out, readJson, signedIn } from '../_lib/http.js';

export const onRequestGet = signedIn(async ({ env }) => {
  const r = await call(env, 'GOALS_READ');
  return r.response || out(200, { ...r.data, ok: true });
});

export const onRequestPost = signedIn(async ({ request, env, data }) => {
  const b = await readJson(request);
  const day = (back) => new Intl.DateTimeFormat('en-CA', { timeZone: data.settings.tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(Date.now() - back * 86400000);
  if (!b || typeof b.done !== 'boolean' || typeof b.key !== 'string' || !/^[a-z0-9_]{1,24}$/.test(b.key)) return fail(400, 'bad request');
  if (b.day !== day(0) && b.day !== day(1)) return fail(400, 'Only today and yesterday can be changed');
  const r = await call(env, 'GOALS_SAVE', { body: { day: b.day, key: b.key, done: b.done, by: data.who } });
  return r.response || out(200, { ok: true });
});
