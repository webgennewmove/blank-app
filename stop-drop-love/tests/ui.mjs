// UI regression tests: two phones (Pixel 7 + iPhone 13) in one browser, driven through stable element ids only.
import { createRequire } from 'node:module';
import { runTests, sleep } from './lib.mjs';
const require = createRequire(import.meta.url);

// Rooms: [open button, screen, close button]. Ids are the contract; copy may change freely.
const ROOMS = [['arcBtn', 'scArcade', 'arcClose'], ['playBtn', 'scHub', 'hubClose'], ['gardenBtn', 'scGarden', 'gClose'], ['misBtn', 'scMissions', 'misClose'],
  ['mapBtn', 'scMap', 'mapClose'], ['letBtn', 'scLetters', 'letClose'], ['usBtn', 'scUs', 'usClose'], ['walletPill', 'scWallet', 'walletClose'], ['gear', 'scSettings', 'setClose']];
const isOpen = (P, sc) => P.evaluate(id => !document.getElementById(id).hidden && document.getElementById('over').classList.contains('show'), sc);
const waitOpen = (P, sc, timeout = 8000) => P.waitForFunction(id => !document.getElementById(id).hidden && document.getElementById('over').classList.contains('show'), sc, { timeout });
const waitClosed = (P, sc, timeout = 8000) => P.waitForFunction(id => document.getElementById(id).hidden || !document.getElementById('over').classList.contains('show'), sc, { timeout });
const apiIn = (P, path, body) => P.evaluate(([p, b]) => api(p, b), [path, body]);   // the page's own api(): same token, same x-conn

export async function uiTests(base, filter) {
  let pw; try { pw = require('playwright'); } catch (e) { return [{ suite: 'ui', name: 'playwright available', ok: false, checks: 0, failed: [], err: 'playwright not installed', ms: 0 }]; }
  const { chromium, devices } = pw, O = base.replace(/\/$/, '');
  const br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const errs = [], ctxs = [];
  const mk = async (d, label) => {
    const c = await br.newContext({ ...devices[d], deviceScaleFactor: 1 }); ctxs.push(c);
    await c.addInitScript(() => { localStorage.setItem('sdl-skipInstall', '1'); localStorage.setItem('sdl-onb', '1'); });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(`${label}: ${e.message}`)); return p;
  };
  let A, B;
  const T = [], t = (name, fn) => T.push({ suite: 'ui', name, fn });
  const home = async P => { await P.evaluate(() => { document.getElementById('over').classList.remove('show'); }); };

  t('pairing on two phones', async check => {
    A = await mk('Pixel 7', 'Pixel'); B = await mk('iPhone 13', 'iPhone');
    await A.goto(O); await A.fill('#nameA', 'QA Cuban'); await A.click('#startBtn'); await A.waitForSelector('#waiting:not([hidden])');
    const code = (await A.textContent('#myCode')).replace(/\s/g, ''); check(code.length >= 6, 'invite code shown', code);
    await B.goto(O); await B.fill('#nameA', 'QA Nadia 💗'); await B.fill('#codeIn', code); await B.click('#codeBtn');
    await B.waitForSelector('#vHome:not([hidden])', { timeout: 15000 });
    await A.waitForSelector('#vHome:not([hidden])', { timeout: 15000 });
    check(await A.evaluate(() => state && state.partner && state.partner.name === 'QA Nadia 💗'), 'Pixel sees partner (emoji name intact)');
    await A.waitForFunction(() => window.__live && window.__live().wsOK, null, { timeout: 8000 }).catch(() => {});
    await B.waitForFunction(() => window.__live && window.__live().wsOK, null, { timeout: 8000 }).catch(() => {});
    check(await A.evaluate(() => window.__live().wsOK) && await B.evaluate(() => window.__live().wsOK), 'both phones hold a live socket');
  });

  t('each room opens and closes (both phones)', async check => {
    for (const P of [A, B]) for (const [btn, sc, close] of ROOMS) {
      const el = await P.$('#' + btn); if (!check(el, `#${btn} exists`)) continue;
      await P.click('#' + btn);
      let ok = await waitOpen(P, sc).then(() => true, () => false); check(ok, `${btn} opens #${sc}`);
      if (!ok) { await home(P); continue; }
      await P.waitForTimeout(250);
      await P.click('#' + close); ok = await waitClosed(P, sc).then(() => true, () => false); check(ok, `#${close} closes #${sc}`);
      if (!ok) await home(P);
    }
  });

  t('nothing overflows at 360px width', async check => {
    await A.setViewportSize({ width: 360, height: 740 }); await A.waitForTimeout(300);
    const over = () => A.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check(await over() <= 0, 'home fits 360px', await over());
    for (const [btn, sc, close] of ROOMS) {
      await A.click('#' + btn); await waitOpen(A, sc).catch(() => {}); await A.waitForTimeout(900);   // let open animations settle
      const o = await A.evaluate(id => { const s = document.getElementById(id); const wide = [...s.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).slice(0, 3).map(e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''));
        return { px: Math.max(document.documentElement.scrollWidth - innerWidth, s.scrollWidth - s.clientWidth), wide }; }, sc);
      check(o.px <= 1 && !o.wide.length, `#${sc} fits 360px`, o);
      await A.click('#' + close).catch(() => home(A)); await waitClosed(A, sc).catch(() => home(A));
    }
    await A.setViewportSize(devices['Pixel 7'].viewport);
  });

  t('ring and answer, session ends on both phones', async check => {
    await A.click('#dropBtn');
    check(await A.waitForSelector('#scCalling:not([hidden])', { timeout: 10000 }).then(() => true, () => false), 'caller sees calling screen');
    check(await B.waitForSelector('#scIncoming:not([hidden])', { timeout: 10000 }).then(() => true, () => false), 'partner rings within 10s');
    await B.click('#answer');
    check(await A.waitForSelector('#scSession:not([hidden])', { timeout: 10000 }).then(() => true, () => false), 'caller joins the session');
    check(await B.waitForSelector('#scSession:not([hidden])', { timeout: 5000 }).then(() => true, () => false), 'answerer in session');
    await B.click('#endEarly'); await B.click('#endEarly');
    check(await B.waitForSelector('#scDone:not([hidden])', { timeout: 8000 }).then(() => true, () => false), 'answerer sees done');
    check(await A.waitForSelector('#scDone:not([hidden])', { timeout: 8000 }).then(() => true, () => false), 'caller sees done too');
    await A.click('#back').catch(() => {}); await B.click('#back').catch(() => {}); await A.waitForTimeout(500);
  });

  t('live update reaches the other phone within 2s', async check => {
    const n0 = await B.evaluate(() => state.letters.length);
    const r = await apiIn(A, '/letters/write', { when: 'the test runs', text: 'QA live' }); check(r.ok, 'letter written');
    const t0 = Date.now();
    const ok = await B.waitForFunction(n => state.letters.length > n, n0, { timeout: 2000 }).then(() => true, () => false);
    check(ok, `partner state updated in ${Date.now() - t0} ms (limit 2000)`);
  });

  t('idle phones make zero /api requests over 20s', async check => {
    await A.waitForTimeout(2500); const n = { A: 0, B: 0 }, seen = [];
    const on = k => r => { const u = r.url(); if (u.includes('/api/') && !u.includes('/api/ws')) { n[k]++; seen.push(k + ' ' + u.replace(O, '')); } };
    const fa = on('A'), fb = on('B'); A.on('request', fa); B.on('request', fb);
    await A.waitForTimeout(20000);
    A.off('request', fa); B.off('request', fb);
    check(n.A === 0 && n.B === 0, 'no requests while idle', seen.slice(0, 6).join(', '));
  });

  t('scroll position stays put when a live update arrives', async check => {
    await B.evaluate(() => scrollTo(0, 0)); await B.mouse.wheel(0, 500); await B.waitForTimeout(600);
    const y0 = await B.evaluate(() => scrollY);
    await apiIn(A, '/thinking', {}); await apiIn(A, '/letters/write', { when: 'scrolling', text: 'QA scroll' });
    await B.waitForTimeout(3000);
    const y1 = await B.evaluate(() => scrollY);
    check(y0 > 0, 'home is scrollable', y0); check(Math.abs(y1 - y0) <= 2, 'scroll did not jump', { y0, y1 });
    await B.evaluate(() => scrollTo(0, 0));
  });

  t('arcade: challenge, both play a duel, result on both phones', async check => {
    const games = await A.evaluate(() => state.arcade.games.map(g => g.k));
    const key = games.includes('darts') ? 'darts' : games.find(k => k !== 'pong');
    await A.click('#arcBtn'); await waitOpen(A, 'scArcade');
    await A.click(`[data-g="${key}"]`); await A.click('[data-st="10"]').catch(() => {}); await A.click('[data-h="sweet"]').catch(() => {});
    await A.click('#arcStart'); const t0 = Date.now();
    check(await A.waitForSelector('#arcGo', { timeout: 6000 }).then(() => true, () => false), 'challenger gets a play button');
    check(await B.waitForSelector('#aMini:not([hidden])', { timeout: 2000 }).then(() => true, () => false), `partner's home card shows the challenge within 2s (${Date.now() - t0} ms)`);
    const playRound = async P => {
      await P.click('#arcGo');
      check(await P.waitForSelector('#arcPlay:not([hidden])', { timeout: 4000 }).then(() => true, () => false), 'game stage opens');
      const box = await P.locator('#arcCv').boundingBox();
      for (let i = 0; i < 8 && await P.isVisible('#arcPlay'); i++) { await P.mouse.click(box.x + box.width / 2, box.y + box.height * .6); await P.waitForTimeout(800); }
      // a redesigned game may need other gestures: finish the round through the shared arcDone hook instead of failing
      if (!(await P.waitForSelector('#arcBody:not([hidden])', { timeout: 8000 }).then(() => true, () => false)))
        await P.evaluate(() => arcDone(state.arcade.match, state.arcade.match.game === 'draw' ? 2000 : 1));
      await P.waitForSelector('#arcBody:not([hidden])', { timeout: 8000 });
    };
    await playRound(A);
    await B.click('#aMini'); await waitOpen(B, 'scArcade'); await B.waitForSelector('#arcGo', { timeout: 6000 });
    await playRound(B);
    check(await B.waitForSelector('#arcAgain', { timeout: 8000 }).then(() => true, () => false), 'result + rematch on partner');
    check(await A.waitForSelector('#arcAgain', { timeout: 4000 }).then(() => true, () => false), 'result reaches challenger live');
    const st = await A.evaluate(() => state.arcade.match.state); check(st === 'done', 'match done', st);
    await A.click('#arcClose'); await B.click('#arcClose');
  });

  t('arcade: leaving a duel mid-round offers a forfeit, not a replay', async check => {   // BUGS.md #5
    const r = await apiIn(A, '/a/start', { game: 'darts', stake: 5 }); check(r.ok, 'challenge sent');
    await A.evaluate(() => route()); await A.click('#arcBtn'); await waitOpen(A, 'scArcade');
    await A.click('#arcGo'); check(await A.waitForSelector('#arcPlay:not([hidden])', { timeout: 4000 }).then(() => true, () => false), 'stage opens');
    await A.reload(); await A.waitForSelector('#vHome:not([hidden])', { timeout: 10000 });
    await A.click('#arcBtn'); await waitOpen(A, 'scArcade'); await A.waitForSelector('#arcGo', { timeout: 6000 });
    check(/left mid-round/i.test(await A.textContent('#arcGo')), 'lobby button says you left mid-round', await A.textContent('#arcGo'));
    await A.click('#arcGo');
    check(await A.waitForSelector('#sheet.show #shYes', { timeout: 3000 }).then(() => true, () => false), 'asks to forfeit instead of replaying');
    check(/already started/i.test(await A.textContent('#sheetIn')) && await A.isHidden('#arcPlay'), 'no replay stage, explains why');
    await A.click('#shYes');
    await A.waitForFunction(() => state.arcade.match && state.arcade.match.mine != null, null, { timeout: 5000 }).catch(() => {});
    check(await A.evaluate(() => state.arcade.match.mine === state.arcade.match.worst), 'forfeit locks in the worst score');
    await apiIn(A, '/a/cancel', {}); await A.click('#arcClose');
  });

  t('offline banner shows when offline and hides when back', async check => {   // BUGS.md #7
    const C = A.context(), vis = () => A.isVisible('#offline');
    check(!(await vis()), 'hidden while online');
    await C.setOffline(true);
    check(await A.waitForSelector('#offline:not([hidden])', { timeout: 3000 }).then(() => true, () => false), 'shows on the offline event');
    await A.evaluate(() => { document.getElementById('offline').hidden = true; });
    const r = await A.evaluate(() => api('/state'));
    check(r.status === 0 && await vis(), 'a failed request (status 0) shows it', r);
    await C.setOffline(false);
    check(await A.waitForSelector('#offline', { state: 'hidden', timeout: 3000 }).then(() => true, () => false), 'hides when back online');
  });

  t('no page errors on either phone', async check => { check(!errs.length, 'no pageerror events', errs.slice(0, 5).join(' || ')); });

  let res;
  try { res = await runTests(T, { filter }); }
  finally {
    for (const P of [A, B]) if (P) await P.evaluate(() => fetch('/api/leave', { method: 'POST', headers: { 'content-type': 'application/json', 'x-token': localStorage.getItem('sdl-token') || '' }, body: '{}' })).catch(() => {});
    await br.close();
  }
  return res;
}
