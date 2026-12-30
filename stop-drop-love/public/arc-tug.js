// Stop, Drop & Love · Arcade. Classic script. Tug of Hearts: tap war over one heart, live.
ARC_CARDS.tug = liveCard('💪', 'Grab the rope');
ARC_GAMES.tug = (M, R) => {
  const NEED = 34, TIME = 30, surge = s => s % 10 > 7;   // the last two seconds of every ten count double
  let n = 0, tn = 0, tnS = 0, pos = 0, taps = [], rip = [], wasS = false, sent = -1, tick = 99;
  const secs = L => L.phase === 'play' ? (performance.now() - L.t0) / 1000 : 0;
  liveRun(M, R, { hud: '<span>💪 Tug of Hearts</span><span id="tugT">30s</span>', tip: 'Tap anywhere, any finger. SURGE counts double.', hz: 12,
    init(cv, L) { cv.onpointerdown = e => { if (L.phase !== 'play') return; const t = performance.now(); taps = taps.filter(x => t - x < 1000); if (taps.length >= 16) return; taps.push(t);
      const q = arcPt(e), s = surge(secs(L)); n += s ? 2 : 1; rip.push({ x: q.x, y: q.y, t, s }); L.parts.burst(q.x, q.y, { n: s ? 14 : 6, color: s ? ['#ffd9a8', '#fff', '#ff9f4a'] : LIVE_ME, speed: s ? 240 : 140, life: .5, size: 3, shape: 'heart' }); FX.sfx('pop', s ? .35 : .2); haptic(s ? 14 : 6); if (s) FX.shake(3); }; },
    start(L) { n = tn = tnS = pos = 0; sent = -1; tick = 99; taps = []; L.score = [0, 0]; },
    net() { if (n === sent) return null; sent = n; return { k: 'n', n }; },
    msg(o) { if (o.k === 'n') tn = o.n; },
    frame(c, t, dt, L) {
      tnS += (tn - tnS) * Math.min(1, dt * 14); const want = Math.max(-1, Math.min(1, (n - tnS) / NEED)); pos += (want - pos) * Math.min(1, dt * 12); L.score = [n, tn];
      const s = secs(L), sg = L.phase === 'play' && surge(s), hy = 240 + pos * 150;
      if (sg !== wasS) { wasS = sg; if (sg) { L.say('SURGE ×2', '', '#ffb060', 800); FX.sfx('combo', .5); FX.flash('#ff9f4a', { alpha: .25 }); } }
      const left = Math.ceil(TIME - s); if (L.phase === 'play') { setT($('tugT'), Math.max(0, left) + 's'); if (left <= 5 && left < tick && left > 0) { tick = left; FX.sfx('tick', .5); } }
      let g = c.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, '#7a35c8'); g.addColorStop(1, '#2a0f4a'); c.fillStyle = g; c.fillRect(0, 0, AW, hy);
      g = c.createLinearGradient(0, hy, 0, AH); g.addColorStop(0, '#5a1238'); g.addColorStop(1, '#ff5c93'); c.fillStyle = g; c.fillRect(0, hy, AW, AH - hy);
      if (sg && !L.still) { c.globalAlpha = .18 + .12 * Math.sin(t / 60); c.fillStyle = '#ffb060'; c.fillRect(0, 0, AW, AH); c.globalAlpha = 1; }
      if (!L.still) { c.globalAlpha = .1; c.fillStyle = '#fff'; const o = t / 14 % 48; for (let y = -48; y < AH + 48; y += 48) { const up = y < hy, yy = up ? y + o * (pos < 0 ? 1 : .3) : y - o * (pos > 0 ? 1 : .3); c.beginPath(); c.moveTo(120, yy); c.lineTo(180, yy + (up ? 20 : -20)); c.lineTo(240, yy); c.lineTo(240, yy + 8); c.lineTo(180, yy + (up ? 28 : -12)); c.lineTo(120, yy + 8); c.fill(); } c.globalAlpha = 1; }
      for (const [y, col] of [[90, '#e7ccff'], [390, '#ffd9a8']]) { c.setLineDash([8, 8]); c.strokeStyle = col; c.globalAlpha = .7; c.lineWidth = 2; c.beginPath(); c.moveTo(20, y); c.lineTo(340, y); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
      c.save(); c.strokeStyle = '#ffe9d2'; c.lineWidth = 7; c.lineCap = 'round'; c.shadowColor = '#000'; c.shadowBlur = 8; const wob = L.still ? 0 : Math.sin(t / 40) * Math.min(5, taps.length * .5); c.beginPath(); c.moveTo(180, 0); c.quadraticCurveTo(180 + wob * 2, hy / 2, 180 + wob, hy); c.quadraticCurveTo(180 - wob * 2, (hy + AH) / 2, 180, AH); c.stroke(); c.restore();
      const b = 1 + (L.still ? 0 : .05 * Math.sin(t / 90)) + Math.min(.15, taps.length * .01); c.save(); c.translate(180 + wob, hy); c.scale(b, b); c.shadowColor = '#ff5c93'; c.shadowBlur = 26; const hg = c.createLinearGradient(0, -44, 0, 44); hg.addColorStop(0, '#ffd1e3'); hg.addColorStop(.5, '#ff5c93'); hg.addColorStop(1, '#b0124f'); c.fillStyle = hg; heartPath(c, 0, 0, 42); c.fill(); c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(-20, -20, 10, 6, -.6, 0, 7); c.fill(); c.restore();
      rip = rip.filter(r => t - r.t < 380); for (const r of rip) { const a = (t - r.t) / 380; c.strokeStyle = r.s ? `rgba(255,190,110,${1 - a})` : `rgba(255,255,255,${.8 * (1 - a)})`; c.lineWidth = 3; c.beginPath(); c.arc(r.x, r.y, 10 + a * 40, 0, 7); c.stroke(); }
      arcText(c, L.them, 70, 30, 15, 'rgba(255,255,255,.8)'); arcText(c, 'You', 70, 456, 15, 'rgba(255,255,255,.9)');
      if (L.phase === 'play') { if (n - tn <= -NEED) L.end('lost'); else if (s > TIME && L.host) L.end(n === tn ? 'tie' : n > tn ? 'won' : 'lost'); }
    } });
};
