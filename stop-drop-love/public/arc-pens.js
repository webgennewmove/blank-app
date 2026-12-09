// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
// ----- Penalty Shootout: secret picks on both phones, the server reveals the kick once both are in -----
const PEN = { L: 54, R: 306, T: 150, B: 300, spot: [180, 440] };   // goal mouth on the 360x480 stage
const penZone = z => { const w = (PEN.R - PEN.L) / 3, h = (PEN.B - PEN.T) / 2, cx = z % 3, cy = Math.floor(z / 3);
  return { x: PEN.L + cx * w, y: PEN.T + cy * h, w, h, mx: PEN.L + (cx + .5) * w, my: PEN.T + (cy + .5) * h }; };
const penSeenKey = id => 'sdl-pens-seen:' + id;
const penSeen = id => +(localStorage.getItem(penSeenKey(id)) || 0);
const penSetSeen = (id, n) => { try { localStorage.setItem(penSeenKey(id), String(n)); } catch (e) {} };
const penDots = (kicks, who) => { const mine = kicks.filter(k => k.by === who), n = Math.max(5, mine.length);
  return Array.from({ length: n }, (_, i) => i < mine.length ? (mine[i].goal ? '<b style="color:#7dffb0">●</b>' : '<b style="color:#ff6b8a">✕</b>') : '<span style="opacity:.35">○</span>').join(' '); };

ARC_CARDS.pens = (M, them, A) => {
  const P = M.pens; if (!P) return '';
  const C = P.cur, unseen = P.kicks.length > penSeen(M.id), sd = P.taken.me >= 5 && P.taken.them >= 5;
  let h = `<div class="racks"><div><small class="muted">You · ${P.goals.me}</small><p style="letter-spacing:2px">${penDots(P.kicks, 'me')}</p></div><div><small class="muted">${them} · ${P.goals.them}</small><p style="letter-spacing:2px">${penDots(P.kicks, 'them')}</p></div></div>`;
  if (sd) h += '<p class="small" style="color:#ffd36e"><b>Sudden death 😬</b></p>';
  if (C) {
    const role = C.role === 'shoot' ? "You're shooting ⚽" : "You're in goal 🧤";
    if (C.mine == null) h += `<p class="small"><b>${role}</b>${C.theirsIn ? ` · ${them} has picked` : ''}</p><button class="btn wide" id="arcGo">${unseen ? 'Watch the last kick, then ' : ''}${C.role === 'shoot' ? 'Take your kick ⚽' : 'Get in goal 🧤'}</button>`;
    else h += `<p class="muted small">${role.replace("You're", "You're")} · locked in. Waiting for ${them}…</p><button class="btn wide" id="arcGo" style="opacity:.85">Watch the pitch 👀</button>`;
  }
  return h;
};

function arcPens(M0, R) {
  const them = state.partner ? state.partner.name : 'Them', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const c = arcStage(`<span>⚽ Penalty Shootout</span><span id="arcCnt"></span>`, '');
  const cv = $('arcCv'), parts = FX.parts();
  let M = M0, sel = -1, busy = false, anim = null, queue = [], ripple = null, flash = null, endAt = 0, endFx = false, last = performance.now();
  const vis = () => M.pens.kicks.slice(0, anim ? anim.k.i : queue.length ? queue[0].i : 1e9);   // kicks already shown on this phone
  const cur = () => state && state.arcade && state.arcade.match && state.arcade.match.id === M0.id ? state.arcade.match : null;
  const setHud = () => { const P = M.pens, C = P.cur;
    const V = vis(); setT($('arcCnt'), `You ${V.filter(k => k.by === 'me' && k.goal).length} – ${V.filter(k => k.by === 'them' && k.goal).length} ${them}`);
    setT($('arcTip'), !C ? '' : C.mine == null ? (C.role === 'shoot' ? "You're shooting. Tap a corner, then Shoot." : "You're in goal. Tap where you'll dive, then Dive.") : `Locked in. Waiting for ${them}…`); };
  // replay any kicks this phone hasn't watched yet
  const seen = penSeen(M.id); queue = M.pens.kicks.slice(seen).map((k, i) => ({ ...k, i: seen + i }));
  if (queue.length > 2) { queue = queue.slice(-1); }   // don't make them sit through a backlog
  setHud();
  const btn = { x: 100, y: 358, w: 160, h: 46 };
  cv.onpointerdown = e => {
    const C = M.pens.cur; if (anim || busy || !C || C.mine != null || endAt) return;
    const p = arcPt(e);
    if (sel >= 0 && p.x > btn.x && p.x < btn.x + btn.w && p.y > btn.y && p.y < btn.y + btn.h) return lock();
    for (let z = 0; z < 6; z++) { const r = penZone(z); if (p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h) { sel = z; FX.sfx('tick'); haptic([8]); return; } }
  };
  async function lock() {
    busy = true; const C = M.pens.cur; FX.sfx('go'); haptic([12]);
    C.mine = sel; setHud();
    const r = await api('/a/pens/pick', { id: M.id, n: C.n, zone: sel });
    busy = false;
    if (R.dead) return;
    if (r.error) { toast(r.error === 'stale' ? 'That kick already happened' : 'Try again'); sel = -1; await route(); if (cur()) { M = cur(); setHud(); } return; }
    if (r.kick) queue.push({ ...r.kick, i: C.n, done: r.done });
    route();   // pick up the new state (score, next kick); the animation doesn't wait on it
  }
  const keeper = (x, y, ang, col, reach) => {   // a stylised keeper: body, head, arms out, gloves
    c.save(); c.translate(x, y); c.rotate(ang);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 4, 26, 6, 0, 0, 7); c.fill();
    c.strokeStyle = '#1b0a2a'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-7, -30); c.lineTo(-11, 0); c.moveTo(7, -30); c.lineTo(11, 0); c.stroke();   // legs
    const a = 26 + reach * 16;
    c.strokeStyle = col; c.lineWidth = 8; c.beginPath(); c.moveTo(-12, -58); c.lineTo(-a, -70 - reach * 6); c.moveTo(12, -58); c.lineTo(a, -70 - reach * 6); c.stroke();   // arms
    c.fillStyle = col; c.beginPath(); c.roundRect ? c.roundRect(-15, -66, 30, 38, 9) : c.rect(-15, -66, 30, 38); c.fill();   // shirt
    c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '700 13px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('1', 0, -47);
    c.fillStyle = '#f3c9a8'; c.beginPath(); c.arc(0, -76, 9, 0, 7); c.fill();   // head
    c.fillStyle = '#fff'; [[-a, -70 - reach * 6], [a, -70 - reach * 6]].forEach(([gx, gy]) => { c.beginPath(); c.arc(gx, gy, 6.5, 0, 7); c.fill(); });   // gloves
    c.restore();
  };
  const ball = (x, y, r, spin) => {
    c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 8; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.shadowBlur = 0;
    c.fillStyle = '#20102e'; for (let i = 0; i < 3; i++) { const a = spin + i * 2.1; c.beginPath(); c.arc(x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, r * .26, 0, 7); c.fill(); }
  };
  const scene = (t) => {
    // night sky + floodlight glow
    const sky = c.createLinearGradient(0, 0, 0, PEN.B); sky.addColorStop(0, '#12061e'); sky.addColorStop(1, '#2a0f3c'); c.fillStyle = sky; c.fillRect(0, 0, AW, AH);
    [[40, 30], [320, 30]].forEach(([x, y]) => { const g = c.createRadialGradient(x, y, 2, x, y, 140); g.addColorStop(0, 'rgba(255,240,210,.35)'); g.addColorStop(1, 'rgba(255,240,210,0)'); c.fillStyle = g; c.fillRect(0, 0, AW, 260); });
    // ad board
    c.fillStyle = 'rgba(224,36,94,.18)'; c.fillRect(0, 112, AW, 26); c.strokeStyle = 'rgba(255,211,110,.35)'; c.lineWidth = 1; c.strokeRect(-1, 112, AW + 2, 26);
    c.globalAlpha = .55 + .15 * Math.sin(t / 700); arcText(c, 'STOP · DROP · LOVE   ·   SHOOTOUT 2026   ·   STOP · DROP · LOVE', 180, 125, 10, '#ffd1dc'); c.globalAlpha = 1;
    // pitch, mown stripes, box lines
    const pg = c.createLinearGradient(0, PEN.B - 10, 0, AH); pg.addColorStop(0, '#0f5a3a'); pg.addColorStop(1, '#1b7a4c'); c.fillStyle = pg; c.fillRect(0, PEN.B - 10, AW, AH);
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; c.beginPath(); c.moveTo(i * 60 - 40, PEN.B - 10); c.lineTo(i * 60 + 20, PEN.B - 10); c.lineTo(i * 90 - 210 + 90, AH); c.lineTo(i * 90 - 210, AH); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, PEN.B); c.lineTo(AW, PEN.B); c.moveTo(20, PEN.B); c.lineTo(4, 360); c.lineTo(356, 360); c.lineTo(340, PEN.B); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(PEN.spot[0], PEN.spot[1] + 10, 5, 2.5, 0, 0, 7); c.fill();
    // net (with ripple)
    const back = { L: PEN.L + 22, R: PEN.R - 22, T: PEN.T + 16, B: PEN.B - 8 };
    c.fillStyle = 'rgba(255,255,255,.04)'; c.fillRect(back.L, back.T, back.R - back.L, back.B - back.T);
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1;
    const rip = (x, y) => { if (!ripple) return [x, y]; const k = (t - ripple.t) / 1000; if (k > 1.4) return [x, y];
      const d = Math.hypot(x - ripple.x, y - ripple.y), a = 9 * Math.exp(-k * 3) * Math.max(0, 1 - d / 140); return [x + (x - ripple.x) / (d + 1) * a * Math.sin(d / 9 - k * 20), y + a * 1.2 * Math.cos(d / 9 - k * 20)]; };
    for (let gx = back.L; gx <= back.R + .1; gx += (back.R - back.L) / 14) { c.beginPath(); for (let gy = back.T; gy <= back.B + .1; gy += 10) { const [x, y] = rip(gx, gy); gy === back.T ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
    for (let gy = back.T; gy <= back.B + .1; gy += (back.B - back.T) / 8) { c.beginPath(); for (let gx = back.L; gx <= back.R + .1; gx += 10) { const [x, y] = rip(gx, gy); gx === back.L ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); }
    c.beginPath(); c.moveTo(PEN.L, PEN.T); c.lineTo(back.L, back.T); c.moveTo(PEN.R, PEN.T); c.lineTo(back.R, back.T); c.moveTo(PEN.L, PEN.B); c.lineTo(back.L, back.B); c.moveTo(PEN.R, PEN.B); c.lineTo(back.R, back.B); c.stroke();
    // frame
    c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round'; c.shadowColor = 'rgba(255,209,220,.7)'; c.shadowBlur = 12;
    c.beginPath(); c.moveTo(PEN.L, PEN.B); c.lineTo(PEN.L, PEN.T); c.lineTo(PEN.R, PEN.T); c.lineTo(PEN.R, PEN.B); c.stroke(); c.shadowBlur = 0;
  };
  const scoreboard = () => {
    const P = M.pens, row = (who, y, label) => { const ks = P.kicks.filter(k => k.by === who), shown = vis().filter(k => k.by === who), n = Math.max(5, ks.length + (ks.length >= 5 ? 1 : 0));
      arcText(c, label, 54, y, 12, '#ffd1dc'); const sp = Math.min(22, 230 / n);
      for (let i = 0; i < n; i++) { const x = 112 + i * sp, k = shown[i]; c.beginPath(); c.arc(x, y, 7, 0, 7);
        if (k) { c.fillStyle = k.goal ? '#3ee08a' : '#ff4d6d'; c.fill(); } else { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; c.stroke(); } } };
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect ? c.roundRect(10, 10, 340, 62, 14) : c.rect(10, 10, 340, 62); c.fill();
    row('me', 28, 'You'); row('them', 54, them.slice(0, 9));
  };
  arcLoop(R, t => {
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    // fresh state from a poke: queue any kicks we haven't animated yet
    const fresh = cur();
    if (fresh && fresh !== M && fresh.pens) {
      const known = Math.max(penSeen(M.id), ...queue.map(q => q.i + 1), anim ? anim.k.i + 1 : 0);
      fresh.pens.kicks.slice(known).forEach((k, j) => queue.push({ ...k, i: known + j }));
      const keepMine = M.pens.cur && fresh.pens.cur && M.pens.cur.n === fresh.pens.cur.n && M.pens.cur.mine != null ? M.pens.cur.mine : null;
      M = fresh; if (keepMine != null && M.pens.cur.mine == null) M.pens.cur.mine = keepMine;
      if (!anim) { sel = -1; setHud(); }
    } else if (!fresh && !endAt && !anim && !busy && state && state.arcade && !state.arcade.match) { endAt = t; }   // called off
    if (!anim && queue.length) {
      const k = queue.shift(); anim = { k, t0: t, hit: false }; sel = -1;
      setHud(); setT($('arcTip'), k.by === 'me' ? 'You step up…' : `${them} steps up…`);
    }
    const shake = !still;
    c.clearRect(0, 0, AW, AH); scene(t);
    // keeper colours: pink when it's me in goal, gold when it's them
    const C = M.pens.cur, keepMe = anim ? anim.k.by === 'them' : C && C.role === 'keep';
    const kcol = keepMe ? '#e0245e' : '#e0a82e';
    let kx = 180, ky = PEN.B - 2, kang = 0, reach = 0, bx = PEN.spot[0], by = PEN.spot[1], br = 13, spin = 0;
    if (!anim) { kx = 180 + Math.sin(t / 420) * 6; reach = .15 + .1 * Math.sin(t / 300); }
    else {
      const k = anim.k, e = (t - anim.t0) / 1000, D = still ? .55 : 1, tKick = .45 * D, tFly = .6 * D, z = penZone(k.shot), dz = penZone(k.dive);
      // keeper dive
      const dk = Math.min(1, Math.max(0, (e - tKick + .08) / (tFly * .9))), de = FX.ease(dk), dir = dz.mx < 160 ? -1 : dz.mx > 200 ? 1 : 0;
      kx = FX.lerp(180, dz.mx, de); ky = FX.lerp(PEN.B - 2, dz.my + (dz.my < 220 ? 70 : 40), de); kang = dir * de * (dz.my < 220 ? 1.05 : 1.35); reach = .2 + .8 * de;
      // ball flight with curve
      if (e < tKick) { by = PEN.spot[1] + Math.sin(e * 30) * .4; }
      else {
        const f = Math.min(1, (e - tKick) / tFly), curve = (z.mx < 180 ? 1 : -1) * 50 + (k.shot % 3 === 1 ? 30 : 0);
        const cx = (PEN.spot[0] + z.mx) / 2 + curve, cy = (PEN.spot[1] + z.my) / 2 - 60, u = 1 - f;
        if (!k.goal && f >= 1) {   // saved: parry away
          const g = Math.min(1, (e - tKick - tFly) / (.7 * D)), side = dz.mx >= 180 ? 1 : -1;
          bx = z.mx + side * 150 * g; by = z.my - 60 * Math.sin(g * Math.PI) + 120 * g * g; br = 8 + 3 * g;
        } else {
          bx = u * u * PEN.spot[0] + 2 * u * f * cx + f * f * z.mx; by = u * u * PEN.spot[1] + 2 * u * f * cy + f * f * (z.my + (k.goal ? 8 : 0)); br = 13 - 5.5 * f;
        }
        spin = e * 14;
        if (f >= 1 && !anim.hit) {
          anim.hit = true; const good = k.by === 'me' ? k.goal : !k.goal;
          if (k.goal) { ripple = { x: z.mx, y: z.my, t }; parts.burst(z.mx, z.my, { n: 30, color: '#ffd36e', speed: 220 }); parts.burst(z.mx, z.my, { n: 18, color: '#ff4d8d', speed: 160 }); FX.sfx('swish', .45); }
          else { parts.burst(z.mx, z.my, { n: 22, color: '#fff', speed: 200, size: 2.5 }); FX.sfx('hit', .45); }
          if (shake) FX.shake(k.goal ? 5 : 8);
          flash = { text: k.goal ? 'GOAL!' : 'SAVED!', col: k.goal ? '#ffd36e' : '#7fd0ff', t, sub: k.goal ? (k.by === 'me' ? 'Top bins. You beauty.' : `${them} buries it.`) : (k.by === 'me' ? `${them} reads you like a book.` : 'What a save! 🧤') };
          setTimeout(() => FX.sfx(good ? 'win' : 'lose', .3), 260); haptic(good ? [20, 40, 20] : [60]);
        }
        if (anim.hit && e > tKick + tFly + 1.5 * D) {   // done with this kick
          penSetSeen(M.id, Math.max(penSeen(M.id), k.i + 1)); anim = null; setHud();
          if (!queue.length && M.state === 'done' && !endAt) endAt = t;
          if (!queue.length && cur() && cur().state === 'done' && !endAt) { M = cur(); endAt = t; }
        }
      }
    }
    // the ball sits on the spot until the kick; behind the keeper only if it's flying into the net
    const ballFirst = anim && anim.hit && anim.k.goal;
    if (ballFirst) ball(bx, by, br, spin);
    keeper(kx, ky, kang, kcol, reach);
    if (!ballFirst) ball(bx, by, br, spin);
    // picking UI
    if (!anim && !endAt && C && C.mine == null) {
      for (let z = 0; z < 6; z++) { const r = penZone(z), on = z === sel;
        c.fillStyle = on ? (C.role === 'shoot' ? 'rgba(255,211,110,.38)' : 'rgba(224,36,94,.42)') : `rgba(255,255,255,${.06 + .04 * Math.sin(t / 380 + z)})`;
        c.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.28)'; c.lineWidth = on ? 2.5 : 1;
        c.beginPath(); c.roundRect ? c.roundRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8, 10) : c.rect(r.x + 4, r.y + 4, r.w - 8, r.h - 8); c.fill(); c.stroke();
        if (on) arcText(c, C.role === 'shoot' ? '🎯' : '🧤', r.mx, r.my, 26); }
      arcText(c, C.role === 'shoot' ? "You're shooting" : "You're in goal", 180, 92, 17, C.role === 'shoot' ? '#ffd36e' : '#ff8fb1');
      if (sel >= 0) { c.fillStyle = C.role === 'shoot' ? '#ffd36e' : '#e0245e'; c.beginPath(); c.roundRect ? c.roundRect(btn.x, btn.y, btn.w, btn.h, 23) : c.rect(btn.x, btn.y, btn.w, btn.h); c.fill();
        arcText(c, busy ? '…' : C.role === 'shoot' ? 'Shoot ⚽' : 'Dive 🧤', 180, btn.y + btn.h / 2, 18, C.role === 'shoot' ? '#2a0f3c' : '#fff'); }
      else arcText(c, C.role === 'shoot' ? 'Pick your spot' : 'Pick your dive', 180, btn.y + btn.h / 2, 14, 'rgba(255,255,255,.6)');
    } else if (!anim && !endAt && C && C.mine != null) {
      const r = penZone(C.mine); c.strokeStyle = 'rgba(255,255,255,.5)'; c.setLineDash([5, 5]); c.lineWidth = 2; c.strokeRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12); c.setLineDash([]);
      arcText(c, `Locked in 🔒 Waiting for ${them}`, 180, 92, 15, '#fff');
      arcText(c, C.role === 'shoot' ? `${them} is choosing a dive…` : `${them} is lining it up…`, 180, btn.y + btn.h / 2, 13, `rgba(255,255,255,${.45 + .25 * Math.sin(t / 300)})`);
    }
    parts.draw(c, dt);
    scoreboard();
    if (flash && t - flash.t < 1500) { const k = Math.min(1, (t - flash.t) / 220), s = still ? 1 : .6 + .4 * FX.ease(k) + .08 * Math.sin(k * Math.PI);
      c.save(); c.translate(180, 230); c.scale(s, s); c.shadowColor = flash.col; c.shadowBlur = 18; arcText(c, flash.text, 0, 0, 52, flash.col); c.restore(); c.shadowBlur = 0;
      arcText(c, flash.sub, 180, 272, 14, '#fff'); }
    if (endAt) {   // result, then back to the lobby
      const f = cur(), P = f && f.pens ? f.pens : M.pens, w = f ? f.winner : null;
      c.fillStyle = `rgba(10,3,18,${Math.min(.7, (t - endAt) / 600)})`; c.fillRect(0, 0, AW, AH);
      if (!f) arcText(c, 'Match called off', 180, 240, 24, '#fff');
      else { arcText(c, w === 'me' ? 'You win! 🏆' : w === 'tie' ? "It's a draw 🤝" : `${them} wins`, 180, 220, 32, w === 'me' ? '#ffd36e' : '#fff');
        arcText(c, `${P.goals.me} – ${P.goals.them}`, 180, 268, 26, '#ffd1dc'); }
      if (!endFx) { endFx = true; if (f && w === 'me') { confetti(80); FX.sfx('win', .4); } }
      if (t - endAt > 2600) { arcStop(); arcKey = ''; route().then(() => drawArcade(true)); }
    }
  });
}

ARC_GAMES.pens = arcPens;
