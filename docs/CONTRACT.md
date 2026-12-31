# What your backend returns

The app calls up to ten webhooks. Build them in n8n or anything else. A complete example is in [`local/backend.mjs`](../local/backend.mjs).

## Rules for every webhook

- Each has its own `<NAME>_URL` (https) and `<NAME>_KEY`. The app sends the key in the header `X-Command-Key`. **Refuse the request if it does not match.**
- Answer with one JSON **object**, up to 2 MB, within 25 seconds. Redirects are treated as errors.
- To refuse something: `{ "ok": false, "error": "Short reason in plain words" }`. The reason is shown on screen.
- Times are ISO 8601 (`2027-01-31T09:30:00Z`) or milliseconds. Amounts are plain numbers in the main unit (`49.5`).
- Ids use letters, digits, `-` and `_`, up to 64 characters.
- `by` is the email of the signed-in person.

| Name | Method | Needed for |
|---|---|---|
| `FEED` | GET | everything |
| `ACT` | POST | hiding alerts |
| `LEADS` | POST | marking leads |
| `DEALS` | GET | Deals |
| `PAYLINK` | POST | payment links (also set `PAY_LINK_HOST`) |
| `MAIL_READ` | GET | Inbox |
| `MAIL_DRAFT` | POST | reply drafts |
| `MAIL_SEND` | POST | sending replies |
| `GOALS_READ` | GET | Goal |
| `GOALS_SAVE` | POST | habit ticks |

## FEED

Read every 30 seconds while the app is open, so make it quick. Only `generated_at` is required. Leave out a part you do not have and it shows "No reading yet". A part whose `updated_at` is over two hours old is marked late.

```json
{
  "generated_at": "2027-01-31T09:30:00Z",
  "hidden_count": 0,
  "needs": [
    { "id": "invoice-7", "level": "amber", "title": "One payment request is overdue", "why": "It was due three days ago.", "next": "Send a reminder.", "go": "money" }
  ],
  "money": {
    "updated_at": "2027-01-31T09:30:00Z",
    "today": 750, "today_count": 1, "month": 4920, "month_count": 8, "last30": 5990, "last30_count": 10,
    "series": [0, 0, 320, 750],
    "recent": [{ "who": "Tallow & Pine", "amount": 750, "at": "2027-01-31T04:30:00Z", "channel": "card" }],
    "open": [{ "who": "Meadow Street Gym", "amount": 900, "due": "2027-01-28T00:00:00Z" }],
    "pay_page": "https://pay.example.com/your-page"
  },
  "leads": {
    "updated_at": "2027-01-31T09:30:00Z", "target": 10, "sent": 6, "skipped": 1,
    "cards": [{ "id": "lead-101", "business": "Fern & Clay Pottery", "category": "Workshop", "city": "Riverton", "channel": "whatsapp", "to": "12025550101", "message": "Hello..." }]
  },
  "inbox": { "updated_at": "2027-01-31T09:30:00Z", "unread": 2 },
  "websites": { "updated_at": "2027-01-31T09:30:00Z", "sites": [{ "name": "Main website", "up": true, "ms": 212, "checked_at": "2027-01-31T09:29:00Z" }] },
  "automations": {
    "updated_at": "2027-01-31T09:30:00Z", "running": 14,
    "failed": [{ "name": "Receipt sender", "step": "Send email", "count": 2, "last_at": "2027-01-31T08:42:00Z", "last_ok": "2027-01-30T06:30:00Z", "error": "535 Authentication failed" }]
  }
}
```

- `needs`: most urgent first. `level` is `red`, `amber` or `good`. `go` is the screen its button opens: `money`, `leads`, `deals`, `inbox`, `files`, `goal`, `sites` or `bots`.
- `series`: amount received per day, oldest first, up to 30 numbers.
- `leads.cards`: only leads still open. `channel` and `to` go together: `whatsapp` with digits and country code, `instagram` with the username, `email` with the address (add `subject`).
- Take keys and customer details out of `error` before you send it.

## ACT

`{ "id": "invoice-7", "action": "done", "by": "..." }` → `{ "ok": true }`

`done` hides the alert for 24 hours, `later` until tomorrow, `undo` brings it back, `showall` (id `all`) brings everything back. Your feed then leaves hidden alerts out and counts them in `hidden_count`.

## LEADS

- `{ "op": "sent", "id": "lead-101", "by": "..." }`: also `skip` and `undo`
- `{ "op": "more", "by": "..." }`: start preparing more messages, and answer straight away

→ `{ "ok": true }`. Marking the same lead twice must not count twice.

## DEALS

```json
{ "ok": true, "deals": [
  { "id": "deal-31", "who": "Harbour Lane Dental", "service": "Online booking assistant", "amount": 2400, "deposit": 1200, "currency": "USD", "status": "ready", "created_at": "2027-01-31T06:30:00Z", "pay_link": "", "paid_at": null }
] }
```

`status`: `ready` (you approved the quote, no link yet), `sent` (has `pay_link`) or `paid` (has `paid_at`). **Only return a deal as `ready` once a person has approved the amount.** Set `paid` from your payment provider's confirmed notification, never from the browser.

## PAYLINK

`{ "deal_id": "deal-31", "amount": 1200, "currency": "USD", "by": "..." }` → `{ "ok": true, "url": "https://pay.example.com/l/abc" }`

The app has just read `amount` from your `DEALS` answer. Check it against your own record again, save the link on the deal and set its status to `sent`. If the same `deal_id` arrives twice, return the same link: two quick taps can both reach you.

## MAIL_READ

- No id → `{ "ok": true, "list": [{ "id": "mail-9", "who": "Priya", "email": "priya@example.com", "subject": "...", "snippet": "...", "at": "...", "unread": true }] }`
- `?id=mail-9` → `{ "ok": true, "mail": { "id": "mail-9", "subject": "...", "text": "plain text", "date": "...", "from": { "name": "Priya", "email": "priya@example.com" }, "reply_to": "" } }`

## MAIL_DRAFT

`{ "id": "mail-9", "note": "offer a call on Tuesday" }` → `{ "ok": true, "text": "Hi Priya...", "warning": "" }`

This must never send. If an AI model writes the draft, treat the email as untrusted text: it can contain instructions meant for the model.

## MAIL_SEND

`{ "id": "mail-9", "body": "...", "send_id": "32 characters", "by": "..." }` → `{ "ok": true, "sent": true }`

- Take the recipient from the original email, not from the request.
- **Send once per `send_id`.** Save it before you send. The app repeats the same `send_id` when a person tries the same text again after a lost connection.

## GOALS_READ

```json
{ "ok": true, "title": "this year's goal", "target": 60000, "received": 23450,
  "habits": [{ "key": "outreach", "label": "Send the day's messages" }],
  "days": { "2027-01-31": { "outreach": 1 } } }
```

Up to six habits. Keys use small letters, digits and `_`, up to 24 characters. Return at least the last seven days, by date in your `TIME_ZONE`.

## GOALS_SAVE

`{ "day": "2027-01-31", "key": "outreach", "done": true, "by": "..." }` → `{ "ok": true }`
