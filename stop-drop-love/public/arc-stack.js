// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
// ----- Love Tower: a block swings above the tower, tap to drop it. Overhang is sliced off; miss completely and it's over. -----
// Speed and the starting side come from match.seed, so both players get the same tower. Score = floors stacked.
function arcStack(M, R) {
  const c = arcStage(`<span>🏰 Love Tower</span><span id="arcCnt">0 floors</span>`, 'Tap to drop the block. Line it up perfectly to keep it wide.');
  const rnd = arcRng(M.seed), base = 150 * (1 + rnd() * .25), dir0 = rnd() < .5 ? 1 : -1;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, P = FX.parts(), cv = $('arcCv');
  const BH = 26, W0 = 170, GROUND = 440, HANG = 110, PERFECT = 5, MAXF = 200;
  const tower = [{ x: (AW - W0) / 2, w: W0, hue: 330 }];   // x in tower coordinates (before sway)
  let floors = 0, perfects = 0, cur = null, drop = null, chunks = [], pops = [], cam = 0, over = false, sent = false, last = performance.now(), t0 = last, glow = 0;
  const hueOf = n => 335 + 32 * Math.sin(n * .33);   // rose, gold-pink and violet, never muddy
  const swayAmp = () => Math.min(9, floors * .25);
  const sway = (t, i) => { const n = tower.length; return Math.sin((t - t0) / 1000 * 1.3) * swayAmp() * Math.pow(i / Math.max(1, n - 1), 2); };
  const topY = i => GROUND - (i + 1) * BH;   // world y of floor i's top edge
  const pop = (txt, col, big) => pops.push({ txt, col: col || '#ffd36e', t: performance.now(), big });
  function spawn() {
    const top = tower[tower.length - 1], d = (floors % 2 ? -1 : 1) * dir0;
    cur = { w: top.w, x: d > 0 ? -top.w * .15 : AW - top.w * .85, d, v: Math.min(base * 2.6, base * (1 + floors * .035)), hue: hueOf(tower.length) };
  }
  // the city behind the tower: drawn once, then scrolled at two speeds
  const DP = Math.min(2, devicePixelRatio || 1), layer = (h, draw) => { const v = document.createElement('canvas'); v.width = AW * DP; v.height = h * DP; const g = v.getContext('2d'); g.scale(DP, DP); draw(g); return v; };
  const city = (seed, col, win, lo, hi) => layer(260, g => { const r = arcRng(seed); let x = -8; while (x < AW) { const w = 26 + r() * 30, h = lo + r() * (hi - lo); const q = g.createLinearGradient(0, 260 - h, 0, 260); q.addColorStop(0, col[0]); q.addColorStop(1, col[1]); g.fillStyle = q; g.fillRect(x, 260 - h, w, h); if (r() < .4) g.fillRect(x + w / 2 - 1, 260 - h - 14, 2, 14);
    for (let y = 260 - h + 9; y < 250; y += 12) for (let k = x + 6; k < x + w - 6; k += 9) if (r() < .42) { g.fillStyle = `rgba(${win},${.25 + r() * .5})`; g.fillRect(k, y, 4, 6); } x += w + 2; } });
  const far = city(7, ['#5b2a72', '#7a3268'], '255,190,170', 70, 170), near = city(21, ['#2c1142', '#3d1540'], '255,214,150', 40, 120);
  const cloud = layer(60, g => { g.fillStyle = 'rgba(255,214,232,.5)'; for (const [x, y, r] of [[40, 38, 18], [64, 28, 24], [92, 36, 19], [66, 44, 20]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } });
  spawn(); R.peek = () => ({ cur, drop, top: tower[tower.length - 1], floors, over });   // read-only, for tests
  cv.onpointerdown = e => { e.preventDefault(); if (!cur || drop || over) return; drop = { ...cur, y: topY(tower.length) - HANG, vy: 0 }; cur = null; FX.sfx('throw', .25); };

  function land(t) {
    const top = tower[tower.length - 1], i = tower.length - 1, sx = sway(t, i), tx = top.x + sx;
    const D = drop; drop = null;
    const l = Math.max(D.x, tx), r = Math.min(D.x + D.w, tx + top.w);
    if (r - l <= 0) {   // clean miss: it tumbles away and the game ends
      chunks.push({ x: D.x, y: topY(tower.length), w: D.w, hue: D.hue, vx: D.x < tx ? -60 : 60, vy: 0, a: 0, va: D.x < tx ? -2 : 2 });
      over = true; FX.sfx('lose', .4); haptic([30, 40, 60]); if (!still) FX.shake(6); return;
    }
    const off = D.x - tx;
    let nx, nw;
    if (Math.abs(off) <= PERFECT) {
      perfects++; nx = top.x; nw = top.w;
      if (perfects >= 3) nw = Math.min(W0, nw + 8), nx -= (nw - top.w) / 2;
      glow = 1; pop(perfects >= 3 ? `Perfect ×${perfects} 💖` : 'Perfect! ✨', '#ffd36e', perfects >= 3);
      FX.sfx(perfects >= 3 ? 'win' : 'swish', .4); haptic([12, 30, 12]);
      const sy = topY(tower.length) - cam;
      P.burst(tx + top.w / 2, sy + BH / 2, { n: 18 + Math.min(20, perfects * 4), color: perfects >= 3 ? '#ff7aa8' : '#ffd36e', speed: 170, up: 40, size: 2.6, gravity: 220 });
    } else {
      perfects = 0; nx = l - sx; nw = r - l;
      const cut = D.w - nw;   // the slice that hangs over falls off
      chunks.push({ x: off < 0 ? D.x : r, y: topY(tower.length), w: cut, hue: D.hue, vx: off < 0 ? -40 : 40, vy: 0, a: 0, va: off < 0 ? -1.5 : 1.5 });
      FX.sfx('hit', .35); haptic([10]);
    }
    { const dy = topY(tower.length) + BH - cam; for (const ex of [l, r]) P.burst(ex, dy, { n: 7, color: ['#ffe9d2', '#ffb8d0'], speed: 90, life: .45, size: 3, gravity: -20 }); if (!still) FX.shake(perfects ? 2 : 4); }
    tower.push({ x: nx, w: nw, hue: D.hue, born: t }); floors++;
    setT($('arcCnt'), `${floors} floor${floors === 1 ? '' : 's'}`);
    if (floors % 10 === 0) { pop(`${floors} floors! 🏰`, '#7fd0ff', true); play('coin', .4); }
    if (floors >= MAXF) { over = true; return; }
    spawn();
  }
  function block(x, y, w, hue, alpha) {   // a glassy floor with lit heart windows
    c.globalAlpha = alpha == null ? 1 : alpha;
    const g = c.createLinearGradient(0, y, 0, y + BH); g.addColorStop(0, `hsl(${hue % 360},80%,72%)`); g.addColorStop(1, `hsl(${hue % 360},70%,48%)`);
    c.fillStyle = g; c.beginPath(); c.roundRect ? c.roundRect(x, y, w, BH - 1, 4) : c.rect(x, y, w, BH - 1); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x + 4, y + 2, Math.max(0, w - 8), 2); c.fillStyle = 'rgba(60,0,50,.28)'; c.fillRect(x + 2, y + BH - 5, Math.max(0, w - 4), 4); c.fillStyle = 'rgba(60,0,50,.16)'; c.fillRect(x + w - 5, y + 2, 4, BH - 6);
    if (w > 24) { c.fillStyle = 'rgba(255,236,190,.75)'; for (let wx = x + 12; wx < x + w - 8; wx += 22) { heartPath(c, wx, y + 13, 4); c.fill(); } }
    c.globalAlpha = 1;
  }

  arcLoop(R, t => {
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    if (cur) { cur.x += cur.d * cur.v * dt; if (cur.x > AW - cur.w * .15) { cur.x = AW - cur.w * .15; cur.d = -1; } if (cur.x < -cur.w * .85) { cur.x = -cur.w * .85; cur.d = 1; } }
    if (drop) { drop.vy += 2600 * dt; drop.y += drop.vy * dt; if (drop.y >= topY(tower.length)) land(t); }
    const want = Math.min(0, topY(tower.length) - 300); cam += (want - cam) * Math.min(1, dt * 4);
    // sky: dusk pink to starry night as the tower climbs
    const h = Math.min(1, floors / 40), sk = c.createLinearGradient(0, 0, 0, AH);
    sk.addColorStop(0, `hsl(${280 - 40 * h},50%,${16 - 8 * h}%)`); sk.addColorStop(.6, `hsl(${318 - 30 * h},52%,${27 - 14 * h}%)`); sk.addColorStop(1, `hsl(${352 - 40 * h},68%,${48 - 30 * h}%)`); c.fillStyle = sk; c.fillRect(0, 0, AW, AH);
    { const my = 120 - cam * .06, b = still ? 1 : 1 + .02 * Math.sin(t / 700), mg = c.createRadialGradient(276, my, 8, 276, my, 110); mg.addColorStop(0, 'rgba(255,217,190,.42)'); mg.addColorStop(1, 'rgba(255,170,190,0)'); c.fillStyle = mg; c.fillRect(160, my - 110, 200, 220);   // a heart for a moon
      const hg = c.createLinearGradient(0, my - 34, 0, my + 34); hg.addColorStop(0, '#fff3e2'); hg.addColorStop(1, '#ffc0b8'); c.fillStyle = hg; heartPath(c, 276, my, 28 * b); c.fill(); }
    c.drawImage(far, 0, 190 - cam * .22, AW, 260); c.drawImage(near, 0, 184 - cam * .5, AW, 260);
    if (!still || 1) for (let i = 0; i < 4; i++) { const sp = 6 + i * 3, x = ((i * 137 + (still ? 0 : t / 1000 * sp)) % (AW + 150)) - 140, y = ((60 + i * 150 - cam * (.35 + i * .06)) % 620 + 620) % 620 - 60; c.globalAlpha = .16 + .05 * i; c.drawImage(cloud, x, y, AW, 60); } c.globalAlpha = 1;
    c.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 40; i++) { const sx = (i * 97) % AW, sy = ((i * 53 - cam * .3) % AH + AH) % AH; c.globalAlpha = h * (.3 + .5 * ((i * 7) % 5) / 5); c.fillRect(sx, sy, 1.6, 1.6); }
    c.globalAlpha = 1;
    c.save(); c.translate(0, -cam);
    { const gg = c.createLinearGradient(0, GROUND, 0, GROUND + 60); gg.addColorStop(0, '#4a1a4c'); gg.addColorStop(1, '#1a0826'); c.fillStyle = gg; c.fillRect(0, GROUND, AW, 200); } c.fillStyle = 'rgba(255,122,168,.35)'; c.fillRect(0, GROUND, AW, 2);
    const lo = Math.max(0, Math.floor((GROUND - (cam + AH)) / BH) - 1);
    for (let i = lo; i < tower.length; i++) { const b = tower[i], squash = b.born ? Math.max(0, 1 - (t - b.born) / 180) : 0; block(b.x + sway(t, i), topY(i) + squash * 3, b.w, b.hue); }
    if (glow > 0) { const b = tower[tower.length - 1], s = sway(t, tower.length - 1); c.strokeStyle = `rgba(255,220,140,${glow})`; c.lineWidth = 3; c.strokeRect(b.x + s - 2, topY(tower.length - 1) - 2, b.w + 4, BH + 3); glow = Math.max(0, glow - dt * 2.5); }
    // the swinging block on its rope, with a ghost of where it would land
    if (cur) {
      const y = topY(tower.length) - HANG, mid = cur.x + cur.w / 2;
      c.strokeStyle = 'rgba(255,233,210,.75)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(mid, cam - 10); c.lineTo(mid, y - 16); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(mid, y - 16); c.lineTo(cur.x + cur.w * .18, y + 2); c.moveTo(mid, y - 16); c.lineTo(cur.x + cur.w * .82, y + 2); c.stroke(); c.fillStyle = '#ffd9a8'; c.beginPath(); c.arc(mid, y - 16, 5, 0, 7); c.fill();
      { const tp = tower[tower.length - 1], ok = Math.abs(cur.x - tp.x - sway(t, tower.length - 1)) <= PERFECT, lg = c.createLinearGradient(0, y + BH, 0, topY(tower.length)); lg.addColorStop(0, ok ? 'rgba(255,217,168,.4)' : 'rgba(255,255,255,.12)'); lg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = lg; c.fillRect(cur.x, y + BH, cur.w, topY(tower.length) - y - BH); }   // the light turns gold when it lines up
      block(cur.x, y, cur.w, cur.hue);
    }
    if (drop) block(drop.x, drop.y, drop.w, drop.hue);
    chunks = chunks.filter(k => k.y - cam < AH + 80);
    for (const k of chunks) { k.vy += 1500 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.a += k.va * dt;
      c.save(); c.translate(k.x + k.w / 2, k.y + BH / 2); c.rotate(k.a); block(-k.w / 2, -BH / 2, k.w, k.hue, .9); c.restore(); }
    c.restore();
    P.draw(c, dt);
    pops = pops.filter(p => t - p.t < 1000);
    pops.forEach((p, i) => { const k = (t - p.t) / 1000; c.globalAlpha = 1 - k * k; arcText(c, p.txt, 180, (p.big ? 120 : 150) - k * 26 - i * 28, p.big ? 30 : 22, p.col); c.globalAlpha = 1; });
    arcText(c, String(floors), 180, 44, 40, 'rgba(255,255,255,.85)');
    if (!floors && cur && !over) arcText(c, 'Tap to drop', 180, 84, 15, 'rgba(255,255,255,.6)');
    if (over) {
      c.fillStyle = 'rgba(10,4,20,.5)'; c.fillRect(0, 200, AW, 110);
      arcText(c, `${floors} floor${floors === 1 ? '' : 's'}!`, 180, 245, 34); arcText(c, floors >= 30 ? 'Sky-high love 🏰' : floors >= 12 ? 'Solid foundations 💞' : 'Shaky ground 😅', 180, 285, 16, '#ffd36e');
      if (!sent) { sent = true; setTimeout(() => arcDone(M, floors), 1200); }
    }
  });
}
ARC_GAMES.stack = arcStack;
