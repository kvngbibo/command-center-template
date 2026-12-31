// Runs the real functions against the local stand-ins. No network, no accounts: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createSample } from '../local/server.mjs';
import { BACKENDS } from '../functions/_lib/config.js';
import { BUDGET, MAX_FILE, PART, cleanName } from '../functions/_lib/files.js';

const app = await createSample({ tz: 'UTC' });
globalThis.fetch = app.outside;
const ORIGIN = `https://${app.env.APP_HOST}`;

async function hit(path, { method = 'GET', body, headers = {}, token, host = ORIGIN, env, raw } = {}) {
  const h = new Headers({ ...(method === 'GET' ? {} : { origin: ORIGIN }), ...(body ? { 'content-type': 'application/json' } : {}), ...headers });
  const t = token === undefined ? await app.token() : token;
  if (t) h.set('cf-access-jwt-assertion', t);
  const r = await app.handle(new Request(host + path, { method, headers: h, body: raw || (body && JSON.stringify(body)) }), env);
  return { status: r.status, headers: r.headers, text: await r.clone().text(), json: await r.clone().json().catch(() => null), res: r };
}
const without = (...names) => { const e = { ...app.env }; names.forEach((n) => delete e[n]); return e; };
const ROUTES = [['/api/feed'], ['/api/deals'], ['/api/mail'], ['/api/goals'], ['/api/files'], ['/api/files/down?id=x'], ['/'], ['/app.js'], ['/api/act', 'POST'], ['/api/leads', 'POST'], ['/api/deals', 'POST'], ['/api/mail', 'POST'], ['/api/goals', 'POST'], ['/api/files', 'POST'], ['/api/files/part', 'PUT']];

test('every route refuses a request without a sign-in', async () => {
  for (const [path, method] of ROUTES) assert.equal((await hit(path, { method, token: '' })).status, 403, path);
});

test('forged, expired and foreign sign-in tokens are refused', async () => {
  const other = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['sign', 'verify']);
  const good = await app.token();
  const [h, , s] = good.split('.');
  const past = Math.floor(Date.now() / 1000) - 10;
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const bad = {
    'wrong key': await app.token({}, {}, other.privateKey),
    'changed claims': `${h}.${part({ iss: `https://${app.env.ACCESS_TEAM}.cloudflareaccess.com`, aud: [app.env.ACCESS_AUD], email: 'sam@sample.example', exp: past + 999 })}.${s}`,
    'alg none': `${part({ alg: 'none' })}.${good.split('.')[1]}.`,
    'alg HS256': await app.token({}, { alg: 'HS256' }),
    'unknown key id': await app.token({}, { kid: 'nope' }),
    expired: await app.token({ exp: past }),
    'no expiry': await app.token({ exp: undefined }),
    'not valid yet': await app.token({ nbf: past + 9999 }),
    'other app': await app.token({ aud: ['f'.repeat(64)] }),
    'other team': await app.token({ iss: 'https://someone-else.cloudflareaccess.com' }),
    'other person': await app.token({ email: 'stranger@sample.example' }),
    'no email (service token)': await app.token({ email: undefined }),
    garbage: 'a.b.c',
  };
  for (const [name, token] of Object.entries(bad)) assert.equal((await hit('/api/feed', { token })).status, 403, name);
  assert.equal((await hit('/api/feed')).status, 200);
});

test('preview and other addresses answer 404, even when signed in', async () => {
  for (const host of ['https://abc123.command-center.pages.dev', 'https://command-center.pages.dev', `https://${app.env.APP_HOST}.evil.example`, `http://${app.env.APP_HOST}`, `${ORIGIN}:8443`]) {
    assert.equal((await hit('/api/feed', { host })).status, 404, host);
  }
});

test('missing or malformed settings switch the app off', async () => {
  for (const name of ['APP_HOST', 'ACCESS_TEAM', 'ACCESS_AUD', 'ALLOWED_EMAILS', 'BUSINESS_NAME', 'TIME_ZONE', 'CURRENCY']) {
    assert.equal((await hit('/api/feed', { env: without(name) })).status, 503, name);
    assert.equal((await hit('/', { env: without(name) })).status, 503, name);
  }
  assert.equal((await hit('/api/feed', { env: {} })).status, 503);
  for (const v of ['*', '*@sample.example', 'sam']) assert.equal((await hit('/api/feed', { env: { ...app.env, ALLOWED_EMAILS: v } })).status, 503, v);
});

test('each route needs its own address and its own key', async () => {
  const calls = { FEED: ['/api/feed'], DEALS: ['/api/deals'], MAIL_READ: ['/api/mail'], GOALS_READ: ['/api/goals'],
    ACT: ['/api/act', { id: 'a', action: 'done' }], LEADS: ['/api/leads', { op: 'more' }], PAYLINK: ['/api/deals', { op: 'paylink', id: 'deal-31' }],
    MAIL_DRAFT: ['/api/mail', { op: 'draft', id: 'mail-9', note: '' }], MAIL_SEND: ['/api/mail', { op: 'send', id: 'mail-9', body: 'Hello', send_id: 'x'.repeat(32) }],
    GOALS_SAVE: ['/api/goals', { day: new Date().toISOString().slice(0, 10), key: 'learn', done: true }] };
  assert.deepEqual(Object.keys(calls).sort(), [...BACKENDS].sort());
  for (const [name, [path, body]] of Object.entries(calls)) {
    const go = (env) => hit(path, { method: body ? 'POST' : 'GET', body, env });
    const other = BACKENDS.find((b) => b !== name && b !== 'DEALS');
    assert.equal((await go(without(`${name}_URL`))).status, 503, name);
    assert.equal((await go(without(`${name}_KEY`))).status, 503, name);
    assert.equal((await go({ ...app.env, [`${name}_URL`]: `http://backend.sample.example/${name}` })).status, 503, 'http');
    assert.equal((await go({ ...app.env, [`${name}_KEY`]: 'short' })).status, 503, 'short key');
    assert.equal((await go({ ...app.env, [`${name}_KEY`]: app.env[`${other}_KEY`] })).status, 503, 'shared key');
  }
  assert.equal((await hit('/api/deals', { method: 'POST', body: { op: 'paylink', id: 'deal-31' }, env: without('PAY_LINK_HOST') })).status, 503);
  assert.equal((await hit('/api/files', { env: without('DB') })).status, 503);
  assert.equal((await hit('/api/files', { env: without('FILES') })).status, 503);
});

test('changes need the same origin and a JSON body', async () => {
  const body = { id: 'invoice-late', action: 'done' };
  for (const origin of ['https://evil.example', 'null', '']) assert.equal((await hit('/api/act', { method: 'POST', body, headers: { origin } })).status, 403);
  assert.equal((await hit('/api/act', { method: 'POST', body, headers: { 'content-type': 'text/plain' } })).status, 400);
  assert.equal((await hit('/api/act', { method: 'POST', raw: `{"id":"a","action":"done","x":"${'y'.repeat(30000)}"}`, headers: { 'content-type': 'application/json' } })).status, 400);
});

test('bad inputs are refused before the backend is called', async () => {
  const before = app.calls.length;
  const bad = [
    ['/api/act', [{}, { action: 'delete', id: 'a' }, { action: 'done', id: '../x' }, { action: 'done', id: 7 }, { action: 'done', id: 'a'.repeat(65) }]],
    ['/api/leads', [{}, { op: 'sent' }, { op: 'sent', id: ['lead-101'] }, { op: 'wipe', id: 'lead-101' }]],
    ['/api/deals', [{}, { op: 'paylink' }, { op: 'paylink', id: 'a b' }, { op: 'refund', id: 'deal-31' }]],
    ['/api/mail', [{}, { op: 'draft', id: 'mail-9' }, { op: 'draft', id: 'mail-9', note: 'n'.repeat(301) }, { op: 'send', id: 'mail-9', body: 'Hello' }, { op: 'send', id: 'mail-9', body: 'Hello', send_id: 'short' }, { op: 'send', id: 'mail-9', body: 'x'.repeat(6001), send_id: 'x'.repeat(32) }, { op: 'forward', id: 'mail-9' }]],
    ['/api/goals', [{}, { day: '2020-01-01', key: 'learn', done: true }, { day: new Date().toISOString().slice(0, 10), key: '__proto__!', done: true }, { day: new Date().toISOString().slice(0, 10), key: 'learn', done: 'yes' }]],
  ];
  for (const [path, bodies] of bad) for (const body of bodies) assert.equal((await hit(path, { method: 'POST', body })).status, 400, `${path} ${JSON.stringify(body).slice(0, 60)}`);
  assert.equal((await hit('/api/mail?id=a%2Fb')).status, 400);
  assert.equal(app.calls.length, before);
});

test('the payment amount comes from the approved quote, never from the browser', async () => {
  const r = await hit('/api/deals', { method: 'POST', body: { op: 'paylink', id: 'deal-31', amount: 1, deposit: 1, currency: 'JPY' } });
  assert.equal(r.status, 200);
  const call = app.calls.findLast((c) => c.name === 'PAYLINK');
  assert.equal(call.args.amount, 1200);
  assert.equal(call.args.currency, 'USD');
  const made = app.calls.filter((c) => c.name === 'PAYLINK').length;
  assert.equal((await hit('/api/deals', { method: 'POST', body: { op: 'paylink', id: 'deal-31' } })).json.url, r.json.url);
  assert.equal(app.calls.filter((c) => c.name === 'PAYLINK').length, made, 'an existing link is reused');
  assert.equal((await hit('/api/deals', { method: 'POST', body: { op: 'paylink', id: 'deal-28' } })).status, 409, 'paid deal');
  assert.equal((await hit('/api/deals', { method: 'POST', body: { op: 'paylink', id: 'deal-0' } })).status, 404);
});

test('a payment link from an unexpected address is not shown', async () => {
  const { DEALS, PAYLINK } = app.backend;
  app.backend.DEALS = () => ({ ok: true, deals: [{ id: 'd1', status: 'ready', deposit: 50, currency: 'USD' }, { id: 'd2', status: 'ready', deposit: '50', currency: 'USD' }, { id: 'd3', status: 'ready', deposit: -5, currency: 'USD' }] });
  for (const url of ['https://evil.example/l/1', 'javascript:alert(1)', 'http://pay.example.com/l', 'https://pay.example.com@evil.example/', undefined]) {
    app.backend.PAYLINK = () => ({ ok: true, url });
    assert.equal((await hit('/api/deals', { method: 'POST', body: { op: 'paylink', id: 'd1' } })).status, 502, String(url));
  }
  for (const id of ['d2', 'd3']) assert.equal((await hit('/api/deals', { method: 'POST', body: { op: 'paylink', id } })).status, 422, id);
  Object.assign(app.backend, { DEALS, PAYLINK });
});

test('a broken backend gives a clear error and never a redirect', async () => {
  const { FEED, MAIL_SEND } = app.backend;
  for (const reply of [() => new Response(null, { status: 302, headers: { location: 'https://evil.example' } }), () => new Response('<html>'), () => [1], () => ({}), () => new Response('x'.repeat(3e6)), () => { throw new Error('down'); }]) {
    app.backend.FEED = reply;
    assert.equal((await hit('/api/feed')).status, 502);
  }
  app.backend.MAIL_SEND = () => { throw new Error('timeout'); };
  const r = await hit('/api/mail', { method: 'POST', body: { op: 'send', id: 'mail-9', body: 'Hello', send_id: 'x'.repeat(32) } });
  assert.equal(r.json.pending, true, 'the app must say it is not sure');
  Object.assign(app.backend, { FEED, MAIL_SEND });
});

test('keys and backend addresses never reach the browser', async () => {
  for (const [path, method] of ROUTES) {
    const { text } = await hit(path, { method, body: method ? { op: 'x' } : undefined });
    for (const b of BACKENDS) { assert.ok(!text.includes(app.env[`${b}_KEY`])); assert.ok(!text.includes('backend.sample.example')); }
  }
});

test('security headers are on every answer', async () => {
  for (const o of [{}, { token: '' }, { env: {} }]) for (const path of ['/', '/api/feed', '/nothing-here']) {
    const { headers } = await hit(path, o);
    assert.match(headers.get('content-security-policy'), /default-src 'none'; script-src 'self'/);
    assert.equal(headers.get('x-content-type-options'), 'nosniff');
    assert.equal(headers.get('x-frame-options'), 'DENY');
  }
});

const start = (size, name = 'a.bin') => hit('/api/files', { method: 'POST', body: { op: 'start', name, size } });
const fileOp = (op, id) => hit('/api/files', { method: 'POST', body: { op, id } });
const put = (id, i, bytes, length = bytes.length) => hit(`/api/files/part?id=${id}&part=${i}`, { method: 'PUT', raw: bytes, headers: { 'content-length': String(length) } });

test('files: a two-part file comes back byte for byte, then can be deleted', async () => {
  const bytes = new Uint8Array(PART + 1234); for (let i = 0; i < bytes.length; i += 997) bytes[i] = i % 251;
  const { json } = await start(bytes.length, '../r\u00e9sum\u00e9 "x"\r\n.pdf');
  assert.equal(json.parts, 2);
  assert.equal((await fileOp('finish', json.id)).status, 409, 'not complete yet');
  assert.equal((await put(json.id, 0, bytes.subarray(0, PART))).status, 200);
  assert.equal((await put(json.id, 0, bytes.subarray(0, PART))).status, 200, 'a retry is fine');
  assert.equal((await fileOp('finish', json.id)).status, 409, 'one part twice is not two parts');
  assert.equal((await put(json.id, 1, bytes.subarray(0, 10))).status, 400, 'wrong size');
  assert.equal((await put(json.id, 1, new Uint8Array(2000), 1234)).status, 400, 'lying about the size');
  assert.equal((await put(json.id, 2, bytes.subarray(PART))).status, 404);
  assert.equal((await hit(`/api/files/down?id=${json.id}`)).status, 404, 'not downloadable before it is finished');
  assert.equal((await put(json.id, 1, bytes.subarray(PART))).status, 200);
  assert.equal((await fileOp('finish', json.id)).status, 200);
  assert.equal((await put(json.id, 1, bytes.subarray(PART))).status, 404, 'closed');
  const { res } = await hit(`/api/files/down?id=${json.id}`);
  assert.deepEqual(new Uint8Array(await res.arrayBuffer()), bytes);
  assert.equal(res.headers.get('content-type'), 'application/octet-stream');
  assert.match(res.headers.get('content-disposition'), /^attachment; filename="[A-Za-z0-9 ._()-]+"; filename\*=UTF-8''[A-Za-z0-9%._-]+$/);
  assert.equal((await fileOp('delete', json.id)).status, 200);
  assert.equal(app.env.FILES.size(), 0);
});

test('files: simultaneous uploads cannot go over the storage limit', async () => {
  const results = await Promise.all(Array.from({ length: 12 }, () => start(MAX_FILE)));
  const ok = results.filter((r) => r.status === 200);
  assert.equal(ok.length, Math.floor(BUDGET / MAX_FILE));
  assert.ok(results.filter((r) => r.status !== 200).every((r) => r.status === 507));
  await Promise.all(ok.map((r) => fileOp('delete', r.json.id)));
  assert.equal((await start(MAX_FILE + 1)).status, 413);
  for (const size of [0, -1, 1.5, '5', null]) assert.equal((await start(size)).status, 400);
});

test('files: a part that arrives after a delete leaves nothing behind', async () => {
  const { json } = await start(10);
  const real = app.env.FILES.put;
  app.env.FILES.put = async (...a) => { await fileOp('delete', json.id); return real(...a); };
  assert.equal((await put(json.id, 0, new Uint8Array(10))).status, 409);
  app.env.FILES.put = real;
  assert.equal(app.env.FILES.size(), 0);
});

test('file names are made safe', () => {
  assert.equal(cleanName('../../etc/passwd'), '_.._etc_passwd');
  assert.equal(cleanName('a\u202egnp.exe'), 'a_gnp.exe');
  assert.equal(cleanName('...'), 'file');
});

test('the deployed code has no local mode', async () => {
  for (const dir of ['functions', 'public']) for (const f of await readdir(new URL(`../${dir}`, import.meta.url), { recursive: true, withFileTypes: true })) {
    if (!f.isFile() || !/\.(js|html|webmanifest)$/.test(f.name)) continue;
    const text = await readFile(`${f.parentPath}/${f.name}`, 'utf8');
    assert.doesNotMatch(text, /sample|localhost|127\.0\.0\.1|\/local\//i, f.name);
  }
});
