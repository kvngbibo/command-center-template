// GET: the deals list. POST { op: 'paylink', id }: make the payment link for one deal.
// The browser only names the deal. The amount and currency are read again from the backend here,
// so a changed page or a forged request cannot change what a client is asked to pay.
import { call, fail, isId, out, readJson, signedIn } from '../_lib/http.js';
import { payLinkHost } from '../_lib/config.js';

const MAX_AMOUNT = 1e9;

export const onRequestGet = signedIn(async ({ env }) => {
  const r = await call(env, 'DEALS');
  if (r.response) return r.response;
  return out(200, { ok: true, deals: Array.isArray(r.data.deals) ? r.data.deals : [] });
});

function checkedLink(link, host) {
  try {
    const u = new URL(String(link));
    return u.protocol === 'https:' && u.host === host && !u.username && !u.password ? u.toString() : null;
  } catch { return null; }
}

export const onRequestPost = signedIn(async ({ request, env, data }) => {
  const b = await readJson(request);
  if (!b || b.op !== 'paylink' || !isId(b.id)) return fail(400, 'bad request');
  const host = payLinkHost(env);
  if (!host) return fail(503, 'PAY_LINK_HOST is missing or not a host name');

  const list = await call(env, 'DEALS');
  if (list.response) return list.response;
  const deal = (Array.isArray(list.data.deals) ? list.data.deals : []).find((d) => d && d.id === b.id);
  if (!deal) return fail(404, 'That deal does not exist');
  if (deal.status === 'sent' && checkedLink(deal.pay_link, host)) return out(200, { ok: true, url: checkedLink(deal.pay_link, host) });
  if (deal.status !== 'ready') return fail(409, 'That deal is not waiting for a payment link');
  if (typeof deal.deposit !== 'number' || !(deal.deposit > 0) || deal.deposit > MAX_AMOUNT || !/^[A-Z]{3}$/.test(deal.currency)) {
    return fail(422, 'The approved quote has no valid deposit');
  }

  const r = await call(env, 'PAYLINK', { body: { deal_id: deal.id, amount: deal.deposit, currency: deal.currency, by: data.who } });
  if (r.response) return r.response;
  const url = checkedLink(r.data.url, host);
  return url ? out(200, { ok: true, url }) : fail(502, 'The payment link did not come from PAY_LINK_HOST, so it was not shown');
});
