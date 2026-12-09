// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
// ----- Quick Draw: a sunset stand-off between two hearts. Wait for DRAW!, then tap -----
// Deterministic per match.seed: the waits and the decoy calls come only from arcRng(M.seed).
function arcDraw(M, R) {
  const c = arcStage(`<span>⚡ Quick Draw</span><span id="arcCnt">Round 1/5</span>`, 'Tap the moment it says DRAW. Jump early and it costs you a whole second.');
  const cv = $('arcCv'), dpr = cv.width / AW, calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const rnd = arcRng(M.seed), waits = [0, 1, 2, 3, 4].map(() => 1200 + rnd() * 2600);
  const DECOYS = ['D… Dinner? 🍝', 'D… Darling 😘', 'D… Dance? 💃', 'D… Dessert 🍰'], decoy = [0, 1, 2, 3, 4].map(i => i >= 1 && rnd() < .55 ? { at: .45 + rnd() * .3, s: DECOYS[Math.floor(rnd() * 4)] } : null);
  const them = (state && state.partner && state.partner.name) || 'Them';
  const EARLY = ['Easy, cowboy 🤠', "Someone's eager 😏", 'Patience, darling', 'Cupid says no 🙅', 'Not yet, Romeo'];
  const P = FX.parts(), font = (w, s, serif) => `${w} ${s}px ${serif ? "'Cormorant Garamond', Georgia, serif" : 'Inter, sans-serif'}`;
  const txt = (s, x, y, f, col, al) => { c.font = f; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); };
  const YX = 82, TX = 278, GY = 330, LIMIT = 2000, PEN = 1000;

  // --- dusk scene, drawn once offscreen
  const bg = document.createElement('canvas'); bg.width = AW * dpr; bg.height = AH * dpr;
  { const b = bg.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0);
    let g = b.createLinearGradient(0, 0, 0, AH); g.addColorStop(0, '#1a0b2e'); g.addColorStop(.5, '#5a1a4a'); g.addColorStop(.68, '#e0607e'); g.addColorStop(.7, '#2a0e2a'); g.addColorStop(1, '#12061e');
    b.fillStyle = g; b.fillRect(0, 0, AW, AH);
    g = b.createRadialGradient(180, 330, 10, 180, 330, 120); g.addColorStop(0, 'rgba(255,211,110,.9)'); g.addColorStop(.35, 'rgba(255,140,120,.45)'); g.addColorStop(1, 'rgba(255,92,147,0)');
    b.fillStyle = g; b.fillRect(0, 180, AW, 150);
    b.save(); b.beginPath(); b.rect(0, 0, AW, 335); b.clip(); b.fillStyle = '#ffd9a8'; b.beginPath(); b.arc(180, 335, 44, 0, 7); b.fill(); b.restore();
    const r = arcRng(7); b.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 40; i++) { b.globalAlpha = .2 + r() * .6; b.beginPath(); b.arc(r() * AW, r() * 170, r() * 1.3 + .3, 0, 7); b.fill(); } b.globalAlpha = 1;
    b.fillStyle = '#2a0e2a'; b.beginPath(); b.moveTo(0, 336); for (let x = 0; x <= AW; x += 30) b.lineTo(x, 330 + 8 * Math.sin(x / 50)); b.lineTo(AW, AH); b.lineTo(0, AH); b.fill();
    b.strokeStyle = 'rgba(255,217,168,.12)'; b.lineWidth = 1; for (let i = 1; i < 6; i++) { b.beginPath(); b.moveTo(0, 340 + i * i * 4); b.lineTo(AW, 340 + i * i * 4); b.stroke(); }
    b.fillStyle = '#1c0a1e'; for (const [x, h] of [[18, 48], [342, 40]]) { b.fillRect(x - 4, 336 - h, 8, h); b.fillRect(x - 14, 336 - h * .6, 6, 14); b.fillRect(x - 14, 336 - h * .6 + 8, 14, 6); b.fillRect(x + 8, 336 - h * .8, 6, 16); b.fillRect(x, 336 - h * .8 + 10, 14, 6); }
  }

  // --- a heart duellist with legs, eyes and a bow
  function duellist(x, y, col, face, k) {   // face: 1 looks right, -1 left; k: {s pulse, aim 0..1, red 0..1, tilt, laugh}
    c.save(); c.translate(x, y); c.rotate(k.tilt || 0);
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(0, 46, 26, 5, 0, 0, 7); c.fill();
    c.strokeStyle = '#2a0e2a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-8, 24); c.lineTo(-11, 44); c.moveTo(8, 24); c.lineTo(11, 44); c.stroke();
    c.save(); c.scale(k.s, k.s); c.fillStyle = col; heartPath(c, 0, 0, 30); c.fill();
    if (k.red) { c.globalAlpha = k.red; c.fillStyle = '#ff2a2a'; heartPath(c, 0, 0, 30); c.fill(); c.globalAlpha = 1; }
    c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(-12, -16, 7, 4, -.6, 0, 7); c.fill(); c.restore();
    c.fillStyle = '#2a0e2a'; const ey = -6 + (k.laugh ? Math.sin(performance.now() / 60) * 1.5 : 0);
    if (k.laugh) { c.lineWidth = 2; c.beginPath(); c.arc(face * 4 - 6, ey, 3, Math.PI, 0); c.arc(face * 4 + 8, ey, 3, Math.PI, 0); c.stroke(); }
    else { c.beginPath(); c.arc(face * 5 - 6, ey, 2.6, 0, 7); c.arc(face * 5 + 7, ey, 2.6, 0, 7); c.fill(); }
    if (k.red > .3) { c.fillStyle = 'rgba(255,120,150,.8)'; c.beginPath(); c.ellipse(-14, 6, 5, 3, 0, 0, 7); c.ellipse(16, 6, 5, 3, 0, 0, 7); c.fill(); }
    // bow: lowered at the hip, raised toward the other heart when drawn
    const a = k.aim || 0, bx = face * (22 + 6 * a), by = 14 - 22 * a;
    c.strokeStyle = '#ffd36e'; c.lineWidth = 2.5; c.beginPath(); c.arc(bx, by, 14, face > 0 ? -1.2 : Math.PI - 1.2, face > 0 ? 1.2 : Math.PI + 1.2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(bx + face * 5, by - 13); c.lineTo(bx - face * (4 + 6 * a), by); c.lineTo(bx + face * 5, by + 13); c.stroke();
    c.restore();
  }
  const arrow = (x, y, ang, a) => { c.save(); c.translate(x, y); c.rotate(ang); c.globalAlpha = a == null ? 1 : a; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-14, 0); c.lineTo(12, 0); c.stroke();
    c.fillStyle = '#ffd36e'; c.beginPath(); c.moveTo(16, 0); c.lineTo(9, -4); c.lineTo(9, 4); c.fill(); c.fillStyle = '#ff5c93'; heartPath(c, -15, -1, 4); c.fill(); c.restore(); };

  let round = 0, phase = 'intro', start = performance.now(), flash = 0, last = 0, beat = 0, times = [], kinds = [], res = null, done = false, endT = 0, quip = '';
  const finish = () => { if (done || R.dead) return; done = true; const total = times.reduce((a, b) => a + b, 0); arcDone(M, Math.max(250, Math.min(15000, total))); };
  const record = (ms, kind, now) => {
    times.push(ms); kinds.push(kind); phase = 'gap'; start = now; res = { ms, kind, t: now };
    if (kind === 'ok') { play('coin', .5); FX.sfx('swish', .35); haptic([12]); }
    else if (kind === 'early') { quip = EARLY[Math.floor(Math.random() * EARLY.length)]; play('nope', .6); FX.sfx('miss', .4); haptic([40, 30, 40]); if (!calm) FX.shake(5); }
    else { play('nope', .5); haptic([40]); }
  };
  cv.onpointerup = cv.onpointermove = null;
  cv.onpointerdown = () => {
    const now = performance.now();
    if (endT) { if (now - endT > 900) finish(); return; }
    if (phase === 'wait') record(PEN, 'early', now);
    else if (phase === 'go') { const ms = Math.round(now - flash); ms < 100 ? record(PEN, 'guess', now) : record(ms, 'ok', now); }
  };

  arcLoop(R, t => {
    const dt = Math.min(.05, (t - (last || t)) / 1000); last = t; const el = t - start;
    if (phase === 'intro' && el > 1300) { phase = 'wait'; start = t; beat = t; }
    if (phase === 'wait') {
      const tension = Math.min(1, el / waits[round]), gapB = 720 - 380 * tension;
      if (t - beat >= gapB) { beat = t; FX.sfx('tick', .22 + .2 * tension); }
      if (el >= waits[round]) { phase = 'go'; flash = t; FX.sfx('go', .5); haptic([25]); if (!calm) FX.shake(8); }
    }
    if (phase === 'go' && t - flash > LIMIT) record(LIMIT, 'slow', t);
    if (phase === 'gap' && t - start > 1700) {
      round++;
      if (round >= 5) { phase = 'end'; endT = t; play('win', .4); }
      else { phase = 'intro'; start = t; res = null; setT($('arcCnt'), `Round ${round + 1}/5`); }
    }

    const go = phase === 'go', since = t - beat, pulse = phase === 'wait' ? 1 + .07 * Math.max(0, 1 - since / 180) : 1;
    c.drawImage(bg, 0, 0, AW, AH);
    if (phase === 'wait') { const tn = Math.min(1, (t - start) / waits[round]); c.fillStyle = `rgba(8,2,14,${.15 + .35 * tn})`; c.fillRect(0, 0, AW, AH); }
    if (go) { c.fillStyle = 'rgba(255,77,141,.86)'; c.fillRect(0, 0, AW, AH); if (!calm) { const k = (t - flash) / 160; if (k < 1) { c.fillStyle = `rgba(255,255,255,${1 - k})`; c.fillRect(0, 0, AW, AH); } } }

    // the duellists
    const r = res, early = r && r.kind === 'early', ok = r && r.kind === 'ok', rk = r ? (t - r.t) / 1000 : 0;
    duellist(YX, GY, '#ff5c93', 1, { s: pulse, aim: go || ok ? 1 : 0, red: early ? Math.max(0, 1 - rk / 1.5) : 0, tilt: early && !calm ? Math.sin(rk * 18) * .25 * Math.max(0, 1 - rk) : 0 });
    const hit = ok && rk > .28;
    duellist(TX, GY, '#b98cff', -1, { s: pulse * (hit ? 1 + .15 * Math.max(0, 1 - (rk - .28) * 4) : 1), aim: go ? 1 : 0, laugh: early || (r && r.kind !== 'ok'), tilt: hit && !calm ? -.25 * Math.max(0, 1 - (rk - .28) * 2) : 0 });
    txt('You', YX, GY + 64, font(600, 13), 'rgba(255,255,255,.85)'); txt(them.slice(0, 12), TX, GY + 64, font(600, 13), 'rgba(255,255,255,.85)');
    if (ok) { if (rk < .28) { const k = rk / .28; arrow(FX.lerp(YX + 30, TX - 26, k), GY - 8 - Math.sin(k * Math.PI) * 14, 0); }
      else { arrow(TX - 20, GY - 6, -.15); if (!r.burst) { r.burst = 1; P.burst(TX - 10, GY - 6, { n: 22, color: '#ffd36e', speed: 170, life: .7, size: 3 }); } } }
    if (early) { const k = Math.min(1, rk / .5); arrow(YX + 30 + 26 * k, GY - 4 + 46 * k * k, .2 + k * 1.3); }
    if (r && r.kind !== 'ok' && rk < 1.4) txt('ha ha', TX + 6, GY - 50 - rk * 10, font(700, 12), `rgba(255,255,255,${.8 * (1 - rk / 1.4)})`);
    P.draw(c, dt);

    // the call
    if (phase === 'intro') { const k = Math.min(1, el / 400); c.globalAlpha = k; txt(round === 4 ? 'Final round' : `Round ${round + 1}`, 180, 120, font(600, 40, true), '#ffd9a8'); txt('Steady…', 180, 160, font(500, 14), 'rgba(255,255,255,.7)'); c.globalAlpha = 1; }
    if (phase === 'wait') {
      const d = decoy[round], fr = (t - start) / waits[round];
      if (d && fr > d.at && fr < d.at + .22) txt(d.s, 180, 130, font(800, 30), '#ffe6a0'); else txt('Wait for it…', 180, 130, font(600, 28, true), 'rgba(255,255,255,.75)');
    }
    if (go) { const k = Math.min(1, (t - flash) / 140), s = calm ? 1 : 1.5 - .5 * FX.ease(k); txt('DRAW!', 180, 128, font(900, Math.round(64 * s)), '#fff'); }
    if (r && phase === 'gap') {
      const k = Math.min(1, rk / .25);
      c.globalAlpha = k;
      if (r.kind === 'ok') { const ms = r.ms, v = ms < 180 ? 'Lightning reflexes ⚡' : ms < 260 ? 'Sharp shooter 🎯' : ms < 360 ? 'Smooth 😎' : ms < 550 ? 'A little dreamy 💭' : 'Were you texting someone? 👀';
        txt(`${ms} ms`, 180, 120, font(600, 54, true), '#ffd36e'); txt(v, 180, 162, font(600, 15), '#fff'); }
      else if (r.kind === 'early') { txt('JUMPED THE GUN', 180, 108, font(900, 30), '#ff6b6b'); txt(quip, 180, 144, font(600, 16), '#fff'); txt('+1.00s penalty', 180, 172, font(700, 14), '#ffb3c6'); }
      else if (r.kind === 'guess') { txt('Too fast to be real 🔮', 180, 112, font(800, 24), '#ffe6a0'); txt('Under 0.1s counts as a guess', 180, 144, font(500, 14), '#fff'); txt('+1.00s penalty', 180, 170, font(700, 14), '#ffb3c6'); }
      else { txt('Asleep at the altar 😴', 180, 120, font(800, 24), '#ffe6a0'); txt('2.00s on the clock', 180, 154, font(600, 14), '#fff'); }
      c.globalAlpha = 1;
    }

    // per-round results strip
    for (let i = 0; i < 5; i++) {
      const x = 40 + i * 70, y = 448, v = times[i], kd = kinds[i];
      c.fillStyle = i === round && phase !== 'end' ? 'rgba(255,217,168,.22)' : 'rgba(255,255,255,.08)';
      c.beginPath(); c.roundRect ? c.roundRect(x - 31, y - 15, 62, 30, 10) : c.rect(x - 31, y - 15, 62, 30); c.fill();
      txt(v == null ? '–' : (v / 1000).toFixed(2) + 's', x, y, font(700, 13), v == null ? 'rgba(255,255,255,.35)' : kd === 'ok' ? (v < 260 ? '#ffd36e' : '#fff') : '#ff8a8a');
    }

    if (phase === 'end') {
      const k = Math.min(1, (t - endT) / 400), e = FX.ease(k), total = times.reduce((a, b) => a + b, 0), good = times.filter((v, i) => kinds[i] === 'ok');
      c.fillStyle = `rgba(12,5,22,${.8 * e})`; c.fillRect(0, 0, AW, 420); c.globalAlpha = e;
      txt('Showdown over', 180, 110, font(600, 36, true), '#ffd9a8');
      txt(`${(total / 1000).toFixed(2)}s`, 180, 190, font(600, 64, true), '#ffd36e'); txt('total · lower wins', 180, 232, font(500, 13), 'rgba(255,255,255,.7)');
      txt(good.length ? `Fastest draw ${Math.min(...good)} ms` : 'No clean draws this time 🙈', 180, 278, font(600, 15), '#fff');
      const pen = kinds.filter(x => x !== 'ok').length; if (pen) txt(`${pen} penalt${pen === 1 ? 'y' : 'ies'} 😬`, 180, 306, font(500, 13), '#ffb3c6');
      if (t - endT > 1200) txt('Tap to send it', 180, 380, font(500, 12), 'rgba(255,255,255,.45)');
      c.globalAlpha = 1;
      if (t - endT > 2600) finish();
    }
  });
}

ARC_GAMES.draw = arcDraw;
