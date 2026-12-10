// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
// ----- Pop the Hearts: 30 seconds of hearts floating up. Tap to pop them. -----
// The whole round (where, when, how fast, which are golden or broken) comes from match.seed, so both phones get the same sky.
// Small fast hearts are worth more, golden hearts are a bonus, broken hearts cost you. Quick consecutive pops build a combo
// multiplier and the last 5 seconds are a double-points frenzy. Score 0-500.
// Performance: hearts live in a fixed pool, sprites are pre-rendered once, nothing is allocated per frame.
const POP = { DUR: 30000, FRENZY: 25000, COUNT: 3000, CAP: 500, COMBO_MS: 900, POOL: 64 };

// The seeded schedule. Pure (no DOM) so it can be checked outside the browser.
function popPlan(seed) {
  const rnd = arcRng(seed), plan = [];
  let t = 350;
  while (t < POP.DUR - 250) {
    const fz = t >= POP.FRENZY, roll = rnd();
    const kind = roll < (fz ? .09 : .055) ? 1 : roll < (fz ? .2 : .16) ? 2 : 0;   // 0 pink, 1 golden, 2 broken
    const r = kind === 1 ? 16 + rnd() * 3 : kind === 2 ? 22 + rnd() * 9 : 15 + rnd() * 19;
    let v = 58 + (34 - r) * 5.2 + t / 1000 * 2.4;
    if (kind === 1) v *= 1.4;
    if (fz) v *= 1.25;
    const amp = 5 + rnd() * 18;
    plan.push({ t, r, v, kind, x: r + 10 + rnd() * (AW - 2 * r - 20), amp, fr: 1.1 + rnd() * 1.6, ph: rnd() * Math.PI * 2, hue: (rnd() * 3) | 0 });
    const rate = fz ? 4.3 : 1.45 + 1.05 * t / POP.FRENZY;
    t += 1000 / rate * (.55 + rnd() * .9);
  }
  return plan;
}
const popPts = h => h.kind === 1 ? 15 : h.kind === 2 ? -15 : h.r < 20 ? 5 : h.r < 27 ? 3 : 2;
const popMult = combo => 1 + Math.min(1.5, Math.floor(combo / 5) * .5);   // ×1, ×1.5 at 5, ×2 at 10, ×2.5 at 15

// pre-rendered heart sprites (once per page)
let POP_SPR = null;
function popSprites() {
  if (POP_SPR) return POP_SPR;
  const S = 256, R = 92, CX = 128, CY = 132;
  const make = (c0, c1, c2, rim, broken, gold) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d');
    c.shadowColor = rim; c.shadowBlur = 22;
    const g = c.createRadialGradient(CX - 30, CY - 40, 8, CX, CY, R * 1.25); g.addColorStop(0, c0); g.addColorStop(.55, c1); g.addColorStop(1, c2);
    heartPath(c, CX, CY, R); c.fillStyle = g; c.fill(); c.shadowBlur = 0;
    c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.28)'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(CX - 42, CY - 52, 20, 11, -.6, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(CX - 18, CY - 66, 6, 0, Math.PI * 2); c.fill();
    if (broken) {   // a jagged crack straight down the middle
      c.lineJoin = 'miter'; c.lineCap = 'round'; c.strokeStyle = '#14061c'; c.lineWidth = 11;
      c.beginPath(); c.moveTo(CX + 2, CY - 44); c.lineTo(CX - 14, CY - 14); c.lineTo(CX + 12, CY + 8); c.lineTo(CX - 8, CY + 34); c.lineTo(CX + 2, CY + 80); c.stroke();
      c.strokeStyle = 'rgba(255,140,160,.45)'; c.lineWidth = 3; c.stroke();
    }
    if (gold) {   // a little four-point sparkle
      c.fillStyle = '#fffbe8'; const sx = CX + 40, sy = CY - 46;
      c.beginPath(); c.moveTo(sx, sy - 24); c.quadraticCurveTo(sx + 3, sy - 3, sx + 24, sy); c.quadraticCurveTo(sx + 3, sy + 3, sx, sy + 24);
      c.quadraticCurveTo(sx - 3, sy + 3, sx - 24, sy); c.quadraticCurveTo(sx - 3, sy - 3, sx, sy - 24); c.fill();
    }
    return cv;
  };
  POP_SPR = {
    pink: [make('#ffd1e8', '#ff5fa2', '#c2185b', '#ff5fa2'), make('#ffe0ef', '#ff8cc6', '#e0408a', '#ff8cc6'), make('#f3d9ff', '#d97aff', '#8e3cc8', '#c77dff')],
    gold: make('#fffbe0', '#ffd36e', '#d08a10', '#ffd36e', false, true),
    broken: make('#9a6a8a', '#5b2a4e', '#2a0f26', '#6b2350', true),
    S, R, CX, CY,
  };
  return POP_SPR;
}

function arcPop(M, R) {
  const c = arcStage(`<span>💥 Pop the Hearts</span><span id="arcCnt">0 pts</span>`, 'Tap hearts to pop them. Small fast ones score more, golden = bonus, dodge the 💔.');
  const cv = $('arcCv'), SP = popSprites(), P = FX.parts(900), still = FX.reduced();
  const plan = popPlan(M.seed);
  // fixed pool: every heart object is reused
  const H = []; for (let i = 0; i < POP.POOL; i++) H.push({ on: false, dying: 0, i: 0, r: 0, v: 0, kind: 0, x0: 0, amp: 0, fr: 0, ph: 0, hue: 0, t: 0, x: 0, y: 0 });
  const RINGS = []; for (let i = 0; i < 16; i++) RINGS.push({ on: false, x: 0, y: 0, r: 0, t: 0, gold: false });
  const COLS = [['#ff5fa2', '#ff8cc6', '#ffd1e8', '#e83e8c'], ['#ff8cc6', '#ffe0ef', '#ff5fa2'], ['#d97aff', '#f3d9ff', '#ff8cc6']];
  const GOLD = ['#ffd36e', '#fff1b8', '#ffb84d', '#ffffff'], BROKE = ['#5b2a4e', '#9a6a8a', '#2a0f26'];
  const MULT_TXT = ['', '×1.5', '×2', '×2.5'], FONT_BIG = '800 42px Inter, sans-serif', FONT_MID = '800 20px Inter, sans-serif', FONT_SM = '700 14px Inter, sans-serif';
  const CD_FONTS = []; for (let i = 0; i <= 10; i++) CD_FONTS.push(`800 ${60 + i * 4}px Inter, sans-serif`); const END = ['', '', ''];
  const T0 = performance.now(), start = T0 + POP.COUNT;
  let next = 0, score = 0, combo = 0, best = 0, lastPop = -1e9, pops = 0, golds = 0, ouch = 0, over = false, sent = false;
  let last = T0, cdShown = 4, secShown = -1, scoreTxt = '0', secTxt = '30', frenzyOn = false, comboGlow = 0, hurt = 0;

  // background baked once
  const bg = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1); bg.width = AW * dpr; bg.height = AH * dpr;
  { const b = bg.getContext('2d'); b.scale(dpr, dpr);
    const g = b.createLinearGradient(0, 0, 0, AH); g.addColorStop(0, '#1a0828'); g.addColorStop(.6, '#3a1048'); g.addColorStop(1, '#5a1a4a'); b.fillStyle = g; b.fillRect(0, 0, AW, AH);
    const rnd = arcRng(M.seed ^ 0x5bd1e995);
    for (let i = 0; i < 26; i++) { const x = rnd() * AW, y = rnd() * AH, r = 10 + rnd() * 40, gg = b.createRadialGradient(x, y, 0, x, y, r);
      gg.addColorStop(0, `rgba(255,${120 + (rnd() * 80 | 0)},190,${.05 + rnd() * .08})`); gg.addColorStop(1, 'rgba(255,120,190,0)'); b.fillStyle = gg; b.fillRect(x - r, y - r, r * 2, r * 2); }
    const fl = b.createLinearGradient(0, AH - 90, 0, AH); fl.addColorStop(0, 'rgba(255,95,162,0)'); fl.addColorStop(1, 'rgba(255,95,162,.22)'); b.fillStyle = fl; b.fillRect(0, AH - 90, AW, 90); }

  const now = () => performance.now() - start;   // game clock, ms (negative during the countdown)
  function spawn(s) {
    for (let i = 0; i < POP.POOL; i++) { const h = H[i]; if (h.on) continue;
      h.on = true; h.dying = 0; h.i = next; h.r = s.r; h.v = s.v; h.kind = s.kind; h.x0 = s.x; h.amp = s.amp; h.fr = s.fr; h.ph = s.ph; h.hue = s.hue; h.t = s.t; h.x = s.x; h.y = AH + s.r * 1.2;
      return; }
  }
  function ring(x, y, r, gold) { for (let i = 0; i < RINGS.length; i++) { const g = RINGS[i]; if (g.on) continue; g.on = true; g.x = x; g.y = y; g.r = r; g.t = performance.now(); g.gold = gold; return; } }
  function setScore(v) { score = Math.max(0, Math.min(POP.CAP, Math.round(v))); scoreTxt = String(score); setT($('arcCnt'), `${score} pts`); }

  cv.onpointerdown = e => {
    e.preventDefault(); if (over) return;
    const gt = now(); if (gt < 0) return;
    const p = arcPt(e); let hit = null, bd = 1e9;
    for (let i = 0; i < POP.POOL; i++) { const h = H[i]; if (!h.on || h.dying) continue;
      const dx = p.x - h.x, dy = p.y - h.y, d = dx * dx + dy * dy, rr = Math.max(24, h.r * 1.2);
      if (d < rr * rr && d < bd) { bd = d; hit = h; } }
    if (!hit) { if (combo >= 5) FX.float('combo lost', p.x, p.y, { color: 'rgba(255,255,255,.7)', size: 15, rise: 24, life: .6 }); combo = 0; return; }
    hit.dying = performance.now();
    if (hit.kind === 2) {   // broken heart: penalty, combo gone
      combo = 0; ouch++; hurt = 1; setScore(score + popPts(hit));
      P.burst(hit.x, hit.y, { n: still ? 8 : 18, shape: 'heart', color: BROKE, speed: 120, gravity: 520, size: 5 });
      FX.float('-15 💔', hit.x, hit.y, { color: '#ff6b8a', size: 26 }); FX.cue('miss', .4); FX.shake(7); FX.flash('#ff2d55', { alpha: .22 });
      return;
    }
    const gap = gt - lastPop; combo = gap <= POP.COMBO_MS ? combo + 1 : 1; lastPop = gt; best = Math.max(best, combo); pops++;
    const fz = gt >= POP.FRENZY, m = popMult(combo) * (fz ? 2 : 1), pts = Math.round(popPts(hit) * m);
    setScore(score + pts);
    const gold = hit.kind === 1, n = still ? 8 : gold ? 34 : 14 + Math.min(14, combo);
    P.burst(hit.x, hit.y, { n, shape: 'heart', color: gold ? GOLD : COLS[hit.hue], speed: gold ? 230 : 150 + hit.v * .3, gravity: 260, up: 30, size: gold ? 6 : 4.5 });
    if (!still) P.burst(hit.x, hit.y, { n: gold ? 14 : 6, shape: 'spark', speed: 200, life: .45, gravity: 0, size: 2 });
    ring(hit.x, hit.y, hit.r, gold);
    FX.float(gold ? `+${pts} ✨` : `+${pts}`, hit.x, hit.y - hit.r * .4, { color: gold ? '#ffe9a8' : fz ? '#ff9bd0' : '#ffd36e', size: gold ? 32 : 18 + Math.min(12, popPts(hit) * 1.3), rise: 50 });
    if (gold) { golds++; FX.cue('coin', .45); FX.flash('#ffd36e', { alpha: .18 }); }
    else FX.cue('pop', .38);
    if (combo >= 5 && combo % 5 === 0) { FX.cue('combo', .32, combo / 5); comboGlow = 1;
      FX.float(`${combo} combo ${MULT_TXT[Math.min(3, combo / 5)]}`, 180, 112, { color: '#ffd36e', size: 24, rise: 30, life: 1 }); }
  };

  function drawHeart(h, t) {
    const spr = h.kind === 1 ? SP.gold : h.kind === 2 ? SP.broken : SP.pink[h.hue];
    let k = h.r / SP.R, a = 1;
    if (h.dying) { const d = Math.min(1, (t - h.dying) / 130); k *= 1 + d * .5; a = 1 - d; }
    else if (!still) k *= 1 + .05 * Math.sin(t * .008 + h.ph);   // a little heartbeat
    const rot = still ? 0 : Math.sin(t * .002 * h.fr + h.ph) * .14;
    c.globalAlpha = a;
    c.translate(h.x, h.y); c.rotate(rot);
    c.drawImage(spr, -SP.CX * k, -SP.CY * k, SP.S * k, SP.S * k);
    c.rotate(-rot); c.translate(-h.x, -h.y);
  }
  function txt(s, x, y, font, col) { c.font = font; c.fillStyle = col; c.fillText(s, x, y); }

  R.peek = () => ({ t: now(), score, combo, over, hearts: H.filter(h => h.on && !h.dying && h.y > 20 && h.y < AH - 10).map(h => ({ x: h.x, y: h.y, r: h.r, kind: h.kind, i: h.i })) });   // tests only

  arcLoop(R, tm => {
    const dt = Math.min(.05, (tm - last) / 1000); last = tm;
    const gt = now(), gs = gt / 1000;
    // spawn everything due (the schedule is shared: same hearts, same times on both phones)
    while (!over && next < plan.length && plan[next].t <= gt) { spawn(plan[next]); next++; }
    // move: position is a pure function of game time, so a stutter never desyncs the round
    for (let i = 0; i < POP.POOL; i++) { const h = H[i]; if (!h.on) continue;
      if (h.dying) { if (tm - h.dying > 130) h.on = false; continue; }
      const age = (gt - h.t) / 1000; h.y = AH + h.r * 1.2 - h.v * age; h.x = h.x0 + h.amp * Math.sin(h.ph + age * h.fr * 2);
      if (h.y < -h.r * 1.6) h.on = false; }

    c.drawImage(bg, 0, 0, AW, AH);
    const fz = gt >= POP.FRENZY && !over;
    if (fz) { if (!frenzyOn) { frenzyOn = true; FX.cue('go', .45); FX.flash('#ff5fa2', { alpha: .3 }); FX.float('FRENZY ×2 🔥', 180, 200, { color: '#ff9bd0', size: 34, rise: 40, life: 1.3 }); }
      c.fillStyle = '#ff2d7a'; c.globalAlpha = still ? .08 : .07 + .06 * Math.sin(tm * .012); c.fillRect(0, 0, AW, AH); c.globalAlpha = 1; }
    if (hurt > 0) { c.fillStyle = '#ff2d55'; c.globalAlpha = hurt * .18; c.fillRect(0, 0, AW, AH); c.globalAlpha = 1; hurt = Math.max(0, hurt - dt * 3); }
    // drifting bokeh (deterministic from time, no state)
    if (!still) { c.fillStyle = '#ffb3d6';
      for (let i = 0; i < 14; i++) { const sp = 12 + (i * 7) % 20, y = AH - ((tm * .001 * sp + i * 61) % (AH + 40)) + 20, x = (i * 89 + 30 * Math.sin(tm * .0006 + i)) % AW;
        c.globalAlpha = .08 + (i % 4) * .03; c.fillRect(x, y, 2 + (i % 3), 2 + (i % 3)); }
      c.globalAlpha = 1; }

    for (let i = 0; i < POP.POOL; i++) { const h = H[i]; if (h.on) drawHeart(h, tm); }
    c.globalAlpha = 1;
    // shockwave rings
    for (let i = 0; i < RINGS.length; i++) { const g = RINGS[i]; if (!g.on) continue; const k = (tm - g.t) / 320; if (k >= 1) { g.on = false; continue; }
      c.globalAlpha = (1 - k) * .8; c.strokeStyle = g.gold ? '#ffe9a8' : '#ffc2df'; c.lineWidth = 3 * (1 - k) + .5;
      c.beginPath(); c.arc(g.x, g.y, g.r * (.8 + k * 1.3), 0, Math.PI * 2); c.stroke(); }
    c.globalAlpha = 1;
    P.draw(c, dt);

    // HUD: time bar, score, combo
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const left = Math.max(0, POP.DUR - Math.max(0, gt)), frac = left / POP.DUR;
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(16, 14, AW - 32, 6);
    c.fillStyle = left <= POP.DUR - POP.FRENZY ? (tm % 400 < 200 ? '#ff5f7e' : '#ff9bd0') : '#ffd36e'; c.fillRect(16, 14, (AW - 32) * frac, 6);
    const sec = Math.ceil(left / 1000); if (sec !== secShown) { secShown = sec; secTxt = String(sec);
      if (gt > 0 && sec <= 5 && sec > 0) FX.sfx('tick', .3); }
    txt(scoreTxt, 180, 50, FONT_BIG, 'rgba(255,255,255,.92)');
    c.textAlign = 'right'; txt(secTxt, AW - 18, 36, FONT_MID, sec <= 5 ? '#ff9bd0' : 'rgba(255,255,255,.75)'); c.textAlign = 'center';
    if (combo >= 2 && gt - lastPop < POP.COMBO_MS * 2) {
      const mi = Math.min(3, Math.floor(combo / 5));
      c.textAlign = 'left'; txt(mi ? MULT_TXT[mi] : '', 18, 36, FONT_MID, comboGlow > 0 ? '#fff6dc' : '#ffd36e'); c.textAlign = 'center';
      // combo timer arc under the score
      const k = Math.max(0, 1 - (gt - lastPop) / POP.COMBO_MS);
      if (k > 0) { c.strokeStyle = '#ffd36e'; c.globalAlpha = .7; c.lineWidth = 3; c.beginPath(); c.arc(180, 50, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); c.stroke(); c.globalAlpha = 1; }
    }
    comboGlow = Math.max(0, comboGlow - dt * 2);

    if (gt < 0) {   // 3, 2, 1
      const n = Math.ceil(-gt / 1000);
      if (n !== cdShown) { cdShown = n; FX.sfx('countdown', .35, n); }
      const k = 1 - (-gt % 1000) / 1000;
      c.globalAlpha = 1 - k * .6; txt(n === 3 ? '3' : n === 2 ? '2' : '1', 180, 240, still ? FONT_BIG : CD_FONTS[(10 * (1 - k)) | 0], '#fff'); c.globalAlpha = 1;
      txt('Get ready to pop 💥', 180, 310, FONT_SM, 'rgba(255,255,255,.7)');
    } else if (cdShown > 0) { cdShown = 0; FX.cue('countdown', .45, 0); FX.float('Pop! 💥', 180, 240, { color: '#ff9bd0', size: 40, rise: 30, life: .8 }); }

    if (!over && gt >= POP.DUR) {
      over = true; FX.cue('whistle', .4);
      for (let i = 0; i < POP.POOL; i++) if (H[i].on && !H[i].dying) H[i].dying = tm;   // everything left pops away
      if (!still) P.burst(180, 250, { n: 60, shape: 'confetti', speed: 260, up: 80 });
    }
    if (over) {
      c.fillStyle = 'rgba(10,4,20,.55)'; c.fillRect(0, 190, AW, 130);
      if (!sent) { sent = true; setTimeout(() => arcDone(M, score), 1400);   // once; the end card text is built once too
        END[0] = `${scoreTxt} pts!`; END[1] = score >= 380 ? 'Heart-popping legend 💘' : score >= 220 ? 'Pop star 💥' : score >= 100 ? 'Sweet popping 💕' : 'Butterfingers 😅';
        END[2] = `${pops} popped · best combo ${best}${golds ? ` · ${golds} golden` : ''}${ouch ? ` · ${ouch} 💔` : ''}`; }
      txt(END[0], 180, 232, '800 36px Inter, sans-serif', '#fff'); txt(END[1], 180, 272, '700 16px Inter, sans-serif', '#ffd36e'); txt(END[2], 180, 300, FONT_SM, 'rgba(255,255,255,.7)');
    }
  });
}
ARC_GAMES.pop = arcPop;
