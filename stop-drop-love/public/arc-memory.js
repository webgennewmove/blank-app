// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
// ----- Love Match: a memory pairs duel. 16 cards, 8 love tokens, flip two at a time. -----
// The deal comes only from arcRng(M.seed), so both partners clear the same board. Score = ms to clear
// plus 1.5s for every mismatch beyond the first four free ones. Lower wins.
function arcMemory(M, R) {
  const c = arcStage(`<span>🃏 Love Match</span><span id="arcCnt">0/8 pairs</span>`, 'Flip two cards, find the pairs. Four free misses, then each one costs 1.5s.');
  const cv = $('arcCv'), dpr = cv.width / AW, still = FX.reduced(), P = FX.parts();
  const N = 8, COLS = 4, GX = 14, GAP = 8, CW = 77, CH = 92, Y0 = 74, FREE = 4, PEN = 1500, FLIP = still ? 60 : 170;
  const rnd = arcRng(M.seed), deck = [...Array(N * 2)].map((_, i) => i % N);
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const pos = i => ({ x: GX + (i % COLS) * (CW + GAP), y: Y0 + Math.floor(i / COLS) * (CH + GAP) });
  const cards = deck.map((id, i) => ({ id, ...pos(i), f: 0, tgt: 0, done: false, glowAt: 0, shake: 0, bad: 0 }));
  const TINT = ['#ff4f7d', '#ffcf6e', '#e8364f', '#ff5c93', '#ffb38a', '#c77dff', '#ffd36e', '#b0305a'];
  const NAMES = ['Heart', 'Ring', 'Rose', 'Kiss', 'Love letter', 'Cupid', 'Love lock', 'Cheers'];

  // ---- the eight love tokens, drawn once into sprites (no images, cheap drawImage per frame)
  const heart = (b, x, y, r, col) => { b.fillStyle = col; heartPath(b, x, y, r); b.fill(); };
  const ICON = [
    b => { const g = b.createLinearGradient(0, -24, 0, 24); g.addColorStop(0, '#ff8fb8'); g.addColorStop(1, '#d81b4f'); heart(b, 0, 2, 24, g);
      b.fillStyle = 'rgba(255,255,255,.55)'; b.beginPath(); b.ellipse(-10, -10, 6, 3.5, -.6, 0, 7); b.fill(); },
    b => { b.strokeStyle = '#e8b04a'; b.lineWidth = 5; b.beginPath(); b.ellipse(0, 10, 17, 15, 0, 0, 7); b.stroke();
      b.strokeStyle = '#fff1c4'; b.lineWidth = 1.5; b.beginPath(); b.ellipse(0, 10, 17, 15, 0, 3.6, 5.2); b.stroke();
      b.fillStyle = '#fff1f6'; b.strokeStyle = '#c77dff'; b.lineWidth = 1.2; b.beginPath(); b.moveTo(-10, -12); b.lineTo(-5, -19); b.lineTo(5, -19); b.lineTo(10, -12); b.lineTo(0, -1); b.closePath(); b.fill(); b.stroke();
      b.beginPath(); b.moveTo(-10, -12); b.lineTo(10, -12); b.moveTo(-3, -12); b.lineTo(0, -1); b.lineTo(3, -12); b.stroke(); },
    b => { b.strokeStyle = '#3f8f4a'; b.lineWidth = 3; b.beginPath(); b.moveTo(0, 4); b.quadraticCurveTo(-3, 16, 1, 28); b.stroke();
      b.fillStyle = '#4fae5a'; b.beginPath(); b.ellipse(-8, 18, 7, 3.5, -.6, 0, 7); b.fill();
      b.fillStyle = '#b81d3c'; b.beginPath(); b.arc(0, -6, 15, 0, 7); b.fill();
      b.strokeStyle = '#ff6b86'; b.lineWidth = 2; for (const [r, a] of [[11, .3], [7, 2.2], [3.5, 4.1]]) { b.beginPath(); b.arc(0, -6, r, a, a + 4.4); b.stroke(); } },
    b => { const g = b.createLinearGradient(0, -14, 0, 14); g.addColorStop(0, '#ff6b8e'); g.addColorStop(1, '#c4123f'); b.fillStyle = g;
      b.beginPath(); b.moveTo(-24, 0); b.bezierCurveTo(-14, -14, -6, -12, 0, -6); b.bezierCurveTo(6, -12, 14, -14, 24, 0); b.bezierCurveTo(12, 16, -12, 16, -24, 0); b.fill();
      b.strokeStyle = '#7d0a28'; b.lineWidth = 1.6; b.beginPath(); b.moveTo(-22, 0); b.quadraticCurveTo(0, 5, 22, 0); b.stroke();
      b.fillStyle = 'rgba(255,255,255,.5)'; b.beginPath(); b.ellipse(-8, 7, 5, 1.8, 0, 0, 7); b.fill(); },
    b => { b.fillStyle = '#fff4e2'; b.strokeStyle = '#d9b48a'; b.lineWidth = 1.5; b.beginPath(); b.rect(-22, -14, 44, 30); b.fill(); b.stroke();
      b.beginPath(); b.moveTo(-22, -14); b.lineTo(0, 4); b.lineTo(22, -14); b.stroke(); b.beginPath(); b.moveTo(-22, 16); b.lineTo(-6, 2); b.moveTo(22, 16); b.lineTo(6, 2); b.stroke();
      heart(b, 0, 4, 7, '#e8364f'); },
    b => { heart(b, 0, 2, 20, '#ff9cc0'); b.strokeStyle = '#ffd36e'; b.lineWidth = 2.6; b.lineCap = 'round'; b.beginPath(); b.moveTo(-24, 18); b.lineTo(22, -18); b.stroke();
      b.fillStyle = '#ffd36e'; b.beginPath(); b.moveTo(26, -21); b.lineTo(14, -18); b.lineTo(22, -10); b.closePath(); b.fill();
      b.strokeStyle = '#c77dff'; b.lineWidth = 2; b.beginPath(); b.moveTo(-24, 18); b.lineTo(-29, 13); b.moveTo(-20, 15); b.lineTo(-25, 10); b.moveTo(-24, 18); b.lineTo(-19, 23); b.moveTo(-20, 15); b.lineTo(-15, 20); b.stroke(); },
    b => { b.strokeStyle = '#b8bcc8'; b.lineWidth = 5; b.beginPath(); b.arc(0, -6, 11, Math.PI, 0); b.lineTo(11, 2); b.moveTo(-11, -6); b.lineTo(-11, 2); b.stroke();
      const g = b.createLinearGradient(0, 0, 0, 26); g.addColorStop(0, '#ffe08a'); g.addColorStop(1, '#d99a2b'); b.fillStyle = g; b.beginPath(); b.roundRect ? b.roundRect(-17, 0, 34, 26, 5) : b.rect(-17, 0, 34, 26); b.fill();
      heart(b, 0, 12, 6, '#8a3a12'); },
    b => { for (const s of [-1, 1]) { b.save(); b.translate(s * 9, 4); b.rotate(s * .28);
        b.fillStyle = 'rgba(255,255,255,.35)'; b.strokeStyle = 'rgba(255,255,255,.8)'; b.lineWidth = 1.4; b.beginPath(); b.moveTo(-6, -22); b.lineTo(6, -22); b.lineTo(3, 4); b.lineTo(-3, 4); b.closePath(); b.fill(); b.stroke();
        b.fillStyle = '#ffd36e'; b.beginPath(); b.moveTo(-5, -12); b.lineTo(5, -12); b.lineTo(3, 3); b.lineTo(-3, 3); b.closePath(); b.fill();
        b.beginPath(); b.moveTo(0, 4); b.lineTo(0, 16); b.moveTo(-6, 17); b.lineTo(6, 17); b.stroke(); b.restore(); }
      b.fillStyle = '#fff'; for (const [x, y] of [[0, -26], [-5, -31], [6, -30]]) { b.beginPath(); b.arc(x, y, 1.4, 0, 7); b.fill(); } },
  ];
  const sprite = draw => { const k = document.createElement('canvas'); k.width = CW * dpr; k.height = CH * dpr; const b = k.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0); draw(b); return k; };
  const rr = (b, x, y, w, h, r) => { b.beginPath(); b.roundRect ? b.roundRect(x, y, w, h, r) : b.rect(x, y, w, h); };
  const BACK = sprite(b => {
    const g = b.createLinearGradient(0, 0, CW, CH); g.addColorStop(0, '#6a1f5c'); g.addColorStop(1, '#2a0b3a'); rr(b, 0, 0, CW, CH, 10); b.fillStyle = g; b.fill();
    b.save(); b.clip(); b.strokeStyle = 'rgba(255,217,168,.12)'; b.lineWidth = 1; for (let d = -CH; d < CW + CH; d += 10) { b.beginPath(); b.moveTo(d, 0); b.lineTo(d + CH, CH); b.moveTo(d + CH, 0); b.lineTo(d, CH); b.stroke(); } b.restore();
    rr(b, 4, 4, CW - 8, CH - 8, 7); b.strokeStyle = 'rgba(255,217,168,.6)'; b.lineWidth = 1.5; b.stroke();
    b.fillStyle = 'rgba(20,4,30,.6)'; b.beginPath(); b.arc(CW / 2, CH / 2, 17, 0, 7); b.fill(); heart(b, CW / 2, CH / 2 + 1, 10, '#ffd9a8');
  });
  const FACE = ICON.map((ic, i) => sprite(b => {
    const g = b.createLinearGradient(0, 0, 0, CH); g.addColorStop(0, '#fff8f1'); g.addColorStop(1, '#ffe1ea'); rr(b, 0, 0, CW, CH, 10); b.fillStyle = g; b.fill();
    const h = b.createRadialGradient(CW / 2, CH / 2 - 4, 4, CW / 2, CH / 2, 44); h.addColorStop(0, TINT[i] + '55'); h.addColorStop(1, TINT[i] + '00'); b.fillStyle = h; b.fillRect(0, 0, CW, CH);
    rr(b, 3.5, 3.5, CW - 7, CH - 7, 7); b.strokeStyle = TINT[i]; b.globalAlpha = .55; b.lineWidth = 1.5; b.stroke(); b.globalAlpha = 1;
    b.save(); b.translate(CW / 2, CH / 2 - 6); ic(b); b.restore();
    b.font = "600 11px 'Cormorant Garamond', Georgia, serif"; b.textAlign = 'center'; b.fillStyle = '#7a2e4a'; b.fillText(NAMES[i], CW / 2, CH - 10);
  }));

  // ---- play state
  let phase = 'intro', t0 = 0, tStart = 0, tEnd = 0, open = [], pend = null, pairs = 0, misses = 0, combo = 0, best = 0, sent = false, last = performance.now(), cd = 4, pops = [];
  const penalty = () => Math.max(0, misses - FREE) * PEN;
  const pop = (txt, x, y, col, big) => pops.push({ txt, x, y, col: col || '#ffd36e', t: performance.now(), big });
  R.peek = () => ({ deck: deck.slice(), phase, pairs, misses, open: open.slice(), done: cards.map(k => k.done), rect: i => ({ x: cards[i].x + CW / 2, y: cards[i].y + CH / 2 }) });   // read-only, for tests

  function flipBack() { if (!pend) return; for (const i of pend) cards[i].tgt = 0; pend = null; open = []; }
  function tap(i, t) {
    const k = cards[i]; if (phase !== 'play' || k.done) return;
    if (pend) flipBack();   // tapping on (even one of the missed pair) turns the miss back over at once
    if (k.tgt) return;
    k.tgt = 1; open.push(i); FX.sfx('tick', .22); haptic(6);
    if (open.length < 2) return;
    const [a, b] = open, A = cards[a], B = cards[b];
    if (A.id === B.id) {   // a match: lock them, sparkle once they have turned
      A.done = B.done = true; A.glowAt = B.glowAt = t + FLIP; open = []; pairs++; combo++; best = Math.max(best, combo);
      setT($('arcCnt'), `${pairs}/${N} pairs`);
      setTimeout(() => { if (R.dead) return;
        for (const q of [A, B]) P.burst(q.x + CW / 2, q.y + CH / 2, { n: 14 + combo * 4, color: [TINT[A.id], '#ffd36e', '#fff'], speed: 150 + combo * 20, size: 2.6, gravity: 120, shape: combo >= 3 ? 'heart' : 'spark' });
        const mx = (A.x + B.x) / 2 + CW / 2, my = Math.min(A.y, B.y) + 6;
        if (combo >= 2) { pop(`Combo ×${combo} 🔥`, mx, my, '#ffd36e', combo >= 3); FX.sfx('combo', .35, combo); } else { pop(NAMES[A.id] + ' 💞', mx, my, '#fff'); FX.sfx('coin', .3); }
        haptic(combo >= 3 ? [12, 30, 12, 30, 20] : [12, 30, 12]);
        if (pairs === N) finish(performance.now());
      }, FLIP);
    } else {   // a miss: they shake, then turn back (or sooner if you tap on)
      misses++; combo = 0; pend = [a, b];
      const at = performance.now() + FLIP;
      setTimeout(() => { if (R.dead) return; A.shake = B.shake = performance.now(); A.bad = B.bad = 1; FX.sfx('miss', .22); haptic([20]);
        if (misses > FREE) { FX.float('+1.5s', (A.x + B.x) / 2 + CW / 2, Math.min(A.y, B.y) + 10, { color: '#ff7a8a', size: 22 }); if (!still) FX.shake(3); }
        else if (misses === FREE) pop('Last free miss 😬', 180, 60, '#ffb3c6');
      }, FLIP);
      setTimeout(() => { if (!R.dead && pend && pend[0] === a && pend[1] === b) flipBack(); }, at - performance.now() + 620);
    }
  }
  function finish(t) {
    phase = 'tally'; tEnd = t;
    const ms = tEnd - tStart, score = Math.min(600000, Math.max(3000, Math.round(ms + penalty())));
    R.score = score; FX.sfx('win', .45); confetti && !still && confetti(60);
    setTimeout(() => { if (!R.dead && !sent) { sent = true; arcDone(M, score); } }, 3200);
  }
  cv.onpointerdown = e => { e.preventDefault(); const p = arcPt(e); const i = cards.findIndex(k => p.x >= k.x && p.x <= k.x + CW && p.y >= k.y && p.y <= k.y + CH); if (i >= 0) tap(i, performance.now()); };

  const fmt = ms => (ms / 1000).toFixed(2) + 's';
  arcLoop(R, t => {
    const dt = Math.min(.05, (t - last) / 1000); last = t; if (!t0) t0 = t;
    // intro: deal the cards in, then 3-2-1-GO
    const it = t - t0, n = it < 700 ? 4 : Math.max(0, 3 - Math.floor((it - 700) / 650));
    if (phase === 'intro') {
      if (n !== cd && it >= 700) { cd = n; FX.sfx('countdown', .4, n); haptic(n ? 8 : [16, 20, 16]); }
      if (it >= 700 + 650 * 3) { phase = 'play'; tStart = t; }
    }
    // background
    const g = c.createLinearGradient(0, 0, 0, AH); g.addColorStop(0, '#2a0b3a'); g.addColorStop(1, '#12061e'); c.fillStyle = g; c.fillRect(0, 0, AW, AH);
    // top bar: timer, free misses, combo
    const el = phase === 'play' ? t - tStart : phase === 'tally' ? tEnd - tStart : 0;
    arcText(c, fmt(el + (phase === 'tally' ? 0 : penalty())), 70, 34, 26, '#fff');
    c.font = '600 10px Inter, sans-serif'; c.fillStyle = 'rgba(255,255,255,.55)'; c.textAlign = 'center'; c.fillText(penalty() ? `incl. +${(penalty() / 1000).toFixed(1)}s` : 'time', 70, 56);
    for (let i = 0; i < FREE; i++) { const used = i < misses; c.globalAlpha = used ? .25 : 1; heart(c, 164 + i * 18, 34, 7, used ? '#888' : '#ff6b98'); } c.globalAlpha = 1;
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillText(misses > FREE ? `${misses - FREE} × 1.5s` : 'free misses', 191, 56);
    arcText(c, combo >= 2 ? `×${combo}` : `${pairs}/${N}`, 310, 34, 24, combo >= 2 ? '#ffd36e' : '#fff');
    c.font = '600 10px Inter, sans-serif'; c.fillStyle = 'rgba(255,255,255,.55)'; c.fillText(combo >= 2 ? 'combo' : 'pairs', 310, 56);
    // cards
    const step = dt * 1000 / FLIP;
    cards.forEach((k, i) => {
      k.f = k.tgt > k.f ? Math.min(k.tgt, k.f + step) : Math.max(k.tgt, k.f - step);
      let x = k.x, y = k.y, s = 1;
      if (phase === 'intro') { const d = Math.min(1, Math.max(0, (it - i * 30) / 420)), e = FX.ease(d); if (still) { c.globalAlpha = d; } else { x = FX.lerp(AW / 2 - CW / 2, k.x, e); y = FX.lerp(AH + 20, k.y, e); s = .6 + .4 * e; } }
      if (k.shake && !still) { const a = (t - k.shake) / 300; if (a < 1) x += Math.sin(a * 30) * 5 * (1 - a); else k.shake = 0; }
      const sx = Math.abs(Math.cos(k.f * Math.PI)), lift = still ? 1 : 1 + .08 * Math.sin(k.f * Math.PI);
      const face = k.f > .5, glow = k.done && t > k.glowAt ? Math.max(0, 1 - (t - k.glowAt) / 600) : 0;
      c.save(); c.translate(x + CW / 2, y + CH / 2); c.scale(sx * s * lift * (1 + glow * .08), s * lift * (1 + glow * .08));
      c.fillStyle = 'rgba(0,0,0,.3)'; rr(c, -CW / 2 + 2, -CH / 2 + 4, CW, CH, 10); c.fill();
      if (k.done && t > k.glowAt + 600) c.globalAlpha = .82;
      c.drawImage(face ? FACE[k.id] : BACK, -CW / 2, -CH / 2, CW, CH);
      if (glow) { rr(c, -CW / 2 - 1, -CH / 2 - 1, CW + 2, CH + 2, 11); c.strokeStyle = `rgba(255,211,110,${glow})`; c.lineWidth = 3; c.stroke(); }
      if (k.bad && face) { rr(c, -CW / 2, -CH / 2, CW, CH, 10); c.fillStyle = `rgba(255,60,90,${.25 * k.bad})`; c.fill(); k.bad = Math.max(0, k.bad - dt * 2); }
      c.restore(); c.globalAlpha = 1;
    });
    P.draw(c, dt);
    pops = pops.filter(p => t - p.t < 1000);
    pops.forEach(p => { const a = (t - p.t) / 1000; c.globalAlpha = 1 - a * a; arcText(c, p.txt, Math.min(AW - 95, Math.max(95, p.x)), p.y - a * 30, p.big ? 26 : 18, p.col); c.globalAlpha = 1; });
    // countdown
    if (phase === 'intro' && it >= 700) {
      const a = ((it - 700) % 650) / 650, k = still ? 1 : 1.4 - .4 * FX.ease(Math.min(1, a * 2));
      c.fillStyle = 'rgba(10,4,20,.35)'; c.fillRect(0, 0, AW, AH);
      c.save(); c.translate(180, 260); c.scale(k, k); c.globalAlpha = 1 - Math.max(0, a - .7) / .3; arcText(c, String(n || 'GO!'), 0, 0, 84, n ? '#fff' : '#ffd36e'); c.restore(); c.globalAlpha = 1;
      c.fillStyle = 'rgba(10,4,20,.75)'; rr(c, 30, 314, 300, 32, 16); c.fill(); arcText(c, 'Same deck for both of you. Go fast, miss little.', 180, 330, 13, 'rgba(255,255,255,.85)');
    } else if (phase === 'play' && t - tStart < 500) { c.globalAlpha = 1 - (t - tStart) / 500; arcText(c, 'GO!', 180, 260, 84 + (t - tStart) / 10, '#ffd36e'); c.globalAlpha = 1; }
    // results tally: rows count up one by one
    if (phase === 'tally') {
      const a = (t - tEnd) / 1000, ms = tEnd - tStart, pen = penalty(), total = R.score, ap = Math.min(1, a / .5);
      c.fillStyle = `rgba(10,4,20,${.72 * ap})`; c.fillRect(0, 0, AW, AH);
      c.save(); c.translate(180, 240); const sc = still ? 1 : .85 + .15 * FX.ease(ap); c.scale(sc, sc); c.globalAlpha = ap;
      rr(c, -140, -130, 280, 250, 22); const pg = c.createLinearGradient(0, -130, 0, 120); pg.addColorStop(0, 'rgba(106,31,92,.95)'); pg.addColorStop(1, 'rgba(42,11,58,.95)'); c.fillStyle = pg; c.fill();
      c.strokeStyle = 'rgba(255,217,168,.5)'; c.lineWidth = 1.5; c.stroke();
      c.font = "600 30px 'Cormorant Garamond', Georgia, serif"; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('All matched 💞', 0, -92);
      const row = (i, label, val, col) => { const ra = Math.min(1, Math.max(0, (a - .4 - i * .45) / .35)); if (!ra) return; c.globalAlpha = ap * ra;
        c.font = '500 15px Inter, sans-serif'; c.textAlign = 'left'; c.fillStyle = 'rgba(255,255,255,.7)'; c.fillText(label, -112, -46 + i * 36);
        c.font = '700 17px Inter, sans-serif'; c.textAlign = 'right'; c.fillStyle = col || '#fff'; c.fillText(val(ra), 112, -46 + i * 36); };
      row(0, 'Time', r => fmt(ms * r));
      row(1, `Misses · ${misses} (${FREE} free)`, r => pen ? `+${fmt(pen * r)}` : 'free ✨', pen ? '#ff8fa3' : '#ffd9a8');
      row(2, 'Best combo', () => `×${best}`, '#ffd36e');
      const fa = Math.min(1, Math.max(0, (a - 1.8) / .5));
      if (fa) { c.globalAlpha = ap * fa; c.strokeStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(-112, 66); c.lineTo(112, 66); c.stroke();
        c.font = '600 13px Inter, sans-serif'; c.textAlign = 'left'; c.fillStyle = 'rgba(255,255,255,.75)'; c.fillText('Your score', -112, 96);
        c.font = "700 34px 'Cormorant Garamond', Georgia, serif"; c.textAlign = 'right'; c.fillStyle = '#ffd36e'; c.fillText(fmt(total * FX.ease(fa)), 112, 98); }
      c.restore(); c.globalAlpha = 1;
    }
  });
}
ARC_GAMES.memory = arcMemory;
