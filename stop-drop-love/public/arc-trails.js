// Stop, Drop & Love · Arcade. Classic script. Light Trails: live. Each phone referees its own crashes, so you only ever lose to a wall you could see.
ARC_CARDS.trails = liveCard('💫', 'Accept the race');
ARC_GAMES.trails = (M, R) => {
  const NX = 30, NY = 40, S = 12, WIN = 3; let g, me, th, dir, turns, prog, out, round = 0, dead = null, deadAt = 0, startAt = 0, thT = 0, tok = 0;
  const bg = document.createElement('canvas'), D = Math.min(2, devicePixelRatio || 1); bg.width = AW * D; bg.height = AH * D;
  { const q = bg.getContext('2d'); q.scale(D, D); let z = q.createRadialGradient(180, 240, 20, 180, 240, 330); z.addColorStop(0, '#3a1458'); z.addColorStop(1, '#0d0418'); q.fillStyle = z; q.fillRect(0, 0, AW, AH); q.strokeStyle = 'rgba(255,170,210,.07)'; for (let x = 0; x <= NX; x += 2) { q.beginPath(); q.moveTo(x * S, 0); q.lineTo(x * S, AH); q.stroke(); } for (let y = 0; y <= NY; y += 2) { q.beginPath(); q.moveTo(0, y * S); q.lineTo(AW, y * S); q.stroke(); } q.lineWidth = 5; q.shadowBlur = 14; q.strokeStyle = q.shadowColor = '#ff8fb8'; q.strokeRect(2, 2, AW - 4, AH - 4); }
  const reset = t => { g = new Uint8Array(NX * NY); me = [[15, 32]]; th = [[14, 7]]; g[32 * NX + 15] = 1; g[7 * NX + 14] = 2; dir = [0, -1]; turns = []; prog = 0; out = []; dead = null; startAt = t; thT = t; };
  reset(0);
  const turn = (x, y) => { const l = turns.length ? turns[turns.length - 1] : dir; if (turns.length > 2 || (l[0] === x && l[1] === y) || (l[0] === -x && l[1] === -y)) return; turns.push([x, y]); haptic(7); FX.sfx('swish', .16); };
  const px = p => [(p[0] + .5) * S, (p[1] + .5) * S];
  let LL; const crash = (p, c) => { const [x, y] = px(p); LL.parts.burst(x, y, { n: 80, color: c.concat('#fff'), speed: 360, life: 1, size: 4, shape: 'spark' }); FX.shake(13); FX.flash(c[1], { alpha: .35 }); FX.sfx('splash', .5); haptic([90, 30, 60]); };
  const die = (L, w) => { if (dead && dead !== w) dead = 'both'; else if (!dead) { dead = w; deadAt = performance.now(); } else return; crash(w === 'me' ? me[me.length - 1] : th[th.length - 1], w === 'me' ? LIVE_ME : LIVE_TH); };
  const key = e => { if (R.dead) return removeEventListener('keydown', key); const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[e.key]; if (d) { e.preventDefault(); turn(...d); } };
  const trail = (c, P, C, hx, hy) => { const run = (w, st, blur) => { c.lineWidth = w; c.strokeStyle = st; c.shadowColor = C[1]; c.shadowBlur = blur; c.beginPath(); P.forEach((p, i) => { const [x, y] = px(p); if (i === P.length - 1) return; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.lineTo(hx, hy); c.stroke(); }; c.save(); c.lineCap = c.lineJoin = 'round'; run(8, C[1], 14); run(2.5, C[0], 0); c.restore(); };
  liveRun(M, R, { hud: '<span>💫 Light Trails</span><span>First to 3</span>', tip: 'Swipe to turn. Don\'t hit a wall, their trail or your own. It speeds up.', hz: 24,
    init(cv, L) { LL = L; let a = null; addEventListener('keydown', key);
      cv.onpointerdown = e => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} a = arcPt(e); };
      cv.onpointermove = e => { if (!a) return; const p = arcPt(e), dx = p.x - a.x, dy = p.y - a.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 13) return; Math.abs(dx) > Math.abs(dy) ? turn(Math.sign(dx), 0) : turn(0, Math.sign(dy)); a = p; };
      cv.onpointerup = cv.onpointercancel = () => { a = null; }; },
    start() { tok++; round = 0; reset(performance.now()); },
    net() { if (!out.length) return null; const c = out; out = []; return { k: 't', r: round, c }; },
    msg(o, L) { if (o.r !== round) return;
      if (o.c) { for (const [x, y] of o.c) { const X = NX - 1 - x, Y = NY - 1 - y; if (!(X >= 0 && Y >= 0 && X < NX && Y < NY)) continue; th.push([X, Y]); if (!g[Y * NX + X]) g[Y * NX + X] = 2; } thT = performance.now(); }
      if (o.k === 'x') die(L, 'them'); },
    frame(c, t, dt, L) {
      if (startAt < L.t0) startAt = L.t0; const el = (t - startAt) / 1000, v = Math.min(17, 8.5 + el * .38);
      if (L.phase === 'play' && !dead && el > 0) { prog += v * dt; while (prog >= 1 && !dead) { prog -= 1; if (turns.length) dir = turns.shift(); const h = me[me.length - 1], x = h[0] + dir[0], y = h[1] + dir[1];
        if (x < 0 || y < 0 || x >= NX || y >= NY || g[y * NX + x]) { L.send({ k: 'x', r: round, c: out }); out = []; die(L, 'me'); } else { g[y * NX + x] = 1; me.push([x, y]); out.push([x, y]); } } }
      if (dead && L.phase === 'play' && t - deadAt > 500 && deadAt) { deadAt = 0; if (dead === 'me') L.score[1]++; if (dead === 'them') L.score[0]++; const w = dead, k0 = tok;
        if (L.score[1] >= WIN) return L.end('lost'); if (L.score[0] < WIN) L.say(w === 'both' ? 'Both out!' : w === 'them' ? 'Round to you!' : `${L.them} takes it`, `${L.score[0]} – ${L.score[1]}`, w === 'them' ? '#ffd9a8' : '#fff', 1300); setTimeout(() => { if (R.dead || tok !== k0 || L.phase !== 'play' || L.score[0] >= WIN) return; round++; reset(performance.now() + 700); L.say('GO!', '', '#fff', 600); }, 1400); }
      c.drawImage(bg, 0, 0, AW, AH); c.globalAlpha = .12; arcText(c, L.score[1], 180, 130, 90, LIVE_TH[0]); arcText(c, L.score[0], 180, 350, 90, LIVE_ME[0]); c.globalAlpha = 1;
      let [hx, hy] = px(me[me.length - 1]); if (me.length > 1 && !dead) { const a = px(me[me.length - 2]), k = Math.min(1, prog); hx = a[0] + (hx - a[0]) * k; hy = a[1] + (hy - a[1]) * k; }
      const q = px(th[th.length - 1]); let tx = q[0], ty = q[1]; if (th.length > 1 && !dead) { const a = px(th[th.length - 2]), k = Math.min(1, (t - thT) / 1000 * v + .3); tx = a[0] + (tx - a[0]) * k; ty = a[1] + (ty - a[1]) * k; }
      trail(c, th, LIVE_TH, tx, ty); trail(c, me, LIVE_ME, hx, hy);
      for (const [x, y, C, d] of [[tx, ty, LIVE_TH, dead === 'them' || dead === 'both'], [hx, hy, LIVE_ME, dead === 'me' || dead === 'both']]) { if (d) continue; c.save(); c.shadowColor = C[1]; c.shadowBlur = 22; c.fillStyle = '#fff'; heartPath(c, x, y, 9 + (L.still ? 0 : Math.sin(t / 90))); c.fill(); c.restore(); }
    } });
};
