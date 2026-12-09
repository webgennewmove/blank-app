// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
// ----- Heart Darts: the heart drifts, your aim is fixed, timing is everything -----
// Deterministic per match.seed: the heart's path, speed and size per dart come only from arcRng(M.seed).
function arcDarts(M, R) {
  const c = arcStage(`<span>🎯 Heart Darts</span><span id="arcCnt">0 pts · 5 darts</span>`, 'Tap anywhere to throw at the crosshair. Hits in a row build a combo.');
  const cv = $('arcCv'), dpr = cv.width / AW, calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const rnd = arcRng(M.seed), w1 = 1.1 + rnd() * .5, w2 = 1.7 + rnd() * .6, ph = rnd() * 6, ph2 = rnd() * 6;
  const SPD = [0, 1, 2, 3, 4].map(i => .8 + i * .15 + rnd() * .08), SCL = [0, 1, 2, 3, 4].map(i => 1 - i * .045);   // gets harder, fairly
  const RINGS = [[56, 5, '#4a0f33', '#7a1a52'], [41, 15, '#a3184f', '#d02a6c'], [27, 25, '#e0245e', '#ff6f98'], [13, 50, '#ffd36e', '#fff4cf']];
  const AX = 180, AY = 210, P = FX.parts(), font = (w, s, serif) => `${w} ${s}px ${serif ? "'Cormorant Garamond', Georgia, serif" : 'Inter, sans-serif'}`;
  const txt = (s, x, y, f, col, al) => { c.font = f; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); };
  const shake = px => { if (!calm) FX.shake(px); };

  // --- the board, drawn once to an offscreen canvas (glow + rings + labels), then blitted every frame
  const BW = 190, BH = 170, BX = 95, BY = 88, hit = document.createElement('canvas').getContext('2d');
  const inHeart = (x, y, r) => { heartPath(hit, 0, 0, r); return hit.isPointInPath(x, y); };
  const board = document.createElement('canvas'); board.width = BW * dpr; board.height = BH * dpr;
  { const b = board.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0);
    b.save(); b.shadowColor = 'rgba(255,92,147,.85)'; b.shadowBlur = 22; b.fillStyle = '#4a0f33'; heartPath(b, BX, BY, 58); b.fill(); b.restore();
    RINGS.forEach(([r, , c0, c1]) => { const g = b.createRadialGradient(BX - r * .3, BY - r * .5, 1, BX, BY, r * 1.3); g.addColorStop(0, c1); g.addColorStop(1, c0);
      b.fillStyle = g; heartPath(b, BX, BY, r); b.fill(); b.strokeStyle = 'rgba(255,217,168,.55)'; b.lineWidth = 1.2; b.stroke(); });
    b.fillStyle = 'rgba(255,255,255,.18)'; b.beginPath(); b.ellipse(BX - 24, BY - 34, 13, 7, -.6, 0, 7); b.fill();   // gloss
    // labels: march out to the left until we leave each ring, then put the number in the middle of the band
    const dir = [-.99, -.12]; RINGS.forEach(([r, pts], i) => {
      const out = s => { let t = 0; while (t < 80 && inHeart(dir[0] * t, dir[1] * t - 2, s)) t += .5; return t; };
      const t1 = out(r), t0 = i < 3 ? out(RINGS[i + 1][0]) : 0, t = i < 3 ? (t0 + t1) / 2 : 0;
      b.font = font(800, i === 3 ? 10 : 9); b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillStyle = i === 3 ? '#5b1238' : 'rgba(255,240,246,.85)';
      b.fillText(pts, BX + dir[0] * t, BY + dir[1] * t - 2);
    }); }
  const ringAt = (dx, dy, s) => { for (let i = 3; i >= 0; i--) if (inHeart(dx / s, dy / s, RINGS[i][0])) return i; return -1; };

  // --- the dart sprite: shaft along -y from the tip, heart-shaped flights
  function dart(x, y, s, ang, a) {
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s); c.globalAlpha = a == null ? 1 : a;
    c.fillStyle = '#e8e8f0'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-2.2, 9); c.lineTo(2.2, 9); c.fill();                       // steel tip
    c.fillStyle = '#ffd36e'; c.fillRect(-3, 9, 6, 14); c.fillStyle = '#b8862e'; c.fillRect(-3, 13, 6, 2); c.fillRect(-3, 18, 6, 2);   // gold barrel
    c.fillStyle = '#ddd'; c.fillRect(-1, 23, 2, 14);                                                                               // shaft
    c.fillStyle = '#ff5c93'; heartPath(c, -6, 40, 6); c.fill(); heartPath(c, 6, 40, 6); c.fill();                                // flights
    c.fillStyle = '#ff8fb8'; heartPath(c, 0, 37, 5); c.fill();
    c.restore();
  }

  const INTRO = 2300, rings = [];
  let darts = 5, score = 0, streak = 0, best = 0, fly = null, phase = 0, last = 0, start = performance.now(), live = false, scale = 1, done = false, endT = 0;
  const stuck = [], falling = [], pops = [], log = [], fired = new Set();
  const pos = () => [AX + 110 * Math.sin(phase * w1 + ph), AY - 5 + 70 * Math.sin(phase * w2 + ph2)];
  let spot = null;
  const finish = () => { if (done || R.dead) return; done = true; arcDone(M, Math.max(0, Math.min(250, score))); };

  cv.onpointerup = cv.onpointermove = null;
  cv.onpointerdown = () => {
    if (endT) { if (performance.now() - endT > 700) finish(); return; }
    if (!live || fly || darts <= 0) return;
    fly = performance.now(); haptic([8]); FX.sfx('throw', .3);
  };

  arcLoop(R, t => {
    const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
    const since = t - start;
    if (!live && since >= INTRO && !endT) { live = true; FX.sfx('go', .3); }
    const di = Math.min(4, 5 - darts);
    if (live && !endT) phase += dt * SPD[di];
    scale = FX.lerp(scale, SCL[di], .08);
    const [hx, hy] = pos();

    c.clearRect(0, 0, AW, AH);
    if (!spot) { spot = c.createRadialGradient(AX, AY, 10, AX, AY, 230); spot.addColorStop(0, 'rgba(255,120,170,.16)'); spot.addColorStop(1, 'rgba(0,0,0,0)'); }
    c.fillStyle = spot; c.fillRect(0, 0, AW, AH);
    // board
    c.save(); c.translate(hx, hy); c.scale(scale, scale); c.drawImage(board, -BX, -BY, BW, BH);
    for (const r of rings) { const k = (t - r.t) / 500; if (k < 1) { c.globalAlpha = (1 - k) * .8; c.globalCompositeOperation = 'lighter'; c.fillStyle = '#fff'; heartPath(c, 0, 0, RINGS[r.i][0]); c.fill(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; } }
    c.restore();
    // darts stuck in the board ride along with it and wobble on impact
    for (const d of stuck) { const k = (t - d.t) / 1000, wob = (calm ? .12 : .4) * Math.exp(-k * 6) * Math.sin(k * 45); dart(hx + d.x * scale, hy + d.y * scale, .55, .25 + wob, 1); }
    // crosshair
    const pulse = 1 + .08 * Math.sin(t / 180);
    c.strokeStyle = 'rgba(127,208,255,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(AX, AY, 13 * pulse, 0, 7); c.stroke();
    c.lineWidth = 1.5; c.beginPath(); c.moveTo(AX - 24, AY); c.lineTo(AX - 8, AY); c.moveTo(AX + 8, AY); c.lineTo(AX + 24, AY); c.moveTo(AX, AY - 24); c.lineTo(AX, AY - 8); c.moveTo(AX, AY + 8); c.lineTo(AX, AY + 24); c.stroke();
    c.fillStyle = '#7fd0ff'; c.beginPath(); c.arc(AX, AY, 1.8, 0, 7); c.fill();
    // falling misses
    for (let i = falling.length - 1; i >= 0; i--) { const f = falling[i], k = (t - f.t) / 1000; if (k > 1.1) { falling.splice(i, 1); continue; }
      dart(f.x + 30 * k, f.y + 260 * k * k, .55, .25 + k * 4, 1 - k / 1.1); }

    if (fly) {
      const k = Math.min(1, (t - fly) / 200), e = FX.ease(k);
      dart(AX, 405 - (405 - AY) * e - Math.sin(k * Math.PI) * 18, 1.15 - .6 * e, 0);
      if (k >= 1) {
        fly = null; darts--;
        const ri = ringAt(AX - hx, AY - hy, scale), p = ri < 0 ? 0 : RINGS[ri][1];
        let bonus = 0;
        if (p) { streak++; best = Math.max(best, streak); bonus = streak > 1 ? 2 * (streak - 1) : 0;
          stuck.push({ x: (AX - hx) / scale, y: (AY - hy) / scale, t }); rings.push({ i: ri, t });
          P.burst(AX, AY, { n: p === 50 ? 30 : 14, color: p === 50 ? '#ffd36e' : '#ff8fb8', speed: p === 50 ? 220 : 150, life: .7, size: p === 50 ? 3.5 : 2.5 });
          FX.sfx('hit', .35); play('coin', .45); shake(p === 50 ? 7 : 3); haptic(p === 50 ? [20, 30, 20] : [14]);
        } else { streak = 0; falling.push({ x: AX, y: AY, t }); FX.sfx('miss', .35); play('nope', .35); haptic([30]); }
        score += p + bonus; log.push({ p, bonus });
        pops.push({ x: AX, y: AY - 30, t, s: p === 50 ? 'BULLSEYE 💘' : p ? '+' + p : 'Miss', col: p === 50 ? '#ffd36e' : p ? '#fff' : 'rgba(255,255,255,.6)', big: p === 50 });
        if (bonus) pops.push({ x: AX, y: AY + 4, t: t + 120, s: `combo x${streak}  +${bonus}`, col: '#ff8fb8' });
        setT($('arcCnt'), `${Math.min(250, score)} pts · ${darts} dart${darts === 1 ? '' : 's'}`);
        if (darts <= 0) endT = t + 900;
      }
    } else if (live && darts > 0 && !endT) dart(AX, 405, 1.15, 0);

    P.draw(c, dt);
    for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i], k = (t - p.t) / 1000; if (k < 0) continue; if (k > 1) { pops.splice(i, 1); continue; }
      c.globalAlpha = 1 - k * k; txt(p.s, p.x, p.y - 44 * FX.ease(k), font(800, p.big ? 26 : 20), p.col); c.globalAlpha = 1; }
    // dart pips + streak
    for (let i = 0; i < 5; i++) { const used = i < 5 - darts, r = log[i]; c.fillStyle = !used ? 'rgba(255,255,255,.85)' : r && r.p ? '#ff5c93' : 'rgba(255,255,255,.18)'; heartPath(c, 128 + i * 26, 470, 6); c.fill(); }
    if (streak > 1 && !endT) txt(`🔥 x${streak}`, 14, 22, font(800, 15), '#ffb36e', 'left');

    // 3-2-1 intro
    if (!live && !endT) {
      const n = 3 - Math.floor(since / 700);
      if (n >= 1) { if (!fired.has(n)) { fired.add(n); FX.sfx('tick', .4); haptic([6]); }
        const k = (since % 700) / 700, s = calm ? 1 : 1.4 - .4 * FX.ease(Math.min(1, k * 2));
        c.globalAlpha = 1 - Math.max(0, k - .7) / .3; txt(n, AX, 360, font(600, Math.round(86 * s), true), '#ffd9a8'); c.globalAlpha = 1; }
      else txt('Throw!', AX, 360, font(600, 54, true), '#ffd9a8');
      txt('5 darts. Tap anywhere to throw.', AX, 420, font(500, 13), 'rgba(255,255,255,.65)');
    } else if (live && since < INTRO + 500 && !endT) { c.globalAlpha = 1 - (since - INTRO) / 500; txt('Throw!', AX, 360, font(600, 54, true), '#ffd9a8'); c.globalAlpha = 1; }

    // final tally
    if (endT && t > endT) {
      const k = Math.min(1, (t - endT) / 400), e = FX.ease(k);
      c.fillStyle = `rgba(12,5,22,${.82 * e})`; c.fillRect(0, 0, AW, AH);
      c.globalAlpha = e; const y0 = 110 + (1 - e) * 20;
      txt('Your round', AX, y0, font(600, 34, true), '#ffd9a8');
      log.forEach((r, i) => { const y = y0 + 46 + i * 34, show = t - endT > 250 + i * 140;
        if (!show) return;
        c.fillStyle = 'rgba(255,255,255,.06)'; c.beginPath(); c.roundRect ? c.roundRect(70, y - 14, 220, 28, 10) : c.rect(70, y - 14, 220, 28); c.fill();
        c.fillStyle = r.p === 50 ? '#ffd36e' : r.p ? '#ff5c93' : 'rgba(255,255,255,.25)'; heartPath(c, 88, y + 1, 7); c.fill();
        txt(`Dart ${i + 1}`, 104, y, font(500, 14), 'rgba(255,255,255,.8)', 'left');
        txt(r.p ? `${r.p}${r.bonus ? ` +${r.bonus}` : ''}` : 'miss', 278, y, font(800, 15), r.p === 50 ? '#ffd36e' : r.p ? '#fff' : 'rgba(255,255,255,.4)', 'right'); });
      const tk = Math.min(1, Math.max(0, (t - endT - 950) / 700)), shown = Math.round(Math.min(250, score) * FX.ease(tk));
      if (tk > 0) { txt(`${shown}`, AX, y0 + 252, font(600, 56, true), '#ffd36e'); txt(best > 1 ? `points · best combo x${best}` : 'points', AX, y0 + 288, font(500, 13), 'rgba(255,255,255,.7)'); }
      if (tk >= 1) txt('Tap to send it', AX, 455, font(500, 12), 'rgba(255,255,255,.45)');
      c.globalAlpha = 1;
      if (t - endT > 3000) finish();
    }
  });
}

ARC_GAMES.darts = arcDarts;
