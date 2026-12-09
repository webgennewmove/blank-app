// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
// ----- Heart Darts: the heart drifts, your aim is fixed, timing is everything -----
function arcDarts(M, R) {
  const c = arcStage(`<span>🎯 Heart Darts</span><span id="arcCnt">0 pts · 5 darts</span>`, 'Tap anywhere to throw at the crosshair.');
  const rnd = arcRng(M.seed), w1 = 1.1 + rnd() * .5, w2 = 1.7 + rnd() * .6, ph = rnd() * 6;
  let darts = 5, score = 0, fly = null, hits = [], msg = '', msgT = 0, t0 = performance.now(), speed = 1;
  const pos = t => { const s = (t - t0) / 1000 * speed; return [180 + 115 * Math.sin(s * w1 + ph), 210 + 75 * Math.sin(s * w2)]; };
  $('arcCv').onpointerdown = () => { if (fly || darts <= 0) return; fly = performance.now(); haptic([8]); };
  arcLoop(R, t => {
    c.clearRect(0, 0, AW, AH); const [hx, hy] = pos(t);
    for (const [r, col] of [[52, '#5b1238'], [38, '#a3184f'], [24, '#e0245e'], [11, '#ffd36e']]) { c.fillStyle = col; heartPath(c, hx, hy, r); c.fill(); }
    for (const h of hits) { c.fillStyle = '#fff'; c.beginPath(); c.arc(hx + h[0], hy + h[1], 3, 0, 7); c.fill(); }
    c.strokeStyle = '#7fd0ff'; c.lineWidth = 2; c.beginPath(); c.arc(180, 210, 14, 0, 7); c.moveTo(160, 210); c.lineTo(200, 210); c.moveTo(180, 190); c.lineTo(180, 230); c.stroke();
    if (fly) {
      const k = Math.min(1, (t - fly) / 220); c.fillStyle = '#fff'; c.beginPath(); c.arc(180, 440 - 230 * k, 5 - 2 * k, 0, 7); c.fill();
      if (k >= 1) {
        fly = null; darts--; const d = Math.hypot(hx - 180, hy - 210), p = d < 9 ? 50 : d < 20 ? 25 : d < 32 ? 15 : d < 46 ? 5 : 0;
        score += p; if (p) hits.push([180 - hx, 210 - hy]); msg = p === 50 ? 'BULLSEYE 💘' : p ? '+' + p : 'Miss'; msgT = t; play(p ? 'coin' : 'nope', .5); speed += .18;
        setT($('arcCnt'), `${score} pts · ${darts} dart${darts === 1 ? '' : 's'}`);
        if (darts <= 0) { msg = `${score} points!`; msgT = t + 99999; setTimeout(() => arcDone(M, score), 900); }
      }
    } else if (darts > 0) { c.fillStyle = '#fff'; c.beginPath(); c.arc(180, 440, 5, 0, 7); c.fill(); }
    if (msg && t - msgT < 1000 || msgT > t) arcText(c, msg, 180, 350, 28, '#ffd36e');
  });
}

ARC_GAMES.darts = arcDarts;
