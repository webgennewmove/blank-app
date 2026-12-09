// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
// ----- Quick Draw: wait for the flash, then tap -----
function arcDraw(M, R) {
  const c = arcStage(`<span>⚡ Quick Draw</span><span id="arcCnt">Round 1/5</span>`, "Tap when it turns pink. Too early costs you a whole second.");
  const rnd = arcRng(M.seed), waits = [0, 1, 2, 3, 4].map(() => 1200 + rnd() * 2600);
  let round = 0, phase = 'wait', start = performance.now(), flash = 0, times = [], msg = '', total = 0;
  $('arcCv').onpointerdown = () => {
    if (phase === 'gap' || phase === 'end') return; const now = performance.now();
    if (phase === 'wait') { times.push(1000); msg = 'Too soon! +1.00s'; play('nope', .6); haptic([40]); }
    else { const ms = Math.round(now - flash); if (ms < 100) { times.push(1000); msg = 'Guessed it! +1.00s'; play('nope', .6); haptic([40]); } else { times.push(ms); msg = ms + ' ms'; play('coin', .5); haptic([12]); } }
    total = times.reduce((a, b) => a + b, 0); phase = 'gap'; start = now;
  };
  arcLoop(R, t => {
    if (phase === 'wait' && t - start >= waits[round]) { phase = 'go'; flash = t; }
    if (phase === 'gap' && t - start > 1100) {
      round++; if (round >= 5) { phase = 'end'; arcDone(M, Math.max(250, total)); }
      else { phase = 'wait'; start = t; setT($('arcCnt'), `Round ${round + 1}/5`); }
    }
    c.fillStyle = phase === 'go' ? '#ff5c93' : '#160a24'; c.fillRect(0, 0, AW, AH);
    if (phase === 'wait') { arcText(c, 'Wait for it…', 180, 230, 30, 'rgba(255,255,255,.7)'); }
    if (phase === 'go') arcText(c, 'TAP!', 180, 230, 64);
    if (phase === 'gap' || phase === 'end') arcText(c, msg, 180, 230, 34, '#ffd36e');
    arcText(c, times.map(x => (x / 1000).toFixed(2)).join('  '), 180, 420, 15, 'rgba(255,255,255,.6)');
    if (phase === 'end') arcText(c, `Total ${(total / 1000).toFixed(2)}s`, 180, 290, 22);
  });
}

ARC_GAMES.draw = arcDraw;
