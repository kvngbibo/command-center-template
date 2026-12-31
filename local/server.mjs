// Runs the real code in functions/ on your own computer, with a made-up business behind it.
//
// Nothing in functions/ knows this file exists. There is no "sample" switch in the deployed app:
// Cloudflare Pages publishes public/ and functions/ only, and this folder is neither.
// Here the outside world is replaced instead: a sign-in service with a key made at start-up,
// a backend that answers from memory, and in-memory storage. Real requests never leave the machine.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { localD1, localKV } from './platform.mjs';
import { sampleBackend } from './backend.mjs';
import { onRequest as middleware } from '../functions/_middleware.js';
import { BACKENDS } from '../functions/_lib/config.js';
import * as feed from '../functions/api/feed.js';
import * as act from '../functions/api/act.js';
import * as leads from '../functions/api/leads.js';
import * as deals from '../functions/api/deals.js';
import * as mail from '../functions/api/mail.js';
import * as goals from '../functions/api/goals.js';
import * as files from '../functions/api/files/index.js';
import * as part from '../functions/api/files/part.js';
import * as down from '../functions/api/files/down.js';

const ROUTES = { '/api/feed': feed, '/api/act': act, '/api/leads': leads, '/api/deals': deals, '/api/mail': mail, '/api/goals': goals, '/api/files': files, '/api/files/part': part, '/api/files/down': down };
const PUBLIC = fileURLToPath(new URL('../public', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
const EMAIL = 'sam@sample.example';

const b64 = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');

export async function createSample({ tz = Intl.DateTimeFormat().resolvedOptions().timeZone } = {}) {
  const algo = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
  const keys = await crypto.subtle.generateKey({ ...algo, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['sign', 'verify']);
  const jwk = { ...(await crypto.subtle.exportKey('jwk', keys.publicKey)), kid: randomBytes(8).toString('hex') };
  const env = {
    APP_HOST: 'command.sample.example', ACCESS_TEAM: `sample-${randomBytes(4).toString('hex')}`, ACCESS_AUD: randomBytes(32).toString('hex'), ALLOWED_EMAILS: EMAIL,
    BUSINESS_NAME: 'Sample Studio', TIME_ZONE: tz, CURRENCY: 'USD', PAY_LINK_HOST: 'pay.example.com',
    DB: localD1(), FILES: localKV(),
  };
  for (const name of BACKENDS) { env[`${name}_URL`] = `https://backend.sample.example/${name}`; env[`${name}_KEY`] = randomBytes(24).toString('hex'); }

  async function token(claims = {}, head = {}, signer = keys.privateKey) {
    const now = Math.floor(Date.now() / 1000);
    const text = `${b64({ alg: 'RS256', kid: jwk.kid, ...head })}.${b64({ iss: `https://${env.ACCESS_TEAM}.cloudflareaccess.com`, aud: [env.ACCESS_AUD], email: EMAIL, iat: now, nbf: now, exp: now + 300, ...claims })}`;
    return `${text}.${Buffer.from(await crypto.subtle.sign(algo.name, signer, Buffer.from(text))).toString('base64url')}`;
  }

  const backend = sampleBackend({ tz });
  const calls = [];
  // The only two addresses the functions may reach here. Everything else fails.
  async function outside(input, options = {}) {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (url.host === `${env.ACCESS_TEAM}.cloudflareaccess.com`) return Response.json({ keys: [jwk] });
    const name = url.pathname.slice(1);
    if (url.host !== 'backend.sample.example' || !Object.hasOwn(backend, name)) throw new Error('blocked');
    if (new Headers(options.headers).get('X-Command-Key') !== env[`${name}_KEY`]) return new Response('no', { status: 401 });
    const args = options.body ? JSON.parse(options.body) : Object.fromEntries(url.searchParams);
    calls.push({ name, args });
    const reply = await backend[name](args);
    return reply instanceof Response ? reply : Response.json(reply);
  }

  async function asset(pathname) {
    const file = normalize(join(PUBLIC, pathname === '/' ? 'index.html' : pathname));
    try {
      if (!file.startsWith(PUBLIC + sep) || file.endsWith('_headers')) throw new Error('outside');
      return new Response(await readFile(file), { headers: { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' } });
    } catch { return new Response(await readFile(join(PUBLIC, '404.html')), { status: 404, headers: { 'Content-Type': TYPES['.html'] } }); }
  }

  // The same order as on Cloudflare: middleware first, then the function, then the static file.
  async function handle(request, useEnv = env) {
    const data = {};
    const { pathname } = new URL(request.url);
    const next = async () => {
      const m = request.method;
      const route = Object.hasOwn(ROUTES, pathname) ? ROUTES[pathname] : null;
      const fn = route && route[`onRequest${m[0]}${m.slice(1).toLowerCase()}`];
      return fn ? fn({ request, env: useEnv, data }) : asset(route ? '/404' : pathname);
    };
    return middleware({ request, env: useEnv, data, next });
  }
  return { env, token, handle, outside, backend, calls };
}

export async function listen({ port = 8788, sample } = {}) {
  const app = sample || await createSample();
  globalThis.fetch = app.outside;
  const server = createServer(async (req, res) => {
    try {
      const here = `localhost:${server.address().port}`;
      // Only this computer, by name. Stops other websites from reaching the page through your browser.
      if (![here, here.replace('localhost', '127.0.0.1')].includes(req.headers.host)) { res.writeHead(421).end('Open http://localhost'); return; }
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (!['host', 'connection', 'transfer-encoding', 'cf-access-jwt-assertion'].includes(k)) headers.set(k, String(v));
      if (req.headers.origin === `http://${req.headers.host}`) headers.set('origin', `https://${app.env.APP_HOST}`);
      headers.set('cf-access-jwt-assertion', await app.token());
      const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Readable.toWeb(req);
      const r = await app.handle(new Request(`https://${app.env.APP_HOST}${req.url.startsWith('/') ? req.url : '/'}`, { method: req.method, headers, body, duplex: 'half' }));
      res.writeHead(r.status, Object.fromEntries(r.headers));
      if (r.body) for await (const chunk of r.body) res.write(chunk);
      res.end();
    } catch { if (!res.headersSent) res.writeHead(500); res.end(); }
  });
  await new Promise((ok, no) => { server.once('error', no); server.listen(port, '127.0.0.1', ok); });
  return { server, app, url: `http://localhost:${server.address().port}` };
}
