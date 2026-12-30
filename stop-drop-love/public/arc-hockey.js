// Stop, Drop & Love · Arcade. Classic script. Air Hockey: whoever's half the puck is in runs its physics, so your own hits are always instant.
ARC_CARDS.hockey = liveCard('🏒', 'Take the challenge');
ARC_GAMES.hockey = (M, R) => {
  const W = AW, H = AH, m = 9, PR = 14, MR = 25, GW = 62, WIN = 7;   // GW: half the goal's width
  const p = { x: W / 2, y: H / 2, vx: 0, vy: 0, ex: 0, ey: 0 }, me = { x: W / 2, y: H - 70, tx: W / 2, ty: H - 70, vx: 0, vy: 0 }, th = { x: W / 2, y: 70, tx: W / 2, ty: 70 };
  let mine = false, freeze = 0, trail = [], hits = [], pulse = [0, 0], shot = false;
  const table = document.createElement('canvas'), D = Math.min(2, devicePixelRatio || 1); table.width = W * D; table.height = H * D;
  { const g = table.getContext('2d'); g.scale(D, D);
    let q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#2c1250'); q.addColorStop(.5, '#190a30'); q.addColorStop(1, '#4a1238'); g.fillStyle = q; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.055)'; for (let y = 22; y < H; y += 18) for (let x = 18; x < W; x += 18) { g.beginPath(); g.arc(x, y, 1.1, 0, 7); g.fill(); }
    g.lineWidth = 2; g.strokeStyle = 'rgba(255,217,168,.35)'; g.beginPath(); g.moveTo(m, H / 2); g.lineTo(W - m, H / 2); g.stroke(); g.beginPath(); g.arc(W / 2, H / 2, 48, 0, 7); g.stroke();
    g.fillStyle = 'rgba(255,217,168,.16)'; heartPath(g, W / 2, H / 2, 17); g.fill();
    for (const [y, a, b, col] of [[0, 0, Math.PI, LIVE_TH[1]], [H, Math.PI, 0, LIVE_ME[1]]]) { q = g.createRadialGradient(W / 2, y, 10, W / 2, y, 96); q.addColorStop(0, col + '55'); q.addColorStop(1, col + '00'); g.fillStyle = q; g.beginPath(); g.arc(W / 2, y, 96, a, b); g.fill(); g.strokeStyle = col + '88'; g.beginPath(); g.arc(W / 2, y, 84, a, b); g.stroke(); }
    for (const [top, col] of [[true, LIVE_TH[1]], [false, LIVE_ME[1]]]) { const y = top ? m / 2 : H - m / 2, yy = top ? m / 2 : H - m / 2, mid = H / 2;
      g.strokeStyle = col; g.lineWidth = 5; g.lineCap = 'round'; g.shadowColor = col; g.shadowBlur = 12; g.beginPath(); g.moveTo(W / 2 - GW, y); g.lineTo(m / 2 + 10, yy); g.quadraticCurveTo(m / 2, yy, m / 2, top ? yy + 10 : yy - 10); g.lineTo(m / 2, mid + (top ? -3 : 3)); g.moveTo(W / 2 + GW, y); g.lineTo(W - m / 2 - 10, yy); g.quadraticCurveTo(W - m / 2, yy, W - m / 2, top ? yy + 10 : yy - 10); g.lineTo(W - m / 2, mid + (top ? -3 : 3)); g.stroke(); }
  }
  const clampMe = () => { me.tx = Math.max(m + MR, Math.min(W - m - MR, me.tx)); me.ty = Math.max(H / 2 + MR, Math.min(H - m - MR, me.ty)); };
  const flip = a => [W - a[0], H - a[1], -a[2], -a[3]], r1 = v => Math.round(v * 10) / 10, pack = () => [r1(p.x), r1(p.y), r1(p.vx), r1(p.vy)];
  const serve = iServe => { Object.assign(p, { x: W / 2, y: H / 2 + (iServe ? 62 : -62), vx: 0, vy: 0, ex: 0, ey: 0 }); mine = iServe; trail = []; freeze = performance.now() + 900; };
  const spark = (x, y, sp, cols) => { const f = Math.min(1, sp / 700); hits.push({ x, y, t: performance.now(), f }); L0.parts.burst(x, y, { n: 5 + f * 20 | 0, color: cols, speed: 80 + f * 240, life: .4 + f * .2, size: 2 + f * 2, shape: 'spark' }); };
  let L0;
  const wall = (x, y, sp) => { if (sp < 60) return; spark(x, y, sp * .7, ['#fff', '#ffd9a8']); FX.sfx('bounce', Math.min(.5, .1 + sp / 1600)); };
  function step(dt, own) {
    p.x += p.vx * dt; p.y += p.vy * dt; const f = Math.exp(-.32 * dt); p.vx *= f; p.vy *= f;
    if (p.x < m + PR) { p.x = m + PR; wall(m, p.y, Math.abs(p.vx)); p.vx = Math.abs(p.vx) * .92; } if (p.x > W - m - PR) { p.x = W - m - PR; wall(W - m, p.y, Math.abs(p.vx)); p.vx = -Math.abs(p.vx) * .92; }
    const inGoal = Math.abs(p.x - W / 2) < GW - PR * .5;
    if (!inGoal) { if (p.y > H - m - PR && p.y < H) { p.y = H - m - PR; wall(p.x, H - m, Math.abs(p.vy)); p.vy = -Math.abs(p.vy) * .92; } if (p.y < m + PR && p.y > 0) { p.y = m + PR; p.vy = Math.abs(p.vy) * .92; } }
    if (!own) return;
    const dx = p.x - me.x, dy = p.y - me.y, d = Math.hypot(dx, dy) || .01, R2 = PR + MR;
    if (d < R2) {
      const nx = dx / d, ny = dy / d; p.x = me.x + nx * R2; p.y = me.y + ny * R2; const rv = (p.vx - me.vx) * nx + (p.vy - me.vy) * ny;
      if (rv < 0) { p.vx -= 1.85 * rv * nx; p.vy -= 1.85 * rv * ny; const s = Math.hypot(p.vx, p.vy), top = 920; if (s > top) { p.vx *= top / s; p.vy *= top / s; }
        const pow = Math.min(s, top); if (-rv > 40) { spark(me.x + nx * MR, me.y + ny * MR, pow, LIVE_ME.slice(0, 2).concat('#fff')); FX.sfx('hit', .15 + pow / 1800); haptic(pow > 600 ? 22 : 8); if (pow > 640) FX.shake(5); send('hit', { p: pack() }); } }
      p.x = Math.max(m + PR, Math.min(W - m - PR, p.x));
    }
  }
  const send = (k, o) => L0.send({ k, ...o });
  const goal = (iScored, L) => {
    pulse[iScored ? 0 : 1] = performance.now(); const y = iScored ? 14 : H - 14; L.parts.burst(W / 2, y, { n: 70, color: iScored ? LIVE_ME.concat('#ffd9a8', '#fff') : LIVE_TH, speed: 420, life: 1, size: 4, gravity: iScored ? 160 : -160, shape: 'heart' });
    FX.shake(12); FX.flash(iScored ? '#ff8fb8' : '#b56bff', { alpha: .4 }); FX.sfx(iScored ? 'perfect' : 'miss', .55); haptic(iScored ? [30, 40, 80] : [120]);
    const mp = Math.max(...L.score) === WIN - 1; L.say(iScored ? 'GOAL!' : `${L.them} scores`, mp ? 'Match point' : `${L.score[0]} – ${L.score[1]}`, iScored ? '#ffd9a8' : '#d9b3ff', 900);
  };
  liveRun(M, R, { hud: '<span>🏒 Air Hockey</span><span>First to 7</span>', tip: 'Drag your paddle anywhere in your half. Flick through the puck for a smash.', hz: 28,
    init(cv, L) { L0 = L; let off = null;
      cv.onpointerdown = e => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} const q = arcPt(e); off = Math.hypot(q.x - me.x, q.y - me.y) < 70 ? { x: me.x - q.x, y: me.y - q.y } : { x: 0, y: -18 }; me.tx = q.x + off.x; me.ty = q.y + off.y; clampMe(); };
      cv.onpointermove = e => { if (!off && e.pointerType !== 'mouse') return; const q = arcPt(e), o = off || { x: 0, y: 0 }; me.tx = q.x + o.x; me.ty = q.y + o.y; clampMe(); };
      cv.onpointerup = cv.onpointercancel = () => { off = null; }; },
    start(L, first) { serve(first); },
    net(L) { const o = { k: 's', m: [r1(me.x), r1(me.y)] }; if (mine) o.p = pack(); return o; },
    msg(o, L) {
      if (o.m) { th.tx = W - o.m[0]; th.ty = H - o.m[1]; }
      if (o.k === 'goal') { L.score = [o.s[1], o.s[0]]; goal(true, L); serve(false); return; }
      if (o.p && (o.k === 'own' || !mine)) {
        const ox = p.x + p.ex, oy = p.y + p.ey, q = flip(o.p); [p.x, p.y, p.vx, p.vy] = q;
        const still = Math.abs(p.vx) + Math.abs(p.vy) < 1; if (!still && performance.now() > freeze) for (let i = 0; i < 4; i++) step(L.lat / 4, false);
        p.ex = ox - p.x; p.ey = oy - p.y; if (Math.hypot(p.ex, p.ey) > 160) p.ex = p.ey = 0;
        if (o.k === 'own') mine = true; if (o.k === 'hit') { spark(p.x, p.y - PR, Math.hypot(p.vx, p.vy), LIVE_TH.slice(0, 2)); FX.sfx('hit', .3); }
      }
    },
    frame(c, t, dt, L) {
      const ox = me.x, oy = me.y, k = 1 - Math.exp(-42 * dt); me.x += (me.tx - me.x) * k; me.y += (me.ty - me.y) * k;
      if (dt > 0) { me.vx = me.vx * .4 + (me.x - ox) / dt * .6; me.vy = me.vy * .4 + (me.y - oy) / dt * .6; const s = Math.hypot(me.vx, me.vy); if (s > 1100) { me.vx *= 1100 / s; me.vy *= 1100 / s; } }
      const j = 1 - Math.exp(-24 * dt); th.x += (th.tx - th.x) * j; th.y += (th.ty - th.y) * j;
      if (L.phase === 'play' && t > freeze) {
        for (let i = 0; i < 5; i++) step(dt / 5, mine);
        if (mine && p.y > H + PR) { L.score[1]++; send('goal', { s: L.score }); if (L.score[1] >= WIN) { goal(false, L); L.end('lost'); } else { goal(false, L); serve(true); } }
        else if (mine && p.y < H / 2 - 4) { mine = false; send('own', { p: pack() }); }
      }
      const e = Math.exp(-14 * dt); p.ex *= e; p.ey *= e; const px = p.x + p.ex, py = p.y + p.ey, sp = Math.hypot(p.vx, p.vy);
      c.drawImage(table, 0, 0, W, H);
      for (const i of [0, 1]) { const a = t - pulse[i]; if (pulse[i] && a < 900) { const y = i ? H : 0, g = c.createRadialGradient(W / 2, y, 0, W / 2, y, 240); g.addColorStop(0, (i ? 'rgba(181,107,255,' : 'rgba(255,143,184,') + .7 * (1 - a / 900) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); } }
      c.globalAlpha = .13; arcText(c, L.score[1], W / 2, H / 2 - 100, 92, LIVE_TH[0]); arcText(c, L.score[0], W / 2, H / 2 + 104, 92, LIVE_ME[0]); c.globalAlpha = 1;
      // puck trail: longer and hotter the faster it goes
      if (!L.still) { trail.push([px, py]); while (trail.length > 14) trail.shift(); c.globalCompositeOperation = 'lighter'; trail.forEach(([x, y], i) => { const a = i / trail.length * Math.min(1, sp / 420) * .42; if (a < .02) return; c.fillStyle = sp > 620 ? `rgba(255,170,90,${a})` : `rgba(255,143,184,${a})`; c.beginPath(); c.arc(x, y, PR * (i / trail.length), 0, 7); c.fill(); }); c.globalCompositeOperation = 'source-over'; }
      hits = hits.filter(h => t - h.t < 420); for (const h of hits) { const a = (t - h.t) / 420; c.strokeStyle = `rgba(255,255,255,${(1 - a) * .6 * h.f + .05})`; c.lineWidth = 2.5 * (1 - a) + .5; c.beginPath(); c.arc(h.x, h.y, 8 + a * (24 + h.f * 40), 0, 7); c.stroke(); }
      c.fillStyle = 'rgba(0,0,0,.35)'; for (const q of [me, th]) { c.beginPath(); c.ellipse(q.x + 2, q.y + 7, MR, MR * .9, 0, 0, 7); c.fill(); }
      liveDisc(c, th.x, th.y, MR, LIVE_TH, L.them[0].toUpperCase()); liveDisc(c, me.x, me.y, MR, LIVE_ME, '♥', 18);
      if (py < H + PR && py > -PR) { c.save(); c.shadowColor = sp > 620 ? '#ff9f4a' : '#ffd9a8'; c.shadowBlur = 10 + Math.min(18, sp / 40); const g = c.createRadialGradient(px - 4, py - 5, 1, px, py, PR); g.addColorStop(0, '#fff'); g.addColorStop(.6, '#ffe6c4'); g.addColorStop(1, '#f0a860'); c.fillStyle = g; c.beginPath(); c.arc(px, py, PR, 0, 7); c.fill(); c.restore(); c.strokeStyle = 'rgba(140,60,40,.4)'; c.lineWidth = 1.5; c.beginPath(); c.arc(px, py, PR * .62, 0, 7); c.stroke(); }
    } });
};
