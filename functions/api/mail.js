// GET: recent emails. GET ?id=: one email as plain text.
// POST { op: 'draft', id, note }: a draft only, never sends.
// POST { op: 'send', id, body, send_id }: sends one reply. The backend takes the recipient from the original
// email, not from here, and must send only once per send_id.
import { call, fail, isId, out, readJson, signedIn } from '../_lib/http.js';

export const onRequestGet = signedIn(async ({ request, env }) => {
  const id = new URL(request.url).searchParams.get('id');
  if (id !== null && !isId(id)) return fail(400, 'bad request');
  const r = await call(env, 'MAIL_READ', id === null ? {} : { query: { id } });
  if (r.response) return r.response;
  if (id === null) return out(200, { ok: true, list: Array.isArray(r.data.list) ? r.data.list : [] });
  return r.data.mail && r.data.mail.id === id ? out(200, { ok: true, mail: r.data.mail }) : fail(404, 'That email was not found');
});

export const onRequestPost = signedIn(async ({ request, env, data }) => {
  const b = await readJson(request);
  if (!b || !isId(b.id)) return fail(400, 'bad request');
  if (b.op === 'draft') {
    if (typeof b.note !== 'string' || b.note.length > 300) return fail(400, 'The note is too long');
    const r = await call(env, 'MAIL_DRAFT', { body: { id: b.id, note: b.note } });
    if (r.response) return r.response;
    return typeof r.data.text === 'string' ? out(200, { ok: true, text: r.data.text.slice(0, 6000), warning: String(r.data.warning || '').slice(0, 300) }) : fail(502, 'No draft came back');
  }
  if (b.op === 'send') {
    const text = typeof b.body === 'string' ? b.body.trim() : '';
    if (text.length < 2 || text.length > 6000 || !isId(b.send_id) || b.send_id.length < 16) return fail(400, 'Nothing to send');
    const r = await call(env, 'MAIL_SEND', { body: { id: b.id, body: text, send_id: b.send_id, by: data.who }, uncertain: true });
    if (r.response) return r.response;
    return r.data.sent === true ? out(200, { ok: true, sent: true }) : fail(502, 'Your backend did not confirm the send', { pending: true });
  }
  return fail(400, 'bad request');
});
