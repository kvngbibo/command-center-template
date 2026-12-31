# Setup, step by step

First look around with `npm start`. This guide puts the app online for you alone.

You need Node.js 22.13+, a Cloudflare account, a domain on Cloudflare, and a backend with https webhooks ([CONTRACT.md](CONTRACT.md)). Replace `command.your-domain.com` with your own address everywhere.

Do the steps in order. Until step 6 is done the app answers "not set up yet" to everyone, on purpose.

## 1. Create the project and storage

```bash
npx wrangler login
npx wrangler pages project create command-center --production-branch main
npx wrangler d1 create command-center
npx wrangler kv namespace create FILES
```

Copy `wrangler.example.toml` to `wrangler.toml` and put in the two ids those commands printed. Then create the tables:

```bash
npx wrangler d1 execute command-center --remote --file=schema.sql
```

Use a new KV namespace, not one shared with another app.

## 2. First deploy

```bash
npx wrangler pages deploy
```

If it offers to connect to Git, you can say no. Opening the `pages.dev` address now shows `not set up yet`. That is correct.

## 3. Add your address

In the Cloudflare dashboard open **Workers & Pages > command-center > Custom domains** and add `command.your-domain.com`.

## 4. Lock it with Cloudflare Access

The first time you open Zero Trust, Cloudflare asks for a team name, a plan and payment details. The Free plan still asks for them but does not charge you.

1. Open **Zero Trust > Access controls > Applications** and add a **Self-hosted** application.
2. Set its address to `command.your-domain.com`, with no path, so it covers everything.
3. Add one **Allow** policy that includes only your own email address.

   New accounts sign in with a Cloudflare account, so use your Cloudflare email in the policy. For a code by email, or another address, add One-time PIN under Zero Trust > Integrations > Identity providers.

4. Open the application again and copy the **Application Audience (AUD) Tag** under **Additional settings**.
5. Note your team name: the part before `.cloudflareaccess.com`.

Menu names in the dashboard change from time to time.

## 5. Fill in your settings

```bash
npm run settings
```

This writes `settings.private.json` with a different random key for every webhook. Replace every `FILL-IN`:

| Setting | Example |
|---|---|
| `APP_HOST` | `command.your-domain.com` (no `https://`) |
| `ACCESS_TEAM` | `your-team` |
| `ACCESS_AUD` | the 64-character tag from step 4 |
| `ALLOWED_EMAILS` | `you@your-domain.com` (several: separate with commas) |
| `BUSINESS_NAME` | `Your Business` |
| `TIME_ZONE` | `Europe/London` |
| `CURRENCY` | `USD` |
| `PAY_LINK_HOST` | `pay.example.com`: the exact host of your payment links |
| `FEED_URL`, `ACT_URL`, ... | the https address of each webhook |

Delete the `_URL` and `_KEY` lines of webhooks you do not have yet. In each webhook, require the header `X-Command-Key` with the matching `_KEY` value. In n8n that is **Header Auth** on the Webhook node.

## 6. Upload the settings and deploy again

```bash
npx wrangler pages secret bulk settings.private.json --project-name command-center
npx wrangler pages deploy
```

Settings count from the next deploy. Keep `settings.private.json` somewhere safe or delete it. It is in `.gitignore`: never commit it.

## 7. Check the lock

- Your address in a private window: the Cloudflare sign-in page.
- Signed in with your email: your dashboard. Until the `FEED` webhook is connected, it shows **Can't reach your numbers** and `FEED_URL is missing or not an https address`. That is expected: your sign-in worked.
- Signed in with another email: refused.
- The `pages.dev` address: `not found`.

On a phone, open your address and use **Add to Home Screen**.

## If something is wrong

| You see | It means |
|---|---|
| `not set up yet` | One of the first seven settings is missing or badly written, or you did not deploy after uploading |
| `locked` | No Access application covers this address, or `ACCESS_TEAM`, `ACCESS_AUD` or your email does not match |
| `not found` on every page | `APP_HOST` is not the address you opened |
| `... _URL is missing` | That webhook is not connected yet |
| `Your backend answered 401` or `403` | The key in the webhook and the `_KEY` setting differ |
| `Your backend sent an answer this app does not understand` | The webhook did not return a JSON object. In n8n, respond with an object, not a list |
