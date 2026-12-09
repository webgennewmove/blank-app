// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
// ----- Cup Pong: flick the ball up the table into their cups -----
// Pseudo-3D world: x across (±PONG.W), y up, z away from you (0 = your edge, PONG.L = their edge). Units are roughly metres.
// A swipe picks a landing point on the cups' rim plane (length + a little flick speed = distance, angle = direction),
// then a small wobble is added so it is never perfectly deterministic. The guide shows the no-wobble prediction.
const PONG = (() => {
  const W = 0.4, L = 1.8, CR = 0.06, CH = 0.07, BR = 0.02, F = 1350, D = 2.7, EYE = 1.925, YH = -482, KH = 1.4;
  const z0 = -0.05, y0 = 0.07, KR = 0.0072, G = 4.6;
  // cup indices match the server: 0-2 back row, 3-4 middle, 5 front (nearest you)
  const CUPS = [[-0.124, 1.68], [0, 1.68], [0.124, 1.68], [-0.062, 1.572], [0.062, 1.572], [0, 1.464]];
  const proj = (x, y, z) => { const s = F / (z + D); return { x: 180 + x * s, y: YH + EYE * s - y * s * KH, s }; };
  const dyz = z => EYE * F / ((z + D) * (z + D));   // screen px per world unit of depth on the table plane
  const gauss = r => (r() + r() + r() + r() - 2) * 1.732;   // ~N(0,1), and exactly 0 when random() is .5
  // swipe (logical px, dy negative = up) + flick speed (px/ms) -> where the ball meets the rim plane
  function aim(dx, dy, v, rnd) {
    const P = Math.hypot(dx, dy), th = Math.atan2(dx, -dy);
    const f = v == null ? 1 : 1 + 0.06 * Math.max(0, Math.min(1, (v - 1.3) / 1.2));   // aim-and-release lands on the guide; a hard flick carries a touch long
    const sloppy = 1 + (v == null ? 0 : Math.max(0, Math.min(1.5, (v - 2.2) / 1.5))) + Math.max(0, Math.abs(th) - 0.3) * 2;
    let R = P * KR * f, tx = R * Math.sin(th), tz = z0 + R * Math.cos(th);
    if (rnd) { tx += gauss(rnd) * 0.024 * sloppy; tz += gauss(rnd) * 0.036 * sloppy; }
    return { tx, tz, R, th, unc: sloppy };
  }
  // which cup (if any) does a rim-plane point land in, given the rack
  function judge(tx, tz, rack) {
    let best = -1, bd = 9, rim = -1;
    CUPS.forEach(([x, z], i) => { if (!rack[i]) return; const d = Math.hypot(tx - x, tz - z); if (d < bd) { bd = d; best = i; } });
    if (best >= 0 && bd < CR - BR * 0.6) return { cup: best, d: bd };
    if (best >= 0 && bd < CR + BR) rim = best;
    return { cup: -1, rim, d: bd };
  }
  const swipeFor = i => { const [x, z] = CUPS[i], R = Math.hypot(x, z - z0), th = Math.atan2(x, z - z0), P = R / KR; return { dx: P * Math.sin(th), dy: -P * Math.cos(th) }; };
  return { W, L, CR, CH, BR, z0, y0, G, CUPS, proj, dyz, aim, judge, swipeFor };
})();

function arcPong(M, R) {
  const P = PONG, them = (state && state.partner && state.partner.name) || 'Their';
  const c = arcStage(`<span>🥤 Cup Pong</span><span id="arcCnt"></span>`, 'Swipe up to throw. Longer or snappier goes further. Both in = balls back!');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cups = M.pong.theirs.slice(), mine = (M.pong.mine || [1, 1, 1, 1, 1, 1]).slice(), lift = [0, 0, 0, 0, 0, 0];
  let left = 2 - M.pong.throws, ball = null, drag = null, busy = false, calls = [], last = 0, pending = null;
  const FXP = FX.parts();
  const cnt = () => setT($('arcCnt'), `${left} ball${left === 1 ? '' : 's'} · ${cups.filter(Boolean).length} to sink`);
  cnt();
  const say = (text, col, big) => calls.push({ text, col: col || '#ffd36e', big: big || 30, t0: performance.now() });

  // ---------- static art (rendered once) ----------
  const bg = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1);
  bg.width = AW * dpr; bg.height = AH * dpr;
  (() => {
    const b = bg.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0);
    const room = b.createRadialGradient(180, 40, 20, 180, 120, 420); room.addColorStop(0, '#3b1650'); room.addColorStop(.55, '#1c0a2a'); room.addColorStop(1, '#0b0412');
    b.fillStyle = room; b.fillRect(0, 0, AW, AH);
    const rng = arcRng(7);
    for (let i = 0; i < 14; i++) { const x = rng() * AW, y = rng() * 90, r = 6 + rng() * 16, g = b.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rng() < .5 ? 'rgba(255,120,170,.22)' : 'rgba(255,211,110,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = g; b.fillRect(x - r, y - r, r * 2, r * 2); }
    const quad = (w, za, zb) => { const a = P.proj(-w, 0, za), bb = P.proj(w, 0, za), cc = P.proj(w, 0, zb), d = P.proj(-w, 0, zb); b.beginPath(); b.moveTo(a.x, a.y); b.lineTo(bb.x, bb.y); b.lineTo(cc.x, cc.y); b.lineTo(d.x, d.y); b.closePath(); };
    // soft shadow under the table, then the walnut frame with grain
    b.save(); b.shadowColor = 'rgba(0,0,0,.7)'; b.shadowBlur = 30; b.shadowOffsetY = 10; quad(P.W + .06, -.3, P.L + .06); b.fillStyle = '#3a1d12'; b.fill(); b.restore();
    const far = P.proj(0, 0, P.L + .06).y, wood = b.createLinearGradient(0, far, 0, AH); wood.addColorStop(0, '#4a2616'); wood.addColorStop(.5, '#6b3a20'); wood.addColorStop(1, '#3d1e10');
    quad(P.W + .06, -.3, P.L + .06); b.fillStyle = wood; b.fill();
    b.save(); quad(P.W + .06, -.3, P.L + .06); b.clip(); b.lineWidth = 1;
    for (let i = 0; i < 60; i++) { const x = -P.W - .06 + rng() * (2 * P.W + .12), a = P.proj(x, 0, -.3), z = P.proj(x + (rng() - .5) * .02, 0, P.L + .06);
      b.strokeStyle = `rgba(${rng() < .5 ? '20,8,4' : '150,90,50'},${.12 + rng() * .15})`; b.beginPath(); b.moveTo(a.x, a.y); b.quadraticCurveTo((a.x + z.x) / 2 + (rng() - .5) * 6, (a.y + z.y) / 2, z.x, z.y); b.stroke(); }
    b.restore();
    // felt inlay: deep rose with a light falloff toward the far end and a fine noise
    quad(P.W, -.3, P.L); const felt = b.createLinearGradient(0, far, 0, AH); felt.addColorStop(0, '#4b1235'); felt.addColorStop(.45, '#7a1d4c'); felt.addColorStop(1, '#5a1238');
    b.fillStyle = felt; b.fill(); b.save(); b.clip();
    const glow = b.createRadialGradient(180, 200, 10, 180, 220, 260); glow.addColorStop(0, 'rgba(255,190,220,.16)'); glow.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = glow; b.fillRect(0, 0, AW, AH);
    for (let i = 0; i < 1400; i++) { b.fillStyle = `rgba(${rng() < .5 ? '255,255,255' : '0,0,0'},${.03 + rng() * .05})`; b.fillRect(rng() * AW, far + rng() * (AH - far), 1, 1); }
    // gold lines + a centre heart
    b.strokeStyle = 'rgba(255,211,110,.55)'; b.lineWidth = 1.5; const m0 = P.proj(0, 0, -.3), m1 = P.proj(0, 0, P.L); b.beginPath(); b.moveTo(m0.x, m0.y); b.lineTo(m1.x, m1.y); b.stroke();
    for (const z of [.02, P.L - .02]) { const l = P.proj(-P.W + .02, 0, z), r = P.proj(P.W - .02, 0, z); b.beginPath(); b.moveTo(l.x, l.y); b.lineTo(r.x, r.y); b.stroke(); }
    const hc = P.proj(0, 0, .85); b.save(); b.translate(hc.x, hc.y); b.scale(1, P.dyz(.85) / hc.s); heartPath(b, 0, 0, 22); b.restore(); b.strokeStyle = 'rgba(255,211,110,.45)'; b.lineWidth = 2; b.stroke();
    b.restore();
    // edge highlight on the wood
    const el = P.proj(-P.W - .06, 0, P.L + .06), er = P.proj(P.W + .06, 0, P.L + .06); b.strokeStyle = 'rgba(255,200,150,.35)'; b.lineWidth = 1.5; b.beginPath(); b.moveTo(el.x, el.y); b.lineTo(er.x, er.y); b.stroke();
    // vignette
    const v = b.createRadialGradient(180, 260, 160, 180, 260, 380); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); b.fillStyle = v; b.fillRect(0, 0, AW, AH);
  })();

  // ---------- drawing helpers ----------
  const ell = (x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, Math.PI * 2); };
  function drawCup(i, sinkBall) {
    const [x, z] = P.CUPS[i], up = lift[i] ? Math.min(1, (performance.now() - lift[i]) / 700) : 0;
    if (!cups[i] && !sinkBall && (!lift[i] || up >= 1)) { const g = P.proj(x, 0, z); ell(g.x, g.y, P.CR * .72 * g.s, P.CR * .72 * P.dyz(z)); c.strokeStyle = 'rgba(255,211,110,.18)'; c.setLineDash([3, 4]); c.lineWidth = 1; c.stroke(); c.setLineDash([]); return; }
    const hy = still ? 0 : FX.ease(up) * .3, a = 1 - up, base = P.proj(x, hy, z), rim = P.proj(x, P.CH + hy, z), rx = P.CR * rim.s, ry = P.CR * P.dyz(z), bx = rx * .72, by = ry * .72;
    c.globalAlpha = a;
    const sh = P.proj(x + .012, 0, z - .01), sg = c.createRadialGradient(sh.x, sh.y, 1, sh.x, sh.y, rx * 1.3);   // soft drop shadow on the felt
    sg.addColorStop(0, `rgba(0,0,0,${.5 * (1 - up)})`); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(sh.x, sh.y); c.scale(1, ry / rx * 1.2); c.translate(-sh.x, -sh.y); c.fillStyle = sg; c.fillRect(sh.x - rx * 1.4, sh.y - rx * 1.4, rx * 2.8, rx * 2.8); c.restore();
    c.beginPath(); c.moveTo(rim.x - rx, rim.y); c.lineTo(base.x - bx, base.y); c.ellipse(base.x, base.y, bx, by, 0, Math.PI, 0, true); c.lineTo(rim.x + rx, rim.y); c.ellipse(rim.x, rim.y, rx, ry, 0, 0, Math.PI); c.closePath();
    const body = c.createLinearGradient(rim.x - rx, 0, rim.x + rx, 0); body.addColorStop(0, '#7a0c2a'); body.addColorStop(.28, '#ff4a7d'); body.addColorStop(.42, '#ff8fb0'); body.addColorStop(.6, '#e0245e'); body.addColorStop(1, '#5c0820');
    c.fillStyle = body; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; for (const k of [.3, .55]) { const yy = rim.y + (base.y - rim.y) * k, w = rx + (bx - rx) * k; c.beginPath(); c.ellipse(rim.x, yy, w, ry * (1 - .28 * k), 0, .15, Math.PI - .15); c.stroke(); }
    ell(rim.x, rim.y, rx, ry); c.fillStyle = '#fbeff3'; c.fill();   // white rolled rim
    ell(rim.x, rim.y + ry * .06, rx * .86, ry * .82); const ins = c.createLinearGradient(0, rim.y - ry, 0, rim.y + ry); ins.addColorStop(0, '#2a0612'); ins.addColorStop(1, '#a3163f'); c.fillStyle = ins; c.fill();
    ell(rim.x, rim.y + ry * .28, rx * .7, ry * .55); const liq = c.createRadialGradient(rim.x - rx * .2, rim.y + ry * .1, 1, rim.x, rim.y + ry * .3, rx * .8); liq.addColorStop(0, '#ffe7a8'); liq.addColorStop(.6, '#f6b25a'); liq.addColorStop(1, '#c46a2a'); c.fillStyle = liq; c.fill();
    ell(rim.x - rx * .25, rim.y + ry * .12, rx * .2, ry * .12); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
    if (sinkBall) { c.save(); ell(rim.x, rim.y + ry * .06, rx * .86, ry * .82); c.clip(); drawBall(sinkBall.sx, sinkBall.sy, sinkBall.r, sinkBall.spin); c.restore(); }
    ell(rim.x, rim.y, rx, ry); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.2; c.stroke();
    // inner shadow along the near lip
    c.beginPath(); c.ellipse(rim.x, rim.y + ry * .06, rx * .86, ry * .82, 0, Math.PI, 2 * Math.PI); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.stroke();
    c.globalAlpha = 1;
  }
  function drawBall(x, y, r, spin) {
    const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#f5e9ee'); g.addColorStop(1, '#bfa6b2');
    ell(x, y, r, r); c.fillStyle = g; c.fill();
    const k = Math.cos(spin); c.beginPath(); c.ellipse(x, y, Math.max(.1, r * Math.abs(k) * .8), r * .8, 0, -Math.PI / 2, Math.PI / 2, k < 0); c.strokeStyle = 'rgba(224,36,94,.55)'; c.lineWidth = Math.max(1, r * .18); c.stroke();
    ell(x - r * .38, y - r * .42, r * .22, r * .16); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill();
  }
  function ballShadow(b) {
    if (b.y < -.02 || Math.abs(b.x) > P.W + .06 || b.z > P.L + .06) return;
    const g = P.proj(b.x, 0, b.z), h = Math.max(0, b.y - P.BR), k = 1 / (1 + h * 4), rx = P.BR * g.s * (1.1 + h * 1.6), ry = rx * P.dyz(b.z) / g.s;
    ell(g.x, g.y, rx, ry); c.fillStyle = `rgba(0,0,0,${.45 * k})`; c.fill();
  }

  // ---------- input ----------
  const cv = $('arcCv'), reset = () => { ball = null; drag = null; };
  const speed = d => { const t = d.pts[d.pts.length - 1].t, old = d.pts.find(p => t - p.t <= 90) || d.pts[0], n = d.pts[d.pts.length - 1]; return Math.hypot(n.x - old.x, n.y - old.y) / Math.max(8, t - old.t); };
  cv.onpointerdown = e => { if (busy || ball) return; audio(); const p = arcPt(e); drag = { s: p, pts: [p], cur: p }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} };
  cv.onpointermove = e => { if (!drag) return; const p = arcPt(e); drag.cur = p; drag.pts.push(p); if (drag.pts.length > 12) drag.pts.shift(); };
  cv.onpointercancel = () => { drag = null; };
  cv.onpointerup = e => {
    if (!drag || busy || ball) { drag = null; return; }
    const u = arcPt(e); drag.pts.push(u); const dx = u.x - drag.s.x, dy = u.y - drag.s.y, v = speed(drag); drag = null;
    if (dy > -40 || Math.hypot(dx, dy) < 50) { if (Math.hypot(dx, dy) > 12) say('Swipe up to throw ☝️', '#fff', 20); return; }
    throwBall(arcPong.last = P.aim(dx, dy, v, Math.random)); arcPong.last.swipe = [dx, dy, v];
  };

  function throwBall(a) {
    const T = .5 + .1 * a.R, yc = P.CH + P.BR, vy = (yc - P.y0 + .5 * P.G * T * T) / T;
    ball = { ph: 'fly', t0: performance.now(), T, a, x: 0, y: P.y0, z: P.z0, vx: a.tx / T, vz: (a.tz - P.z0) / T, vy0: vy, vy, spin: 0, spinV: 14 + a.R * 6, end: 0 };
    FX.sfx('throw'); haptic([8]);
  }
  function land(b, now) {   // the ball reaches the rim plane: decide, tell the server once, then let it play out
    const j = P.judge(b.x, b.z, cups); busy = true; left--; cnt();
    if (j.cup >= 0) {
      const i = j.cup; cups[i] = 0; b.ph = 'sink'; b.cup = i; b.ts = now;
      const swish = j.d < .018; say(swish ? 'Swish! 💦' : ['Sunk it! 💦', 'Splash! 💦', 'In! 💦'][Math.floor(Math.random() * 3)], swish ? '#7fe3ff' : '#ffd36e', swish ? 36 : 30);
      const r = P.proj(...[P.CUPS[i][0], P.CH, P.CUPS[i][1]]); FXP.burst(r.x, r.y, { n: still ? 8 : 26, color: '#ffc96b', speed: 150, up: 140, life: .7, size: 2.4 }); FXP.burst(r.x, r.y, { n: still ? 4 : 12, color: '#ffffff', speed: 110, up: 100, life: .5, size: 1.6 });
      FX.sfx('splash'); if (swish) FX.sfx('swish', .25); haptic([20, 30, 40]); if (!still) FX.shake(4);
      setTimeout(() => { lift[i] = performance.now(); const p = P.proj(P.CUPS[i][0], P.CH + .1, P.CUPS[i][1]); FXP.burst(p.x, p.y, { n: still ? 6 : 18, color: '#ff8fb0', speed: 90, up: 60, gravity: 40, life: .9, size: 2 }); }, 380);
    } else if (j.rim >= 0) {
      const [cx, cz] = P.CUPS[j.rim], d = Math.max(.001, j.d), nx = (b.x - cx) / d, nz = (b.z - cz) / d;
      b.ph = 'bounce'; b.vx = nx * .9 + b.vx * .2; b.vz = nz * .9 + b.vz * .15; b.vy = 1.4; b.rim = true;
      say('Off the rim! 😩', '#ff9ab8'); FX.sfx('bounce'); haptic([12, 20, 12]);
    } else {
      b.ph = 'bounce';
      const k = j.d, inX = Math.abs(b.x) <= P.W, word = !inX ? 'Wide!' : b.z < 1.4 ? 'Short!' : b.z > P.L ? 'Long!' : 'So close!';
      b.missWord = k < .14 ? 'So close!' : word;
    }
    pending = api('/a/pong/throw', { id: M.id, cup: j.cup }).then(r => (pending = r || {}));
  }
  function stepBounce(b, dt) {   // simple table physics after the rim plane
    b.vy -= P.G * 1.4 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    const onTable = Math.abs(b.x) <= P.W + .06 && b.z >= -.3 && b.z <= P.L + .06;
    if (onTable && b.y < P.BR && b.vy < 0) {
      if (b.vy < -.5) { FX.sfx('bounce', .25); haptic([6]); if (b.missWord) { say(b.missWord, '#fff', 26); b.missWord = ''; } }
      b.y = P.BR; b.vy = -b.vy * .5; b.vx *= .88; b.vz *= .88; if (Math.abs(b.vy) < .25) b.vy = 0;
    }
    if (onTable && b.y < P.CH + P.BR) P.CUPS.forEach(([cx, cz], i) => { if (!cups[i]) return; const dx = b.x - cx, dz = b.z - cz, d = Math.hypot(dx, dz), m = P.CR + P.BR;
      if (d < m && d > 0) { const nx = dx / d, nz = dz / d, vn = b.vx * nx + b.vz * nz; b.x = cx + nx * m; b.z = cz + nz * m; if (vn < 0) { b.vx -= 1.6 * vn * nx; b.vz -= 1.6 * vn * nz; } } });
    if (b.y === P.BR && b.vy === 0) { b.vx *= Math.pow(.6, dt); b.vz *= Math.pow(.6, dt); if (Math.abs(b.vz) < .25 && Math.abs(b.vx) < .25) b.vz = b.z > .9 ? .35 : -.35; }   // keep it rolling off the end
    b.spin += Math.hypot(b.vx, b.vz) * 30 * dt;
    if (b.y < -.5 || b.z < -1 || performance.now() - b.t0 > (b.T + 3.5) * 1000) b.ph = 'gone';
  }
  async function afterThrow() {   // animation over and server answered
    const r = pending; pending = null;
    if (r.won) { say('Cleared! 🏆', '#ffd36e', 40); FX.sfx('win'); confetti(90); haptic([30, 40, 30, 40, 80]); await new Promise(z => setTimeout(z, 1600)); arcStop(); arcKey = ''; await route(); return drawArcade(true); }
    if (r.again) { left = 2; say('Balls back 🔥', '#ff9b4a', 36); FX.sfx('win', .25); haptic([20, 40, 20]); cnt(); }
    else if (r.error || left <= 0) {
      if (r.error) toast(r.error === 'turn' ? "It's not your throw" : 'That match has ended');
      else say(`${them}'s turn`, '#fff', 24);
      await new Promise(z => setTimeout(z, 1100)); arcStop(); arcKey = ''; await route(); drawArcade(true); return;
    } else say('Last ball', '#fff', 22);
    reset(); busy = false;
  }

  // ---------- frame ----------
  arcLoop(R, t => {
    const dt = Math.min(.033, last ? (t - last) / 1000 : .016); last = t;
    c.drawImage(bg, 0, 0, AW, AH);
    const b = ball;
    if (b && b.ph === 'fly') {
      const k = Math.min(b.T, (t - b.t0) / 1000); b.x = b.vx * k; b.z = P.z0 + b.vz * k; b.y = P.y0 + b.vy0 * k - .5 * P.G * k * k; b.vy = b.vy0 - P.G * k; b.spin = k * b.spinV;
      if (k >= b.T) land(b, t);
    } else if (b && b.ph === 'bounce') stepBounce(b, dt);
    if (b && (b.ph === 'gone' || (b.ph === 'sink' && t - b.ts > 1150)) && !b.end) { b.end = t; if (b.ph === 'gone') { if (!b.rim) FX.sfx('miss'); if (b.missWord) say(b.missWord, '#fff', 26); } }
    if (b && b.end && pending && typeof pending.then !== 'function' && t - b.end > 150) { const run = afterThrow; ball = { ph: 'wait' }; run(); }
    // world: shadow, cups far to near, ball sorted in
    const drawn = b && b.ph !== 'wait' && b.ph !== 'gone' && b.ph !== 'sink' ? b : null;
    if (drawn) ballShadow(drawn);
    let sinkB = null;
    if (b && b.ph === 'sink' && t - b.ts < 450) { const k = Math.min(1, (t - b.ts) / 450), [cx, cz] = P.CUPS[b.cup], p = P.proj(b.x + (cx - b.x) * k, P.CH + P.BR - k * .07, b.z + (cz - b.z) * k); sinkB = { sx: p.x, sy: p.y, r: P.BR * p.s, spin: b.spin + k * 4, cup: b.cup }; }
    const order = [0, 1, 2, 3, 4, 5].sort((i, j) => P.CUPS[j][1] - P.CUPS[i][1]); let ballDone = !drawn;
    const putBall = () => { if (ballDone) return; ballDone = true; const p = P.proj(drawn.x, drawn.y, drawn.z); drawBall(p.x, p.y, P.BR * p.s, drawn.spin); };
    for (const i of order) { if (drawn && drawn.y < P.CH + P.BR * 2 && drawn.z > P.CUPS[i][1]) putBall(); drawCup(i, sinkB && sinkB.cup === i ? sinkB : null); }
    putBall();
    if (!ball) { const p = P.proj(drag ? Math.max(-.08, Math.min(.08, (drag.cur.x - drag.s.x) * .0006)) : 0, P.y0, P.z0), bob = still ? 0 : Math.sin(t / 300) * 1.5; ballShadow({ x: 0, y: P.y0, z: P.z0 }); drawBall(p.x, p.y + bob, P.BR * p.s, t / 900); }
    // aim guide while dragging
    let guide = null;
    if (drag && !ball && drag.cur.y - drag.s.y < -40) guide = P.aim(drag.cur.x - drag.s.x, drag.cur.y - drag.s.y, null, null);
    if (guide) {
      const T = .5 + .1 * guide.R, vy = (P.CH + P.BR - P.y0 + .5 * P.G * T * T) / T, n = 16;
      for (let i = 1; i <= n; i++) { const k = T * i / n, p = P.proj(guide.tx / T * k, P.y0 + vy * k - .5 * P.G * k * k, P.z0 + (guide.tz - P.z0) / T * k);
        ell(p.x, p.y, 2.6 * p.s / 420, 2.6 * p.s / 420); c.fillStyle = `rgba(255,255,255,${.75 * (1 - i / n * .75)})`; c.fill(); }
      const off = Math.abs(guide.tx) > P.W || guide.tz > P.L || guide.tz < 0, m = P.proj(guide.tx, P.CH, guide.tz), u = Math.min(1, Math.max(0, (guide.R - 1.2) / 1.2)) + (guide.unc - 1);
      const al = Math.max(.15, .9 - u * .6) * (off ? .5 : 1), rr = .035 * (1 + u);
      ell(m.x, m.y, rr * m.s, rr * P.dyz(Math.max(0, guide.tz))); c.strokeStyle = off ? `rgba(255,120,120,${al})` : `rgba(255,211,110,${al})`; c.lineWidth = 2; c.setLineDash([4, 3]); c.stroke(); c.setLineDash([]);
      ell(m.x, m.y, 2.5, 2.5); c.fillStyle = `rgba(255,211,110,${al})`; c.fill();
    }
    FXP.draw(c, dt);
    // racks + balls HUD in the canvas
    c.font = '600 12px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(255,255,255,.75)'; c.fillText(`${them}'s cups · ${cups.filter(Boolean).length} left`, 180, 22);
    const mini = (x0, y0) => { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.roundRect ? c.roundRect(x0 - 8, y0 - 30, 72, 44, 10) : c.rect(x0 - 8, y0 - 30, 72, 44); c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.font = '600 10px Inter, sans-serif'; c.textAlign = 'left'; c.fillText('Your cups', x0, y0 - 20);
      [[0, 2], [1, 2], [2, 2], [.5, 1], [1.5, 1], [1, 0]].forEach(([cx, ry], i) => { const x = x0 + 14 + cx * 14, y = y0 - 4 + (ry - 1) * 10; ell(x, y, 5.5, 4.2); c.fillStyle = mine[i] ? '#e0245e' : 'rgba(255,255,255,.12)'; c.fill(); if (mine[i]) { ell(x, y - 1, 3.5, 2.4); c.fillStyle = '#ffd38a'; c.fill(); } }); };
    mini(14, 456);
    for (let i = 0; i < 2; i++) { const x = 322 + i * 20, y = 450, on = i < left - (ball && ball.ph === 'fly' ? 1 : 0); c.globalAlpha = on ? 1 : .25; drawBall(x, y, 7, .6); c.globalAlpha = 1; }
    // callouts
    calls = calls.filter(k => t - k.t0 < 1400);
    calls.slice(-1).forEach(k => { const e = (t - k.t0) / 1400, pop = still ? 1 : e < .12 ? .6 + .4 * FX.ease(e / .12) * 1.08 : 1, a = e > .7 ? 1 - (e - .7) / .3 : 1;
      c.save(); c.globalAlpha = a; c.translate(180, 260 - e * 14); c.scale(pop, pop); c.font = `800 ${k.big}px Inter, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 6; c.strokeStyle = 'rgba(20,4,20,.75)'; c.lineJoin = 'round'; c.strokeText(k.text, 0, 0); c.fillStyle = k.col; c.fillText(k.text, 0, 0); c.restore(); });
  });
}
arcPong.swipeFor = PONG.swipeFor;   // test hook: the nominal swipe that lands in cup i

ARC_GAMES.pong = arcPong;
