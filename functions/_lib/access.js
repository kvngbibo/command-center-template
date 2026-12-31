// Checks the Cloudflare Access sign-in token on every request:
// signature, algorithm, audience, issuer, expiry and the allowed email list.
// Anything unexpected returns null, and the caller answers 403.

const CERTS_MAX_AGE = 10 * 60 * 1000;
const CERTS_MIN_RETRY = 30 * 1000;
let certs = { team: '', at: 0, keys: [] };

function bytes(part) {
  const s = part.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s + '='.repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
const readPart = (part) => JSON.parse(new TextDecoder().decode(bytes(part)));

async function signingKey(team, kid) {
  const find = () => certs.keys.find((k) => k.kid === kid);
  const age = Date.now() - certs.at;
  if (certs.team === team && ((age < CERTS_MAX_AGE && find()) || age < CERTS_MIN_RETRY)) return find();
  const r = await fetch(`https://${team}.cloudflareaccess.com/cdn-cgi/access/certs`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('certs');
  const j = await r.json();
  certs = { team, at: Date.now(), keys: Array.isArray(j.keys) ? j.keys : [] };
  return find();
}

export async function checkAccess(token, { team, aud, emails }) {
  try {
    if (!token || !team || !aud || !emails.length) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const head = readPart(parts[0]);
    const claims = readPart(parts[1]);
    if (head.alg !== 'RS256' || typeof head.kid !== 'string') return null;

    const jwk = await signingKey(team, head.kid);
    if (!jwk) return null;
    const algo = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, algo, false, ['verify']);
    const signed = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    if (!(await crypto.subtle.verify(algo.name, key, bytes(parts[2]), signed))) return null;

    const now = Date.now() / 1000;
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!audiences.includes(aud)) return null;
    if (claims.iss !== `https://${team}.cloudflareaccess.com`) return null;
    if (typeof claims.exp !== 'number' || claims.exp <= now) return null;
    if (claims.nbf !== undefined && !(claims.nbf <= now + 60)) return null;
    const email = typeof claims.email === 'string' ? claims.email.toLowerCase() : '';
    return emails.includes(email) ? email : null;
  } catch {
    return null;
  }
}
