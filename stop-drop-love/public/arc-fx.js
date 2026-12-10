// Stop, Drop & Love · Arcade effects: particles, floating score text, flashes, screen shake, haptics and synthesised sound.
// Shared by every game. Everything is pooled (no garbage per frame) and all audio is synthesised with Web Audio (no files).
//
// API (stable: games depend on these names; new things are additive):
//   const P = FX.parts(max?)        a particle system (pooled, default cap 800)
//     P.burst(x, y, opts)           opts: { n=14, color='#ffd36e' | ['#f6c', ...], speed=160, life=.7, size=3, gravity=380, up=0,
//                                           shape: 'dot' | 'heart' | 'spark' | 'confetti' | 'drop', angle, spread (radians, default full circle), drag }
//     P.draw(ctx, dtSeconds)        call every frame (dt is clamped to 50ms)
//     P.n                           live particle count;   P.clear()  removes all
//   FX.shake(px=6)                  shakes the game canvas (#arcCv) briefly; skipped under prefers-reduced-motion
//   FX.flash(colour='#fff', opts)   brief colour flash over the game canvas ({ full: true } for the whole screen, { alpha }).
//                                   Under prefers-reduced-motion it becomes a soft, slow, low-opacity glow.
//   FX.float(text, x, y, opts)      rising score text ("+20", "PERFECT"). No ctx needed: pooled DOM layer over the canvas.
//                                   x, y are canvas logical coords (360x480) while #arcCv is showing, else viewport px.
//                                   opts: { color='#ffd36e', size=26, rise=60, life=.9, client: true (force viewport px) }
//   FX.sfx(name, vol=.35, arg)      sound effect, respects the app's sound toggle (soundOn). Returns true if it played.
//      Original names: 'throw' 'hit' 'splash' 'miss' 'swish' 'tick' 'go' 'win' 'lose' 'bounce'
//      New names:
//        'perfect'    bright bell chime with shimmer, for a flawless shot
//        'combo'      rising pentatonic blip; arg = combo number (1, 2, 3...), pitch climbs with it
//        'countdown'  3-2-1 beep; arg = seconds left (0 or 'go' gives the high final beep)
//        'whistle'    referee pea-whistle trill
//        'sink'       ball dropping into a cup: plunk plus a little splash
//        'pop'        bubble / balloon pop
//        'coin'       two-note coin pickup
//        'heartbeat'  lub-dub (call it again for each beat)
//        'drumroll'   snare roll with crescendo; arg = seconds (default 1.2, max 4)
//   FX.buzz(name | ms | pattern)    haptic pattern named like the sounds (Android vibrate; a silent no-op on iOS / desktop)
//   FX.cue(name, vol, arg)          sfx + buzz together
//   FX.reduced()                    true when the user prefers reduced motion
//   FX.lerp(a, b, k), FX.ease(k)   small maths helpers
const FX = (() => {
  const lerp = (a, b, k) => a + (b - a) * k, ease = k => 1 - Math.pow(1 - k, 3);
  const rnd = Math.random, TAU = Math.PI * 2;
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const reduced = () => !!(mq && mq.matches);

  // ---------------------------------------------------------------- particles
  const SPR = new Map();   // pre-rendered sprites per shape+colour: drawImage is far cheaper than path fills
  function sprite(shape, col) {
    const k = shape + col; let s = SPR.get(k); if (s) return s;
    s = document.createElement('canvas'); s.width = s.height = 64; const c = s.getContext('2d'); c.fillStyle = col;
    if (shape === 'heart') { c.beginPath(); c.moveTo(32, 56); c.bezierCurveTo(-2, 36, 8, 6, 32, 20); c.bezierCurveTo(56, 6, 66, 36, 32, 56); c.fill(); }
    else if (shape === 'drop') { c.beginPath(); c.moveTo(32, 4); c.bezierCurveTo(40, 22, 52, 32, 52, 42); c.arc(32, 42, 20, 0, Math.PI); c.bezierCurveTo(12, 32, 24, 22, 32, 4); c.fill();
      c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(25, 42, 5, 0, TAU); c.fill(); }
    else { c.beginPath(); c.arc(32, 32, 30, 0, TAU); c.fill(); }
    SPR.set(k, s); return s;
  }
  const PAL = { heart: ['#ff5fa2', '#ff8cc6', '#ffd1e8', '#e83e8c'], confetti: ['#ff5fa2', '#ffd36e', '#ffffff', '#b48cff', '#7fe3d0'],
    spark: ['#ffe9a8', '#ffd36e', '#fff6dc'], drop: ['#9fd8ff', '#c8ecff'], dot: ['#ffd36e'] };
  const SHAPES = { dot: 0, heart: 1, spark: 2, confetti: 3, drop: 4 }, NAMES = ['dot', 'heart', 'spark', 'confetti', 'drop'];

  function parts(max = 800) {
    const live = [], free = [];   // live particles and a free list of recycled objects
    function burst(x, y, o = {}) {
      const n = o.n == null ? 14 : o.n, sh = SHAPES[o.shape] || 0, cols = o.color || PAL[NAMES[sh]] || PAL.dot, many = Array.isArray(cols);
      const sp = o.speed || 160, life = o.life || (sh === 3 ? 1.4 : .7), size = o.size || (sh === 1 ? 6 : sh === 3 ? 4 : sh === 4 ? 4 : 3);
      const g = o.gravity == null ? (sh === 3 ? 160 : 380) : o.gravity, up = o.up || 0, spread = o.spread == null ? TAU : o.spread;
      const a0 = (o.angle == null ? -Math.PI / 2 : o.angle) - spread / 2, drag = o.drag == null ? (sh === 3 ? 1.6 : sh === 1 ? .6 : 0) : o.drag;
      for (let i = 0; i < n && live.length < max; i++) {
        const p = free.pop() || {}; const a = a0 + rnd() * spread, v = sp * (.4 + rnd() * .8);
        p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - up; p.t = 0; p.life = life * (sh ? .8 + rnd() * .4 : 1);
        p.size = size * (sh ? .7 + rnd() * .6 : 1); p.g = g; p.drag = drag; p.sh = sh;
        p.color = many ? cols[(rnd() * cols.length) | 0] : cols; p.img = sh === 2 || sh === 3 ? null : sprite(NAMES[sh], p.color);
        p.rot = rnd() * TAU; p.spin = (rnd() - .5) * 14; p.ph = rnd() * TAU;
        live.push(p);
      }
    }
    function draw(c, dt) {
      dt = dt > .05 ? .05 : dt < 0 ? 0 : dt;
      const op = c.globalCompositeOperation; let lighter = false;
      for (let i = live.length - 1; i >= 0; i--) {
        const p = live[i]; p.t += dt;
        if (p.t >= p.life) { live[i] = live[live.length - 1]; live.pop(); free.push(p); continue; }   // swap-remove, recycle
        if (p.drag) { const k = 1 - p.drag * dt; p.vx *= k; p.vy *= k; }
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const k = p.t / p.life; let a = 1 - k;
        if (p.sh === 3) a = k < .7 ? 1 : (1 - k) / .3;
        c.globalAlpha = a;
        if (p.sh === 2) {   // spark: additive streak along its velocity, shrinking
          if (!lighter) { c.globalCompositeOperation = 'lighter'; lighter = true; }
          const s = .035 * (1 - k * .6); c.strokeStyle = p.color; c.lineWidth = p.size * (1 - k * .7);
          c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * s, p.y - p.vy * s); c.stroke();
        } else {
          if (lighter) { c.globalCompositeOperation = op; lighter = false; }
          if (p.sh === 3) {   // confetti: spinning, flipping paper rectangle, drawn as a path (no transforms)
            p.rot += p.spin * dt; p.ph += 9 * dt; p.vx += Math.sin(p.ph) * 40 * dt;
            const w = p.size * Math.cos(p.ph), h = p.size * .55, cr = Math.cos(p.rot), sr = Math.sin(p.rot);
            const ax = cr * w, ay = sr * w, bx = -sr * h, by = cr * h;
            c.fillStyle = p.color; c.beginPath(); c.moveTo(p.x + ax + bx, p.y + ay + by); c.lineTo(p.x - ax + bx, p.y - ay + by);
            c.lineTo(p.x - ax - bx, p.y - ay - by); c.lineTo(p.x + ax - bx, p.y + ay - by); c.fill();
          } else {
            const s = p.sh === 1 ? p.size * (1 + .25 * Math.sin(k * 9)) : p.size;   // hearts pulse a little
            c.drawImage(p.img, p.x - s, p.y - s, s * 2, s * 2);
          }
        }
      }
      if (lighter) c.globalCompositeOperation = op;
      c.globalAlpha = 1;
    }
    return { burst, draw, clear() { while (live.length) free.push(live.pop()); }, get n() { return live.length; } };
  }

  // ---------------------------------------------------------------- screen juice
  const cvEl = () => { const c = document.getElementById('arcCv'); return c && c.offsetParent !== null ? c : null; };
  function shake(px = 6) {
    const cv = document.getElementById('arcCv'); if (!cv || !cv.animate || reduced()) return;
    const f = [], N = 6; for (let i = 0; i <= N; i++) { const d = px * (1 - i / N), s = i % 2 ? -1 : 1; f.push({ transform: i === N ? 'translate(0,0)' : `translate(${s * d}px,${-s * d / 2 + (rnd() - .5) * d * .6}px)` }); }
    cv.animate(f, { duration: 240, easing: 'ease-out' });
  }
  let layer = null; const FLOATS = []; let fIdx = 0, flashEl = null, lastFlash = 0;
  function ensureLayer() {
    if (layer) return layer;
    layer = document.createElement('div'); layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;overflow:hidden;contain:strict';
    document.body.appendChild(layer); return layer;
  }
  function toClient(x, y, o) {
    const cv = !o.client && cvEl(); if (!cv) return [x, y];
    const r = cv.getBoundingClientRect(); return [r.left + x * r.width / 360, r.top + y * r.height / 480];
  }
  function float(text, x, y, o = {}) {
    if (typeof document === 'undefined') return; ensureLayer();
    let el = FLOATS[fIdx];
    if (!el) { el = FLOATS[fIdx] = document.createElement('div'); el.style.cssText = 'position:absolute;left:0;top:0;white-space:nowrap;font:800 26px Inter,system-ui,sans-serif;letter-spacing:.02em;will-change:transform,opacity;opacity:0;text-shadow:0 2px 10px rgba(0,0,0,.55),0 0 18px rgba(255,95,162,.45)'; layer.appendChild(el); }
    fIdx = (fIdx + 1) % 12;   // pool of 12 reusable labels
    if (el._a) el._a.cancel();
    const [cx, cy] = toClient(x, y, o), rise = reduced() ? 0 : (o.rise == null ? 60 : o.rise), life = (o.life || .9) * 1000;
    el.textContent = String(text); el.style.color = o.color || '#ffd36e'; el.style.fontSize = (o.size || 26) + 'px';
    const b = `translate(${cx}px,${cy}px) translate(-50%,-50%)`;
    el._a = el.animate(reduced()
      ? [{ transform: b, opacity: 0 }, { transform: b, opacity: 1, offset: .2 }, { transform: b, opacity: 0 }]
      : [{ transform: b + ' scale(.4)', opacity: 0 }, { transform: b + ` translateY(${-rise * .25}px) scale(1.18)`, opacity: 1, offset: .18 },
         { transform: b + ` translateY(${-rise * .45}px) scale(1)`, opacity: 1, offset: .45 }, { transform: b + ` translateY(${-rise}px) scale(.92)`, opacity: 0 }],
      { duration: life, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
  }
  function flash(col = '#fff', o = {}) {
    if (typeof document === 'undefined') return; const now = performance.now(); if (now - lastFlash < 90) return; lastFlash = now;
    ensureLayer(); if (!flashEl) { flashEl = document.createElement('div'); flashEl.style.cssText = 'position:absolute;opacity:0;will-change:opacity;border-radius:inherit'; layer.appendChild(flashEl); }
    const cv = !o.full && cvEl(), s = flashEl.style;
    if (cv) { const r = cv.getBoundingClientRect(); s.left = r.left + 'px'; s.top = r.top + 'px'; s.width = r.width + 'px'; s.height = r.height + 'px'; s.borderRadius = getComputedStyle(cv).borderRadius; }
    else { s.left = s.top = '0'; s.width = s.height = '100%'; s.borderRadius = '0'; }
    s.background = col; if (flashEl._a) flashEl._a.cancel();
    const rm = reduced(), a = rm ? Math.min(.12, o.alpha || .12) : (o.alpha || .55);
    flashEl._a = flashEl.animate([{ opacity: 0 }, { opacity: a, offset: rm ? .4 : .12 }, { opacity: 0 }], { duration: rm ? 600 : 260, easing: 'ease-out', fill: 'forwards' });
  }

  // ---------------------------------------------------------------- audio
  // Master chain per AudioContext: voices -> bus -> compressor -> limiter -> destination.
  let A = null, bus = null, noiseBuf = null;
  function chain(ctx) {
    if (A === ctx && bus) return bus;
    A = ctx; const comp = ctx.createDynamicsCompressor(), lim = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .18;
    lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08;
    bus = ctx.createGain(); bus.gain.value = .8;
    const warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 2400; warm.Q.value = .35;   // rounds off every edge
    const room = ctx.createConvolver(), rl = (ctx.sampleRate * 1.6) | 0, ir = ctx.createBuffer(2, rl, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < rl; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / rl, 3); }
    room.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .28;
    bus.connect(warm); warm.connect(comp); warm.connect(room); room.connect(wet); wet.connect(comp); comp.connect(lim); lim.connect(ctx.destination);
    const len = ctx.sampleRate | 0; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate); const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = rnd() * 2 - 1;
    return bus;
  }
  // a pitched voice with ADSR: f0 -> f1 glide over `glide` (default the whole note)
  function tone(ctx, out, at, o) {
    const fold = o.f0 > 1400 ? .5 : 1, f0 = o.f0 * fold, f1 = o.f1 && o.f1 * fold;   // very high pings sound sharp: drop them an octave
    const osc = ctx.createOscillator(), g = ctx.createGain(), dur = o.d, a = Math.max(o.a || 0, .014), r = Math.max(o.r || dur * .6, .12) * 1.6, pk = o.v * .85, sus = o.s == null ? .5 : o.s;
    osc.type = o.type === 'square' || o.type === 'sawtooth' ? 'triangle' : f0 > 700 ? 'sine' : (o.type || 'sine'); osc.frequency.setValueAtTime(f0, at);
    if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(30, f1), at + (o.glide || dur));
    if (o.det) osc.detune.value = o.det;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(pk, at + a);
    g.gain.setTargetAtTime(pk * sus, at + a, Math.max(.005, (dur - a) / 3));
    g.gain.setTargetAtTime(0, at + dur, r / 4);
    osc.connect(g); g.connect(out); osc.start(at); osc.stop(at + dur + r + .02);
    if (o.vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(osc.frequency); l.start(at); l.stop(at + dur + r + .02); }
  }
  // filtered noise with an envelope: filter frequency ff0 -> ff1
  function noise(ctx, out, at, o) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), dur = o.d, a = Math.max(o.a || 0, .008);
    if (o.ft === 'highpass') o = { ...o, v: o.v * .35 };   // clicks and sizzles were the harshest part
    s.buffer = noiseBuf; f.type = o.ft || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(o.ff0, at);
    if (o.ff1) f.frequency.exponentialRampToValueAtTime(o.ff1, at + dur);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(o.v, at + a); g.gain.setTargetAtTime(0, at + a, Math.max(.004, (dur - a) / (o.tail || 3)));
    s.connect(f); f.connect(g); g.connect(out); const off = rnd() * .5; s.start(at, off); s.stop(at + dur + .25);
    return g;
  }
  // many short noise hits on ONE source (claps, snare roll): cheap, a single node chain
  function hits(ctx, out, at, times, o) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true;
    f.type = 'bandpass'; f.frequency.value = o.ff; f.Q.value = o.q || 1.2; g.gain.setValueAtTime(0, at);
    let end = at; for (let i = 0; i < times.length; i++) { const t = at + times[i][0], v = times[i][1]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .002); g.gain.setTargetAtTime(0, t + .002, o.dec || .018); end = t; }
    s.connect(f); f.connect(g); g.connect(out); s.start(at, rnd() * .5); s.stop(end + .3);
  }
  const PENTA = [0, 2, 4, 7, 9];
  // each sound: (ctx, out, t, v, p, arg) where v = volume, p = random pitch factor (~±3%)
  const S = {
    throw(c, o, t, v, p) { noise(c, o, t, { d: .2, ff0: 500 * p, ff1: 2600 * p, q: 1.4, v: v * .9, a: .05, tail: 2 }); tone(c, o, t, { f0: 520 * p, f1: 260 * p, d: .09, v: v * .25, type: 'triangle' }); },
    hit(c, o, t, v, p) { tone(c, o, t, { f0: 660 * p, f1: 880 * p, d: .08, v: v * .3, type: 'square', s: .3 }); tone(c, o, t, { f0: 190 * p, f1: 80, d: .12, v: v * .9, s: .2 });
      noise(c, o, t, { d: .03, ff0: 3500, ft: 'highpass', v: v * .5 }); },
    splash(c, o, t, v, p) { noise(c, o, t, { d: .38, ff0: 3200 * p, ff1: 380, ft: 'lowpass', q: .8, v: v * .9, a: .006, tail: 2.5 });
      tone(c, o, t, { f0: 170 * p, f1: 60, d: .18, v: v * .6, s: .2 });
      for (let i = 0; i < 3; i++) { const f = (600 + rnd() * 700) * p; tone(c, o, t + .05 + i * .045 + rnd() * .02, { f0: f, f1: f * 1.6, d: .05, v: v * .18 }); } },
    miss(c, o, t, v, p) { tone(c, o, t, { f0: 220 * p, f1: 130 * p, d: .16, v: v * .4, type: 'triangle' }); noise(c, o, t, { d: .12, ff0: 500, ft: 'lowpass', v: v * .35 }); },
    swish(c, o, t, v, p) { noise(c, o, t, { d: .22, ff0: 2600 * p, ff1: 6500 * p, q: 3, v: v * .8, a: .03, tail: 2 }); tone(c, o, t, { f0: 880 * p, f1: 1320 * p, d: .12, v: v * .12 }); },
    tick(c, o, t, v, p) { tone(c, o, t, { f0: 1200 * p, d: .03, v: v * .2, type: 'square', s: .2, r: .02 }); noise(c, o, t, { d: .015, ff0: 5000, ft: 'highpass', v: v * .25 }); },
    go(c, o, t, v) { tone(c, o, t, { f0: 880, d: .16, v: v * .22, type: 'square', s: .6 }); tone(c, o, t, { f0: 1760, d: .16, v: v * .18, s: .6 }); tone(c, o, t, { f0: 440, d: .16, v: v * .25, type: 'triangle', s: .6 }); },
    win(c, o, t, v, p) {
      [523, 659, 784, 1046].forEach((f, i) => { const at = t + i * .09, last = i === 3; tone(c, o, at, { f0: f, d: last ? .45 : .1, v: v * .35, type: 'triangle', s: .6 }); tone(c, o, at, { f0: f * 2, d: last ? .4 : .08, v: v * .1, s: .4 }); });
      noise(c, o, t + .2, { d: 1.3, ff0: 1100 * p, ff1: 1500, q: .7, v: v * .28, a: .25, tail: 2 });   // crowd swell
      const cl = []; for (let i = 0; i < 16; i++) cl.push([.22 + rnd() * 1.1, v * (.25 + rnd() * .3)]); cl.sort((a, b) => a[0] - b[0]);
      hits(c, o, t, cl, { ff: 1500, q: .9, dec: .012 }); },   // scattered claps
    lose(c, o, t, v, p) { [[392, 370], [370, 349], [349, 262]].forEach(([a, b], i) => tone(c, o, t + i * .22, { f0: a * p, f1: b * p, d: i === 2 ? .5 : .2, v: v * .35, type: 'triangle', s: .7, vib: i === 2 ? [6, 8] : null }));
      noise(c, o, t, { d: .9, ff0: 900, ff1: 200, ft: 'lowpass', v: v * .08, a: .1 }); },
    bounce(c, o, t, v, p) { tone(c, o, t, { f0: 180 * p, f1: 90 * p, d: .07, v: v * .55, s: .2 }); noise(c, o, t, { d: .012, ff0: 2500, ft: 'highpass', v: v * .15 }); },
    perfect(c, o, t, v, p) { [1046, 1568, 2093, 2637].forEach((f, i) => tone(c, o, t + i * .05, { f0: f * p, d: .5, v: v * (.3 - i * .05), s: .25, r: .5 }));
      tone(c, o, t, { f0: 523 * p, d: .4, v: v * .2, type: 'triangle', s: .3 }); noise(c, o, t + .05, { d: .5, ff0: 7000, ft: 'highpass', v: v * .12, a: .08, tail: 2 }); },
    combo(c, o, t, v, p, n) { n = Math.max(1, Math.min(15, (n | 0) || 1)) - 1; const st = PENTA[n % 5] + 12 * Math.floor(n / 5), f = 440 * Math.pow(2, st / 12) * (p * .3 + .7);
      tone(c, o, t, { f0: f, d: .07, v: v * .28, type: 'square', s: .4 }); tone(c, o, t + .06, { f0: f * 1.5, d: .14, v: v * .3, type: 'triangle', s: .5 }); tone(c, o, t + .06, { f0: f * 3, d: .1, v: v * .08 }); },
    countdown(c, o, t, v, p, n) { const last = n === 0 || n === 'go', f = last ? 1320 : 660; tone(c, o, t, { f0: f, d: last ? .3 : .13, v: v * .3, s: .7 }); tone(c, o, t, { f0: f, d: last ? .3 : .13, v: v * .1, type: 'square', s: .7 }); },
    whistle(c, o, t, v, p) { tone(c, o, t, { f0: 2700 * p, d: .45, v: v * .22, a: .02, s: .9, r: .05, vib: [28, 160] }); noise(c, o, t, { d: .45, ff0: 2800 * p, q: 2, v: v * .2, a: .02, tail: 1 }); },
    sink(c, o, t, v, p) { tone(c, o, t, { f0: 380 * p, f1: 950 * p, d: .09, v: v * .45, s: .3 }); tone(c, o, t, { f0: 140 * p, f1: 70, d: .12, v: v * .6, s: .2 });
      noise(c, o, t + .03, { d: .2, ff0: 2400 * p, ff1: 500, ft: 'lowpass', v: v * .4 }); tone(c, o, t + .1, { f0: 900 * p, f1: 1400 * p, d: .05, v: v * .15 }); },
    pop(c, o, t, v, p) { tone(c, o, t, { f0: 320 * p, f1: 1100 * p, d: .05, v: v * .5, s: .2, glide: .03 }); noise(c, o, t, { d: .02, ff0: 3000, ft: 'highpass', v: v * .3 }); },
    coin(c, o, t, v, p) { tone(c, o, t, { f0: 988 * p, d: .07, v: v * .22, type: 'square', s: .7, r: .01 }); tone(c, o, t + .07, { f0: 1319 * p, d: .3, v: v * .22, type: 'square', s: .4, r: .25 });
      tone(c, o, t + .07, { f0: 2638 * p, d: .2, v: v * .06 }); },
    heartbeat(c, o, t, v, p) { [[0, 1], [.17, .75]].forEach(([d, k]) => { tone(c, o, t + d, { f0: 72 * p, f1: 45, d: .12, v: v * k, s: .1, a: .008 }); noise(c, o, t + d, { d: .08, ff0: 180, ft: 'lowpass', v: v * k * .4 }); }); },
    drumroll(c, o, t, v, p, n) { const dur = Math.max(.3, Math.min(4, +n || 1.2)), L = []; for (let x = 0; x < dur; x += .045 + rnd() * .006) L.push([x, v * (.15 + .55 * x / dur) * (.8 + rnd() * .4)]);
      hits(c, o, t, L, { ff: 1900 * p, q: .8, dec: .025 }); tone(c, o, t, { f0: 110 * p, d: dur, v: v * .15, s: 1, a: dur * .8, r: .1 }); },
  };
  const VOL_LONG = { win: 1, lose: 1, drumroll: 1 }, last = {}; let recent = 0, recentT = 0;
  function sfx(name, vol = .35, arg) {
    if (vol && typeof vol === 'object') { arg = vol.n != null ? vol.n : vol.arg; vol = vol.vol == null ? .35 : vol.vol; }
    if (typeof soundOn !== 'undefined' && !soundOn) return false;
    const fn = S[name]; if (!fn) return false;
    const ctx = typeof audio === 'function' ? audio() : null; if (!ctx || ctx.state === 'closed') return false;
    const now = ctx.currentTime;
    if (last[name] != null && now - last[name] < .025) return false;   // identical sound stacked in the same frame: skip
    if (now - recentT > .25) { recentT = now; recent = 0; } if (++recent > 14) return false;   // voice budget so bursts can't overload weak phones
    last[name] = now;
    try {
      const out = chain(ctx), v = Math.max(0, +vol || 0) * (.92 + rnd() * .16), p = .97 + rnd() * .06;
      fn(ctx, out, now + .005, v, p, arg);
      if (VOL_LONG[name] && typeof ambDuck === 'function') ambDuck(name === 'drumroll' ? Math.min(4, +arg || 1.2) : 1.5);
      return true;
    } catch (e) { if (!sfx.warned) { sfx.warned = 1; console.warn('FX.sfx', name, e); } return false; }
  }

  // ---------------------------------------------------------------- haptics
  const BUZZ = { throw: [12], hit: [28], splash: [18, 30, 36], miss: [60], swish: [10, 25, 14], tick: [6], go: [45], win: [30, 50, 30, 50, 140], lose: [140, 70, 220],
    bounce: [8], perfect: [15, 35, 15, 35, 70], combo: [14, 30, 22], countdown: [22], whistle: [90, 40, 90], sink: [20, 25, 55], pop: [10], coin: [10, 35, 22],
    heartbeat: [45, 120, 60], drumroll: [8, 40, 8, 40, 8, 40, 8, 40, 8, 40, 12, 30, 16, 30, 20, 30, 90] };
  function buzz(name) {
    try {
      if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return false;   // iOS Safari: no-op
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return false;      // avoids the browser's intervention warning
      if (typeof hapticOn !== 'undefined' && !hapticOn) return false;
      const pat = Array.isArray(name) || typeof name === 'number' ? name : BUZZ[name]; if (!pat) return false;
      return navigator.vibrate(pat);
    } catch (e) { return false; }
  }
  const cue = (name, vol, arg) => { buzz(name); return sfx(name, vol, arg); };

  return { parts, shake, sfx, buzz, cue, float, flash, reduced, lerp, ease, sounds: Object.keys(S) };
})();
