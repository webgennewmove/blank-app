// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
// ----- Cup Pong: flick the ball up into their cups -----
const CUPS = [[136, 120], [180, 120], [224, 120], [158, 158], [202, 158], [180, 196]], CUP_R = 19;
function arcPong(M, R) {
  const c = arcStage(`<span>🥤 Cup Pong</span><span id="arcCnt"></span>`, 'Swipe up from the ball to throw. Both in = balls back!');
  const cups = M.pong.theirs.slice(); let left = 2 - M.pong.throws, ball = null, msg = '', msgT = 0, busy = false, down = null;
  const cnt = () => setT($('arcCnt'), `${left} ball${left === 1 ? '' : 's'} left · ${cups.filter(Boolean).length} cups`);
  cnt();
  const cv = $('arcCv');
  cv.onpointerdown = e => { if (!busy && !ball) down = arcPt(e); };
  cv.onpointerup = e => {
    if (!down || busy || ball) return; const u = arcPt(e), dx = u.x - down.x, dy = u.y - down.y; down = null;
    if (dy > -30) return;
    const tx = 180 + dx * 1.2 + (Math.random() - .5) * 8, ty = 430 + dy * 1.25 + (Math.random() - .5) * 8;
    ball = { t0: performance.now(), tx, ty }; haptic([10]);
  };
  arcLoop(R, t => {
    c.clearRect(0, 0, AW, AH);
    // table
    const tg = c.createLinearGradient(0, 60, 0, AH); tg.addColorStop(0, '#2a1040'); tg.addColorStop(1, '#4a1a3a'); c.fillStyle = tg;
    c.beginPath(); c.moveTo(80, 60); c.lineTo(280, 60); c.lineTo(350, AH); c.lineTo(10, AH); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2; c.beginPath(); c.moveTo(180, 60); c.lineTo(180, AH); c.stroke();
    for (let i = 0; i < 6; i++) { const [x, y] = CUPS[i]; if (!cups[i]) { c.strokeStyle = 'rgba(255,255,255,.15)'; c.beginPath(); c.arc(x, y, CUP_R, 0, 7); c.stroke(); continue; }
      c.fillStyle = '#e0245e'; c.beginPath(); c.arc(x, y, CUP_R, 0, 7); c.fill(); c.fillStyle = '#ffd1dc'; c.beginPath(); c.arc(x, y, CUP_R - 4, 0, 7); c.fill();
      c.fillStyle = '#7fd0ff'; c.beginPath(); c.arc(x, y + 1, CUP_R - 8, 0, 7); c.fill(); }
    // ball
    let bx = 180, by = 430, br = 12;
    if (ball) {
      const k = Math.min(1, (t - ball.t0) / 650); bx = 180 + (ball.tx - 180) * k; by = 430 + (ball.ty - 430) * k - Math.sin(k * Math.PI) * 90; br = 12 - 4 * k;
      if (k >= 1 && !busy) {
        busy = true; let cup = -1, rim = false;
        CUPS.forEach(([x, y], i) => { const d = Math.hypot(ball.tx - x, ball.ty - y); if (cups[i] && d < CUP_R - 2) cup = i; else if (cups[i] && d < CUP_R + 6) rim = true; });
        if (cup >= 0) { cups[cup] = 0; msg = 'In! 💦'; play('win', .5); haptic([20, 30, 20]); } else { msg = rim ? 'Off the rim!' : 'Miss'; play('nope', .4); }
        msgT = t; left--; cnt();
        api('/a/pong/throw', { id: M.id, cup }).then(async r => {
          ball = null; busy = false;
          if (r.won) { msg = 'You cleared them! 🏆'; confetti(80); await new Promise(z => setTimeout(z, 1400)); arcStop(); arcKey = ''; await route(); return drawArcade(true); }
          if (r.again) { left = 2; msg = 'Both in! Balls back 🔥'; msgT = performance.now(); cnt(); }
          else if (left <= 0 || r.error) { await new Promise(z => setTimeout(z, 900)); arcStop(); arcKey = ''; await route(); drawArcade(true); }
        });
      }
    }
    if (!ball || by < 470) { c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 8; c.beginPath(); c.arc(bx, by, br, 0, 7); c.fill(); c.shadowBlur = 0; }
    if (msg && t - msgT < 1300) arcText(c, msg, 180, 290, 26, '#ffd36e');
  });
}

ARC_GAMES.pong = arcPong;
