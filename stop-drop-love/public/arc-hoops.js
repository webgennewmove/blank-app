// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
// ----- Hoops: flick into a moving hoop, 20 seconds -----
// Front view with a little fake depth: the ball flies up and away (shrinking) to the hoop plane, then real 2D physics
// takes over in the hoop's frame: gravity, two rim colliders, a glass backboard for bank shots, and a net that ripples.
// The hoop's path comes from match.seed, so both players face the exact same round. Score = baskets (+1 bonus each while on fire).
function arcHoops(M, R) {
  const c = arcStage(`<span>🏀 Hoops</span><span id="arcCnt">0 · 20s</span>`, 'Swipe up from the ball. Aim where the hoop will be!');
  const rnd = arcRng(M.seed), ph = rnd() * 6, sp = .9 + rnd() * .4, bob = rnd() * 6;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, P = FX.parts(), cv = $('arcCv');
  const RIM = 150, RW = 30, RR = 3, BR = 11, BX = 180, BY = 418, B0 = 20, DUR = 20;   // rim y, rim half-width, rim tube radius, ball radius at the hoop, ball home
  let made = 0, streak = 0, shot = null, ghost = null, down = null, drag = null, pops = [], netK = 0, netT = -9, flash = 0, spin = 0;
  let t0 = performance.now(), last = t0, over = false, lastTick = 99, sent = false;
  const el = t => (t - t0) / 1000;
  const hoopX = t => 180 + 112 * Math.sin(el(t) * sp * (1 + el(t) / 40) + ph);
  const hoopY = t => RIM + 6 * Math.sin(el(t) * 1.7 + bob);
  const pop = (txt, col, big) => pops.push({ txt, col: col || '#ffd36e', t: performance.now(), big });
  const zone = p => p < 120 ? 'air' : p < 160 ? 'front' : p <= 300 ? 'good' : p <= 360 ? 'bank' : 'over';
  const zoneCol = { air: '#8a6f99', front: '#ffb36e', good: '#7dffb2', bank: '#7fd0ff', over: '#ff6b8a' };

  cv.onpointerdown = e => { if (shot || over) return; const p = arcPt(e); if (Math.hypot(p.x - BX, p.y - BY) > 120 && p.y < 300) return; down = p; drag = p; try { cv.setPointerCapture(e.pointerId); } catch (_) {} };
  cv.onpointermove = e => { if (down) drag = arcPt(e); };
  cv.onpointercancel = () => { down = drag = null; };
  cv.onpointerup = e => {
    if (!down || shot || over) { down = drag = null; return; }
    const u = arcPt(e), dx = u.x - down.x, dy = u.y - down.y; down = drag = null;
    if (dy > -40) return;
    const pow = -dy, tx = BX + dx * 1.3;
    shot = { t0: performance.now(), tx, pow, z: zone(pow), ph: 'fly', x: BX, y: BY, r: B0, vx: 0, vy: 0, rel: 0, touched: false, banked: false, lastHit: 0 };
    haptic([8]); FX.sfx('throw', .3);
  };

  function score(t) {   // ball dropped through the rim
    streak++; const fire = streak >= 3, pts = fire ? 2 : 1; made += pts;
    netK = shot.touched ? .7 : 1.2; netT = t;
    if (!shot.touched) { pop(fire ? `Swish! +${pts} 🔥` : 'Swish!', '#7dffb2'); FX.sfx('swish', .45); }
    else { pop(shot.banked ? `Bank shot! +${pts}` : `Rolled in +${pts}`, '#ffd36e'); FX.sfx('hit', .3); }
    if (streak === 3) { pop('On fire 🔥', '#ff8a2a', true); FX.sfx('win', .35); if (!still) FX.shake(5); }
    else if (streak === 2) pop('Heating up…', '#ffb36e');
    P.burst(hoopX(t), hoopY(t) + 18, { n: fire ? 26 : 14, color: fire ? '#ff8a2a' : '#ffd36e', speed: 150, up: 60, size: 2.6 });
    play('coin', .5); haptic(fire ? [15, 25, 15, 25, 15] : [15, 20, 15]);
  }
  function miss(t, why) {
    if (streak >= 3) pop("Fire's out 💨", '#9fb3ff'); else pop(why, '#ffb3c7');
    streak = 0; FX.sfx('miss', .25);
  }

  function step(t, dt) {
    const S = shot; if (!S) return;
    const hx = hoopX(t), hy = hoopY(t);
    if (S.ph === 'fly') {   // up and away toward the hoop plane
      const k = Math.min(1, (t - S.t0) / 420), e = FX.ease(k);
      const apex = S.z === 'air' ? hy + 70 : S.z === 'front' ? hy + 4 : S.z === 'good' ? hy - 20 - (S.pow - 160) * .25 : hy - 70;
      S.x = BX + (S.tx - BX) * k; S.y = BY + (apex - BY) * e; S.r = B0 + (BR - B0) * e;
      if (k < 1) return;
      S.rel = S.x - hx;
      if (S.z === 'air') { S.ph = 'out'; S.vx = (S.tx - BX) * .6; S.vy = 40; miss(t, 'Air ball 🙈'); shot = null; ghost = S; return; }
      if (S.z === 'over') { S.ph = 'out'; S.vx = (S.tx - BX) * .5; S.vy = -260; S.shrink = true; miss(t, 'Over the top'); shot = null; ghost = S; return; }
      if (S.z === 'front') {   // clanks the front of the rim and comes back at you
        if (Math.abs(S.rel) < RW + BR) { FX.sfx('bounce', .5); haptic([6]); S.ph = 'out'; S.vx = S.rel * 3; S.vy = -280; S.grow = true; miss(t, 'Front rim!'); }
        else { S.ph = 'out'; S.vx = S.rel; S.vy = 0; miss(t, 'Short'); }
        shot = null; ghost = S; return;
      }
      if (S.z === 'bank') {   // smack the glass, lose some pace, come down closer to the middle
        if (Math.abs(S.rel) < 62) { S.banked = S.touched = true; flash = 1; FX.sfx('hit', .4); haptic([10]); if (!still) FX.shake(3); S.rel *= .55; S.vx = -S.rel * .8; S.vy = 120; }
        else { S.ph = 'out'; S.vx = S.rel * 2; S.vy = 0; S.shrink = true; miss(t, 'Wide of the glass'); shot = null; ghost = S; return; }
      } else { S.vx = 0; S.vy = 0; }
      S.ph = 'rim'; S.y -= hy; S.td = t;   // y now relative to the rim
      return;
    }
    if (S.ph === 'rim') {   // physics in the hoop's frame: gravity + two rim posts
      for (let i = 0; i < 4; i++) {
        const h = dt / 4; S.vy += 1500 * h; S.rel += S.vx * h; const py = S.y; S.y += S.vy * h;
        for (const sx of [-RW, RW]) {
          const ddx = S.rel - sx, ddy = S.y, d = Math.hypot(ddx, ddy), min = BR + RR;
          if (d < min && d > 0) {
            const nx = ddx / d, ny = ddy / d, vn = S.vx * nx + S.vy * ny; S.rel = sx + nx * min; S.y = ny * min;
            if (vn < 0) { S.vx -= 1.55 * vn * nx; S.vy -= 1.55 * vn * ny; S.vx *= .92; }
            S.touched = true; spin += S.vx * .002;
            if (t - S.lastHit > 90) { S.lastHit = t; FX.sfx('bounce', .45); haptic([5]); }
          }
        }
        if (py < 0 && S.y >= 0 && Math.abs(S.rel) < RW - RR) { S.ph = 'net'; score(t); S.vy *= .45; S.vx *= .3; shot = null; ghost = S; return; }
      }
      if (S.y > 40 || Math.abs(S.rel) > 70 || t - S.td > 1600) {
        miss(t, S.touched ? 'Rimmed out 😩' : Math.abs(S.rel) > RW ? (S.rel < 0 ? 'Just left' : 'Just right') : 'So close');
        S.ph = 'out'; S.x = hx + S.rel; S.y += hy; shot = null; ghost = S;
      }
    }
  }
  function stepGhost(t, dt) {   // a ball that's already decided: through the net, or off into the crowd
    const G = ghost; if (!G) return;
    if (G.ph === 'net') { G.vy += 900 * dt; G.y += G.vy * dt * .6; G.rel *= .9; if (G.y > 120) ghost = null; return; }
    G.vy += 1400 * dt; G.x += G.vx * dt; G.y += G.vy * dt;
    if (G.grow) G.r = Math.min(22, G.r + 14 * dt); if (G.shrink) G.r = Math.max(5, G.r - 10 * dt);
    if (G.y > AH + 40) ghost = null;
  }

  function drawBall(x, y, r, fire) {
    if (fire) { const g = c.createRadialGradient(x, y, r * .4, x, y, r * 2.2); g.addColorStop(0, 'rgba(255,170,60,.55)'); g.addColorStop(1, 'rgba(255,80,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.2, 0, 7); c.fill(); }
    const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, '#ffb873'); g.addColorStop(.6, '#ff7d1f'); g.addColorStop(1, '#b8460a');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); c.translate(x, y); c.rotate(spin);
    c.strokeStyle = 'rgba(40,14,0,.55)'; c.lineWidth = Math.max(1, r * .09); c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.moveTo(0, -r); c.lineTo(0, r);
    c.moveTo(-r * .55, -r); c.quadraticCurveTo(-r * .1, 0, -r * .55, r); c.moveTo(r * .55, -r); c.quadraticCurveTo(r * .1, 0, r * .55, r); c.stroke(); c.restore();
  }
  function drawNet(hx, hy, t, front) {   // 8 strings + 2 rings; ripples after a make
    const age = (t - netT) / 1000, amp = netK * Math.exp(-age * 3.2) * (age > 0 ? 1 : 0), stretch = 14 * amp, L = 40 + stretch;
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2;
    const pt = (i, f) => { const a = Math.PI * i / 8, top = Math.cos(a) * RW, bot = Math.cos(a) * (RW * .55), w = Math.sin(age * 22 + i * 1.3) * 3 * amp * f;
      return [hx + top + (bot - top) * f + w, hy + Math.sin(a) * 4 * (1 - f) + L * f]; };
    c.beginPath();
    for (let i = 0; i <= 8; i++) { const zf = Math.sin(Math.PI * i / 8); if (front ? zf < .3 && i > 0 && i < 8 : false) continue; const a = pt(i, 0); c.moveTo(a[0], a[1]); for (let f = .25; f <= 1.01; f += .25) { const b = pt(i, f); c.lineTo(b[0], b[1]); } }
    for (const f of [.4, .75]) { for (let i = 0; i <= 8; i++) { const b = pt(i, f); i ? c.lineTo(b[0], b[1]) : c.moveTo(b[0], b[1]); } }
    c.stroke();
  }

  // the arena, drawn once: lights, a crowd, a polished floor
  const still2 = FX.reduced(), DPc = Math.min(2, devicePixelRatio || 1), court = document.createElement('canvas'); court.width = AW * DPc; court.height = AH * DPc;
  { const g = court.getContext('2d'), r = arcRng(5); g.scale(DPc, DPc); let q = g.createLinearGradient(0, 0, 0, 340); q.addColorStop(0, '#1b0b3a'); q.addColorStop(1, '#4a1848'); g.fillStyle = q; g.fillRect(0, 0, AW, AH);
    for (const x of [50, 180, 310]) { q = g.createLinearGradient(x, 0, x, 330); q.addColorStop(0, 'rgba(255,226,190,.28)'); q.addColorStop(1, 'rgba(255,226,190,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x - 8, 0); g.lineTo(x + 8, 0); g.lineTo(x + 78, 330); g.lineTo(x - 78, 330); g.fill(); }
    for (let row = 0; row < 6; row++) for (let x = (row % 2) * 9 - 6; x < AW + 10; x += 18) { const y = 226 + row * 19, h = r(); g.fillStyle = `hsl(${h < .5 ? 335 : 275},${35 + r() * 30}%,${15 + row * 2.4 + r() * 9}%)`; g.beginPath(); g.arc(x + r() * 4, y, 7.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 2, y + 15, 10, 9, 0, 0, 7); g.fill(); }
    g.fillStyle = '#ff5c93'; g.fillRect(0, 334, AW, 3); q = g.createLinearGradient(0, 336, 0, AH); q.addColorStop(0, '#8a4a3c'); q.addColorStop(1, '#d88a58'); g.fillStyle = q; g.fillRect(0, 337, AW, AH); g.strokeStyle = 'rgba(70,20,30,.28)'; g.lineWidth = 1; for (let i = -12; i <= 24; i++) { g.beginPath(); g.moveTo(180 + (i - 6) * 26, 337); g.lineTo(180 + (i - 6) * 62, AH); g.stroke(); }
    g.strokeStyle = 'rgba(255,240,225,.55)'; g.lineWidth = 3; g.beginPath(); g.ellipse(180, 470, 140, 92, 0, Math.PI, 0); g.stroke(); q = g.createRadialGradient(180, 420, 10, 180, 420, 200); q.addColorStop(0, 'rgba(255,240,220,.25)'); q.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = q; g.fillRect(0, 337, AW, 143); }
  arcLoop(R, t => {
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    const left = Math.max(0, DUR - el(t)); step(t, dt); stepGhost(t, dt);
    const hx = hoopX(t), hy = hoopY(t), fire = streak >= 3, tense = left <= 5 && !over;
    c.clearRect(0, 0, AW, AH);
    // arena: spotlight, floor, court lines
    c.drawImage(court, 0, 0, AW, AH);
    if (!still2) for (let i = 0; i < 9; i++) { const k = (t / 1000 * (.5 + i % 3 * .2) + i * .37) % 1; if (k < .12) { const x = (i * 83 + Math.floor(t / 1000 + i) * 47) % AW, y = 225 + (i * 31) % 80; c.globalAlpha = (1 - k / .12) * .8; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); c.globalAlpha = 1; } }   // camera flashes in the crowd
    const sg = c.createRadialGradient(hx, 40, 10, hx, 120, 260); sg.addColorStop(0, fire ? 'rgba(255,140,60,.22)' : 'rgba(255,211,110,.14)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sg; c.fillRect(0, 0, AW, AH);
    const fl = c.createLinearGradient(0, 330, 0, AH); fl.addColorStop(0, 'rgba(120,50,90,0)'); fl.addColorStop(1, 'rgba(160,70,60,.45)'); c.fillStyle = fl; c.fillRect(0, 330, AW, AH - 330);
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; c.beginPath(); c.ellipse(180, 480, 150, 70, 0, Math.PI, 2 * Math.PI); c.stroke(); c.beginPath(); c.moveTo(0, 372); c.lineTo(AW, 372); c.stroke();
    // backboard: frosted glass with a shine streak, flashes on a bank shot
    c.save(); c.translate(hx, hy);
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(-3, -150, 6, 50);
    const bg = c.createLinearGradient(-64, -100, 64, 0); bg.addColorStop(0, 'rgba(210,235,255,.34)'); bg.addColorStop(1, 'rgba(160,190,230,.16)');
    c.fillStyle = bg; c.beginPath(); c.roundRect ? c.roundRect(-64, -104, 128, 92, 8) : c.rect(-64, -104, 128, 92); c.fill();
    c.strokeStyle = `rgba(255,255,255,${.6 + flash * .4})`; c.lineWidth = 2.5; c.stroke();
    c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.moveTo(-40, -104); c.lineTo(-18, -104); c.lineTo(-58, -12); c.lineTo(-80, -12); c.fill();
    c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(-8, -104); c.lineTo(0, -104); c.lineTo(-40, -12); c.lineTo(-48, -12); c.fill(); c.restore();
    if (flash > 0) { c.fillStyle = `rgba(255,255,255,${flash * .35})`; c.fillRect(-64, -104, 128, 92); flash = Math.max(0, flash - dt * 4); }
    c.strokeStyle = '#ff4d7e'; c.lineWidth = 3; c.strokeRect(-20, -58, 40, 34);
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-6, -12, 12, 12);
    c.restore();
    // back of the rim, then the net's back strings
    c.strokeStyle = '#c4501a'; c.lineWidth = 4; c.beginPath(); c.ellipse(hx, hy, RW, 6, 0, Math.PI, 2 * Math.PI); c.stroke();
    drawNet(hx, hy, t, false);
    // ball at the hoop (between back and front rim), or ghost behind the net
    const atHoop = S => S && (S.ph === 'rim' || S.ph === 'net');
    if (atHoop(shot)) drawBall(hx + shot.rel, hy + shot.y, BR, fire);
    if (atHoop(ghost)) drawBall(hx + ghost.rel, hy + ghost.y, BR, fire);
    // front rim
    const rg = c.createLinearGradient(hx - RW, 0, hx + RW, 0); rg.addColorStop(0, '#ff6a1f'); rg.addColorStop(.5, '#ffb070'); rg.addColorStop(1, '#ff6a1f');
    c.strokeStyle = rg; c.lineWidth = 5; c.beginPath(); c.ellipse(hx, hy, RW, 6, 0, 0, Math.PI); c.stroke();
    if (fire) { c.shadowColor = '#ff8a2a'; c.shadowBlur = 14; c.stroke(); c.shadowBlur = 0; }
    // flying ball + floor shadow
    const fly = shot && shot.ph === 'fly' ? shot : ghost && ghost.ph === 'out' ? ghost : null;
    const restR = !shot && !over ? B0 : 0;
    if (fly || restR) {
      const x = fly ? fly.x : BX, y = fly ? fly.y : BY, r = fly ? fly.r : B0, hgt = Math.max(0, 440 - y);
      c.fillStyle = `rgba(0,0,0,${Math.max(.08, .35 - hgt / 1200)})`; c.beginPath(); c.ellipse(fly ? x : BX, 444, r * (1.1 + hgt / 500), r * .32, 0, 0, 7); c.fill();
    }
    if (fly) { spin += dt * (fly.ph === 'fly' ? 14 : 6) * Math.sign((fly.tx || 180) - 179 || 1); drawBall(fly.x, fly.y, fly.r, fire); if (fire && fly.ph === 'fly') P.burst(fly.x, fly.y + fly.r * .6, { n: 1, color: '#ffb347', speed: 30, gravity: -80, life: .35, size: 2.4 }); }
    if (restR && !(ghost && ghost.ph === 'out' && ghost.y < 300)) {
      drawBall(BX, BY + (down ? 0 : Math.sin(t / 260) * 2), B0, fire);
    }
    drawNet(hx, hy, t, true);
    // aim guide: dotted flight path, coloured by the power zone, plus a power bar
    if (down && drag && !shot) {
      const dx = drag.x - down.x, dy = drag.y - down.y;
      if (dy < -10) {
        const pow = -dy, z = zone(pow), tx = BX + dx * 1.3, apex = z === 'good' ? hy - 20 - (pow - 160) * .25 : z === 'air' ? hy + 70 : z === 'front' ? hy + 4 : hy - 70;
        c.fillStyle = zoneCol[z];
        for (let i = 1; i <= 9; i++) { const k = i / 10, e = FX.ease(k); c.globalAlpha = .9 - k * .5; c.beginPath(); c.arc(BX + (tx - BX) * k, BY + (apex - BY) * e, 3.2 - k * 1.6, 0, 7); c.fill(); }
        c.globalAlpha = 1;
        const pk = Math.min(1, pow / 400); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(336, 250, 10, 180);
        c.fillStyle = 'rgba(125,255,178,.22)'; c.fillRect(336, 430 - 180 * 300 / 400, 10, 180 * 140 / 400);
        c.fillStyle = zoneCol[z]; c.fillRect(336, 430 - 180 * pk, 10, 180 * pk);
        c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(down.x, down.y); c.lineTo(drag.x, drag.y); c.stroke();
      }
    }
    P.draw(c, dt);
    // callouts
    pops = pops.filter(p => t - p.t < 1000);
    pops.forEach((p, i) => { const k = (t - p.t) / 1000; c.globalAlpha = 1 - k * k; arcText(c, p.txt, 180, (p.big ? 250 : 290) - k * 30 - i * 30, p.big ? 34 : 24, p.col); c.globalAlpha = 1; });
    if (fire && !over) arcText(c, '🔥 ×2', 40, 22, 16, '#ffb347');
    // the last five seconds: ticking, red edge glow, big count
    if (tense) {
      const n = Math.ceil(left), f = left - Math.floor(left);
      if (n !== lastTick) { lastTick = n; FX.sfx('tick', .5); haptic([4]); }
      const vg = c.createRadialGradient(180, 240, 140, 180, 240, 330); vg.addColorStop(0, 'rgba(255,40,90,0)'); vg.addColorStop(1, `rgba(255,40,90,${.18 + .22 * f})`); c.fillStyle = vg; c.fillRect(0, 0, AW, AH);
      c.globalAlpha = .25 + .5 * f; arcText(c, String(n), 180, 330, 70 + 30 * f, '#ff9ab5'); c.globalAlpha = 1;
    }
    setT($('arcCnt'), `${made} · ${Math.ceil(left)}s`);
    if (left <= 0 && !over && !shot) { over = true; down = drag = null; FX.sfx('go', .4); }
    if (over) {
      c.fillStyle = 'rgba(10,4,20,.45)'; c.fillRect(0, 200, AW, 120);
      arcText(c, `${made} basket${made === 1 ? '' : 's'}!`, 180, 250, 34); arcText(c, made >= 12 ? 'Absolute baller 🏆' : made >= 6 ? 'Nice touch 👌' : 'Rematch energy 😤', 180, 290, 16, '#ffd36e');
      if (!sent) { sent = true; setTimeout(() => arcDone(M, made), 900); }
    }
  });
}
ARC_GAMES.hoops = arcHoops;
