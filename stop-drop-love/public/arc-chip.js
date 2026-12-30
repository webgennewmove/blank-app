// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
// ----- Spicy Chip: hide a chilli under one heart, take turns eating hearts, bite theirs and you lose -----
const CHIP = { cols: 4, x0: 30, y0: 112, cw: 75, ch: 72, n: 16 };
const chipXY = i => ({ x: CHIP.x0 + (i % CHIP.cols + .5) * CHIP.cw, y: CHIP.y0 + (Math.floor(i / CHIP.cols) + .5) * CHIP.ch });
const chipSeenKey = id => 'sdl-chip-seen:' + id;
const chipSeen = id => +(localStorage.getItem(chipSeenKey(id)) || 0);
const chipSetSeen = (id, n) => { try { localStorage.setItem(chipSeenKey(id), String(n)); } catch (e) {} };

ARC_CARDS.chip = (M, them) => {
  const C = M.chip; if (!C) return '';
  const left = 16 - C.n;
  let h = `<p class="small">🌶️ ${C.n ? `${C.n} heart${C.n > 1 ? 's' : ''} eaten · ${left} left` : 'A box of 16 hearts. Two of them bite.'}</p>`;
  if (C.phase === 'hide') h += C.mine == null ? `<button class="btn wide" id="arcGo">Hide your chilli 🌶️</button>`
    : `<p class="muted small">Your chilli is hidden 🤫 Waiting for ${them} to hide theirs…</p><button class="btn wide" id="arcGo" style="opacity:.85">Look in the box 👀</button>`;
  else if (C.phase === 'eat') h += C.turn === 'me' ? `<button class="btn wide" id="arcGo">${C.n > chipSeen(M.id) ? `See what ${them} ate, then your turn 😬` : 'Your turn. Eat a heart 😬'}</button>`
    : `<p class="muted small">${them} is choosing a heart…</p><button class="btn wide" id="arcGo" style="opacity:.85">Watch the box 👀</button>`;
  return h;
};

function arcChip(M0, R) {
  const them = state.partner ? state.partner.name : 'Them', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const c = arcStage(`<span>🌶️ Spicy Chip</span><span id="arcCnt"></span>`, '');
  const cv = $('arcCv'), parts = FX.parts();
  let M = M0, sel = -1, busy = false, anim = null, queue = [], banner = null, endAt = 0, endFx = false, last = performance.now();
  const cur = () => state && state.arcade && state.arcade.match && state.arcade.match.id === M0.id ? state.arcade.match : null;
  const shown = () => M.chip.gone.slice(0, anim ? anim.i : queue.length ? queue[0].i : 1e9);   // eaten hearts this phone has already watched
  const btn = { x: 90, y: 418, w: 180, h: 44 };
  const setHud = () => { const C = M.chip, S = shown();
    setT($('arcCnt'), `${16 - S.length} left`);
    setT($('arcTip'), C.phase === 'hide' ? (C.mine == null ? 'Tap a heart to hide your chilli under it. Only you will know.' : `Waiting for ${them} to hide theirs…`)
      : C.phase === 'eat' ? (C.turn === 'me' ? 'Tap a heart to eat it. Avoid their chilli.' : `${them} is choosing…`) : ''); };
  const take = list => { for (const g of list) queue.push(g); };
  const seen = chipSeen(M.id); take(M.chip.gone.slice(seen).map((g, i) => ({ ...g, i: seen + i })));
  if (queue.length > 2) queue = queue.slice(-1);   // no backlog marathon
  setHud();

  const isGone = i => shown().some(g => g.c === i);
  cv.onpointerdown = e => {
    const C = M.chip; if (anim || busy || endAt || queue.length) return;
    const mineToPick = C.phase === 'hide' && C.mine == null, myTurn = C.phase === 'eat' && C.turn === 'me';
    if (!mineToPick && !myTurn) return;
    const p = arcPt(e);
    if (sel >= 0 && p.x > btn.x && p.x < btn.x + btn.w && p.y > btn.y && p.y < btn.y + btn.h) return lock();
    for (let i = 0; i < CHIP.n; i++) { const q = chipXY(i);
      if (Math.abs(p.x - q.x) < CHIP.cw / 2 && Math.abs(p.y - q.y) < CHIP.ch / 2) {
        if (isGone(i)) return;
        if (myTurn && i === C.mine) { toast("That's your own chilli 🌶️ Pick another"); FX.sfx('miss', .25); return; }
        sel = i; FX.sfx('tick'); haptic([8]); return; } }
  };
  async function lock() {
    busy = true; const C = M.chip, x = sel; haptic([12]);
    if (C.phase === 'hide') {
      FX.sfx('go'); const r = await api('/a/chip/hide', { id: M.id, cell: x }); busy = false; if (R.dead) return;
      if (!r.ok) { toast('Try again'); return; }
      C.mine = x; sel = -1; FX.float('Hidden 🤫', chipXY(x).x, chipXY(x).y, { color: '#ffd9a8', size: 18 });
      await route(); if (cur()) M = cur(); setHud(); return;
    }
    const r = await api('/a/chip/eat', { id: M.id, n: C.n, cell: x }); busy = false; if (R.dead) return;
    if (!r.ok) { toast(r.error === 'stale' || r.error === 'turn' ? 'The plate changed. Have another look' : 'Try again'); sel = -1; await route(); if (cur()) { M = cur(); setHud(); } return; }
    const g = { c: x, by: 'me', hot: !!r.hot, i: C.n };
    M.chip.gone = [...M.chip.gone, g]; M.chip.n++; M.chip.turn = 'them'; sel = -1; queue.push(g); setHud();
    route();   // fetch the real state (turn, result); the animation doesn't wait on it
  }

  const drawHeart = (x, y, r, fill, glow) => {
    c.save(); if (glow) { c.shadowColor = glow; c.shadowBlur = 16; }
    const gr = c.createLinearGradient(x, y - r, x, y + r); gr.addColorStop(0, fill[0]); gr.addColorStop(1, fill[1]);
    c.fillStyle = 'rgba(0,0,0,.35)'; heartPath(c, x + 1, y + 5, r); c.fill(); c.fillStyle = gr; heartPath(c, x, y, r); c.fill(); c.restore(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.2; heartPath(c, x, y, r - 1.5); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(x - r * .45, y - r * .55, r * .22, r * .13, -.6, 0, 7); c.fill();   // shine
  };
  const crumbs = (x, y) => { c.fillStyle = 'rgba(255,170,205,.28)'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x - 12 + k * 6, y + 8 + (k % 2) * 4, 2.2, 0, 7); c.fill(); } };

  arcLoop(R, t => {
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    const f = cur();
    if (f && f.chip && f !== M) {   // live: pick up their hide/eat (never step back behind a bite this phone already made)
      if (f.chip.gone.length > M.chip.gone.length) take(f.chip.gone.slice(M.chip.gone.length).map((g, i) => ({ ...g, i: M.chip.gone.length + i })));
      if (f.chip.gone.length >= M.chip.gone.length) M = f;
      setHud();
    }
    if (!anim && queue.length) { const g = queue.shift(); anim = { ...g, t0: t, boom: false }; FX.sfx('drumroll', .35); }
    const C = M.chip;
    c.clearRect(0, 0, AW, AH);
    // a box of heart chocolates: gold rim, velvet inside, one dip per heart
    { const g = c.createLinearGradient(0, 96, 0, 412); g.addColorStop(0, '#ffe7c2'); g.addColorStop(.5, '#d99a5b'); g.addColorStop(1, '#8f5230'); c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 22; c.shadowOffsetY = 10; c.fillStyle = g; c.beginPath(); c.roundRect(18, 100, 324, 308, 28); c.fill(); c.restore();
      const v = c.createRadialGradient(180, 200, 20, 180, 250, 230); v.addColorStop(0, '#6d1c50'); v.addColorStop(1, '#2a0a2c'); c.fillStyle = v; c.beginPath(); c.roundRect(24, 106, 312, 296, 23); c.fill();
      for (let i = 0; i < CHIP.n; i++) { const q = chipXY(i), w = c.createRadialGradient(q.x, q.y + 6, 4, q.x, q.y, 34); w.addColorStop(0, 'rgba(0,0,0,.5)'); w.addColorStop(1, 'rgba(0,0,0,.06)'); c.fillStyle = w; c.beginPath(); c.arc(q.x, q.y, 32, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,217,168,.22)'; c.lineWidth = 1; c.beginPath(); c.arc(q.x, q.y, 32, .3, 2.8); c.stroke(); }
      if (!still) { const x = (t / 9) % 1100 - 160; c.save(); c.beginPath(); c.roundRect(18, 100, 324, 308, 28); c.clip(); c.globalAlpha = .1; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, 90); c.lineTo(x + 46, 90); c.lineTo(x - 40, 420); c.lineTo(x - 86, 420); c.fill(); c.restore(); } }
    // title
    const title = endAt ? '' : C.phase === 'hide' ? (C.mine == null ? 'Hide your chilli 🌶️' : `Hidden 🤫 Waiting for ${them}`) : C.turn === 'me' && !anim && !queue.length ? 'Your turn. Eat a heart 😬' : anim ? (anim.by === 'me' ? 'You take a bite…' : `${them} takes a bite…`) : `${them} is choosing…`;
    arcText(c, title, 180, 66, 22, C.phase === 'hide' ? '#ffd9a8' : '#fff');
    // hearts
    const S = shown();
    for (let i = 0; i < CHIP.n; i++) {
      const q = chipXY(i), eaten = S.find(g => g.c === i);
      if (anim && anim.c === i) {   // the heart being eaten
        const e = t - anim.t0, wob = still ? 0 : Math.sin(e / 45) * Math.min(1, e / 300) * 4;
        if (e < 900) { drawHeart(q.x + wob, q.y, 24 * (1 + .1 * Math.sin(e / 120)), ['#ffd1e3', '#ff5c93'], '#ff8fb8'); continue; }
        if (!anim.boom) { anim.boom = true;
          if (anim.hot) { parts.burst(q.x, q.y, { n: 70, color: ['#ff3b30', '#ff9f0a', '#ffd60a', '#ff5c93'], speed: 320, life: 1.1, size: 4, gravity: 120, shape: 'spark' });
            FX.shake(12); FX.flash('#ff3b30', { alpha: .35 }); FX.sfx(anim.by === 'me' ? 'lose' : 'win', .5); haptic([80, 40, 120]);
            banner = { text: '🌶️ SPICY!', sub: anim.by === 'me' ? 'You bit their chilli 🥵' : `${them} bit your chilli 😈`, col: '#ff6b3d', t };
          } else { parts.burst(q.x, q.y, { n: 18, color: ['#ffd1e3', '#ff8fb8', '#ffd9a8'], speed: 150, life: .6, size: 3, shape: 'heart' });
            FX.sfx('pop', .4); haptic([10]); FX.float(anim.by === 'me' ? 'Safe 😮‍💨' : 'Safe…', q.x, q.y - 10, { color: '#ffd9a8', size: 17 }); }
        }
        if (anim.hot) { c.font = '34px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🔥', q.x, q.y); } else crumbs(q.x, q.y);
        if (e > (anim.hot ? 1900 : 1300)) { chipSetSeen(M.id, Math.max(chipSeen(M.id), anim.i + 1)); anim = null; setHud(); }
        continue;
      }
      if (eaten) { if (eaten.hot) { c.font = '30px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🔥', q.x, q.y); } else crumbs(q.x, q.y); continue; }
      const on = i === sel, pulse = still ? 0 : Math.sin(t / 500 + i) * .8;
      drawHeart(q.x, q.y, 22 + pulse + (on ? 3 : 0), on ? ['#fff0f6', '#ff8fb8'] : ['#ff9cc2', '#e0245e'], on ? '#ffd9a8' : null);
      if (C.mine === i) { c.font = '18px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🌶️', q.x + 16, q.y - 16); }   // only you see your own
      if (endAt && f && f.chip && f.chip.theirs === i) { c.font = '18px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🌶️', q.x - 16, q.y - 16); }
    }
    // action button
    const canAct = !anim && !queue.length && !endAt && ((C.phase === 'hide' && C.mine == null) || (C.phase === 'eat' && C.turn === 'me'));
    if (canAct && sel >= 0) { c.fillStyle = C.phase === 'hide' ? '#ffd9a8' : '#ff5c93'; c.beginPath(); c.roundRect ? c.roundRect(btn.x, btn.y, btn.w, btn.h, 22) : c.rect(btn.x, btn.y, btn.w, btn.h); c.fill();
      arcText(c, busy ? '…' : C.phase === 'hide' ? 'Hide it here 🌶️' : 'Eat it 😬', 180, btn.y + btn.h / 2, 17, C.phase === 'hide' ? '#3b0d22' : '#fff'); }
    else if (canAct) arcText(c, C.phase === 'hide' ? 'Tap a heart' : 'Tap a heart to eat', 180, btn.y + btn.h / 2, 14, 'rgba(255,255,255,.6)');
    parts.draw(c, dt);
    if (banner && t - banner.t < 1700) { const k = Math.min(1, (t - banner.t) / 220), s = still ? 1 : .6 + .4 * FX.ease(k);
      c.save(); c.translate(180, 250); c.scale(s, s); c.shadowColor = banner.col; c.shadowBlur = 20; arcText(c, banner.text, 0, 0, 48, banner.col); c.restore(); c.shadowBlur = 0;
      arcText(c, banner.sub, 180, 292, 15, '#fff'); }
    if (!anim && !queue.length && !endAt && (!f || f.state === 'done')) { endAt = t; if (f) M = f; }
    if (endAt) {   // result: reveal both chillies, then back to the lobby
      const w = f ? f.winner : null;
      c.fillStyle = `rgba(10,3,18,${Math.min(.55, (t - endAt) / 700)})`; c.fillRect(0, 0, AW, 96);
      arcText(c, !f ? 'Match called off' : w === 'me' ? 'You survived! 🏆' : w === 'tie' ? 'Only the chillies are left 🤝' : `${them} wins 🌶️`, 180, 52, 24, w === 'me' ? '#ffd9a8' : '#fff');
      if (!endFx) { endFx = true; if (f && w === 'me') { confetti(80); FX.sfx('win', .4); } }
      if (t - endAt > 3200) { arcStop(); arcKey = ''; route().then(() => drawArcade(true)); }
    }
  });
}

ARC_GAMES.chip = arcChip;
