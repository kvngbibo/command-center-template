// Every setting comes from the Cloudflare Pages settings. There are no default values:
// a missing or malformed setting switches the affected part off (503) instead of guessing.

export const BACKENDS = ['FEED', 'ACT', 'LEADS', 'DEALS', 'PAYLINK', 'MAIL_READ', 'MAIL_DRAFT', 'MAIL_SEND', 'GOALS_READ', 'GOALS_SAVE'];
export const KEY_MIN = 32;

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const isHost = (v) => /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*$/.test(v);

function validZone(tz) {
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); return tz.length > 0; } catch { return false; }
}

// Needed before anything at all is answered. Returns null if one of them is missing or wrong.
export function coreSettings(env) {
  const host = text(env.APP_HOST).toLowerCase();
  const team = text(env.ACCESS_TEAM).toLowerCase();
  const aud = text(env.ACCESS_AUD);
  const emails = text(env.ALLOWED_EMAILS).toLowerCase().split(',').map((e) => e.trim()).filter(Boolean);
  const name = text(env.BUSINESS_NAME);
  const tz = text(env.TIME_ZONE);
  const currency = text(env.CURRENCY);
  if (!isHost(host)) return null;
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(team)) return null;
  if (!/^[a-f0-9]{64}$/.test(aud)) return null;
  if (!emails.length || !emails.every((e) => /^[^\s@*]+@[^\s@*]+\.[^\s@*]+$/.test(e))) return null;
  if (!name || name.length > 60 || !validZone(tz) || !/^[A-Z]{3}$/.test(currency)) return null;
  return { host, team, aud, emails, name, tz, currency };
}

// One address and one key per route, so a leaked key opens one webhook only. Re-using a key is refused.
export function backend(env, name) {
  let url = null;
  try { url = new URL(text(env[`${name}_URL`])); } catch { /* reported below */ }
  if (!url || url.protocol !== 'https:' || url.username || url.password) return { error: `${name}_URL is missing or not an https address` };
  const key = text(env[`${name}_KEY`]);
  if (key.length < KEY_MIN) return { error: `${name}_KEY is missing or shorter than ${KEY_MIN} characters` };
  if (BACKENDS.some((other) => other !== name && text(env[`${other}_KEY`]) === key)) return { error: `${name}_KEY is also used by another route` };
  return { url, key };
}

export function payLinkHost(env) {
  const host = text(env.PAY_LINK_HOST).toLowerCase();
  return isHost(host) ? host : null;
}
