// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
// ======================= LIVE TABLES =======================
// Real-time games. Both phones run the game; moves are relayed over the open live connection (never stored).
// This file is the shared referee: finding each other, countdown, pausing when someone drops out, the result.
let rtSink = null, liveKnockT = 0;
function rtSend(o) { if (!sock || sock.readyState !== 1) return false; try { sock.send(JSON.stringify(o)); return true; } catch (e) { return false; } }
function rtIn(data) {   // called by the live connection for anything that isn't a plain refresh
  let o; try { o = JSON.parse(data); } catch (e) { return; } if (!o || typeof o !== 'object') return;
  if (o.k === 'dial') { if (window.dialLive) dialLive(o); return; }
  if (rtSink && !rtSink.R.dead) { if (o.i === rtSink.id) rtSink.fn(o); return; }
  if (o.k === 'hi') liveKnock(o);
}
function liveKnock(o) {   // they're at the table and you aren't: a doorbell that takes you straight there
  if (arcRun || ['scIncoming', 'scCalling'].some(x => !$(x).hidden && $('over').classList.contains('show'))) return;
  const M = state && state.arcade && state.arcade.match; if (!M || M.id !== o.i) { if (Date.now() - liveKnockT > 3000) { liveKnockT = Date.now(); refresh(); } return; }
  let b = $('knock');
  if (!b) { b = document.createElement('button'); b.id = 'knock'; document.body.appendChild(b); b.onclick = () => { b.classList.remove('on'); if (!arcOpen) openArcade(); const m = state.arcade.match; if (m && m.live && m.state === 'play') arcStart(m); }; }
  if (!b.classList.contains('on')) { setH(b, `<span>${arcName(M.game).split(' ').pop()}</span><span><b>${esc(state.partner.name)} is at the table</b><small>${esc(arcName(M.game))} · tap to join</small></span><i>Join</i>`); b.classList.add('on'); play('spark', .6); haptic([40, 60, 40]); }
  clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('on'), 3500);
}
{ const st = document.createElement('style'); st.textContent = `
#knock { position: fixed; z-index: 58; left: 50%; bottom: calc(18px + env(safe-area-inset-bottom)); width: min(92vw, 420px); display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 0; border-radius: 22px; color: #3a0d24; text-align: left; font: inherit; cursor: pointer;
  background: linear-gradient(180deg, #ffe3ee, #ff9cc2); box-shadow: 0 16px 40px rgba(255,92,147,.45), inset 0 1px 0 #fff; transform: translate(-50%, 160%); opacity: 0; pointer-events: none; transition: transform .45s cubic-bezier(.2,1.4,.4,1), opacity .3s; }
#knock.on { transform: translate(-50%, 0); opacity: 1; pointer-events: auto; }
#knock > span:first-child { font-size: 30px; animation: alSwing .5s ease-in-out infinite; } #knock > span:nth-child(2) { flex: 1; } #knock b, #knock small { display: block; } #knock small { opacity: .75; }
#knock i { font-style: normal; font-weight: 700; padding: 8px 16px; border-radius: 99px; background: #3a0d24; color: #fff; }`; document.head.appendChild(st); }

const LIVE_ME = ['#ffc2d9', '#ff5c93', '#c21f63'], LIVE_TH = ['#e7ccff', '#b56bff', '#6a27b8'];
/* def: { hud, tip, start(L, first), frame(c, t, dt, L), msg(o, L), net(L) -> payload | null (sent ~25x a second), hz } */
function liveRun(M, R, def) {
  const c = arcStage(def.hud, ''), them = state.partner ? state.partner.name : 'Them', host = state.me.side === 'a', still = FX.reduced();
  const L = { M, them, host, still, phase: 'wait', at: performance.now(), score: [0, 0], parts: FX.parts(), lat: .04, seen: 0, res: null, banner: null };
  let last = performance.now(), hiAt = 0, netAt = 0, pingAt = 0, cd = 0, posted = false, bye = false;
  const send = o => rtSend({ ...o, i: M.id });
  L.send = send; L.say = (text, sub, col, ms) => { L.banner = { text, sub: sub || '', col: col || '#ffd9a8', t: performance.now(), ms: ms || 1100 }; };
  const go = first => { L.phase = 'count'; L.at = performance.now(); cd = 4; def.start(L, first); setT($('arcTip'), def.tip); };
  const wait = () => { L.phase = 'wait'; L.at = performance.now(); hiAt = 0; };
  const report = () => { if (posted) return; posted = true; api('/a/live/end', { id: M.id, res: L.res, mine: L.score[0], theirs: L.score[1] }).then(() => route()); };
  L.end = (res, told) => {   // 'won' | 'lost' | 'tie', from this phone's side
    if (L.phase === 'over') return; L.phase = 'over'; L.res = res; L.at = performance.now(); L.banner = null;
    if (!told) { send({ k: 'end', res: res === 'won' ? 'lost' : res === 'lost' ? 'won' : 'tie', s: [L.score[1], L.score[0]] }); report(); } else setTimeout(report, 2500);   // the other phone reports; this is the backup
    if (res === 'won') { confetti(110); FX.sfx('win', .6); haptic([40, 60, 40, 60, 140]); FX.flash('#ffd9a8', { alpha: .4 }); } else { FX.sfx(res === 'tie' ? 'coin' : 'lose', .5); haptic([90, 50, 90]); }
  };
  rtSink = { R, id: M.id, fn(o) {
    const now = performance.now(); L.seen = now;
    if (o.k === 'pi') return send({ k: 'po', t: o.t });
    if (o.k === 'po') { L.lat += (Math.min(.25, (now - o.t) / 2000) - L.lat) * .3; return; }
    if (L.phase === 'over') { if (o.k === 'hi') send({ k: 'end', res: L.res === 'won' ? 'lost' : L.res === 'lost' ? 'won' : 'tie', s: [L.score[1], L.score[0]] }); return; }
    if (o.k === 'end') { L.score = o.s; return L.end(o.res, true); }
    if (o.k === 'hi') {
      if (L.phase !== 'wait') { if (now - L.at < 1500) return; wait(); }   // they reloaded or lost signal: meet again, keep the score
      if (Array.isArray(o.s) && o.s[0] + o.s[1] > L.score[0] + L.score[1]) L.score = [o.s[1], o.s[0]];
      if (host) { const first = Math.random() < .5; send({ k: 'go', first: !first, s: [L.score[1], L.score[0]] }); go(first); }
      return;
    }
    if (o.k === 'go') { L.score = o.s; return go(o.first); }
    if (L.phase === 'play' || L.phase === 'count') def.msg(o, L);
  } };
  $('arcCv').onpointercancel = $('arcCv').onpointerup = null;
  def.init && def.init($('arcCv'), L);
  if (!sock) wsOpen();
  arcLoop(R, t => {
    const dt = Math.min(.05, (t - last) / 1000); last = t; const now = performance.now();
    const m = state && state.arcade && state.arcade.match;
    if (L.phase !== 'over' && (!m || m.id !== M.id)) { arcStop(); toast('That match was called off'); arcKey = ''; return drawArcade(true); }
    if (L.phase !== 'over' && m.state === 'done') { if (m.liveScore) L.score = [m.liveScore.me, m.liveScore.them]; posted = true; L.end(m.winner === 'me' ? 'won' : m.winner === 'tie' ? 'tie' : 'lost', true); }
    if (L.phase === 'wait' && now - hiAt > 600) { hiAt = now; send({ k: 'hi', s: L.score }); }
    if (L.phase === 'play' || L.phase === 'count') {
      if (now - L.seen > 2600) wait();
      if (now - pingAt > 1000) { pingAt = now; send({ k: 'pi', t: now }); }
      if (now - netAt > 1000 / (def.hz || 25)) { netAt = now; const p = def.net(L); if (p) send(p); }
    }
    c.clearRect(0, 0, AW, AH);
    c.save(); def.frame(c, now, dt, L); c.restore();
    L.parts.draw(c, dt);
    if (L.phase === 'wait') {
      c.fillStyle = 'rgba(10,3,18,.68)'; c.fillRect(0, 0, AW, AH);
      for (let i = 0; i < 3; i++) { const k = still ? .5 : (now / 1800 + i / 3) % 1; c.strokeStyle = `rgba(255,143,184,${(1 - k) * .6})`; c.lineWidth = 2; c.beginPath(); c.arc(180, 205, 34 + k * 62, 0, 7); c.stroke(); }
      liveDisc(c, 180, 205, 32, LIVE_TH, them[0].toUpperCase());
      arcText(c, L.seen ? `${them} stepped away` : `Waiting for ${them}`, 180, 322, 20);
      arcText(c, !wsOK ? 'Connecting…' : L.seen ? 'We carry on the moment they\'re back' : 'They got your challenge. Starts when they join', 180, 350, 13, 'rgba(255,255,255,.7)');
    }
    if (L.phase === 'count') {
      const k = (now - L.at) / 800, n = 3 - Math.floor(k);
      if (n < cd) { cd = n; FX.sfx(n > 0 ? 'countdown' : 'go', .5); haptic(n > 0 ? 15 : 45); }
      if (n <= 0) { L.phase = 'play'; L.t0 = now; L.say('GO!', '', '#fff', 600); }
      else { const f = k % 1; c.fillStyle = 'rgba(10,3,18,.35)'; c.fillRect(0, 0, AW, AH); c.save(); c.translate(180, 240); const s = still ? 1 : 1.6 - .6 * FX.ease(Math.min(1, f * 2.5)); c.scale(s, s); c.globalAlpha = 1 - f * .6; c.shadowColor = '#ff5c93'; c.shadowBlur = 26; arcText(c, n, 0, 0, 96, '#ffd9a8'); c.restore(); }
    }
    if (L.banner && now - L.banner.t < L.banner.ms) { const B = L.banner, k = Math.min(1, (now - B.t) / 200), o = Math.min(1, (B.ms - (now - B.t)) / 200), s = still ? 1 : 1.8 - .8 * FX.ease(k);
      c.save(); c.globalAlpha = o; c.translate(180, 225); c.scale(s, s); c.shadowColor = B.col; c.shadowBlur = 24; arcText(c, B.text, 0, 0, 50, B.col); c.restore(); if (B.sub) { c.globalAlpha = o; arcText(c, B.sub, 180, 268, 15); c.globalAlpha = 1; } }
    if (L.phase === 'over') {
      const e = now - L.at, k = Math.min(1, e / 400); c.fillStyle = `rgba(10,3,18,${.72 * k})`; c.fillRect(0, 0, AW, AH);
      c.save(); c.translate(180, 190); const s = still ? 1 : .5 + .5 * FX.ease(k); c.scale(s, s); arcText(c, L.res === 'won' ? '🏆' : L.res === 'tie' ? '🤝' : '🫠', 0, -40, 64); arcText(c, L.res === 'won' ? 'You won!' : L.res === 'tie' ? 'Dead heat' : `${them} wins`, 0, 34, 34, L.res === 'won' ? '#ffd9a8' : '#fff'); c.restore();
      arcText(c, `${L.score[0]} – ${L.score[1]}`, 180, 280, 44, '#fff');
      if (e > 3000 && !bye) { bye = true; report(); arcStop(); arcKey = ''; route().then(() => drawArcade(true)); }
    }
  });
}
function liveDisc(c, x, y, r, col, ch, glow) {   // glossy disc shared by paddles and avatars
  c.save(); c.shadowColor = col[1]; c.shadowBlur = glow || 14;
  let g = c.createRadialGradient(x - r * .35, y - r * .45, r * .1, x, y, r); g.addColorStop(0, col[0]); g.addColorStop(.55, col[1]); g.addColorStop(1, col[2]);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore();
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r - 1, 3.5, 5.6); c.stroke();
  g = c.createRadialGradient(x, y + r * .1, 0, x, y, r * .6); g.addColorStop(0, col[1]); g.addColorStop(1, col[2]); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * .56, 0, 7); c.fill();
  if (ch) arcText(c, ch, x, y + 1, r * .62, '#fff');
}
const liveCard = (e, go) => (M, them) => `<p class="small">${e} A live game: you both play at the same time.</p><button class="btn wide" id="arcGo">${M.by === 'me' ? 'Go to the table' : go} ${e}</button><p class="muted small">It starts by itself once you're both there.</p>`;
