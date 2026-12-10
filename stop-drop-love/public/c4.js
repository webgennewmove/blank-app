// Stop, Drop & Love · Four Hearts (connect four), drawn on a canvas like the real thing:
// a solid board with punched holes in front, pieces falling behind it with gravity and a bounce,
// a piece hovering above the board that follows your finger, a glowing winning line, and a rematch that drops every piece out.
// Classic script: shares globals ($, api, route, state, play, haptic, confetti, esc, heartPath...) with index.html.
const C4 = { K: 7, R: 6, cell: 50, pad: 10 };
C4.W = C4.K * C4.cell + C4.pad * 2; C4.lane = C4.cell + 6; C4.H = C4.lane + C4.R * C4.cell + C4.pad * 2;
C4.hole = C4.cell * .39;
let c4V = null;   // the live view: survives re-renders of the play card while the canvas stays on screen

const c4X = k => C4.pad + (k + .5) * C4.cell, c4Y = r => C4.lane + C4.pad + (r + .5) * C4.cell, c4LaneY = C4.lane / 2 + 2;
function c4Sprite(kind, dpr) {   // a glossy disc with an embossed heart, pre-rendered once per colour
  const r = C4.hole + 2, s = Math.ceil((r * 2 + 6) * dpr), cv = document.createElement('canvas'); cv.width = cv.height = s;
  const g = cv.getContext('2d'); g.scale(dpr, dpr); const c = r + 3;
  const col = kind === 'm' ? ['#ffe3ee', '#ff8fb8', '#d8336f', '#9c1d4f'] : ['#efe6ff', '#b39bff', '#7c55e6', '#4c2fa3'];
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(c, c + 2, r, 0, 7); g.fill();
  const base = g.createRadialGradient(c - r * .35, c - r * .4, r * .1, c, c, r); base.addColorStop(0, col[0]); base.addColorStop(.45, col[1]); base.addColorStop(1, col[2]);
  g.fillStyle = base; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill();
  g.strokeStyle = col[3]; g.lineWidth = 2; g.beginPath(); g.arc(c, c, r - 1, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.5; g.beginPath(); g.arc(c, c, r * .72, 0, 7); g.stroke();   // the rim ridge
  g.save(); g.translate(0, 1); g.fillStyle = 'rgba(0,0,0,.22)'; heartPath(g, c, c + 1, r * .36); g.fill(); g.restore();   // embossed heart
  g.fillStyle = 'rgba(255,255,255,.55)'; heartPath(g, c, c, r * .36); g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(c - r * .38, c - r * .45, r * .3, r * .15, -.6, 0, 7); g.fill();   // shine
  return { cv, s: s / dpr };
}
function c4BoardSprite(dpr) {   // the board's front face with holes punched through (even-odd fill)
  const cv = document.createElement('canvas'); cv.width = C4.W * dpr; cv.height = (C4.H - C4.lane) * dpr;
  const g = cv.getContext('2d'); g.scale(dpr, dpr); g.translate(0, -C4.lane);
  const top = C4.lane, h = C4.H - C4.lane;
  const face = g.createLinearGradient(0, top, 0, top + h); face.addColorStop(0, '#5a2a74'); face.addColorStop(1, '#2c0f40');
  g.beginPath(); g.roundRect ? g.roundRect(0, top, C4.W, h, 18) : g.rect(0, top, C4.W, h);
  for (let r = 0; r < C4.R; r++) for (let k = 0; k < C4.K; k++) { g.moveTo(c4X(k) + C4.hole, c4Y(r)); g.arc(c4X(k), c4Y(r), C4.hole, 0, Math.PI * 2, true); }
  g.fillStyle = face; g.fill('evenodd');
  for (let r = 0; r < C4.R; r++) for (let k = 0; k < C4.K; k++) {   // bevel each hole: dark lip on top, light lip below
    const x = c4X(k), y = c4Y(r);
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, C4.hole + 1, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.strokeStyle = 'rgba(255,190,225,.22)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, C4.hole + 1, Math.PI * .1, Math.PI * .9); g.stroke();
  }
  g.strokeStyle = 'rgba(255,170,215,.45)'; g.lineWidth = 2; g.beginPath(); g.roundRect ? g.roundRect(1, top + 1, C4.W - 2, h - 2, 17) : g.rect(1, top + 1, C4.W - 2, h - 2); g.stroke();
  const gl = g.createLinearGradient(0, top, 0, top + 40); gl.addColorStop(0, 'rgba(255,255,255,.14)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gl; g.fillRect(8, top + 2, C4.W - 16, 30);
  return cv;
}
const c4Land = (board, col) => { for (let r = C4.R - 1; r >= 0; r--) if (board[r * C4.K + col] === '.') return r; return -1; };

function drawC4(C, c, them, prev) {
  const fresh = !c4V || c4V.cv !== c.querySelector('#c4cv');
  if (fresh) c4Mount(C, c);
  const V = c4V; V.them = them;
  // scores, status, rematch button: plain DOM around the canvas
  setT($('c4Me'), `You ${C.wins.me}`); setT($('c4Them'), `${state.partner.name} ${C.wins.them}`);
  V.C = C; c4Status();
  $('c4New').hidden = !C.winner;
  // what changed on the board since this phone last drew it?
  const was = V.board, now = C.board;
  if (fresh) { V.board = now; V.pieces = []; for (let i = 0; i < now.length; i++) if (now[i] !== '.') V.pieces.push({ i, k: now[i], y: c4Y(i / C4.K | 0), v: 0, done: true }); if (C.winner) c4Win(true); return; }
  if (C.winner && !V.win && !V.winPending) V.winPending = true;   // e.g. my own winning drop, already on screen
  if (was === now) return;
  const added = [], cleared = !now.replace(/\./g, '') && was.replace(/\./g, '');
  if (cleared) { c4Clear(); V.board = now; return; }
  for (let i = 0; i < now.length; i++) if (was[i] === '.' && now[i] !== '.') added.push(i);
  V.board = now;
  for (const i of added) c4Drop(i, now[i], now[i] === 't');
  if (C.winner) V.winPending = true;
}

function c4Mount(C, c) {
  c.innerHTML = `<div class="gtop"><span class="sc me" id="c4Me"></span><b style="font:600 20px 'Cormorant Garamond',serif">Four Hearts</b><span class="sc them" id="c4Them"></span></div>
    <p class="center" id="c4St" style="margin-bottom:8px;min-height:1.5em"></p>
    <canvas id="c4cv" style="display:block;width:100%;max-width:440px;margin:0 auto;aspect-ratio:${C4.W}/${C4.H};touch-action:none;cursor:pointer"></canvas>
    <button class="btn wide" id="c4New" style="margin-top:14px" hidden>Rematch 💗</button>`;
  const cv = $('c4cv'), dpr = Math.min(2.5, window.devicePixelRatio || 1); cv.width = C4.W * dpr; cv.height = C4.H * dpr;
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  c4V = { cv, g, dpr, board: C.board, C, pieces: [], aim: 3, aimX: c4X(3), showAim: false, busy: false, shake: 0, win: null, winPending: false, out: null, ghost: null,
    spr: { m: c4Sprite('m', dpr), t: c4Sprite('t', dpr) }, front: c4BoardSprite(dpr), last: performance.now(), raf: 0 };
  $('c4New').onclick = () => { play('tap', .5); gAct('/g/c4/new'); };
  const colAt = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * C4.W / r.width; return Math.max(0, Math.min(C4.K - 1, Math.floor((x - C4.pad) / C4.cell))); };
  const mine = () => c4V.C.turn === 'me' && !c4V.C.winner && !c4V.busy;
  let down = false;
  cv.onpointerdown = e => { if (!mine()) { play('nope', .35); return; } down = true; cv.setPointerCapture(e.pointerId); c4V.aim = colAt(e); c4V.showAim = true; };
  cv.onpointermove = e => { if (!mine()) return; if (down || e.pointerType === 'mouse') { const k = colAt(e); if (k !== c4V.aim) { c4V.aim = k; haptic(4); } c4V.showAim = true; } };
  cv.onpointerup = e => { if (!down) return; down = false; c4Play(colAt(e)); };
  cv.onpointerleave = e => { if (e.pointerType === 'mouse' && !down) c4V.showAim = false; };
  const loop = t => {
    if (!c4V || c4V.cv !== cv || !document.body.contains(cv)) return;   // the card was closed or replaced
    c4Frame(t); c4V.raf = requestAnimationFrame(loop);
  };
  c4V.raf = requestAnimationFrame(loop);
}

function c4Status() {
  const V = c4V, C = V.C, them = V.them, anim = V.pieces.some(p => !p.done);
  setT($('c4St'), C.winner && !anim && !V.winPending ? (C.winner === 'me' ? 'You win! 🏆 +15' : C.winner === 'them' ? `${state.partner.name} wins 😏` : "It's a draw 🤝 +5 each")
    : C.winner ? '…' : V.busy ? `Sent 💗` : C.turn === 'me' ? 'Your move 💗 drag to aim, let go to drop' : `${state.partner.name} is thinking… 🤔`);
}

async function c4Play(col) {
  const V = c4V, C = V.C; if (C.turn !== 'me' || C.winner || V.busy) return;
  const r = c4Land(V.board, col); if (r < 0) { play('nope', .4); haptic(10); return; }
  const i = r * C4.K + col; V.busy = true; V.showAim = false;
  V.board = V.board.slice(0, i) + 'm' + V.board.slice(i + 1);   // drop it right now; the server confirms behind the scenes
  c4Drop(i, 'm', false); play('lock', .5); c4Status();
  const res = await api('/g/c4/move', { col });
  V.busy = false;
  if (!res.ok) { play('nope', .5); V.board = V.C.board; V.pieces = V.pieces.filter(p => p.i !== i); }
  await route(); drawPlay(true); c4Status();
}

function c4Drop(i, k, slide) {   // a piece falls from the lane into cell i (their pieces slide across the lane first)
  const V = c4V, col = i % C4.K;
  V.pieces = V.pieces.filter(p => p.i !== i);
  V.pieces.push({ i, k, x: slide ? V.aimX : c4X(col), tx: c4X(col), y: c4LaneY, v: 0, done: false, wait: slide ? .28 : 0, hits: 0 });
  if (slide) play('check', .5);
}
function c4Clear() {   // rematch: the slider opens and everything drops out of the bottom
  const V = c4V; play('reveal', .5); haptic([20, 30, 20]);
  for (const p of V.pieces) { p.done = false; p.out = true; p.v = -60 - Math.random() * 80; p.wait = (C4.K - 1 - p.i % C4.K) * .03 + Math.random() * .05; }
  V.win = null; V.winPending = false;
}
function c4Win(instant) {
  const V = c4V, C = V.C; if (!C.line && C.winner !== 'draw') return;
  V.win = { t: performance.now() - (instant ? 5000 : 0), cells: (C.line || []).map(([r, k]) => r * C4.K + k) };
  if (!instant) {
    if (C.winner === 'me') { play('win'); confetti(110); haptic([40, 40, 160]); } else if (C.winner === 'them') play('nope'); else play('reveal');
    V.shake = 6;
  }
}

function c4Frame(t) {
  const V = c4V, g = V.g, dt = Math.min(.033, (t - V.last) / 1000); V.last = t;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // physics
  for (const p of V.pieces) {
    if (p.done) continue;
    if (p.wait > 0) { p.wait -= dt; if (p.x != null) p.x += (p.tx - p.x) * Math.min(1, dt * 14); continue; }
    if (p.x != null) p.x = p.tx;
    const ty = c4Y(p.i / C4.K | 0);
    if (p.out) { p.v += 2600 * dt; p.y += p.v * dt; if (p.y > C4.H + 40) p.done = p.gone = true; continue; }
    p.v += (still ? 9000 : 3400) * dt; p.y += p.v * dt;
    if (p.y >= ty) {
      p.y = ty;
      if (p.hits === 0) { play('tap', .55); haptic(18); V.shake = Math.min(4, 1.5 + (p.i / C4.K | 0) * .5); }
      p.hits++; p.v = -p.v * .28;
      if (Math.abs(p.v) < 90 || still) { p.v = 0; p.done = true; }
    }
  }
  V.pieces = V.pieces.filter(p => !p.gone);
  if (V.winPending && V.pieces.every(p => p.done)) { V.winPending = false; setTimeout(() => { if (c4V === V) { c4Win(false); c4Status(); } }, 180); }
  if (!V.pieces.some(p => !p.done)) c4Status();
  // aim: the hovering piece glides to the chosen column
  V.aimX += (c4X(V.aim) - V.aimX) * Math.min(1, dt * 18);
  const sh = V.shake > .1 && !still ? (Math.random() - .5) * V.shake : 0; V.shake *= Math.pow(.02, dt);
  g.clearRect(0, 0, C4.W, C4.H);
  g.save(); g.translate(sh, 0);
  // back of the board: dark slots, plus a soft glow down the aimed column
  g.fillStyle = 'rgba(8,2,16,.55)'; g.beginPath(); g.roundRect ? g.roundRect(4, C4.lane + 4, C4.W - 8, C4.H - C4.lane - 8, 16) : g.rect(4, C4.lane + 4, C4.W - 8, C4.H - C4.lane - 8); g.fill();
  const myTurn = V.C.turn === 'me' && !V.C.winner && !V.busy;
  if (myTurn && V.showAim) { const gx = V.aimX, gr = g.createLinearGradient(0, C4.lane, 0, C4.H); gr.addColorStop(0, 'rgba(255,143,184,.28)'); gr.addColorStop(1, 'rgba(255,143,184,.04)');
    g.fillStyle = gr; g.fillRect(gx - C4.cell / 2 + 3, C4.lane + 6, C4.cell - 6, C4.H - C4.lane - 12);
    const lr = c4Land(V.board, V.aim); if (lr >= 0) { g.globalAlpha = .28; const s = V.spr.m; g.drawImage(s.cv, c4X(V.aim) - s.s / 2, c4Y(lr) - s.s / 2, s.s, s.s); g.globalAlpha = 1; } }
  // pieces (behind the board face)
  for (const p of V.pieces) { if (p.y < C4.lane - 4 && !p.out) continue; const s = V.spr[p.k], x = p.x != null ? p.x : c4X(p.i % C4.K); g.drawImage(s.cv, x - s.s / 2, p.y - s.s / 2, s.s, s.s); }
  g.drawImage(V.front, 0, C4.lane, C4.W, C4.H - C4.lane);
  // pieces still above the board are in front of it
  for (const p of V.pieces) { if (!(p.y < C4.lane - 4 && !p.out)) continue; const s = V.spr[p.k], x = p.x != null ? p.x : c4X(p.i % C4.K); g.drawImage(s.cv, x - s.s / 2, p.y - s.s / 2, s.s, s.s); }
  // the hovering piece in the lane
  if (myTurn) { const s = V.spr.m, bob = still ? 0 : Math.sin(t / 260) * 2.5; g.globalAlpha = V.showAim ? 1 : .75; g.drawImage(s.cv, V.aimX - s.s / 2, c4LaneY - s.s / 2 + bob, s.s, s.s); g.globalAlpha = 1;
    if (!V.showAim) { g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '600 11px Inter, sans-serif'; g.textAlign = 'center'; g.fillText('drag ↔', V.aimX, c4LaneY + C4.hole + 9); } }
  // win: rings around the four, then a line through them
  if (V.win && V.win.cells.length) {
    const e = (t - V.win.t) / 1000, pulse = .55 + .45 * Math.sin(t / 170);
    for (const i of V.win.cells) { const x = c4X(i % C4.K), y = c4Y(i / C4.K | 0);
      g.save(); g.shadowColor = '#ffe2bd'; g.shadowBlur = 18 * pulse; g.strokeStyle = `rgba(255,226,189,${.6 + .4 * pulse})`; g.lineWidth = 4; g.beginPath(); g.arc(x, y, C4.hole + 2, 0, 7); g.stroke(); g.restore(); }
    const a = V.win.cells[0], b = V.win.cells[V.win.cells.length - 1], k = Math.min(1, Math.max(0, (e - .15) / .45));
    const x0 = c4X(a % C4.K), y0 = c4Y(a / C4.K | 0), x1 = c4X(b % C4.K), y1 = c4Y(b / C4.K | 0);
    g.save(); g.lineCap = 'round'; g.shadowColor = '#fff'; g.shadowBlur = 12; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); g.stroke(); g.restore();
  }
  g.restore();
}
