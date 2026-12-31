# Command Center

**Run your small business from your phone.** One private dashboard for the leads to message, the deals to close, the money that came in, client emails and files, with one clear line at the top: what needs you right now.

![Command Center on a computer and on a phone, with sample data](images/overview.png)

It runs on Cloudflare Pages, sits behind Cloudflare Access, and gets its data from [n8n](https://n8n.io) or any backend that can return JSON. No framework, no build step, no dependencies.

## Try it in one minute

You need [Node.js](https://nodejs.org) 22.13 or newer. No accounts, no installs, no settings.

```bash
git clone https://github.com/kvngbibo/command-center-template.git
cd command-center-template
npm start
```

Open **http://localhost:8788**. You get the full dashboard for a made-up business, and you can try every button. The data lives in your computer's memory and starts fresh each time. Buttons that open WhatsApp, Instagram, email or a payment page point to made-up contacts.

## What it does

| Screen | What you get |
|---|---|
| **Home** | What needs you, money this month, messages sent, websites open, failed automations, and recent activity |
| **Leads** | Today's messages, one card per business. A button opens WhatsApp, Instagram or your email app. You send it there yourself, then tap **Mark sent** |
| **Deals** | Approved quotes, payment links and who has paid. One tap makes the payment link for a quote's deposit |
| **Inbox** | Read client emails, ask your backend for a draft, change it, check it, send it |
| **Files** | Move a file up to 200 MB between your phone and your computer. Files are deleted after 24 hours |
| **Money** | Today, this month, last 30 days, open and overdue requests |
| **Goal** | A mountain that fills as money comes in, plus daily habits |
| **Websites, Automations** | What is up, what failed today, at which step, and the error |

It works on phones and computers, can be added to a home screen, and refreshes every 30 seconds while it is open.

| Leads | Deals | Goal |
|---|---|---|
| ![Leads screen](images/leads.png) | ![Deals screen](images/deals.png) | ![Goal screen](images/goal.png) |

Every picture shows sample data.

## Built to be private

- **One lock for everything.** Each request, including the page itself, has its Cloudflare Access sign-in checked by the app: signature, audience, issuer, expiry and your email list.
- **Only your address answers.** Preview links and `*.pages.dev` addresses get a 404.
- **No default settings.** If a setting is missing, that part switches off.
- **The browser cannot change a price.** It names the deal. The amount is read again on the server from the approved quote.
- **Text can't become code.** Everything on screen is escaped by default, with a strict content security policy behind it.
- **One key per webhook.** Using the same key twice is refused.

Details and known limits: [SECURITY.md](SECURITY.md).

## How it works

```
 your phone ──> Cloudflare Access ──> Pages Functions ──> your webhooks (n8n or other)
                 (sign-in)             (checks, keys)      leads, deals, mail, money
                                            │
                                            └──> D1 + KV   files, kept 24 hours
```

The browser never sees a webhook address or key.

## Use it for your business

1. **Look around** with `npm start`.
2. **Build your backend.** The app shows and saves data. It does not find leads, read Gmail or talk to your payment provider by itself: your webhooks do that. **n8n workflows are not included.** The exact JSON for each webhook is in [docs/CONTRACT.md](docs/CONTRACT.md), and [local/backend.mjs](local/backend.mjs) is a complete working example to copy from.
3. **Deploy** with [docs/SETUP.md](docs/SETUP.md). You need a Cloudflare account and a domain on Cloudflare.

You can start with the `FEED` webhook only. Parts you have not connected say so when you open them.

## Change it

- Colours: the first lines of `public/app.css`
- Screens and words: `public/app.js`
- Name, time zone, currency, who can sign in: settings, no code

Run `npm test` after a change. It checks sign-in, settings, input checks, payment amounts and file limits.

## Good to know

- Sending a message to a lead is always done by hand, in the other app.
- Replies from the Inbox are sent by your backend, after you press **Send reply** in a pop-up that shows the full text.
- Alerts show inside the app. There are no push notifications.
- Everyone on your email list sees the same data. There are no separate roles.

## Licence

[MIT](LICENSE). n8n has its own [licence](https://docs.n8n.io/sustainable-use-license/).

Built by [Automate with Bibo](https://automatewithbibo.com). Want one made for your business? [Get in touch](https://automatewithbibo.com).
