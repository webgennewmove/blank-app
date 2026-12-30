// Stop, Drop & Love · Arcade. Classic script. Sweet Squares: draw a line, close a square, go again.
const BXS = { x0: 40, y0: 106, s: 56 }, bxLine = i => i < 30 ? [i % 5, i / 5 | 0, 1, 0] : [(i - 30) % 6, (i - 30) / 6 | 0, 0, 1], bxOf = b => { const r = b / 5 | 0, c = b % 5; return [r * 5 + c, (r + 1) * 5 + c, 30 + r * 6 + c, 31 + r * 6 + c]; };
ARC_CARDS.boxes = (M, them) => { const B = M.boxes; if (!B) return ''; const n = k => [...B.own].filter(x => x === k).length;
  return `<div class="rstat2"><div><b>${n('m')}</b>You</div><div><b>${n('t')}</b>${them}</div></div><p class="small">${B.turn === 'me' ? 'Your line 👆' : `${them} is thinking…`}</p><button class="btn wide" id="arcGo"${B.turn === 'me' ? '' : ' style="opacity:.85"'}>${B.turn === 'me' ? (B.n ? 'Draw your line 🍬' : 'Draw the first line 🍬') : 'Watch the board 👀'}</button>`; };
ARC_GAMES.boxes = (M0, R) => {
  const them = state.partner.name, c = arcStage('<span>🍬 Sweet Squares</span><span id="bxT"></span>', 'Tap between two dots. Close a square to claim it and go again.'), cv = $('arcCv'), P = FX.parts(), still = FX.reduced();
  const { x0, y0, s } = BXS, born = {}, bornB = {}; let B = { ...M0.boxes }, aim = -1, busy = false, combo = 0, last = performance.now(), end = 0, fx = false, sc = [0, 0], q = [], note = null;
  for (let i = 0; i < 60; i++) if (B.lines[i] !== '.') born[i] = -1e4; for (let i = 0; i < 25; i++) if (B.own[i] !== '.') bornB[i] = -1e4;
  const cur = () => state && state.arcade && state.arcade.match && state.arcade.match.id === M0.id ? state.arcade.match : null, col = w => w === 'm' ? LIVE_ME : LIVE_TH, cnt = w => [...B.own].filter(x => x === w).length;
  const ctr = b => [x0 + (b % 5 + .5) * s, y0 + ((b / 5 | 0) + .5) * s];
  const near = p => { let bi = -1, bd = 30; for (let i = 0; i < 60; i++) { if (B.lines[i] !== '.') continue; const [x, y, h] = bxLine(i), mx = x0 + (x + (h ? .5 : 0)) * s, my = y0 + (y + (h ? 0 : .5)) * s, d = Math.hypot((p.x - mx) * (h ? .7 : 1), (p.y - my) * (h ? 1 : .7)); if (d < bd) { bd = d; bi = i; } } return bi; };
  function draw(i, w) {   // put a line on the board with everything it closes
    const t = performance.now(), [x, y, h] = bxLine(i); B.lines = B.lines.slice(0, i) + w + B.lines.slice(i + 1); B.last = i; born[i] = t; let got = 0;
    P.burst(x0 + (x + (h ? .5 : 0)) * s, y0 + (y + (h ? 0 : .5)) * s, { n: 9, color: col(w), speed: 90, life: .4, size: 3 });
    for (let b = 0; b < 25; b++) if (B.own[b] === '.' && bxOf(b).every(k => B.lines[k] !== '.')) { B.own = B.own.slice(0, b) + w + B.own.slice(b + 1); bornB[b] = t + 130 + got * 110; got++; const [px, py] = ctr(b); setTimeout(() => { if (R.dead) return; P.burst(px, py, { n: 26, color: col(w).concat('#ffd9a8'), speed: 190, life: .7, size: 4, shape: 'heart' }); FX.sfx('coin', .4); }, 140 + got * 60); }
    if (got) { combo += got; haptic([15, 25, 30]); if (!still) FX.shake(3 + combo); if (combo > 1) { note = { x: `${combo} in a row!`, t, w }; FX.sfx('combo', .45, combo); } } else { combo = 0; FX.sfx('hit', .25); haptic(8); }
    return got;
  }
  const can = () => B.turn === 'me' && !busy && !end && !q.length;
  cv.onpointerdown = e => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} if (can()) { aim = near(arcPt(e)); if (aim >= 0) haptic(4); } };
  cv.onpointermove = e => { if (!can()) return; const a = near(arcPt(e)); if (a !== aim && a >= 0 && (e.buttons || e.pointerType === 'mouse')) { aim = a; if (e.buttons) haptic(4); } };
  cv.onpointercancel = () => { aim = -1; };
  cv.onpointerup = async () => { const i = aim; aim = -1; if (i < 0 || !can()) return; busy = true; const keep = { ...B }, got = draw(i, 'm'); if (!got) B.turn = 'them'; B.n++;
    const r = await api('/a/boxes/line', { id: M0.id, i }); busy = false; if (!r.ok && !r.error) { r.error = 'net'; }
    if (r.error) { B = keep; delete born[i]; toast(r.status === 0 ? "You're offline. Try that line again" : 'That line didn\'t count. Try again'); } route(); };
  arcLoop(R, t => {
    const dt = Math.min(.05, (t - last) / 1000); last = t; const m = cur();
    if (!m && !end) { arcStop(); arcKey = ''; return drawArcade(true); }
    if (m && m.boxes && !busy && m.boxes.n > B.n && !q.length) q = [...m.boxes.lines].map((w, i) => w !== '.' && B.lines[i] === '.' ? i : -1).filter(i => i >= 0).sort((a, b) => (a === m.boxes.last) - (b === m.boxes.last)).map((i, k) => ({ i, w: m.boxes.lines[i], at: t + 120 + k * 420 }));
    if (q.length && t > q[0].at) { const z = q.shift(); draw(z.i, z.w); if (!q.length && m) { B.own = m.boxes.own; B.turn = m.boxes.turn; B.n = m.boxes.n; for (let b = 0; b < 25; b++) if (B.own[b] !== '.' && !bornB[b]) bornB[b] = t; if (B.turn === 'me') { combo = 0; play('check', .5); } } }
    const g0 = c.createLinearGradient(0, 0, 0, AH); g0.addColorStop(0, '#34124f'); g0.addColorStop(1, '#160726'); c.fillStyle = g0; c.fillRect(0, 0, AW, AH);
    const a = cnt('m'), b = cnt('t'); sc[0] += (a - sc[0]) * Math.min(1, dt * 8); sc[1] += (b - sc[1]) * Math.min(1, dt * 8); setT($('bxT'), end ? '' : B.turn === 'me' ? 'Your line' : `${them}'s line`);
    for (const [x, w, n, on, who] of [[70, 'm', sc[0], B.turn === 'me', '♥'], [290, 't', sc[1], B.turn !== 'me', them[0].toUpperCase()]]) { const r = 21 + (on && !still && !end ? Math.sin(t / 220) * 2 : 0); c.globalAlpha = on || end ? 1 : .45; liveDisc(c, x, 48, r, col(w), who, on ? 22 : 4); arcText(c, Math.round(n), x + (w === 'm' ? 48 : -48), 49, 32); c.globalAlpha = 1; } arcText(c, `first to 13`, 180, 49, 12, 'rgba(255,255,255,.5)');
    c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 20; c.shadowOffsetY = 8; c.fillStyle = 'rgba(255,255,255,.06)'; c.beginPath(); c.roundRect(x0 - 22, y0 - 22, s * 5 + 44, s * 5 + 44, 26); c.fill(); c.restore();
    for (let k = 0; k < 25; k++) { const w = B.own[k]; if (w === '.' || t < bornB[k]) continue; const e = still ? 1 : Math.min(1, (t - bornB[k]) / 320), z = (e < 1 ? 1 + .25 * Math.sin(e * Math.PI) : 1) * FX.ease(e), [px, py] = ctr(k), h = (s / 2 - 5) * z, C = col(w), g = c.createLinearGradient(px, py - h, px, py + h); g.addColorStop(0, C[0]); g.addColorStop(.35, C[1]); g.addColorStop(1, C[2]); c.fillStyle = g; c.beginPath(); c.roundRect(px - h, py - h, h * 2, h * 2, 11 * z); c.fill(); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.roundRect(px - h + 6, py - h + 4, Math.max(0, h * 2 - 12), 4, 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; heartPath(c, px, py + 1, 9 * z); c.fill(); }
    c.lineCap = 'round';
    for (let i = 0; i < 60; i++) { const [x, y, h] = bxLine(i), X = x0 + x * s, Y = y0 + y * s, w = B.lines[i]; c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.09)';
      if (w === '.') { if (i === aim) { c.lineWidth = 8; c.strokeStyle = 'rgba(255,143,184,.6)'; } c.beginPath(); c.moveTo(X + h * 9, Y + (1 - h) * 9); c.lineTo(X + h * (s - 9), Y + (1 - h) * (s - 9)); c.stroke(); continue; }
      const e = still ? 1 : FX.ease(Math.min(1, (t - born[i]) / 200)), hot = i === B.last; c.save(); c.lineWidth = 8; c.strokeStyle = col(w)[1]; c.shadowColor = col(w)[1]; c.shadowBlur = hot ? 18 : 6; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + h * s * e, Y + (1 - h) * s * e); c.stroke(); c.shadowBlur = 0; c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(X + (1 - h) * -1.5, Y - h * 1.5); c.lineTo(X + h * s * e + (1 - h) * -1.5, Y + (1 - h) * s * e - h * 1.5); c.stroke(); c.restore(); }
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { const X = x0 + x * s, Y = y0 + y * s, g = c.createRadialGradient(X - 2, Y - 2, 1, X, Y, 8); g.addColorStop(0, '#fff'); g.addColorStop(1, '#ffc48f'); c.fillStyle = g; c.beginPath(); c.arc(X, Y, 7, 0, 7); c.fill(); }
    P.draw(c, dt);
    if (note && t - note.t < 1000) { const k = (t - note.t) / 1000; c.globalAlpha = 1 - k * k; arcText(c, note.x, 180, 440 - k * 14, 26, note.w === 'm' ? '#ffd9a8' : '#d9b3ff'); c.globalAlpha = 1; } else if (!end) arcText(c, B.turn === 'me' ? 'Your turn' : `${them} is thinking…`, 180, 440, 17, B.turn === 'me' ? '#ffd9a8' : 'rgba(255,255,255,.6)');
    if (m && m.state === 'done' && !q.length && !busy && !end) end = t + 900;
    if (end && t > end) { const w = m && m.winner === 'me', k = Math.min(1, (t - end) / 350); c.fillStyle = `rgba(10,3,18,${.66 * k})`; c.fillRect(0, 0, AW, AH); arcText(c, w ? '🏆' : '🫠', 180, 170, 60 * FX.ease(k) + 1); arcText(c, w ? 'You won!' : `${them} wins`, 180, 240, 34, w ? '#ffd9a8' : '#fff'); arcText(c, `${a} – ${b}`, 180, 290, 40); if (!fx) { fx = true; if (w) { confetti(110); FX.sfx('win', .6); haptic([40, 60, 40, 60, 140]); } else FX.sfx('lose', .5); } if (t - end > 2800) { arcStop(); arcKey = ''; route().then(() => drawArcade(true)); } }
  });
};
