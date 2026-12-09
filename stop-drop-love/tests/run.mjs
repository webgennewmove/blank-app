// Regression suite for Stop, Drop & Love.
//   node tests/run.mjs http://localhost:8787            everything (static + API + UI)
//   node tests/run.mjs http://localhost:8787 --api      static + API only (fast, no browser)
//   node tests/run.mjs http://localhost:8787 --ui       UI only
//   --only <regex>                                      run tests whose name matches
// Prints a pass/fail table and exits non-zero on any failure. Every test unpairs the couples it creates.
import { readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { client, runTests, read, ROOT } from './lib.mjs';
import { apiTests } from './api.mjs';

const args = process.argv.slice(2), base = args.find(x => /^https?:/.test(x)) || 'http://localhost:8787';
const onlyI = args.indexOf('--only'), filter = onlyI >= 0 ? new RegExp(args[onlyI + 1], 'i') : null;
const wantApi = !args.includes('--ui'), wantUi = !args.includes('--api');

const staticTests = [{ suite: 'static', name: 'syntax: src/*.js, public/*.js, index.html inline script', fn: async check => {
  for (const dir of ['src', 'public']) for (const f of readdirSync(join(ROOT, dir)).filter(f => f.endsWith('.js') && f !== 'assets.js')) {
    let ok = true, msg = ''; try { execFileSync(process.execPath, ['--check', join(ROOT, dir, f)], { stdio: 'pipe' }); } catch (e) { ok = false; msg = String(e.stderr).split('\n').slice(0, 4).join(' '); }
    check(ok, `${dir}/${f} parses`, msg);
  }
  const html = read('public/index.html'), scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  scripts.forEach((s, i) => { let ok = true, msg = ''; try { new Function(s); } catch (e) { ok = false; msg = e.message; } check(ok, `index.html inline script #${i + 1} parses`, msg); });
  const ids = [...html.replace(/<script[\s\S]*?<\/script>/g, "").matchAll(/\bid="([A-Za-z][\w-]*)"/g)].map(m => m[1]), dup = [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))];
  check(!dup.length, 'no duplicate static element ids in index.html', dup.join(','));
} }];

const results = [];
const call = client(base);
if (wantApi) {
  results.push(...await runTests(staticTests, { filter }));
  const ping = await call('', '/vapid');
  if (ping.st !== 200) { console.error(`Server not reachable at ${base} (${ping.error || ping.st}). Start it with: npx wrangler dev --port <PORT>`); process.exit(2); }
  results.push(...await runTests(apiTests(call), { filter }));
}
if (wantUi) {
  const { uiTests } = await import('./ui.mjs');
  results.push(...await uiTests(base, filter));
}

const pad = (s, n) => String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s).padEnd(n);
console.log('\n' + pad('RESULT', 7) + pad('SUITE', 8) + pad('TEST', 72) + pad('CHECKS', 8) + 'MS');
console.log('-'.repeat(100));
for (const r of results) console.log(pad(r.ok ? 'PASS' : 'FAIL', 7) + pad(r.suite, 8) + pad(r.name, 72) + pad(r.checks, 8) + r.ms);
const bad = results.filter(r => !r.ok);
console.log('-'.repeat(100));
console.log(`${results.length - bad.length}/${results.length} passed`);
for (const r of bad) { console.log(`\nFAIL [${r.suite}] ${r.name}`); r.failed.forEach(f => console.log('  x ' + f)); if (r.err) console.log('  ! ' + r.err); }
process.exit(bad.length ? 1 : 0);
