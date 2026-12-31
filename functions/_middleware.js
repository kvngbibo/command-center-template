// Runs before every request: pages, scripts, images and the API.
// Order matters: settings, then address, then sign-in, then same-site check for anything that changes data.
import { coreSettings } from './_lib/config.js';
import { checkAccess } from './_lib/access.js';
import { fail, secure } from './_lib/http.js';

export async function onRequest({ request, env, data, next }) {
  const settings = coreSettings(env);
  if (!settings) return secure(fail(503, 'not set up yet'));

  // Only your own address answers. *.pages.dev and preview addresses get 404.
  const url = new URL(request.url);
  if (url.protocol !== 'https:' || url.host.toLowerCase() !== settings.host) return secure(fail(404, 'not found'));

  const who = await checkAccess(request.headers.get('cf-access-jwt-assertion'), settings);
  if (!who) return secure(fail(403, 'locked'));

  if (!['GET', 'HEAD'].includes(request.method) && request.headers.get('origin') !== `https://${settings.host}`) {
    return secure(fail(403, 'origin'));
  }

  data.who = who;
  data.settings = settings;
  return secure(await next());
}
