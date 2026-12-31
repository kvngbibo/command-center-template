# Security

## Report a problem

Please use **Security > Report a vulnerability** on this GitHub repository, not a public issue. Never include real keys or customer data.

## What the app checks

| Risk | What happens |
|---|---|
| Someone without a sign-in | `functions/_middleware.js` runs before every page, file and API route and answers 403. API handlers also refuse to run without it |
| A forged or old sign-in token | RS256 signature, key id, audience, issuer, expiry, start time and email list are all checked |
| Preview and `*.pages.dev` addresses | 404: only `APP_HOST` answers |
| Missing or malformed settings | 503. There are no default values |
| Another website using your sign-in | Anything that changes data needs your own origin and a JSON body |
| Text from emails, leads or deals containing code | Escaped by default in `public/app.js`. The content security policy allows no inline script and no outside address |
| A changed payment amount | The browser sends a deal id only. The server reads the deposit and currency from your backend, and shows a link only if it is on `PAY_LINK_HOST` |
| A leaked webhook key | Each route has its own key, at least 32 characters. A key used twice is refused. Redirects are not followed |
| Uploads filling your storage | The limit (900 MB, 20 files, 200 MB each) is one database statement, so simultaneous uploads cannot pass it |

`npm test` covers these server checks. The local mode started by `npm start` lives in `local/`, which Cloudflare Pages does not publish, and no setting in the deployed code can turn it on.

## Known limits

- **Your webhooks are your job.** They must check `X-Command-Key`, repeat the checks that matter, and handle the same request arriving twice (see [docs/CONTRACT.md](docs/CONTRACT.md)).
- **No roles.** Everybody in `ALLOWED_EMAILS` can see and do everything, including deleting files.
- **No request limiting** in the app. Cloudflare Access stands in front of it.
- **Files are not scanned for viruses** and not encrypted beyond what Cloudflare does.
- **File storage needs a dedicated KV namespace.** The limit counts only this app's files.
- **Removing a person:** take them out of `ALLOWED_EMAILS` and deploy again. That blocks them even if their Access session is still open.
- `ACCESS_AUD` and `ACCESS_TEAM` are not secret, but there is no reason to publish them.

## If a key leaks

Make a new one, change it in the webhook and in the Pages settings, and deploy again. Only that one webhook was exposed.
