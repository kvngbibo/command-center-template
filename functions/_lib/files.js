// File sharing: D1 keeps the list and the storage budget, KV keeps the bytes in 10 MB parts for 24 hours.
import { fail, signedIn } from './http.js';

export const PART = 10 * 1024 * 1024;       // KV allows 25 MiB per value
export const MAX_FILE = 200 * 1024 * 1024;
export const BUDGET = 900 * 1024 * 1024;    // the free KV plan holds 1 GB
export const MAX_FILES = 20;
export const KEEP = 24 * 3600;              // seconds

export const now = () => Math.floor(Date.now() / 1000);
export const partKey = (id, i) => `f:${id}:${i}`;
export const isFileId = (v) => typeof v === 'string' && /^[a-f0-9]{32}$/.test(v);
export const partSize = (size, parts, i) => (i < parts - 1 ? PART : size - PART * (parts - 1));

export const withStorage = (handler) => signedIn((ctx) => (ctx.env.DB && ctx.env.FILES ? handler(ctx) : fail(503, 'File storage is not connected (DB and FILES bindings)')));

export function cleanName(v) {
  const s = String(v).normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff\\/:*?"<>|]/g, '_').replace(/^[.\s]+/, '').trim();
  return Array.from(s).slice(-100).join('').toWellFormed() || 'file';
}
