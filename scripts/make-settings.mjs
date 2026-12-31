// Writes settings.private.json with a fresh random key for every route.
// You fill in the rest, then upload it once. The file is in .gitignore: never commit it.
import { writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { BACKENDS } from '../functions/_lib/config.js';

const settings = {
  APP_HOST: 'FILL-IN command.your-domain.com',
  ACCESS_TEAM: 'FILL-IN your-team (the part before .cloudflareaccess.com)',
  ACCESS_AUD: 'FILL-IN 64-character audience tag',
  ALLOWED_EMAILS: 'FILL-IN you@your-domain.com',
  BUSINESS_NAME: 'FILL-IN name shown at the top',
  TIME_ZONE: 'FILL-IN for example Europe/London',
  CURRENCY: 'FILL-IN three letters, for example USD',
  PAY_LINK_HOST: 'FILL-IN host of your payment links',
};
for (const name of BACKENDS) {
  settings[`${name}_URL`] = `FILL-IN https address of the ${name} webhook`;
  settings[`${name}_KEY`] = randomBytes(32).toString('hex');
}
try {
  writeFileSync('settings.private.json', `${JSON.stringify(settings, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
  console.log('Created settings.private.json. Replace every FILL-IN, then follow docs/SETUP.md.');
} catch (e) {
  console.error(e.code === 'EEXIST' ? 'settings.private.json already exists. It was not changed.' : e.message);
  process.exit(1);
}
