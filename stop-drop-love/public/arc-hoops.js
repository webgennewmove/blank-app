// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
// ----- Hoops: flick into a moving hoop, 20 seconds -----
function arcHoops(M, R) {
  const c = arcStage(`<span>🏀 Hoops</span><span id="arcCnt">0 · 20s</span>`, 'Swipe up from the ball. Aim where the hoop will be!');
  const rnd = arcRng(M.seed), ph = rnd() * 6, sp = .9 + rnd() * .4;
  let made = 0, shot = null, down = null, msg = '', msgT = 0, t0 = performance.now(), over = false;
  const hoopX = t => 180 + 115 * Math.sin((t - t0) / 1000 * sp * (1 + (t - t0) / 40000) + ph);
  const cv = $('arcCv');
  cv.onpointerdown = e => { if (!shot && !over) down = arcPt(e); };
  cv.onpointerup = e => {
    if (!down || shot || over) return; const u = arcPt(e), dx = u.x - down.x, dy = u.y - down.y; down = null;
    if (dy > -40) return; shot = { t0: performance.now(), tx: 180 + dx * 1.3, pow: -dy }; haptic([8]);
  };
  arcLoop(R, t => {
    const left = Math.max(0, 20 - (t - t0) / 1000); c.clearRect(0, 0, AW, AH);
    const hx = hoopX(t);
    c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(hx - 40, 60, 80, 50); c.strokeStyle = '#e0245e'; c.lineWidth = 3; c.strokeRect(hx - 16, 78, 32, 26);
    c.strokeStyle = '#ff7a1a'; c.lineWidth = 5; c.beginPath(); c.ellipse(hx, 122, 30, 7, 0, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.5; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(hx + i * 9, 124); c.lineTo(hx + i * 6, 150); c.stroke(); }
    let bx = 180, by = 420, br = 18;
    if (shot) {
      const k = Math.min(1, (t - shot.t0) / 500), peak = Math.min(1.25, shot.pow / 230);
      bx = 180 + (shot.tx - 180) * k; by = 420 - 300 * peak * Math.sin(k * Math.PI * .5) - (k > .5 ? 0 : 0); br = 18 - 6 * k;
      if (k >= 1) {
        const good = shot.pow > 170 && shot.pow < 330, inX = Math.abs(shot.tx - hx) < 24;
        if (good && inX) { made++; msg = 'Swish! 🔥'; play('coin', .6); haptic([15, 20, 15]); }
        else { msg = !good ? (shot.pow <= 170 ? 'Too short' : 'Over the top') : 'Rimmed out'; play('nope', .3); }
        msgT = t; shot = null;
      }
    }
    c.fillStyle = '#ff8a2a'; c.beginPath(); c.arc(bx, by, br, 0, 7); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; c.beginPath(); c.arc(bx, by, br, 0, 7); c.moveTo(bx - br, by); c.lineTo(bx + br, by); c.stroke();
    if (msg && t - msgT < 800) arcText(c, msg, 180, 280, 26, '#ffd36e');
    setT($('arcCnt'), `${made} · ${Math.ceil(left)}s`);
    if (left <= 0 && !over && !shot) { over = true; arcText(c, `${made} baskets!`, 180, 280, 32); setTimeout(() => arcDone(M, made), 700); }
    if (over) arcText(c, `${made} baskets!`, 180, 280, 32);
  });
}
ARC_GAMES.hoops = arcHoops;
