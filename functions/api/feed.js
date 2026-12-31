// GET: everything the dashboard shows, in one read-only answer.
import { call, fail, out, signedIn } from '../_lib/http.js';

export const onRequestGet = signedIn(async ({ env, data }) => {
  const r = await call(env, 'FEED');
  if (r.response) return r.response;
  if (!r.data.generated_at) return fail(502, 'The feed has no generated_at');
  const { name, tz, currency } = data.settings;
  return out(200, { ...r.data, ok: true, settings: { name, tz, currency } });
});
