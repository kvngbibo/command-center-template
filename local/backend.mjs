// The made-up business behind `npm start`. It answers the same JSON contract as a real backend
// (docs/CONTRACT.md), so it is also a readable example of what your own backend has to return.
// Every name, number and address here is fictional.

const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;

export function sampleBackend({ tz }) {
  const t0 = Date.now();
  const iso = (back) => new Date(t0 - back).toISOString();
  const day = (back) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(t0 - back * DAY);

  const lead = (id, business, category, city, channel, to, detail, subject) => ({
    id, business, category, city, channel, to, subject,
    message: `Hello ${business},\n\n${detail}\n\nI help small teams answer enquiries faster. Would a two-minute example made for ${business} be useful?\n\nSam, Sample Studio`,
  });
  const waiting = [
    lead('lead-101', 'Fern & Clay Pottery', 'Workshop', 'Riverton', 'whatsapp', '12025550101', 'I saw that your Saturday wheel class books out early and people ask for the waiting list by message.'),
    lead('lead-102', 'Harbour Lane Dental', 'Clinic', 'Eastport', 'email', 'hello@harbourlane.example', 'Your site says new patients can only book by phone between 9 and 4.', 'Booking after 4 pm'),
    lead('lead-103', 'Little Oak Bakery', 'Bakery', 'Riverton', 'instagram', 'littleoak.example', 'Your custom cake page asks people to send a message with the date, size and flavour.'),
    lead('lead-104', 'Northside Cycle Repair', 'Repairs', 'Milbrook', 'whatsapp', '12025550104', 'Your opening hours page says you answer repair quotes at the end of each day.'),
  ];
  const spare = [
    lead('lead-105', 'Juniper Yoga Room', 'Studio', 'Eastport', 'email', 'studio@juniperyoga.example', 'Your timetable is a photo, so people have to ask which classes still have space.', 'Your class timetable'),
    lead('lead-106', 'Copper Kettle Catering', 'Catering', 'Milbrook', 'whatsapp', '12025550106', 'Your menu page asks for the guest count before you can send a price.'),
  ];
  const closed = new Map();
  let sent = 6;
  let skipped = 1;

  const needs = [
    { id: 'invoice-late', level: 'amber', title: 'One payment request is overdue', why: 'Meadow Street Gym was due three days ago.', next: 'Open Money and send a friendly reminder.', go: 'money' },
    { id: 'bot-receipts', level: 'amber', title: 'Receipt sender failed twice today', why: 'The email account refused the sign-in.', next: 'Sign in to that account again in your automation tool.', go: 'bots' },
    { id: 'first-paid', level: 'good', title: 'Tallow & Pine paid their deposit', next: 'Send the start date.', go: 'deals' },
  ];
  const hidden = new Set();

  const deals = [
    { id: 'deal-31', who: 'Harbour Lane Dental', service: 'Online booking assistant', amount: 2400, deposit: 1200, currency: 'USD', status: 'ready', created_at: iso(3 * HOUR) },
    { id: 'deal-30', who: 'Meadow Street Gym', service: 'Membership renewals', amount: 1800, deposit: 900, currency: 'USD', status: 'sent', created_at: iso(4 * DAY), pay_link: 'https://pay.example.com/l/meadow-30' },
    { id: 'deal-28', who: 'Tallow & Pine', service: 'Order updates by message', amount: 1500, deposit: 750, currency: 'USD', status: 'paid', created_at: iso(9 * DAY), paid_at: iso(5 * HOUR) },
    { id: 'deal-25', who: 'Bluebird Florist', service: 'Website and enquiry form', amount: 3200, deposit: 1600, currency: 'USD', status: 'paid', created_at: iso(21 * DAY), paid_at: iso(16 * DAY) },
  ];

  const mails = [
    { id: 'mail-9', name: 'Priya at Harbour Lane', email: 'priya@harbourlane.example', subject: 'Re: Booking after 4 pm', back: 35 * MIN, unread: true, text: 'Hi Sam,\n\nThe example you sent was clear. Two questions before we go ahead:\n\n1. Can patients change a booking themselves?\n2. How long does it take to set up?\n\nThanks,\nPriya' },
    { id: 'mail-8', name: 'Tallow & Pine', email: 'orders@tallowpine.example', subject: 'Deposit sent', back: 5 * HOUR, unread: true, text: 'Hello,\n\nWe have just paid the deposit. When can we start?\n\nJo' },
    { id: 'mail-7', name: 'Bluebird Florist', email: 'team@bluebird.example', subject: 'New photos for the website', back: 26 * HOUR, unread: false, text: 'Hi Sam,\n\nThe spring photos are ready. Shall I put them in the shared folder?\n\nMarta' },
  ];
  const sendIds = new Set();

  const series = [0, 0, 320, 0, 0, 750, 0, 0, 0, 480, 0, 0, 260, 1600, 0, 0, 0, 390, 0, 0, 620, 0, 0, 0, 280, 0, 540, 0, 0, 750];
  const total = (n) => series.slice(-n).reduce((a, b) => a + b, 0);
  const habits = [{ key: 'outreach', label: 'Send the day\u2019s messages' }, { key: 'follow_up', label: 'Follow up one open quote' }, { key: 'learn', label: 'Improve one thing for a client' }];
  const days = { [day(1)]: { outreach: 1, follow_up: 1, learn: 1 }, [day(2)]: { outreach: 1, learn: 1 }, [day(3)]: { outreach: 1, follow_up: 1, learn: 1 }, [day(5)]: { outreach: 1 }, [day(6)]: { outreach: 1, follow_up: 1, learn: 1 }, [day(0)]: { outreach: 1 } };

  return {
    FEED: () => ({
      generated_at: new Date().toISOString(),
      needs: needs.filter((n) => !hidden.has(n.id)),
      hidden_count: hidden.size,
      money: {
        updated_at: new Date().toISOString(), today: 750, today_count: 1, month: total(22), month_count: 8, last30: total(30), last30_count: 10, series,
        recent: [{ who: 'Tallow & Pine', amount: 750, at: iso(5 * HOUR), channel: 'card' }, { who: 'Riverton Books', amount: 540, at: iso(3 * DAY), channel: 'bank transfer' }, { who: 'Corner Tailor', amount: 280, at: iso(5 * DAY), channel: 'card' }],
        open: [{ who: 'Meadow Street Gym', amount: 900, due: iso(3 * DAY) }, { who: 'Riverton Books', amount: 260, due: iso(-6 * DAY) }],
        pay_page: 'https://pay.example.com/sample-studio',
      },
      leads: { updated_at: new Date().toISOString(), target: 10, sent, skipped, cards: waiting.filter((c) => !closed.has(c.id)) },
      inbox: { updated_at: new Date().toISOString(), unread: mails.filter((m) => m.unread).length },
      websites: { updated_at: new Date().toISOString(), sites: [['Main website', 212], ['Client portal', 340], ['Booking page', 188]].map(([name, ms]) => ({ name, up: true, ms, checked_at: new Date().toISOString() })) },
      automations: { updated_at: new Date().toISOString(), running: 14, failed: [{ name: 'Receipt sender', step: 'Send email', count: 2, last_at: iso(48 * MIN), last_ok: iso(27 * HOUR), error: '535 Authentication failed' }] },
    }),
    ACT: ({ id, action }) => { if (action === 'showall') hidden.clear(); else if (action === 'undo') hidden.delete(id); else hidden.add(id); return { ok: true }; },
    LEADS: ({ op, id }) => {
      if (op === 'more') { waiting.push(...spare.splice(0)); return { ok: true }; }
      if (!waiting.some((c) => c.id === id)) return { ok: false, error: 'That lead does not exist' };
      const was = closed.get(id);
      if (op === 'undo') { if (was === 'sent') sent -= 1; if (was === 'skip') skipped -= 1; closed.delete(id); } else if (!was) { closed.set(id, op); if (op === 'sent') sent += 1; else skipped += 1; }
      return { ok: true };
    },
    DEALS: () => ({ ok: true, deals }),
    PAYLINK: ({ deal_id }) => { const d = deals.find((x) => x.id === deal_id); d.pay_link ||= `https://pay.example.com/l/${deal_id}`; d.status = 'sent'; return { ok: true, url: d.pay_link }; },
    MAIL_READ: ({ id }) => {
      if (!id) return { ok: true, list: mails.map((m) => ({ id: m.id, who: m.name, email: m.email, subject: m.subject, snippet: m.text.replace(/\s+/g, ' ').slice(0, 90), at: iso(m.back), unread: m.unread })) };
      const m = mails.find((x) => x.id === id); if (!m) return { ok: false, error: 'That email was not found' };
      m.unread = false;
      return { ok: true, mail: { id, subject: m.subject, text: m.text, date: iso(m.back), from: { name: m.name, email: m.email } } };
    },
    MAIL_DRAFT: ({ id, note }) => ({ ok: true, text: `Hi,\n\nThank you for your email about "${mails.find((m) => m.id === id).subject}".${note ? ` ${note[0].toUpperCase()}${note.slice(1)}.` : ' I will come back to you today with the details.'}\n\nSam\nSample Studio` }),
    MAIL_SEND: ({ send_id }) => { sendIds.add(send_id); return { ok: true, sent: true }; },
    GOALS_READ: () => ({ ok: true, title: 'this year\u2019s goal', target: 60000, received: 23450, habits, days }),
    GOALS_SAVE: ({ day: d, key, done }) => { (days[d] ||= {})[key] = done ? 1 : 0; return { ok: true }; },
  };
}
