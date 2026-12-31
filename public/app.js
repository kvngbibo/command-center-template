// Command Center: one page, no framework, no build step.
// Data stays in memory. Nothing from your business is saved in the browser.

// ---------- safe HTML ----------
// html`...` escapes every value by default. Only the output of html`...` itself is left alone,
// so text from emails, leads or deals can never become markup.
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const flat = (v) => (v instanceof Html ? v.s : Array.isArray(v) ? v.map(flat).join('') : v == null || v === false ? '' : String(v).replace(/[&<>"']/g, (c) => ESC[c]));
const html = (parts, ...values) => new Html(parts.reduce((a, part, i) => a + flat(values[i - 1]) + part));

const $ = (id) => document.getElementById(id);
const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const pct = (v) => Math.max(0, Math.min(100, num(v)));
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// ---------- icons (24px grid) ----------
const ICONS = {
  home: ['M4 10.600l6.7-5.700a2 2 0 0 1 2.6 0L20 10.600V18a2.2 2.2 0 0 1-2.2 2.200H6.200A2.2 2.2 0 0 1 4 18z', 'M9.5 20v-6h5v6'],
  send: ['M20.5 3.500L10.2 13.800M20.5 3.500L14 20.500l-3.8-6.700L3.5 10z'],
  deal: ['M6 3.500h12v17l-3-2-3 2-3-2-3 2z', 'M9.3 8.500h5.400M9.3 12.500h5.4'],
  mail: ['M6 5h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z', 'M4 7.500l6.6 5a2.3 2.3 0 0 0 2.8 0l6.6-5'],
  folder: ['M3.5 7.500A2.5 2.5 0 0 1 6 5h3.200l2.3 2.500H18a2.5 2.5 0 0 1 2.5 2.500v6.500A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.500z'],
  bell: ['M6 16.200V10.500a6 6 0 0 1 12 0v5.700l1.3 1.500H4.700zM10 20.300h4'],
  refresh: ['M19.5 11.200A7.6 7.6 0 0 0 5.6 8M4.5 12.800A7.6 7.6 0 0 0 18.4 16', 'M5.2 4.200V8h3.900M18.8 19.800V16h-3.9'],
  back: ['M15 5.500L8.5 12l6.5 6.5'],
  chev: ['M9 5.500l6.5 6.500L9 18.5'],
  check: ['M5 12.500l4.5 4.500L19 7.5'],
  card: ['M6 5.500h12a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3z', 'M3 10h18M7 14.800h3.5'],
  globe: ['M12 3.700a8.3 8.3 0 1 0 0 16.6 8.3 8.3 0 0 0 0-16.600z', 'M3.7 12h16.600M12 3.700c2.4 2.3 3.5 5.1 3.5 8.300s-1.1 6-3.5 8.300C9.6 18 8.5 15.2 8.5 12S9.6 6 12 3.700z'],
  bot: ['M7.7 8h8.600a3.2 3.2 0 0 1 3.2 3.200v4.600a3.2 3.2 0 0 1-3.2 3.200H7.700a3.2 3.2 0 0 1-3.2-3.200v-4.600A3.2 3.2 0 0 1 7.7 8z', 'M12 8V4.500M9.3 12.500V14M14.7 12.500V14'],
  flag: ['M2.5 19.500l7-12 4 6.5 2.5-3.5 5.5 9z', 'M9.5 7.500v-4h4l-1 1.5 1 1.500h-4'],
  sun: ['M12 8.300a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.400z', 'M12 3.500v2M12 18.500v2M3.5 12h2M18.5 12h2M6 6l1.4 1.400M16.6 16.600L18 18M18 6l-1.4 1.400M7.4 16.600L6 18'],
  up: ['M12 15.500V4.500M7.5 9L12 4.5 16.5 9', 'M4.5 15v2.500A2.5 2.5 0 0 0 7 20h10a2.5 2.5 0 0 0 2.5-2.500V15'],
  spark: ['M11 4l1.7 4.8 4.8 1.7-4.8 1.700L11 17l-1.7-4.8-4.8-1.7 4.8-1.700z', 'M18 15.500l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z'],
};
const icon = (name) => html`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name].map((d) => html`<path d="${d}"/>`)}</svg>`;

// ---------- state ----------
const TABS = [['home', 'Home', 'home'], ['leads', 'Leads', 'send'], ['deals', 'Deals', 'deal'], ['inbox', 'Inbox', 'mail'], ['files', 'Files', 'folder']];
const SCREENS = {
  home: { title: 'Home' },
  leads: { title: 'Leads', what: 'Businesses to message today. You read each message and send it yourself.' },
  deals: { title: 'Deals', what: 'Quotes you approved, payment links, and who has paid.' },
  inbox: { title: 'Inbox', what: 'Read and answer client emails. Nothing is sent until you press Send.' },
  email: { title: 'Email', parent: 'inbox' },
  files: { title: 'Files', what: 'Move a file between your phone and your computer. Files are deleted after 24 hours.' },
  money: { title: 'Money', parent: 'home', what: 'Payments your clients made to you.' },
  goal: { title: 'Goal', parent: 'home', what: 'How far you have come this year, and the habits that get you there.' },
  sites: { title: 'Websites', parent: 'home', what: 'Whether your websites open for visitors.' },
  bots: { title: 'Automations', parent: 'home', what: 'Automations that failed today, and why.' },
  needs: { title: 'Needs you', parent: 'home', what: 'The most urgent first.' },
  log: { title: 'Activity', parent: 'home', what: 'What happened recently, newest first.' },
};
const REFRESH = 30000;
const LATE = 2 * 3600000;

let feed = null;
let feedAt = 0;
let feedError = '';
let signedOut = false;
let screen = 'home';
let depth = 0;
let timer = 0;
const leadsDone = new Map();
const leadsOpened = new Set();
const stores = {
  deals: { url: '/api/deals', data: null, error: '', busy: false, at: 0 },
  inbox: { url: '/api/mail', data: null, error: '', busy: false, at: 0 },
  files: { url: '/api/files', data: null, error: '', busy: false, at: 0 },
  goal: { url: '/api/goals', data: null, error: '', busy: false, at: 0 },
};
let email = null; // the open email and its draft reply
let upload = null;

// ---------- talking to the API ----------
class ApiError extends Error { constructor(message, body) { super(message); this.body = body || {}; } }
async function api(url, options = {}) {
  let r;
  // An ended Cloudflare Access session answers with a redirect to the sign-in page.
  try { r = await fetch(url, { cache: 'no-store', credentials: 'same-origin', redirect: 'manual', signal: AbortSignal.timeout(options.wait || 40000), ...options }); } catch { throw new ApiError('No connection. Check your signal and try again.', { pending: true }); }
  const j = await r.json().catch(() => null);
  if (r.type === 'opaqueredirect' || r.status === 401 || (r.status === 403 && (!j || j.error === 'locked'))) { lock(); throw new ApiError('Your sign-in ended. Reload the page and sign in again.'); }
  if (!r.ok || !j || !j.ok) throw new ApiError((j && j.error) || `The server answered ${r.status}`, j);
  return j;
}
const post = (url, body) => api(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

function lock() {
  signedOut = true;
  feed = null; email = null;
  leadsDone.clear();
  for (const s of Object.values(stores)) { s.data = null; s.at = 0; }
  $('sheet').close();
  paint();
}

async function loadFeed() {
  clearTimeout(timer);
  $('refresh').classList.add('busy');
  try {
    feed = await api('/api/feed');
    feedAt = Date.now(); feedError = ''; signedOut = false;
    const ids = new Set(list((feed.leads || {}).cards).map((c) => String(c.id)));
    for (const id of leadsDone.keys()) if (!ids.has(id)) leadsDone.delete(id);
  } catch (e) { feedError = e.message; }
  $('refresh').classList.remove('busy');
  paint();
  if (!document.hidden && !signedOut) timer = setTimeout(loadFeed, REFRESH);
}

async function load(name, force) {
  const s = stores[name];
  if (s.busy || signedOut || (!force && Date.now() - s.at < 60000)) return;
  s.busy = true; s.error = '';
  try { s.data = await api(s.url); } catch (e) { s.error = e.message; }
  s.at = Date.now(); s.busy = false;
  paint();
}

// ---------- time, money ----------
const cfg = () => (feed && feed.settings) || { name: 'Command Center', tz: 'UTC', currency: 'USD' };
const valid = (t) => (t && Number.isFinite(new Date(t).getTime()) ? new Date(t) : null);
const fmt = (t, o) => { const d = valid(t); return d ? new Intl.DateTimeFormat('en-GB', { timeZone: cfg().tz, ...o }).format(d) : 'unknown time'; };
const clock = (t) => fmt(t, { hour: '2-digit', minute: '2-digit' });
const dayTime = (t) => fmt(t, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const dayKey = (back = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: cfg().tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(Date.now() - back * 86400000);
function ago(t) {
  const d = valid(t); if (!d) return 'never';
  const m = Math.floor((Date.now() - d) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.floor(m / 60)} h ago`;
  return `${count(Math.floor(m / 1440), 'day')} ago`;
}
function money(n, currency = cfg().currency, short = false) {
  try { return new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'narrowSymbol', maximumFractionDigits: Number.isInteger(num(n)) || short ? 0 : 2, ...(short && num(n) >= 100000 ? { notation: 'compact', maximumFractionDigits: 1 } : {}) }).format(num(n)); } catch { return String(num(n)); }
}
const bytes = (n) => (num(n) >= 1048576 ? `${Number((num(n) / 1048576).toFixed(1))} MB` : `${Math.ceil(num(n) / 1024)} KB`);

// ---------- pieces ----------
const p = (t) => html`<p class="p">${t}</p>`;
const h = (t) => html`<h2 class="sh">${t}</h2>`;
const warn = (t) => (t ? html`<p class="warnline" role="alert">${t}</p>` : '');
const skeleton = () => html`<div class="sk"></div><div class="sk"></div><div class="sk"></div>`;
const bar = (v, cls = '') => html`<span class="bar ${cls}"><i data-w="${pct(v)}"></i></span>`;
const kv = (rows) => html`<dl class="kv">${rows.map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl>`;
const line = (title, sub, cls = '') => html`<li class="${cls}"><i></i><div>${title}${sub ? html`<small>${sub}</small>` : ''}</div></li>`;
const lines = (items) => html`<ul class="lst">${items}</ul>`;
const row = (ic, title, sub, go, cls = '', right = '') => html`<button type="button" class="row" data-go="${go}"><span class="ib">${icon(ic)}</span><span class="r-t"><b>${title}</b><small>${sub}</small></span>${right}<i class="st ${cls}"></i>${icon('chev')}</button>`;
const tile = (go, ic, label, value, sub, cls = '', extra = '') => html`<button type="button" class="tile" data-go="${go}"><span class="tl-h"><span class="ib">${icon(ic)}</span><i class="st ${cls}"></i></span><small>${label}</small><b>${value}</b><small>${sub}</small>${extra}</button>`;
const refreshBar = (name) => { const s = stores[name]; return html`<div class="meta"><span>${s.busy ? 'Checking…' : s.at ? `Checked ${ago(s.at)}` : ''}</span><button type="button" class="link" data-reload="${name}">Refresh</button></div>`; };

function safeLink(v) { try { const u = new URL(String(v)); return u.protocol === 'https:' && !u.username ? u.href : ''; } catch { return ''; } }

function bars(series) {
  const s = (Array.isArray(series) ? series : []).slice(-30).map((v) => Math.max(0, num(v)));
  const max = Math.max(...s, 0);
  if (!max) return p('No payments in the last 30 days yet.');
  const w = 100 / s.length;
  return html`<svg class="bars" viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="Payments per day, last ${s.length} days. Best day ${money(max)}.">${s.map((v, i) => html`<rect x="${(i * w + w * 0.17).toFixed(2)}" width="${(w * 0.66).toFixed(2)}" y="${(40 - Math.max(0.8, (v / max) * 38)).toFixed(2)}" height="${Math.max(0.8, (v / max) * 38).toFixed(2)}" class="${v ? 'has' : ''}"><title>${money(v)}</title></rect>`)}</svg>`;
}
function rings(values) {
  return html`<svg class="rings" viewBox="0 0 120 120" aria-hidden="true">${values.map(([v, cls], i) => { const r = 54 - i * 12; return html`<circle cx="60" cy="60" r="${r}" class="bg"/>${v > 0 ? html`<circle cx="60" cy="60" r="${r}" class="fg ${cls}" pathLength="100" stroke-dasharray="${pct(v).toFixed(1)} 200" transform="rotate(-90 60 60)"/>` : ''}`; })}<circle cx="60" cy="60" r="14" class="core"/></svg>`;
}

// ---------- readings used by more than one screen ----------
function part(name) {
  const d = feed && feed[name];
  if (!d || typeof d !== 'object') return { on: false, late: false };
  const at = valid(d.updated_at);
  return { ...d, on: true, late: !at || Date.now() - at > LATE };
}
const openLeads = () => list(part('leads').cards).filter((c) => !leadsDone.has(String(c.id)));
const sentLeads = () => num(part('leads').sent) + [...leadsDone.values()].filter((v) => v === 'sent').length;
function reading() {
  const leads = part('leads'), sites = part('websites'), bots = part('automations');
  const all = list(sites.sites), down = all.filter((s) => s.up !== true).length, failed = list(bots.failed).length;
  const running = num(bots.running), target = num(leads.target);
  return {
    leads, sites, bots, all, down, failed, running, target,
    cards: openLeads().length, sent: sentLeads(),
    sitesC: !sites.on ? '' : down ? 'bad' : sites.late ? 'warn' : 'ok',
    botsC: !bots.on ? '' : failed ? 'bad' : bots.late ? 'warn' : 'ok',
  };
}
const needs = () => list(feed.needs).filter((n) => n.level !== 'good');

// ---------- home ----------
function homeScreen() {
  const r = reading(), m = part('money'), inbox = part('inbox'), need = needs();
  const good = list(feed.needs).filter((n) => n.level === 'good');
  const late = [['money', 'Money'], ['leads', 'Leads'], ['inbox', 'Inbox'], ['websites', 'Websites'], ['automations', 'Automations']].filter(([k]) => { const x = part(k); return !x.on || x.late; }).map(([, n]) => n);
  const heroC = need.some((n) => n.level === 'red') ? 'bad' : need.length ? 'warn' : late.length ? '' : 'ok';
  const headline = need.length ? `${count(need.length, 'thing')} ${need.length === 1 ? 'needs' : 'need'} you` : late.length ? 'No problems found' : 'All working';
  const sub = need.length ? need[0].title : late.length ? `No fresh reading from ${late.join(', ')}.` : 'Websites open, automations running.';
  const cell = (go, label, value, cls) => html`<button type="button" class="cell" data-go="${go}"><b>${value}</b><small>${label}</small><i class="st ${cls}"></i></button>`;
  const okBots = r.running ? (Math.max(0, r.running - r.failed) / r.running) * 100 : 0;
  const hero = html`<section class="hero ${heroC}"><div class="hero-m"><div><small>Right now</small><h2>${headline}</h2><p>${sub}</p></div>${rings([[r.target ? (r.sent / r.target) * 100 : 0, 'white'], [r.all.length ? ((r.all.length - r.down) / r.all.length) * 100 : 0, r.sitesC], [r.bots.on ? okBots : 0, r.botsC]])}</div>
    <div class="cells">${cell('leads', 'Messages sent', r.leads.on ? `${r.sent}/${r.target}` : '–', r.leads.on ? 'white' : '')}${cell('sites', 'Websites open', r.sites.on ? `${r.all.length - r.down}/${r.all.length}` : '–', r.sitesC)}${cell('bots', 'Failed today', r.bots.on ? r.failed : '–', r.botsC)}</div></section>`;
  const top = need[0] || good[0];
  const alert = top ? html`<div class="alert ${top.level === 'red' ? 'red' : top.level === 'good' ? 'good' : 'amber'}"><button type="button" class="a-main" data-go="needs"><small>${top.level === 'good' ? 'Good news' : need.length > 1 ? `Needs you · 1 of ${need.length}` : 'Needs you'}</small><b>${top.title}</b><span>${top.next}</span></button></div>` : '';

  const brief = [r.cards && `${count(r.cards, 'message')} to send`, inbox.on && num(inbox.unread) && count(num(inbox.unread), 'unread email'), r.failed && count(r.failed, 'failed automation'), r.down && `${count(r.down, 'website')} not opening`].filter(Boolean).join(' · ') || 'Nothing waiting for you';
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: cfg().tz, hour: 'numeric', hourCycle: 'h23' }).format(new Date()));
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const briefRow = html`<div class="grp"><button type="button" class="row" data-go="${r.cards ? 'leads' : r.failed ? 'bots' : r.down ? 'sites' : 'inbox'}"><span class="ib">${icon('sun')}</span><span class="r-t"><b>${hello}</b><small>${brief}</small></span>${icon('chev')}</button></div>`;

  const cash = html`<button type="button" class="cash" data-go="money"><small>Received this month</small><b>${m.on ? money(m.month) : 'No reading yet'}</b><small>${m.on ? `${count(num(m.month_count), 'payment')} · today ${money(m.today)}` : 'Fills in with the next update'}</small>${m.on ? bars(m.series) : ''}</button>`;
  const deals = stores.deals.data && list(stores.deals.data.deals);
  const goal = stores.goal.data;
  const tiles = html`<div class="tiles">
    ${tile('leads', 'send', 'Leads', r.leads.on ? (r.cards ? `${r.cards} to send` : 'All done') : 'No reading yet', `${r.sent} of ${r.target} sent today`, r.leads.on ? (r.cards ? 'white' : 'ok') : '', bar(r.target ? (r.sent / r.target) * 100 : 0))}
    ${tile('inbox', 'mail', 'Inbox', inbox.on ? (num(inbox.unread) ? `${num(inbox.unread)} unread` : 'All read') : 'No reading yet', 'Client emails', inbox.on ? (num(inbox.unread) ? 'white' : 'ok') : '')}
    ${tile('deals', 'deal', 'Deals', deals ? `${deals.filter((d) => d.status !== 'paid').length} open` : 'Quotes', deals ? `${deals.filter((d) => d.status === 'paid').length} paid` : 'Payment links and who has paid')}
    ${tile('goal', 'flag', 'Goal', goal && num(goal.target) ? `${((num(goal.received) / num(goal.target)) * 100).toFixed(0)}%` : 'This year', goal ? `${money(goal.received, undefined, true)} of ${money(goal.target, undefined, true)}` : 'Your target and daily habits', '', goal && num(goal.target) ? bar((num(goal.received) / num(goal.target)) * 100, 'ok') : '')}
  </div>`;
  const sys = html`<div class="grp">${row('globe', 'Websites', r.sites.on ? (r.down ? `${r.down} not opening` : `All ${r.all.length} opening`) : 'No reading yet', 'sites', r.sitesC)}${row('bot', 'Automations', r.bots.on ? `${r.running} running · ${r.failed ? count(r.failed, 'failure') : 'no failures'} today` : 'No reading yet', 'bots', r.botsC)}${row('folder', 'Files', 'Phone to computer, or back', 'files')}</div>`;
  const ev = events().slice(0, 4);
  return html`<div class="cols home"><div>${hero}${alert}${briefRow}${hiddenNote()}<section class="act"><div class="sh-row">${h('Recent activity')}<button type="button" class="link" data-go="log">See all</button></div>${ev.length ? html`<ol class="log">${ev.map(logRow)}</ol>` : p('Nothing has happened yet today.')}</section></div>
    <div>${cash}${tiles}${h('Behind the scenes')}${sys}</div></div>`;
}
const hiddenNote = () => (num(feed.hidden_count) > 0 ? html`<button type="button" class="link" data-act="showall">Show ${count(num(feed.hidden_count), 'hidden alert')} again</button>` : '');

function events() {
  const ev = [];
  const add = (at, ic, text, cls = '') => { if (valid(at)) ev.push({ at: +valid(at), ic, text, cls }); };
  list(part('money').recent).forEach((x) => add(x.at, 'card', `Payment ${money(x.amount)} from ${x.who}`, 'good'));
  list(part('automations').failed).forEach((x) => add(x.last_at, 'bot', `${x.name} failed`, 'bad'));
  list(part('websites').sites).filter((x) => x.up !== true).forEach((x) => add(x.checked_at, 'globe', `${x.name} did not open`, 'bad'));
  list((stores.inbox.data || {}).list).forEach((x) => add(x.at, 'mail', `Email from ${x.who}: ${x.subject}`));
  return ev.sort((a, b) => b.at - a.at);
}
const logRow = (e) => html`<li class="${e.cls}"><span class="ib">${icon(e.ic)}</span><span>${e.text}</span><time>${ago(e.at)}</time></li>`;

function needsScreen() {
  const all = list(feed.needs);
  const go = (n) => (Object.hasOwn(SCREENS, n.go) && n.go !== 'email' ? n.go : '');
  return html`${all.length ? all.map((n) => html`<article class="alert ${n.level === 'red' ? 'red' : n.level === 'good' ? 'good' : 'amber'}"><div class="a-main"><small>${n.level === 'red' ? 'Urgent' : n.level === 'good' ? 'Good news' : 'Needs a look'}</small><b>${n.title}</b>${n.why ? html`<span>${n.why}</span>` : ''}<span>${n.next}</span></div>
    <div class="acts">${go(n) ? html`<button type="button" class="chip main" data-go="${go(n)}">Open ${SCREENS[go(n)].title}</button>` : ''}<button type="button" class="chip" data-act="done" data-id="${n.id}">Hide for 24 h</button><button type="button" class="chip" data-act="later" data-id="${n.id}">Remind me tomorrow</button></div></article>`) : p('Nothing needs you right now.')}${hiddenNote()}`;
}

// ---------- leads ----------
function contact(c) {
  const to = String(c.to || ''), text = encodeURIComponent(String(c.message || '').slice(0, 4000).toWellFormed());
  if (c.channel === 'whatsapp' && /^\d{7,15}$/.test(to)) return { label: 'Open WhatsApp', shown: `+${to}`, href: `https://wa.me/${to}?text=${text}` };
  if (c.channel === 'instagram' && /^[A-Za-z0-9._]{1,30}$/.test(to)) return { label: 'Copy and open Instagram', shown: `@${to}`, href: `https://ig.me/m/${to}`, copy: true };
  if (c.channel === 'email' && /^[^\s@?&,;:<>"]+@[^\s@?&,;:<>"]+\.[^\s@?&,;:<>"]+$/.test(to)) return { label: 'Open in email', shown: to, href: `mailto:${encodeURIComponent(to).replace('%40', '@')}?subject=${encodeURIComponent(String(c.subject || '').toWellFormed())}&body=${text}` };
  return null;
}
// The first real sentence, without the greeting line.
function preview(message) { const l = String(message || '').split('\n').filter((x) => x.trim()); return l[1] || l[0] || 'Message'; }
function leadsScreen() {
  const l = part('leads'); if (!l.on) return p('No reading yet. This fills in with the next update.');
  const cards = openLeads(), sent = sentLeads(), target = num(l.target);
  return html`<div class="cols"><section class="hero"><small>Sent today</small><h2>${sent} of ${target}</h2>${bar(target ? (sent / target) * 100 : 0, 'ok')}</section>
    ${kv([['Waiting', cards.length], ['Skipped today', num(l.skipped) + [...leadsDone.values()].filter((v) => v === 'skip').length], ['Last update', ago(l.updated_at)]])}</div>
    ${h(cards.length ? `Ready to send · ${cards.length}` : 'Ready to send')}
    ${cards.length ? html`<div class="cards">${cards.map((c) => { const to = contact(c), id = String(c.id); return html`<article class="card"><div class="c-top"><b>${c.business}</b><span class="pill">${c.category || 'Lead'}</span></div><small>${[c.city, to ? to.shown : 'no valid contact'].filter(Boolean).join(' · ')}</small>
      <details data-k="lead-${id}"><summary>${preview(c.message)}</summary><pre>${c.message}</pre></details>
      <div class="acts">${to ? html`<a class="chip main" href="${to.href}" target="_blank" rel="noopener noreferrer" data-lead-open="${id}"${to.copy ? html` data-copy="1"` : ''}>${to.label}</a>` : ''}<button type="button" class="chip${leadsOpened.has(id) ? ' ok' : ''}" data-lead="sent" data-id="${id}">Mark sent</button><button type="button" class="chip" data-lead="skip" data-id="${id}">Skip</button></div></article>`; })}</div>` : p('No messages waiting.')}
    <button type="button" class="btn" data-lead="more">${icon('spark')}Prepare more messages</button>
    ${p('The button opens the app with the message ready. You press send there, then tap Mark sent here so your count is right.')}`;
}

// ---------- deals ----------
function dealsScreen() {
  const s = stores.deals; load('deals');
  if (!s.data) return s.error ? html`${warn(s.error)}${refreshBar('deals')}` : skeleton();
  const deals = list(s.data.deals), by = (st) => deals.filter((d) => d.status === st);
  const totals = {}; by('paid').forEach((d) => { totals[d.currency] = num(totals[d.currency]) + num(d.deposit); });
  const card = (d) => { const link = safeLink(d.pay_link); return html`<article class="card"><div class="c-top"><b>${d.who}</b><span class="pill ${d.status === 'paid' ? 'ok' : ''}">${d.status === 'paid' ? 'Paid' : d.status === 'sent' ? 'Waiting' : 'Approved'}</span></div><small>${d.service}</small>
    <div class="amount"><b>${money(d.deposit, d.currency)}</b><span>deposit of ${money(d.amount, d.currency)}</span></div>
    <small>${d.status === 'paid' ? `Paid ${ago(d.paid_at)}` : `Quote approved ${ago(d.created_at)}`}</small>
    ${d.status === 'ready' ? html`<div class="acts"><button type="button" class="chip main" data-paylink="${d.id}">Make payment link</button></div>` : d.status === 'sent' && link ? html`<div class="acts"><button type="button" class="chip main" data-copylink="${link}">Copy payment link</button></div>` : ''}</article>`; };
  const group = (title, items) => (items.length ? html`${h(title)}<div class="cards">${items.map(card)}</div>` : '');
  return html`${refreshBar('deals')}${warn(s.error)}<section class="hero"><small>Deposits paid</small><h2>${Object.entries(totals).map(([c, n]) => money(n, c)).join(' + ') || money(0)}</h2><p>${by('paid').length} paid · ${by('sent').length} waiting · ${by('ready').length} approved, no link yet</p></section>
    ${group('Approved, needs a link', by('ready'))}${group('Waiting for payment', by('sent'))}${group('Paid', by('paid'))}${deals.length ? '' : p('No quotes yet.')}`;
}

// ---------- inbox ----------
function inboxScreen() {
  const s = stores.inbox; load('inbox');
  if (!s.data) return s.error ? html`${warn(s.error)}${refreshBar('inbox')}` : skeleton();
  const mails = list(s.data.list);
  return html`${refreshBar('inbox')}${warn(s.error)}${mails.length ? html`<div class="grp">${mails.map((m) => html`<button type="button" class="row mail${m.unread ? ' unread' : ''}" data-mail="${m.id}"><span class="ib" aria-hidden="true">${(String(m.who || '').match(/[\p{L}\p{N}]/u) || ['?'])[0].toUpperCase()}</span><span class="r-t"><b>${m.who}</b><span>${m.subject}</span><small>${m.snippet}</small></span><time>${ago(m.at)}</time></button>`)}</div>` : p('No recent emails.')}`;
}
async function openEmail(id) {
  const e = { id, mail: null, error: '', note: '', text: '', state: '', message: '', sendId: '', sentText: '' };
  email = e; go('email');
  try { e.mail = (await api(`/api/mail?id=${encodeURIComponent(id)}`)).mail; } catch (x) { e.error = x.message; }
  if (email === e) paint();
}
function emailScreen() {
  const e = email;
  if (!e) return html`${p('Open an email from the inbox.')}<button type="button" class="btn" data-go="inbox">Open Inbox</button>`;
  if (e.error) return warn(e.error);
  if (!e.mail) return skeleton();
  const m = e.mail, from = m.from || {};
  let reply;
  if (e.state === 'sent') reply = html`<div class="alert good"><div class="a-main"><b>Sent</b><span>Your reply went to ${from.email}.</span></div></div>`;
  else if (e.state === 'drafting' || e.state === 'sending') reply = html`<div class="alert"><div class="a-main"><b>${e.state === 'sending' ? 'Sending…' : 'Writing a draft…'}</b><span>${e.state === 'sending' ? 'Keep this page open.' : 'Nothing is sent.'}</span></div></div>`;
  else if (e.state === 'edit') reply = html`${warn(e.message)}<label class="lab" for="reply">Your reply</label><textarea id="reply" rows="10" maxlength="6000">${e.text}</textarea><div class="acts"><button type="button" class="chip" data-email="draft">New draft</button><button type="button" class="chip main" data-email="review">Review and send</button></div>`;
  else reply = html`${warn(e.message)}<label class="lab" for="note">What should the reply say? (optional)</label><input id="note" type="text" maxlength="300" value="${e.note}" placeholder="For example: offer a call on Tuesday"><div class="acts"><button type="button" class="chip main" data-email="draft">${icon('spark')}Draft a reply</button><button type="button" class="chip" data-email="own">Write my own</button></div>`;
  return html`<div class="cols"><section class="card"><b class="big">${m.subject}</b><small>${from.name ? `${from.name} · ` : ''}${from.email} · ${dayTime(m.date)}</small>${m.reply_to && m.reply_to !== from.email ? warn(`This email asks for replies at a different address (${m.reply_to}). Your reply goes to the sender, ${from.email}.`) : ''}<div class="mailtext">${m.text || 'This email has no text.'}</div></section><section class="reply">${reply}</section></div>`;
}
async function emailTap(what) {
  const e = email; if (!e) return;
  if (what === 'own') { e.state = 'edit'; e.message = ''; paint(); $('reply').focus(); return; }
  if (what === 'draft') {
    const before = e.state;
    e.state = 'drafting'; e.message = ''; paint(true);
    try { const j = await post('/api/mail', { op: 'draft', id: e.id, note: e.note }); e.text = j.text; e.message = j.warning || ''; e.state = 'edit'; } catch (x) { e.state = before; e.message = x.message; }
    paint(true); return;
  }
  const text = e.text.trim();
  if (text.length < 2) { toast('Write your reply first'); return; }
  // The same text keeps the same id, so pressing Send again after a lost connection cannot send it twice.
  if (e.sentText !== text) { e.sentText = text; e.sendId = randomId(); }
  const from = e.mail.from || {};
  if (!(await ask({ title: 'Send this reply?', text, yes: 'Send reply', facts: [['To', from.email], ['Subject', e.mail.subject]] }))) return;
  e.state = 'sending'; paint(true);
  try { await post('/api/mail', { op: 'send', id: e.id, body: text, send_id: e.sendId }); e.state = 'sent'; } catch (x) {
    e.state = 'edit';
    e.message = x.body.pending ? 'Not sure it went out. Check your Sent folder before you press Send again.' : x.message;
  }
  paint(true);
}
const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, '0')).join('');

// ---------- files ----------
function filesScreen() {
  const s = stores.files; load('files');
  if (!s.data) return s.error ? html`${warn(s.error)}${refreshBar('files')}` : skeleton();
  const files = list(s.data.files), used = num(s.data.used), budget = num(s.data.budget) || 1;
  return html`${refreshBar('files')}${warn(s.error)}<div class="cols"><div>${upload ? html`<div class="alert"><div class="a-main"><b>${upload.name}</b><span id="upText">${upload.text}</span>${bar(upload.pct, 'ok')}</div></div>` : html`<label class="drop"><input type="file" id="file">${icon('up')}<b>Choose a file</b><small>Up to ${bytes(s.data.max_file)}</small></label>`}</div>
    <div class="card"><div class="c-top"><b>Space used</b><span>${bytes(used)} of ${bytes(budget)}</span></div>${bar((used / budget) * 100)}<small>Everyone who can sign in sees the same files.</small></div></div>
    ${h('Files')}${files.length ? html`<div class="cards">${files.map((f) => html`<article class="card"><div class="c-top"><b>${f.name}</b><span class="pill">${bytes(f.size)}</span></div><small>${f.state === 'ready' ? `From ${f.by_email} · deleted ${dayTime(num(f.expires_at) * 1000)}` : f.state === 'deleting' ? 'Being deleted' : 'Upload not finished'}</small><div class="acts">${f.state === 'ready' ? html`<a class="chip main" href="/api/files/down?id=${encodeURIComponent(f.id)}" download>Download</a>` : ''}<button type="button" class="chip" data-delfile="${f.id}" data-name="${f.name}">Delete</button></div></article>`)}</div>` : p('No files waiting.')}`;
}
function putPart(url, blob, progress) {
  return new Promise((ok, no) => {
    const x = new XMLHttpRequest();
    x.open('PUT', url);
    x.setRequestHeader('Content-Type', 'application/octet-stream');
    x.upload.onprogress = (e) => progress(e.loaded);
    x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch { /* shown as status */ } if (x.status === 200 && j.ok) ok(); else no(new Error(j.error || `Upload stopped (${x.status})`)); };
    x.onerror = () => no(new Error('Connection lost'));
    x.send(blob);
  });
}
async function sendFile(file) {
  if (upload) return;
  if (!file.size) { toast('That file is empty'); return; }
  upload = { name: file.name, text: 'Starting…', pct: 0 };
  paint(true);
  const show = (sent) => {
    upload.pct = (sent / file.size) * 100; upload.text = `${Math.round(upload.pct)}% of ${bytes(file.size)}`;
    const el = $('upText'); if (el) { el.textContent = upload.text; el.parentNode.querySelector('[data-w]').style.width = `${pct(upload.pct)}%`; }
  };
  let id = '';
  try {
    const s = await post('/api/files', { op: 'start', name: file.name, size: file.size });
    id = s.id;
    for (let i = 0; i < s.parts; i++) {
      const from = i * s.part_size, url = `/api/files/part?id=${id}&part=${i}`, blob = file.slice(from, from + s.part_size);
      const step = (n) => show(Math.min(file.size, from + n));
      await putPart(url, blob, step).catch(() => putPart(url, blob, step));
    }
    await post('/api/files', { op: 'finish', id });
    toast('File is ready');
  } catch (e) {
    toast(`Not sent. ${e.message}`);
    if (id) await post('/api/files', { op: 'delete', id }).catch(() => {});
  }
  upload = null;
  await load('files', true); paint(true);
}

// ---------- money, goal, websites, automations ----------
function moneyScreen() {
  const m = part('money'); if (!m.on) return p('No reading yet. This fills in with the next update.');
  const open = list(m.open), page = safeLink(m.pay_page);
  const overdue = (d) => valid(d) && valid(d) < Date.now();
  return html`<div class="cols"><section class="hero"><small>This month</small><h2>${money(m.month)}</h2><p>${count(num(m.month_count), 'payment')}</p>${bars(m.series)}<div class="axis"><span>30 days ago</span><span>today</span></div></section>
    <div>${kv([['Today', `${money(m.today)} (${num(m.today_count)})`], ['This month', `${money(m.month)} (${num(m.month_count)})`], ['Last 30 days', `${money(m.last30)} (${num(m.last30_count)})`], ['Open requests', open.length ? `${open.length} · ${money(open.reduce((a, x) => a + num(x.amount), 0))}` : 'none']])}${page ? html`<a class="btn" href="${page}" target="_blank" rel="noopener noreferrer">Open my payment page</a>` : ''}</div></div>
    <div class="cols"><div>${h('Latest payments')}${list(m.recent).length ? lines(list(m.recent).map((x) => line(`${x.who} · ${money(x.amount)}`, `${dayTime(x.at)}${x.channel ? ` · ${x.channel}` : ''}`))) : p('No payments yet.')}</div>
    <div>${open.length ? html`${h('Open requests')}${lines(open.map((x) => line(`${x.who} · ${money(x.amount)}`, x.due ? `${overdue(x.due) ? 'Overdue since' : 'Due'} ${dayTime(x.due)}` : 'No due date', overdue(x.due) ? 'bad' : 'note')))}` : ''}</div></div>`;
}

const ROAD = 'M60 250C190 250 320 236 300 196C280 156 116 182 108 142C102 108 272 122 266 90C262 66 220 72 244 44';
function goalScreen() {
  const s = stores.goal; load('goal');
  if (!s.data) return s.error ? html`${warn(s.error)}${refreshBar('goal')}` : skeleton();
  const g = s.data, target = num(g.target), got = num(g.received), share = target ? Math.min(1, got / target) : 0;
  const habits = list(g.habits).slice(0, 6), days = g.days && typeof g.days === 'object' ? g.days : {};
  const ticked = (day, key) => !!(Object.hasOwn(days, day) && days[day] && Object.hasOwn(days[day], key) && days[day][key]);
  const week = [6, 5, 4, 3, 2, 1, 0].map((b) => ({ key: dayKey(b), name: fmt(`${dayKey(b)}T12:00:00Z`, { weekday: 'short', timeZone: 'UTC' }) }));
  const r = reading();
  const next = r.cards ? ['leads', `Send ${count(r.cards, 'message')}`, 'Open Leads'] : num(part('inbox').unread) ? ['inbox', 'Answer your emails', 'Open Inbox'] : ['deals', 'Check your open quotes', 'Open Deals'];
  return html`<div class="cols"><section class="road"><svg viewBox="0 0 360 270" role="img" aria-label="${money(got)} of ${money(target)} received"><path class="hill" d="M-10 230L60 150 100 178 244 40 312 138 342 122 372 180V270H-10Z"/><path class="ghost" d="${ROAD}"/><path class="done" id="road" d="${ROAD}" pathLength="100" stroke-dasharray="${(share * 100).toFixed(2)} 200"/><path class="pole" d="M244 44V14"/><path class="flag" d="M244 14h24l-7 7 7 7h-24z"/><circle class="me" id="me" r="9" cx="60" cy="250" data-share="${share}"/><text x="230" y="26" text-anchor="end" class="big">${money(target, undefined, true)}</text></svg><p><b>${money(got)}</b> received · ${(share * 100).toFixed(1)}% of ${g.title || 'your goal'}</p></section>
    <div><section class="hero"><small>Do this next</small><h2>${next[1]}</h2><button type="button" class="btn main" data-go="${next[0]}">${next[2]}</button></section>
    <section class="card habits"><div class="c-top"><b>Today</b><small>${habits.filter((x) => ticked(dayKey(), x.key)).length} of ${habits.length} done</small></div>${habits.map((x) => { const on = ticked(dayKey(), x.key); return html`<button type="button" class="habit${on ? ' on' : ''}" data-habit="${x.key}" aria-pressed="${on}"><i>${icon('check')}</i>${x.label}</button>`; })}
    <div class="week" role="img" aria-label="Habits done in the last 7 days">${week.map((d) => { const n = habits.filter((x) => ticked(d.key, x.key)).length; return html`<span class="${n && n === habits.length ? 'full' : n ? 'some' : ''}"><i></i>${d.name}</span>`; })}</div></section></div></div>`;
}
async function tick(key) {
  const days = stores.goal.data.days || (stores.goal.data.days = {}), day = dayKey(), d = days[day] || (days[day] = {}), done = !d[key];
  d[key] = done ? 1 : 0; paint(true);
  try { await post('/api/goals', { day, key, done }); } catch (e) { d[key] = done ? 0 : 1; paint(true); toast(`Not saved. ${e.message}`); }
}

function sitesScreen() {
  const r = reading(); if (!r.sites.on) return p('No reading yet. This fills in with the next update.');
  return r.all.length ? lines(r.all.map((s) => line(s.name, `${s.up === true ? 'Opens for visitors' : 'Not opening for visitors'}${s.ms ? ` · ${num(s.ms)} ms` : ''} · checked ${ago(s.checked_at)}`, s.up === true ? '' : 'bad'))) : p('No websites in the feed.');
}
function botsScreen() {
  const r = reading(); if (!r.bots.on) return p('No reading yet. This fills in with the next update.');
  return html`${kv([['Running', r.running], ['Failed today', r.failed], ['Last update', ago(r.bots.updated_at)]])}${r.failed ? html`${h('Failed today')}<div class="cards">${list(r.bots.failed).map((b) => html`<article class="card"><div class="c-top"><b>${b.name}</b><span class="pill bad">${count(num(b.count), 'failure')}</span></div><small>${b.step ? `Stopped at "${b.step}" · ` : ''}${dayTime(b.last_at)}</small>${b.error ? html`<pre>${b.error}</pre>` : ''}<small>Last worked ${b.last_ok ? ago(b.last_ok) : 'unknown'}</small></article>`)}</div>` : p('No failures today.')}`;
}
function logScreen() { load('inbox'); const ev = events(); return ev.length ? html`<ol class="log">${ev.slice(0, 40).map(logRow)}</ol>` : p('Nothing yet.'); }

const VIEWS = { home: homeScreen, leads: leadsScreen, deals: dealsScreen, inbox: inboxScreen, email: emailScreen, files: filesScreen, money: moneyScreen, goal: goalScreen, sites: sitesScreen, bots: botsScreen, needs: needsScreen, log: logScreen };

// ---------- painting ----------
let painted = '';
function body() {
  if (signedOut) return html`<div class="alert amber"><div class="a-main"><b>Your sign-in ended</b><span>Your numbers are hidden.</span></div><div class="acts"><button type="button" class="chip main" data-signin="1">Sign in again</button></div></div>`;
  if (!feed) return feedError ? html`<div class="alert amber"><div class="a-main"><b>Can't reach your numbers</b><span>${feedError}</span></div></div>` : skeleton();
  const w = SCREENS[screen].what;
  return html`${feedError ? warn(`Not refreshed: ${feedError}`) : ''}${w ? html`<p class="what">${w}</p>` : ''}${VIEWS[screen]()}`;
}
function selectorOf(el) {
  if (!el || !$('main').contains(el)) return '';
  if (el.id) return `#${CSS.escape(el.id)}`;
  return [...el.attributes].filter((a) => a.name.startsWith('data-')).map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join('');
}
// Redraws the screen only if something changed. Keeps the keyboard focus, opened messages and anything being typed.
function paint(force) {
  header();
  const main = $('main'), active = document.activeElement;
  if (!force && active && main.contains(active) && /^(INPUT|TEXTAREA)$/.test(active.tagName) && active.type !== 'file') return;
  const next = body().toString();
  if (next === painted) return;
  const focus = selectorOf(active), open = [...main.querySelectorAll('details[open]')].map((d) => d.dataset.k);
  painted = next;
  main.innerHTML = next;
  main.querySelectorAll('details').forEach((d) => { d.open = open.includes(d.dataset.k); });
  main.querySelectorAll('[data-w]').forEach((i) => { i.style.width = `${pct(i.dataset.w)}%`; });
  const me = $('me'), road = $('road');
  if (me && road) { const at = road.getPointAtLength(road.getTotalLength() * num(me.dataset.share)); me.setAttribute('cx', at.x); me.setAttribute('cy', at.y); }
  if (focus) { const el = main.querySelector(focus); if (el) el.focus({ preventScroll: true }); }
}
function header() {
  const s = SCREENS[screen], tab = s.parent || screen;
  $('title').textContent = screen === 'home' && feed ? cfg().name : s.title;
  document.title = `${s.title} · Command Center`;
  $('sub').textContent = signedOut ? 'Signed out' : feed ? `${fmt(Date.now(), { weekday: 'long', day: 'numeric', month: 'short' })} · updated ${ago(feedAt)}` : feedError ? 'Offline' : 'Connecting';
  $('back').hidden = !s.parent;
  const n = feed ? needs().length : 0;
  setHtml($('bell'), html`${icon('bell')}${n ? html`<b class="badge">${n > 9 ? '9+' : n}</b>` : ''}`);
  $('bell').setAttribute('aria-label', n ? `${count(n, 'alert')}` : 'No alerts');
  const unread = num(part('inbox').unread);
  setHtml($('tabs'), html`<span class="brand"><img src="/img/icon.svg" alt="" width="34" height="34">Command Center</span>${TABS.map(([k, name, ic]) => html`<a href="#${k}" data-tab="${k}"${k === tab ? html` aria-current="page"` : ''}>${icon(ic)}<span>${name}</span>${k === 'inbox' && unread ? html`<b class="badge">${unread > 99 ? '99+' : unread}</b>` : ''}</a>`)}`);
}
function setHtml(el, content) {
  const s = content.toString();
  if (el._html === s) return;
  const at = el.contains(document.activeElement) ? document.activeElement.dataset.tab : '';
  el._html = s; el.innerHTML = s;
  if (at) el.querySelector(`[data-tab="${at}"]`).focus();
}

function show(k) {
  screen = Object.hasOwn(SCREENS, k) ? k : 'home';
  $('main').classList.remove('in'); painted = '';
  paint(true);
  void $('main').offsetWidth; $('main').classList.add('in');
  window.scrollTo(0, 0);
}
function go(k) {
  if (k === screen) { window.scrollTo(0, 0); return; }
  history.pushState(null, '', `#${k}`); depth += 1;
  show(k); $('title').focus({ preventScroll: true });
}
window.addEventListener('popstate', () => { depth = Math.max(0, depth - 1); show(location.hash.slice(1)); });

let toastTimer = 0, undo = null;
function toast(text, onUndo) {
  clearTimeout(toastTimer); undo = onUndo || null;
  $('toastText').textContent = text; $('toastUndo').hidden = !undo; $('toast').hidden = false;
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 6000);
}

// The pop-up before anything that sends or deletes. Resolves true only on the main button.
function ask({ title, text, yes, facts = [], danger }) {
  $('sheetTitle').textContent = title; $('sheetText').textContent = text; $('sheetYes').textContent = yes;
  $('sheetYes').className = `btn ${danger ? 'danger' : 'main'}`;
  $('sheetFacts').hidden = !facts.length;
  $('sheetFacts').innerHTML = facts.map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`).join('');
  const d = $('sheet'); d.returnValue = ''; d.showModal();
  return new Promise((done) => { d.addEventListener('close', () => done(d.returnValue === 'yes'), { once: true }); });
}

async function copy(text, done) {
  try { await navigator.clipboard.writeText(text); toast(done); } catch { toast('Copying is blocked here. Select the text by hand.'); }
}

// ---------- actions ----------
async function lead(op, id, btn) {
  btn.disabled = true;
  try {
    await post('/api/leads', op === 'more' ? { op } : { op, id });
    if (op === 'more') { toast('Preparing more. They appear here when ready.'); setTimeout(loadFeed, 3000); } else {
      leadsDone.set(id, op); paint(true);
      toast(op === 'sent' ? 'Marked sent' : 'Skipped', async () => {
        try { await post('/api/leads', { op: 'undo', id }); leadsDone.delete(id); await loadFeed(); toast('Back in your list'); } catch (e) { toast(e.message); }
      });
    }
  } catch (e) { toast(e.message); }
  btn.disabled = false;
}
async function hide(action, id) {
  try {
    await post('/api/act', action === 'showall' ? { action } : { action, id });
    await loadFeed();
    if (action === 'showall') toast('Hidden alerts are back');
    else if (action !== 'undo') toast(action === 'done' ? 'Hidden for 24 h' : 'Back tomorrow', () => hide('undo', id));
  } catch (e) { toast(e.message); }
}
async function paylink(id, btn) {
  const d = list(stores.deals.data.deals).find((x) => String(x.id) === id); if (!d) return;
  if (!(await ask({ title: 'Make a payment link?', text: 'The link is made for the deposit in the approved quote. Nothing is sent to the client.', yes: 'Make the link', facts: [['Client', d.who], ['Deposit', money(d.deposit, d.currency)], ['For', d.service]] }))) return;
  btn.disabled = true;
  try { await post('/api/deals', { op: 'paylink', id }); toast('Payment link ready. Copy it below.'); } catch (e) { toast(e.message); }
  await load('deals', true); paint(true);
}
async function removeFile(id, name) {
  if (!(await ask({ title: 'Delete this file?', text: `${name} is deleted for everyone who can sign in.`, yes: 'Delete', danger: true }))) return;
  try { await post('/api/files', { op: 'delete', id }); toast('Deleted'); } catch (e) { toast(e.message); }
  await load('files', true); paint(true);
}

document.addEventListener('click', (e) => {
  const at = (sel) => e.target.closest(sel);
  let el;
  if (at('#sheetNo')) $('sheet').close();
  else if (at('#sheetYes')) $('sheet').close('yes');
  else if (at('#toastUndo')) { const f = undo; $('toast').hidden = true; undo = null; if (f) f(); }
  else if (at('#refresh')) { loadFeed(); if (stores[screen]) load(screen, true); }
  else if (at('#back')) { if (depth > 0) history.back(); else { history.replaceState(null, '', `#${SCREENS[screen].parent}`); show(SCREENS[screen].parent); } }
  else if (at('[data-signin]')) location.reload();
  else if ((el = at('[data-tab]'))) { e.preventDefault(); go(el.dataset.tab); }
  else if ((el = at('[data-go]'))) go(el.dataset.go);
  else if ((el = at('[data-act]'))) hide(el.dataset.act, el.dataset.id);
  else if ((el = at('[data-reload]'))) { load(el.dataset.reload, true); paint(true); }
  else if ((el = at('[data-lead]'))) lead(el.dataset.lead, el.dataset.id, el);
  else if ((el = at('[data-lead-open]'))) {
    leadsOpened.add(el.dataset.leadOpen);
    const c = openLeads().find((x) => String(x.id) === el.dataset.leadOpen);
    if (el.dataset.copy && c) copy(String(c.message), 'Message copied. Paste it in the chat.');
    setTimeout(() => paint(true), 500);
  } else if ((el = at('[data-paylink]'))) paylink(el.dataset.paylink, el);
  else if ((el = at('[data-copylink]'))) copy(el.dataset.copylink, 'Payment link copied');
  else if ((el = at('[data-mail]'))) openEmail(el.dataset.mail);
  else if ((el = at('[data-email]'))) emailTap(el.dataset.email);
  else if ((el = at('[data-delfile]'))) removeFile(el.dataset.delfile, el.dataset.name);
  else if ((el = at('[data-habit]'))) tick(el.dataset.habit);
});
document.addEventListener('input', (e) => { if (email && e.target.id === 'reply') email.text = e.target.value; if (email && e.target.id === 'note') email.note = e.target.value; });
document.addEventListener('change', (e) => { if (e.target.id === 'file' && e.target.files[0]) sendFile(e.target.files[0]); });
document.addEventListener('visibilitychange', () => { clearTimeout(timer); if (!document.hidden && !signedOut) loadFeed(); });
window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });

setHtml($('back'), icon('back'));
setHtml($('refresh'), icon('refresh'));
show(location.hash.slice(1));
setInterval(header, 20000);
loadFeed().then(() => { load('deals'); load('goal'); load('inbox'); });
