// Stop, Drop & Love · Arcade effects: particles, screen shake and synthesised sound effects, shared by every game.
// API (keep these names stable; games depend on them):
//   const P = FX.parts();  P.burst(x, y, { n, color, speed, life, size, gravity });  P.draw(ctx, dtSeconds)  // call every frame
//   FX.shake(px)             shakes the game canvas briefly
//   FX.sfx(name, vol)        'throw' | 'hit' | 'splash' | 'miss' | 'swish' | 'tick' | 'go' | 'win' | 'lose' | 'bounce'
//   FX.lerp(a, b, k), FX.ease(k)   small maths helpers
const FX = (() => {
  const lerp = (a, b, k) => a + (b - a) * k, ease = k => 1 - Math.pow(1 - k, 3);
  function parts() {
    const L = [];
    return {
      burst(x, y, o = {}) { const n = o.n || 14; for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = (o.speed || 160) * (.4 + Math.random() * .8);
        L.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), life: o.life || .7, t: 0, size: o.size || 3, color: o.color || '#ffd36e', g: o.gravity == null ? 380 : o.gravity }); } },
      draw(c, dt) { for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t >= p.life) { L.splice(i, 1); continue; }
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; c.globalAlpha = 1 - p.t / p.life; c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size, 0, 7); c.fill(); }
        c.globalAlpha = 1; },
      get n() { return L.length; },
    };
  }
  function shake(px = 6) { const cv = document.getElementById('arcCv'); if (!cv || !cv.animate) return;
    cv.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${px}px,${-px / 2}px)` }, { transform: `translate(${-px}px,${px / 2}px)` }, { transform: 'translate(0,0)' }], { duration: 220 }); }
  const TONES = { throw: [[520, 260, .08, 'triangle']], hit: [[660, 880, .09, 'square']], splash: [[300, 120, .18, 'sawtooth']], miss: [[220, 140, .15, 'triangle']],
    swish: [[880, 1320, .12, 'sine']], tick: [[1200, 1200, .03, 'square']], go: [[880, 880, .12, 'square']], win: [[523, 523, .1, 'triangle'], [659, 659, .1, 'triangle'], [784, 784, .2, 'triangle']],
    lose: [[392, 330, .15, 'triangle'], [330, 262, .25, 'triangle']], bounce: [[180, 90, .06, 'sine']] };
  function sfx(name, vol = .35) {
    const ctx = typeof audio === 'function' ? audio() : null; if (!ctx || (typeof soundOn !== 'undefined' && !soundOn)) return; const T = TONES[name]; if (!T) return;
    let at = ctx.currentTime;
    for (const [f0, f1, d, type] of T) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), at + d);
      g.gain.setValueAtTime(vol * .4, at); g.gain.exponentialRampToValueAtTime(.001, at + d); o.connect(g); g.connect(ctx.destination); o.start(at); o.stop(at + d + .02); at += d * .9; }
  }
  return { parts, shake, sfx, lerp, ease };
})();
