// Stop, Drop & Love · Arcade. Classic script. Paint Battle: one shared board, live. Every square carries a counter, so both phones always settle on the same colours.
ARC_CARDS.paint = liveCard('🎨', 'Pick up a brush');
ARC_GAMES.paint = (M, R) => {
  const NX = 9, NY = 11, S = 40, Y0 = 40, TIME = 40, N = NX * NY, B = [];
  let q = [], ink = 1, lastC = -1, down = false, ptr = null, dry = 0, tick = 99, finAt = 0, cnt = [0, 0], bombs = [];
  const at = (x, y) => { const i = Math.floor(x / S), j = Math.floor((y - Y0) / S); return i < 0 || j < 0 || i >= NX || j >= NY ? -1 : j * NX + i; };
  const secs = L => L.phase === 'play' ? (performance.now() - L.t0) / 1000 : 0;
  liveRun(M, R, { hud: '<span>🎨 Paint Battle</span><span id="pbT">40s</span>', tip: 'Drag to paint, over their colour too. Lift off to refill your ink. Grab 💣 for a splash.', hz: 16,
    init(cv, L) {
      const me = L.host ? 1 : 2, set = (k, free) => { const c = B[k]; if (!c || c.o === me) return false; if (!free) { if (ink < .045) { if (performance.now() - dry > 500) { dry = performance.now(); FX.sfx('miss', .15); haptic(30); } return false; } ink -= .045; } c.v++; c.o = me; c.t = performance.now(); q.push([k, c.v]); return true; };
      const hit = k => { if (k < 0 || L.phase !== 'play' || finAt) return; const x = k % NX, y = k / NX | 0, b = bombs.find(z => z.k === k && z.live);
        if (b) { b.live = false; L.send({ k: 'boom', b: b.i }); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (x + i >= 0 && x + i < NX && y + j >= 0 && y + j < NY) { B[k + i + j * NX].o === me || set(k + i + j * NX, true); } ink = 1; L.parts.burst(x * S + 20, Y0 + y * S + 20, { n: 60, color: LIVE_ME.concat('#ffd9a8'), speed: 340, life: .8, size: 5 }); FX.shake(9); FX.sfx('splash', .6); haptic([30, 30, 60]); L.say('SPLASH!', '', '#ffd9a8', 600); }
        else if (set(k)) { L.parts.burst(x * S + 20, Y0 + y * S + 20, { n: 5, color: LIVE_ME, speed: 90, life: .35, size: 3 }); FX.sfx('pop', .14); haptic(4); } };
      const line = (a, b) => { const d = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 12)); for (let i = 1; i <= d; i++) { const k = at(a.x + (b.x - a.x) * i / d, a.y + (b.y - a.y) * i / d); if (k !== lastC) { lastC = k; hit(k); } } };
      cv.onpointerdown = e => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} down = true; ptr = arcPt(e); lastC = -1; line(ptr, ptr); };
      cv.onpointermove = e => { if (!down) return; const p = arcPt(e); line(ptr, p); ptr = p; };
      cv.onpointerup = cv.onpointercancel = () => { down = false; };
      for (let k = 0; k < N; k++) B[k] = { v: 0, o: 0, t: 0 };
    },
    start(L) { for (let k = 0; k < N; k++) B[k] = { v: 0, o: 0, t: 0 }; q = []; ink = 1; finAt = 0; tick = 99; L.score = [0, 0]; const r = arcRng(M.seed); bombs = [6, 13, 20, 27, 33].map((t, i) => ({ i, t, k: (1 + Math.floor(r() * (NY - 2))) * NX + 1 + Math.floor(r() * (NX - 2)), live: true, shown: false })); },
    net() { if (!q.length) return null; return { k: 'c', c: q.splice(0, 60) }; },
    msg(o, L) {
      const me = L.host ? 1 : 2, th = 3 - me;
      if (o.k === 'c') for (const [k, v] of o.c) { const c = B[k]; if (c && (v > c.v || (v === c.v && !L.host))) { c.v = v; c.o = th; c.t = performance.now(); } }   // a dead heat on one square goes to the host's phone, on both phones
      if (o.k === 'boom' && bombs[o.b]) { bombs[o.b].live = false; const k = bombs[o.b].k; L.parts.burst(k % NX * S + 20, Y0 + (k / NX | 0) * S + 20, { n: 40, color: LIVE_TH, speed: 300, life: .7, size: 4 }); FX.shake(5); FX.sfx('splash', .35); }
      if (o.k === 'fin') [...o.b].forEach((x, k) => { B[k].o = +x; });
    },
    frame(c, t, dt, L) {
      const me = L.host ? 1 : 2, s = secs(L), left = Math.ceil(TIME - s); if (!down) ink = Math.min(1, ink + dt * .75); else ink = Math.min(1, ink + dt * .22);
      if (L.phase === 'play') { setT($('pbT'), Math.max(0, left) + 's'); if (left <= 5 && left < tick && left > 0) { tick = left; FX.sfx('tick', .5); } }
      let a = 0, b = 0; for (const x of B) x.o === me ? a++ : x.o && b++; if (L.phase !== 'over') L.score = [a, b];
      cnt[0] += (a - cnt[0]) * Math.min(1, dt * 9); cnt[1] += (b - cnt[1]) * Math.min(1, dt * 9);
      c.fillStyle = '#1b0a30'; c.fillRect(0, 0, AW, AH);
      const tot = Math.max(1, cnt[0] + cnt[1]), w = (cnt[0] + .5) / (tot + 1) * 336; c.save(); c.beginPath(); c.roundRect(12, 12, 336, 16, 8); c.clip(); c.fillStyle = LIVE_TH[1]; c.fillRect(12, 12, 336, 16); c.fillStyle = LIVE_ME[1]; c.fillRect(12, 12, w, 16); c.fillStyle = '#fff'; c.fillRect(11 + w, 12, 2, 16); c.restore(); arcText(c, a, 28, 20.5, 12); arcText(c, b, 332, 20.5, 12);
      for (let k = 0; k < N; k++) { const x = k % NX * S, y = Y0 + (k / NX | 0) * S, q = B[k], e = L.still ? 1 : Math.min(1, (t - q.t) / 180), z = 2 + (1 - FX.ease(e)) * 14;
        c.fillStyle = (k + (k / NX | 0) * 0) % 2 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.085)'; c.beginPath(); c.roundRect(x + 2, y + 2, S - 4, S - 4, 9); c.fill();
        if (q.o) { const P = q.o === me ? LIVE_ME : LIVE_TH, g = c.createLinearGradient(x, y, x, y + S); g.addColorStop(0, P[0]); g.addColorStop(.35, P[1]); g.addColorStop(1, P[2]); c.fillStyle = g; c.beginPath(); c.roundRect(x + z, y + z, S - z * 2, S - z * 2, 9); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.roundRect(x + z + 5, y + z + 4, Math.max(0, S - z * 2 - 10), 4, 2); c.fill(); } }
      for (const z of bombs) if (z.live && s > z.t && L.phase === 'play') { if (!z.shown) { z.shown = true; FX.sfx('coin', .4); } const x = z.k % NX * S + 20, y = Y0 + (z.k / NX | 0) * S + 20, r = L.still ? 0 : (t / 700) % 1; c.strokeStyle = `rgba(255,217,168,${1 - r})`; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 16 + r * 24, 0, 7); c.stroke(); arcText(c, '💣', x, y, 26 + (L.still ? 0 : 3 * Math.sin(t / 120))); }
      if (down && ptr) { c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 5; c.beginPath(); c.arc(ptr.x, ptr.y, 27, 0, 7); c.stroke(); c.strokeStyle = ink < .15 ? '#ff6b5c' : '#ffd9a8'; c.beginPath(); c.arc(ptr.x, ptr.y, 27, -1.57, -1.57 + 6.283 * ink); c.stroke(); }
      if (L.phase === 'play' && s > TIME && !finAt) { finAt = t; L.say('TIME!', '', '#fff', 700); FX.sfx('whistle', .5); }
      if (finAt && L.phase === 'play' && L.host && t - finAt > 700) { L.send({ k: 'fin', b: B.map(x => x.o).join('') }); L.end(a === b ? 'tie' : a > b ? 'won' : 'lost'); }
    } });
};
