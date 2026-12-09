// Shared helpers for the regression suite. No dependencies beyond Node 18+ (fetch) and Playwright for the UI part.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');   // stop-drop-love/
export const read = p => readFileSync(join(ROOT, p), 'utf8');
export const exists = p => existsSync(join(ROOT, p));
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const today = () => new Date().toISOString().slice(0, 10);

// One API call. Always resolves: { st, ...json }.
export function client(base) {
  const B = base.replace(/\/$/, '') + '/api';
  return async (tok, path, body) => {
    try {
      const r = await fetch(B + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', 'x-token': tok || '' }, body: body ? JSON.stringify(body) : undefined });
      return { st: r.status, ...(await r.json().catch(() => ({}))) };
    } catch (e) { return { st: 0, error: 'network', msg: e.message }; }
  };
}

// Creates a fresh couple, runs fn, and always unpairs in finally (and clears the partner's "gone" marker).
export async function withPair(call, fn, names = ['QA Ann', 'QA Ben']) {
  const A = await call('', '/start', { name: names[0] });
  if (!A.token) throw new Error('start failed: ' + JSON.stringify(A));
  let J = {};
  try {
    J = await call('', '/join', { invite: A.invite, name: names[1] });
    if (!J.token) throw new Error('join failed: ' + JSON.stringify(J));
    return await fn({ a: A.token, b: J.token, invite: A.invite });
  } finally {
    await call(A.token, '/leave', {});
    if (J.token) await call(J.token, '/state');   // consumes the "gone" marker so nothing is left behind
  }
}

// A tiny assertion collector: a test passes when every check passed and nothing threw.
export function checker() {
  const list = [];
  const check = (cond, msg, extra) => { list.push({ ok: !!cond, msg: msg + (cond || extra === undefined ? '' : ` [got ${typeof extra === 'string' ? extra : JSON.stringify(extra)}]`) }); return !!cond; };
  return { check, list };
}

export async function runTests(tests, { filter, log = true } = {}) {
  const out = [];
  for (const t of tests) {
    if (filter && !filter.test(t.name)) continue;
    const { check, list } = checker(), t0 = Date.now();
    let err = null;
    try { await t.fn(check); } catch (e) { err = e; }
    const failed = list.filter(x => !x.ok);
    const row = { suite: t.suite, name: t.name, ok: !err && !failed.length, checks: list.length, failed: failed.map(x => x.msg), err: err ? (err.stack || String(err)).split('\n').slice(0, 3).join(' | ') : null, ms: Date.now() - t0 };
    out.push(row);
    if (log) {
      console.log(`${row.ok ? 'PASS' : 'FAIL'}  [${t.suite}] ${t.name} (${row.checks} checks, ${row.ms} ms)`);
      for (const f of row.failed) console.log('        x ' + f);
      if (row.err) console.log('        ! ' + row.err);
    }
  }
  return out;
}

// The ARCADE registry and plausible score LIMITS, read from the source so new games are picked up automatically.
export function arcadeSource() {
  const src = read('src/arcade.js');
  const lim = src.match(/const LIMITS\s*=\s*(\{[^;]*\})\s*;/);
  let LIMITS = {};
  if (lim) LIMITS = Function('return (' + lim[1] + ')')();
  return { src, LIMITS };
}
