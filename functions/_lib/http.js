import { backend } from './config.js';

const MAX_REPLY = 2 * 1024 * 1024;
const MAX_BODY = 20 * 1024;

export const out = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store, private' },
});
export const fail = (status, error, extra) => out(status, { ok: false, error, ...extra });

const HEADERS = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Robots-Tag': 'noindex, nofollow',
};

export function secure(res) {
  const r = new Response(res.body, res);
  for (const [k, v] of Object.entries(HEADERS)) r.headers.set(k, v);
  return r;
}

// Every API handler goes through this. The middleware sets data.who after the sign-in check;
// if a handler is ever reached without it, the answer is still 403.
export const signedIn = (handler) => async (ctx) => {
  if (!ctx.data || !ctx.data.who) return fail(403, 'locked');
  try { return await handler(ctx); } catch { return fail(500, 'Something went wrong. Try again.'); }
};

// Reads at most `max` bytes, whatever Content-Length claims.
async function readCapped(message, max) {
  if (Number(message.headers.get('content-length') || 0) > max || !message.body) return null;
  const reader = message.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > max) { await reader.cancel(); return null; }
    text += decoder.decode(value, { stream: true });
  }
}
const plainObject = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

export async function readJson(request) {
  if (!/^application\/json\b/i.test(request.headers.get('content-type') || '')) return null;
  try { return plainObject(JSON.parse(await readCapped(request, MAX_BODY))); } catch { return null; }
}

// Calls one webhook. Returns { data } or { response } (an error answer ready to send).
// Redirects are refused, so the key is never forwarded to another address.
export async function call(env, name, { query, body, uncertain } = {}) {
  const b = backend(env, name);
  if (b.error) return { response: fail(503, b.error) };
  for (const [k, v] of Object.entries(query || {})) b.url.searchParams.set(k, v);
  const headers = { 'X-Command-Key': b.key, Accept: 'application/json' };
  if (body) headers['Content-Type'] = 'application/json';
  const extra = uncertain ? { pending: true } : undefined;
  try {
    const r = await fetch(b.url.toString(), {
      method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined,
      redirect: 'manual', signal: AbortSignal.timeout(25000),
    });
    if (!r.ok) return { response: fail(502, `Your backend answered ${r.status}`, extra) };
    const data = plainObject(JSON.parse(await readCapped(r, MAX_REPLY)));
    if (!data) return { response: fail(502, 'Your backend sent an answer this app does not understand', extra) };
    if (data.ok === false) return { response: fail(502, typeof data.error === 'string' ? data.error.slice(0, 200) : 'Your backend said no') };
    return { data };
  } catch {
    return { response: fail(502, 'Your backend did not answer', extra) };
  }
}

export const isId = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v);
