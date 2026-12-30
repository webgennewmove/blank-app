// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
const ARC_GAMES = {}, ARC_CARDS = {};   // ARC_CARDS.key = (match, themName, arcadeState) => html for an in-progress turn-based match card   // each game file registers itself: ARC_GAMES.key = (match, run) => {...}
// ======================= ARCADE =======================
// Quick competitive 2D games for points and forfeits. Cup Pong takes turns; the others are duels on the same seeded round.
let arcAll = false, arcOpen = false, arcKey = '', arcPick = null, arcStake = 10, arcHeat = '', arcCustom = '', arcRun = null, arcWal = '';
const arcRng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const arcName = k => { const g = state && state.arcade && state.arcade.games.find(x => x.k === k); return g ? `${g.name} ${g.e}` : { darts: 'Heart Darts 🎯', draw: 'Quick Draw ⚡' }[k] || k; };   // old forfeits still name retired games
const fmtScore = (g, v) => v == null ? '–' : g === 'draw' || g === 'memory' ? (v / 1000).toFixed(2) + 's' : g === 'hoops' ? v + (v === 1 ? ' basket' : ' baskets') : g === 'pens' ? v + (v === 1 ? ' goal' : ' goals') : g === 'stack' ? v + (v === 1 ? ' floor' : ' floors') : g === 'pop' ? v + (v === 1 ? ' pt 💥' : ' pts 💥') : v + ' pts';
function arcNeeds(A) {   // is the Arcade waiting on me?
  const M = A && A.match; if (!M || M.state !== 'play') return false;
  if (M.needs != null) return !!M.needs;   // turn-based games say whose move it is
  return M.pong ? M.pong.turn === 'me' : M.mine == null;
}

// ----- lobby look: injected once so the main stylesheet stays the UI designer's -----
(() => {
  if (document.getElementById('arcLobbyCss')) return;
  const st = document.createElement('style'); st.id = 'arcLobbyCss';
  st.textContent = `
#scArcade .al-card { position: relative; overflow: hidden; border-radius: 26px; padding: 18px 16px; margin-top: 14px; color: var(--ink);
  background: linear-gradient(160deg, rgba(255,255,255,.10), rgba(255,255,255,.03)); box-shadow: inset 0 0 0 1px rgba(255,255,255,.13), 0 18px 40px -20px rgba(0,0,0,.7);
  backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); }
#scArcade .al-h { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 0 2px 10px; }
#scArcade .al-h h3 { font: 600 22px/1.1 'Cormorant Garamond', serif; margin: 0; } #scArcade .al-h small { color: var(--muted); font-size: 12px; }
.al-riv { text-align: center; background: radial-gradient(120% 90% at 50% -10%, rgba(255,143,184,.28), transparent 60%), linear-gradient(160deg, rgba(64,20,80,.75), rgba(18,6,30,.75)) !important; }
.al-riv::before { content: ''; position: absolute; inset: 0; pointer-events: none; opacity: .5;
  background: repeating-linear-gradient(90deg, transparent 0 22px, rgba(255,217,168,.05) 22px 23px), radial-gradient(circle at 10% 110%, rgba(255,217,168,.25), transparent 40%); }
.al-vs { position: relative; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 6px; }
.al-p { display: grid; justify-items: center; gap: 4px; font-size: 13px; color: var(--muted); }
.al-av { width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; font: 700 18px 'Inter', sans-serif; color: #3a0d24; position: relative;
  background: linear-gradient(160deg, #ffe3ec, #ff8fb8); box-shadow: 0 0 0 3px rgba(255,255,255,.12), 0 8px 18px -6px #e85d94; }
.al-p.them .al-av { background: linear-gradient(160deg, #fff1db, #ffd9a8); box-shadow: 0 0 0 3px rgba(255,255,255,.12), 0 8px 18px -6px #c99a5b; }
.al-crown { position: absolute; top: -17px; font-size: 20px; filter: drop-shadow(0 2px 4px rgba(0,0,0,.5)); animation: alBob 2.4s ease-in-out infinite; }
.al-sc { font: 600 46px/1 'Cormorant Garamond', serif; letter-spacing: -.02em; color: var(--ink); }
.al-sc i { font-style: normal; color: var(--muted); font-size: 26px; padding: 0 6px; }
.al-bar { position: relative; height: 8px; border-radius: 99px; margin: 14px 4px 10px; background: linear-gradient(90deg, #ffd9a8, #ffd9a8) right / 100% 100% no-repeat, rgba(255,255,255,.1); overflow: hidden; }
.al-bar b { position: absolute; inset: 0 auto 0 0; border-radius: 99px; background: linear-gradient(90deg, #e85d94, #ff8fb8); box-shadow: 0 0 14px #ff5c93; transition: width .8s cubic-bezier(.2,.8,.2,1); }
.al-chips { position: relative; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
.al-chip { font: 600 12px 'Inter', sans-serif; padding: 6px 11px; border-radius: 99px; background: rgba(0,0,0,.28); box-shadow: inset 0 0 0 1px rgba(255,255,255,.12); }
.al-chip.gold { color: #3a2208; background: linear-gradient(180deg, #fff1db, #ffd9a8); box-shadow: 0 4px 14px -4px rgba(255,217,168,.6); }
/* game tiles */
#scArcade .arcg { gap: 12px; }
#scArcade .arcg button { position: relative; padding: 0 0 12px; min-height: 44px; overflow: hidden; border-radius: 22px; background: linear-gradient(180deg, rgba(255,255,255,.09), rgba(255,255,255,.03));
  transition: transform .18s, box-shadow .18s; }
#scArcade .arcg button.on { box-shadow: inset 0 0 0 2px #ff9cc0, 0 10px 30px -10px #ff5c93; }
#scArcade .arcg b, #scArcade .arcg small { padding: 0 12px; } #scArcade .arcg b { margin: 8px 0 2px; }
#scArcade .arcg small { display: block; font-size: 11.5px; line-height: 1.35; }
#scArcade .arcg .al-last { color: var(--gold); }
.al-art { display: block; width: 100%; aspect-ratio: 3 / 2; border-radius: 22px 22px 14px 14px; }
.al-art .al-ball { animation: alHop 1.8s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
.al-art .al-flash { animation: alFlash 2.6s ease-in-out infinite; }
.al-art .al-swing { animation: alSwing 3s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 0; }
.al-h2h { position: absolute; top: 8px; right: 8px; font: 700 11px 'Inter', sans-serif; padding: 4px 8px; border-radius: 99px; background: rgba(10,4,18,.6); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
/* challenge sheet */
.al-sheet { margin-top: 12px; padding: 14px; border-radius: 20px; background: rgba(0,0,0,.25); box-shadow: inset 0 0 0 1px rgba(255,156,192,.25); animation: alIn .28s cubic-bezier(.2,.8,.2,1); }
.al-lbl { display: flex; justify-content: space-between; font: 600 13px 'Inter', sans-serif; margin: 12px 2px 8px; } .al-lbl span { color: var(--muted); font-weight: 500; }
.al-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.al-seg button, .al-heat button { border: 0; cursor: pointer; min-height: 48px; border-radius: 14px; color: var(--ink); font: 700 16px 'Inter', sans-serif;
  background: rgba(255,255,255,.07); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); transition: transform .12s; }
.al-seg button small { display: block; font: 500 10.5px 'Inter', sans-serif; color: var(--muted); }
.al-heat { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
.al-heat button { font: 600 11px 'Inter', sans-serif; padding: 6px 2px; min-height: 58px; } .al-heat button span { display: block; font-size: 20px; line-height: 1.2; }
.al-seg button.on, .al-heat button.on { color: #3a0d24; background: linear-gradient(180deg, #ffe3ec, #ff9cc0); box-shadow: 0 6px 18px -8px #ff5c93; }
.al-seg button.on small, .al-heat button.on small { color: #5a2340; }
.al-seg button:active, .al-heat button:active, .al-wtab button:active { transform: scale(.95); }
.al-go { margin-top: 14px; font-weight: 700 !important; }
/* match + result */
.al-match { text-align: center; }
.al-res { position: relative; padding: 6px 0 2px; }
.al-res .al-big { font-size: 64px; line-height: 1; display: inline-block; animation: alPop .7s cubic-bezier(.2,1.6,.4,1) both; }
.al-res h4 { font: 600 32px/1.1 'Cormorant Garamond', serif; margin: 8px 0 4px; }
.al-res p.al-line { color: var(--muted); font-size: 14px; margin: 0 8px 10px; }
.al-res.win::before { content: ''; position: absolute; left: 50%; top: 36px; width: 220px; height: 220px; margin: -110px 0 0 -110px; pointer-events: none; z-index: -1;
  background: repeating-conic-gradient(rgba(255,217,168,.22) 0 10deg, transparent 10deg 20deg); border-radius: 50%; -webkit-mask: radial-gradient(circle, #000 20%, transparent 70%); mask: radial-gradient(circle, #000 20%, transparent 70%); animation: alSpin 14s linear infinite; }
.al-owe { margin: 10px 0 4px; padding: 12px 14px; border-radius: 16px; text-align: left; font-size: 14px; line-height: 1.4; background: linear-gradient(135deg, rgba(255,143,184,.18), rgba(255,217,168,.10)); box-shadow: inset 0 0 0 1px rgba(255,217,168,.25); }
.al-owe small { display: block; color: var(--gold); font-weight: 600; font-size: 11.5px; letter-spacing: .04em; text-transform: uppercase; margin-bottom: 3px; }
.al-row { display: flex; gap: 8px; margin-top: 12px; } .al-row .btn { flex: 1; }
/* wallet */
.al-wtab { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border-radius: 16px; background: rgba(0,0,0,.28); margin-bottom: 10px; }
.al-wtab button { border: 0; cursor: pointer; min-height: 44px; border-radius: 12px; background: none; color: var(--muted); font: 600 13px 'Inter', sans-serif; }
.al-wtab button.on { color: var(--ink); background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
.al-f { display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; align-items: start; padding: 12px; border-radius: 16px; background: rgba(0,0,0,.22); margin-top: 8px; }
.al-f > span { font-size: 24px; line-height: 1.2; } .al-f p { margin: 0; font-size: 14px; line-height: 1.4; } .al-f small { color: var(--muted); font-size: 11.5px; }
.al-f .al-fb { grid-column: 2; display: flex; gap: 8px; margin-top: 6px; }
.al-f .al-fb button { min-height: 44px; padding: 0 14px; font-size: 13px; border-radius: 12px; }
.al-f.paid { opacity: .5; } .al-f .hot { color: var(--gold); }
.al-empty { text-align: center; color: var(--muted); font-size: 13px; padding: 10px 6px 4px; }
/* trophies */
.al-tro { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.al-t { position: relative; text-align: center; padding: 10px 2px 8px; border-radius: 16px; background: rgba(0,0,0,.22); font-size: 10px; line-height: 1.25; color: var(--muted); }
.al-t span { display: block; font-size: 26px; line-height: 1.1; margin-bottom: 4px; filter: grayscale(1) brightness(.45); }
.al-t.me span, .al-t.them span { filter: none; } .al-t.me { color: var(--ink); background: linear-gradient(180deg, rgba(255,217,168,.2), rgba(0,0,0,.2)); box-shadow: inset 0 0 0 1px rgba(255,217,168,.35); }
.al-t i { position: absolute; top: 4px; right: 5px; font-style: normal; font-size: 9px; font-weight: 700; padding: 1px 5px; border-radius: 99px; background: #ffd9a8; color: #3a2208; }
.al-t i.th { right: auto; left: 5px; background: #ff8fb8; color: #3a0d24; }
@keyframes alHop { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
@keyframes alFlash { 0%, 70%, 100% { opacity: .25; } 78% { opacity: 1; } }
@keyframes alSwing { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(4deg); } }
@keyframes alBob { 0%, 100% { transform: translateY(0) rotate(-6deg); } 50% { transform: translateY(-3px) rotate(6deg); } }
@keyframes alPop { from { transform: scale(.3); opacity: 0; } }
@keyframes alIn { from { transform: translateY(8px); opacity: 0; } }
@keyframes alSpin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { #scArcade *, #scArcade *::before { animation: none !important; transition: none !important; } }`;
  document.head.appendChild(st);
})();

// ----- mini art for each game tile: inline SVG, no external images. Unknown games get a neon emoji tile. -----
const ARC_ART = {
  pong: `<rect width="120" height="80" fill="url(#alg-pong)"/><path d="M8 66 L112 66 L102 50 L18 50Z" fill="#2b0f3d" stroke="#ff8fb8" stroke-opacity=".4"/>
    ${[[52, 44], [60, 44], [68, 44], [56, 38], [64, 38], [60, 32]].map(([x, y]) => `<path d="M${x - 4} ${y} h8 l-1.4 9 h-5.2z" fill="#ff4f7d"/><ellipse cx="${x}" cy="${y}" rx="4" ry="1.4" fill="#ffd0dc"/>`).join('')}
    <path d="M22 62 Q40 8 58 28" fill="none" stroke="#fff" stroke-opacity=".35" stroke-dasharray="2 3"/><circle class="al-ball" cx="30" cy="40" r="3.6" fill="#fff"/>`,
  hoops: `<rect width="120" height="80" fill="url(#alg-hoops)"/><rect x="40" y="8" width="40" height="28" rx="3" fill="#ffffff22" stroke="#fff" stroke-opacity=".5"/>
    <ellipse cx="60" cy="38" rx="14" ry="3.2" fill="none" stroke="#ff7a3d" stroke-width="2.4"/><path d="M47 39 L52 54 H68 L73 39 M52 40 L56 54 M60 41 V54 M68 40 L64 54" stroke="#fff" stroke-opacity=".6" fill="none"/>
    <g class="al-ball"><circle cx="86" cy="58" r="9" fill="#ff8a3d"/><path d="M77 58 h18 M86 49 v18 M80 51 q6 7 0 14 M92 51 q-6 7 0 14" stroke="#7a2e0a" fill="none" stroke-width="1"/></g>`,
};
ARC_ART.memory = `<rect width="120" height="80" fill="url(#alg-memory)"/>${[[14, -9], [48, 0], [82, 9]].map(([x, r], i) => `<g transform="rotate(${r} ${x + 12} 40)"><rect x="${x}" y="22" width="24" height="34" rx="4" fill="${i === 1 ? '#fff4ec' : '#6a1f5c'}" stroke="#ffd9a8" stroke-opacity=".6"/><path${i === 1 ? ' class="al-ball"' : ''} d="M${x + 12} 46 c-9 -6 -7 -13 0 -9 c7 -4 9 3 0 9z" fill="${i === 1 ? '#ff4f7d' : '#ffd9a8'}" opacity="${i === 1 ? 1 : .6}"/></g>`).join('')}`;
ARC_ART.hockey = `<rect width="120" height="80" fill="url(#alg-hockey)"/><rect x="8" y="10" width="104" height="60" rx="12" fill="none" stroke="#ff8fb8" stroke-width="2"/><path d="M60 10 V70" stroke="#ffd9a8" stroke-opacity=".5"/><circle cx="60" cy="40" r="13" fill="none" stroke="#ffd9a8" stroke-opacity=".5"/><circle cx="26" cy="46" r="10" fill="#ff5c93"/><circle cx="26" cy="46" r="5" fill="#ffc2d9"/><circle cx="95" cy="34" r="10" fill="#b56bff"/><circle cx="95" cy="34" r="5" fill="#e7ccff"/><path d="M40 43 L66 36" stroke="#ffd9a8" stroke-opacity=".35" stroke-width="7" stroke-linecap="round"/><g class="al-ball"><circle cx="70" cy="35" r="6" fill="#fff1dc"/></g>`;
ARC_ART.trails = `<rect width="120" height="80" fill="url(#alg-trails)"/><path d="M16 80 V52 H48 V26 H66" fill="none" stroke="#ff5c93" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M104 0 V30 H84 V56 H64 V66" fill="none" stroke="#b56bff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path class="al-ball" d="M70 34 c-13 -9 -10 -20 0 -14 c10 -6 13 5 0 14z" fill="#fff"/><circle cx="64" cy="68" r="5" fill="#e7ccff"/>`;
ARC_ART.boxes = `<rect width="120" height="80" fill="url(#alg-boxes)"/><rect x="36" y="16" width="22" height="22" rx="5" fill="#ff5c93"/><rect x="62" y="42" width="22" height="22" rx="5" fill="#b56bff"/><path class="al-flash" d="M60 14 H86" stroke="#ff8fb8" stroke-width="4" stroke-linecap="round"/><path d="M34 14 H60 V40 H34Z M60 40 H86 V66 H60Z" fill="none" stroke="#ffd9a8" stroke-opacity=".6" stroke-width="3"/>${[0, 1, 2].flatMap(y => [0, 1, 2].map(x => `<circle cx="${34 + x * 26}" cy="${14 + y * 26}" r="4" fill="#fff1dc"/>`)).join('')}`;
ARC_ART.tug = `<rect width="120" height="80" fill="url(#alg-tug)"/><path d="M0 44 H120" stroke="#ffe9d2" stroke-width="5"/><path d="M22 28 V60 M98 28 V60" stroke="#ffd9a8" stroke-dasharray="4 4" stroke-width="2"/><path class="al-ball" d="M60 62 c-24 -16 -18 -36 0 -25 c18 -11 24 9 0 25z" fill="#ff5c93" stroke="#ffd1e3"/>`;
ARC_ART.paint = `<rect width="120" height="80" fill="url(#alg-paint)"/>${[...'112200112210112220111220'].map((v, i) => `<rect x="${13 + i % 6 * 16}" y="${9 + (i / 6 | 0) * 16}" width="14" height="14" rx="4" fill="${['#ffffff18', '#ff5c93', '#b56bff'][v]}"/>`).join('')}<g class="al-swing"><path d="M82 60 L104 30" stroke="#ffd9a8" stroke-width="5" stroke-linecap="round"/><circle cx="80" cy="63" r="6" fill="#ff5c93"/></g>`;
const ARC_HUE = { hockey: ['#3a1470', '#5a1238'], tug: ['#7a35c8', '#a02058'], paint: ['#2a1050', '#160726'], pong: ['#5b1a4a', '#1a0826'], trails: ['#2a1060', '#0d0418'], boxes: ['#5a1a5e', '#1a0826'], hoops: ['#1d3b6b', '#0b0a24'], memory: ['#5a1a4a', '#160726'] };
function arcArt(g) {
  const [c1, c2] = ARC_HUE[g.k] || ['#4a1a5e', '#140724'];
  const body = ARC_ART[g.k] || `<rect width="120" height="80" fill="url(#alg-${g.k})"/><circle cx="60" cy="40" r="26" fill="#ff8fb8" opacity=".18"/><text class="al-ball" x="60" y="52" text-anchor="middle" font-size="34">${g.e}</text>`;
  return `<svg class="al-art" viewBox="0 0 120 80" aria-hidden="true"><defs><linearGradient id="alg-${g.k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>${body}</svg>`;
}

// ----- little helpers for the lobby -----
const arcAgo = t => { const m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`; };
const arcHash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) >>> 0;
const arcPickLine = (L, id) => L[arcHash(id) % L.length];
const ARC_WIN = ['Absolutely untouchable. Take a bow.', 'Main character energy, confirmed.', 'Frame this one. Send them the screenshot.', 'That was rude. Rudely brilliant.', 'Victory looks good on you.', 'Gracious winner, please. Or at least gloat quietly.'];
const ARC_LOSE = ['Robbed, clearly. The game was rigged by love.', 'You let them win. Very generous of you.', 'A loss on paper. A win in looks.', 'Character building. Very attractive character.', 'They\'ll be insufferable for an hour. Rematch fixes that.', 'Even legends have off days. Short ones, hopefully.'];
const ARC_TIE = ['Perfectly matched. Annoyingly romantic.', 'Same brain, same score. Rematch to settle it.'];
function arcTitle(A, them) {   // bragging rights for whoever leads the overall record
  const d = A.record.me - A.record.them, n = Math.abs(d), who = d > 0 ? 'You' : them;
  if (!A.record.me && !A.record.them) return 'No champion yet. First win takes the crown.';
  if (!d) return 'Dead level. Bragging rights up for grabs.';
  return `${who} ${d > 0 ? 'hold' : 'holds'} the bragging rights · ${n >= 6 ? 'Undisputed Royalty' : n >= 3 ? 'Arcade Champion' : 'Reigning'}`;
}
function arcCelebrate(A) {   // confetti once per finished match, toasts once per new trophy (all local: no requests)
  let seen; try { seen = JSON.parse(localStorage.getItem('sdl-arcSeen') || '{}'); } catch (e) { seen = {}; }
  const M = A.match, first = !seen.init;
  if (M && M.state === 'done' && seen.m !== M.id) {
    seen.m = M.id;
    if (!first && M.winner === 'me') { confetti(90); play('win', .7); haptic([30, 40, 60]); } else if (!first && M.winner === 'them') play('nope', .4);
  }
  const got = ((A.meta && A.meta.trophies) || []).filter(t => t.me).map(t => t.k), old = seen.t || [];
  const fresh = got.filter(k => !old.includes(k));
  if (fresh.length && !first) { const t = A.meta.trophies.find(x => x.k === fresh[0]); setTimeout(() => { toast(`Trophy unlocked: ${t.name} ${t.e}`); play('coin', .6); }, 900); }
  seen.t = got; seen.init = 1; localStorage.setItem('sdl-arcSeen', JSON.stringify(seen));
}

const r2live = k => { const g = state.arcade.games.find(x => x.k === k); return !!(g && g.live); };   // live games: the challenger goes straight to the table
function drawHomeArcade(s) {
  const A = s.arcade; if (!A) return; const them = esc(s.partner ? s.partner.name : ''), M = A.match;
  const owe = A.forfeits.filter(f => !f.paid && f.owes === 'me'), owed = A.forfeits.filter(f => !f.paid && f.owes === 'them');
  let h = '';
  if (M && M.state === 'play' && arcNeeds(A)) h = `<span class="gp" style="animation:none">${esc(arcName(M.game).split(' ').pop())}</span><span style="flex:1"><b>${M.pong ? 'Your throw!' : M.by === 'them' ? `${them} challenged you` : M.live ? 'The table is set. Go play' : 'Play your round'}</b><small>${esc(arcName(M.game))} · ${M.stake} pts${M.forfeit ? ' + a forfeit' : ''}${!M.pong && M.theirsIn ? ` · ${them} has played` : ''}</small></span>`;
  else if (owe.length) h = `<span class="gp" style="animation:none">🫣</span><span style="flex:1"><b>You owe ${them} ${owe.length > 1 ? owe.length + ' forfeits' : 'a forfeit'}</b><small>${esc(owe[0].text)}</small></span>`;
  else if (owed.length) h = `<span class="gp" style="animation:none">😏</span><span style="flex:1"><b>${them} owes you${owed.length > 1 ? ` ${owed.length} forfeits` : ''}</b><small>${esc(owed[0].text)}</small></span>`;
  else if (M && M.state === 'done' && M.winner !== 'tie') {
    const st = A.meta && A.meta.streak;
    h = `<span class="gp" style="animation:none">${M.winner === 'me' ? '🏆' : '🔁'}</span><span style="flex:1"><b>${M.winner === 'me' ? `You beat ${them} at ${esc(arcName(M.game))}` : `${them} beat you. Rematch?`}</b><small>Arcade: you ${A.record.me} – ${A.record.them} ${them}${st && st.n >= 2 ? ` · 🔥 ${st.who === 'me' ? 'you' : them} on ${st.n}` : ''}</small></span>`;
  }
  setH($('aMini'), h); $('aMini').hidden = !h;
  const dn = $('arcBtn').querySelector('.dotn'), hot = arcNeeds(A);
  if (dn && !hot) dn.remove(); else if (hot && !dn) $('arcBtn').insertAdjacentHTML('beforeend', '<i class="dotn"></i>');
}
function openArcade() { audio(); arcOpen = true; arcKey = ''; arcPick = null; show('scArcade'); drawArcade(true); route().then(() => arcOpen && drawArcade()); }
function closeArcade() { arcStop(); arcOpen = false; if (sess) { backToSess(); route(); return; } $('over').classList.remove('show'); route(); }
function drawArcade(force) {
  const s = state; if (!s || !s.arcade || !arcOpen || arcRun) return; const A = s.arcade, M = A.match, them = esc(s.partner.name);
  const key = JSON.stringify([A, arcPick, arcStake, arcHeat, arcWal]);
  if (!force && key === arcKey) return;
  if (document.activeElement && document.activeElement.id === 'arcCustom') return;
  arcKey = key; arcCelebrate(A);
  const X = A.meta || { trophies: [], streak: null, best: { me: 0, them: 0 } }, tot = A.record.me + A.record.them;
  setT($('arcRec'), tot ? `${tot + (A.record.ties || 0)} match${tot + (A.record.ties || 0) === 1 ? '' : 'es'} played. Winner takes the points, loser pays up.` : 'Quick games. Real stakes. Very real gloating. Winner takes the points, loser pays up.');
  const ini = n => esc((n || '?').trim().charAt(0).toUpperCase()), lead = A.record.me - A.record.them;
  let h = '';
  // --- rivalry banner
  const pct = tot ? Math.round(A.record.me / tot * 100) : 50, st = X.streak;
  h += `<div class="al-card al-riv"><div class="al-vs"><div class="al-p me"><span class="al-av">${lead > 0 ? '<span class="al-crown">👑</span>' : ''}${ini(s.me && s.me.name || 'You')}</span>You</div>
    <div class="al-sc">${A.record.me}<i>–</i>${A.record.them}</div>
    <div class="al-p them"><span class="al-av">${lead < 0 ? '<span class="al-crown">👑</span>' : ''}${ini(s.partner.name)}</span>${them}</div></div>
    <div class="al-bar"><b style="width:${pct}%"></b></div>
    <div class="al-chips"><span class="al-chip gold">${esc(arcTitle(A, s.partner.name))}</span>${st && st.n >= 2 ? `<span class="al-chip">🔥 ${st.who === 'me' ? 'You\'re' : `${them}'s`} on a ${st.n}-win streak</span>` : ''}${A.record.ties ? `<span class="al-chip">🤝 ${A.record.ties} tie${A.record.ties > 1 ? 's' : ''}</span>` : ''}${X.best.me >= 3 || X.best.them >= 3 ? `<span class="al-chip">Best run: you ${X.best.me} · ${them} ${X.best.them}</span>` : ''}</div></div>`;
  // --- the current match, or its result
  if (M) {
    const g = A.games.find(x => x.k === M.game) || { k: M.game, name: M.game, e: '🎮', d: '' }, hz = A.heats.find(x => x.k === M.heat);
    const stakes = `${M.stake} pts${M.forfeit ? ` + ${M.heat === 'custom' ? 'a homemade' : 'a ' + ((hz || {}).name || '')} forfeit` : ''}`;
    h += `<div class="al-card al-match stack"><p class="muted small">${M.by === 'me' ? `You challenged ${them}` : `${them} challenged you`} · ${esc(stakes)}</p>`;
    if (M.state === 'done') {
      const win = M.winner === 'me', tie = M.winner === 'tie';
      h += `<div class="al-res ${win ? 'win' : ''}"><span class="al-big">${tie ? '🤝' : win ? '🏆' : '🫠'}</span><h4>${tie ? "It's a tie" : win ? 'You won!' : `${them} won`}</h4>
        <p class="al-line">${esc(arcPickLine(tie ? ARC_TIE : win ? ARC_WIN : ARC_LOSE, M.id))}</p></div>
        <p class="muted small" style="margin:0 0 8px">${g.e} ${esc(g.name)} · ${tie ? '+2 pts each' : win ? `+${M.stake} pts to you` : `-${Math.ceil(M.stake / 2)} pts, +${M.stake} to ${them}`}</p>`;
      if (M.liveScore) h += `<div class="rstat2"><div><b>${M.liveScore.me}</b>You</div><div><b>${M.liveScore.them}</b>${them}</div></div>`;
      if (!M.pong && M.mine != null) h += `<div class="rstat2"><div><b>${fmtScore(M.game, M.mine)}</b>You</div><div><b>${fmtScore(M.game, M.theirs)}</b>${them}</div></div>`;
      if (M.forfeit && !tie) h += `<div class="al-owe"><small>${win ? `${them} owes you` : `You owe ${them}`}</small>${esc(M.forfeit)}</div>`;
      h += `<div class="al-row"><button class="btn" id="arcAgain">Rematch 🔁</button></div>`;
    } else {
      h += `<h3 class="serif" style="font-size:28px;margin:2px 0">${g.e} ${esc(g.name)}</h3>`;
      if (ARC_CARDS[M.game] && !M.pong) { h += ARC_CARDS[M.game](M, them, A);
      } else if (M.pong) {
        const P = M.pong, cups = c => [[0, 1, 2], [3, 4], [5]].map(r => r.map(i => c[i] ? '🥤' : '◌').join(' ')).join('<br>');
        h += `<div class="racks"><div><small class="muted">${them}'s cups</small><p>${cups(P.theirs)}</p></div><div><small class="muted">Your cups</small><p>${cups(P.mine)}</p></div></div>`;
        const last = P.log.filter(x => x.by === 'them').slice(-2);
        if (P.turn === 'me' && last.length) h += `<p class="muted small">${them}'s last throws: ${last.map(x => x.cup >= 0 ? 'in! 💦' : 'miss').join(', ')}</p>`;
        h += P.turn === 'me' ? `<button class="btn wide" id="arcGo">Take your shot 🥤${P.throws ? ' (1 ball left)' : ''}</button>` : `<p class="muted small">Waiting for ${them} to throw…</p>`;
      } else if (M.mine == null) {
        h += `<p class="muted small">${esc(g.d)}</p>${M.theirsIn ? `<p class="small">${them} has played. Their score stays hidden until you've played yours 👀</p>` : ''}<button class="btn wide" id="arcGo">${M.begun ? 'Finish (you left mid-round) 🏳️' : 'Play your round ▶️'}</button>`;
      } else h += `<p class="small">Your score: <b>${fmtScore(M.game, M.mine)}</b></p><p class="muted small">Waiting for ${them} to play…</p>`;
      if (M.forfeit) h += `<div class="al-owe"><small>Loser pays</small>${esc(M.forfeit)}</div>`;
      h += `<button class="link" id="arcCancel" style="min-height:44px">Call it off</button>`;
    }
    h += '</div>';
  }
  // --- pick a game + challenge sheet
  if (!M || M.state === 'done') {
    h += `<div class="al-card"><div class="al-h"><h3>${M ? 'Or pick another' : 'Pick a game'}</h3><small>${arcAll ? 'The full cabinet' : 'New machines every day'}</small></div><div class="arcg">${A.games.filter(g => arcAll || g.on || g.k === arcPick).map(g => {
      const n = g.wins.me + g.wins.them, L = g.last;
      return `<button data-g="${g.k}" class="${arcPick === g.k ? 'on' : ''}" aria-pressed="${arcPick === g.k}">${arcArt(g)}${g.live ? '<span class="al-tag">LIVE</span>' : g.x2 ? '<span class="al-tag g">×2 TODAY</span>' : ''}${n ? `<span class="al-h2h">${g.wins.me}–${g.wins.them}</span>` : ''}<b>${esc(g.name)}</b><small>${n ? `You ${g.wins.me} – ${g.wins.them} ${them}` : 'Unplayed. Who\'s brave?'}</small>${L ? `<small class="al-last">Last: ${L.w === 'me' ? 'you won' : L.w === 'them' ? `${them} won` : 'tie'} · ${arcAgo(L.at)}</small>` : ''}</button>`;
    }).join('')}</div><button class="link" id="arcAll" style="display:block;margin:8px auto 0;min-height:44px">${arcAll ? 'Just tonight\'s machines' : `Show all ${A.games.length} machines`}</button>`;
    if (arcPick) {
      const g = A.games.find(x => x.k === arcPick) || A.games[0];
      const hz = { sweet: 'Tender', flirty: 'Teasing', spicy: 'Sensual' };
      h += `<div class="al-sheet" id="arcSheet"><p class="small" style="margin:0"><b>${g.e} ${esc(g.name)}</b> · <span class="muted">${esc(g.d)}</span></p>
        <p class="al-lbl">Points on the line <span>loser drops half</span></p><div class="al-seg">${A.stakes.map(n => `<button data-st="${n}" class="${arcStake === n ? 'on' : ''}">${n}<small>${n === 5 ? 'friendly' : n === 10 ? 'serious' : 'all in'}</small></button>`).join('')}</div>
        <p class="al-lbl">Forfeit for the loser <span>revealed up front</span></p><div class="al-heat"><button data-h="" class="${!arcHeat ? 'on' : ''}"><span>🙅</span>None</button>${A.heats.map(x => `<button data-h="${x.k}" class="${arcHeat === x.k ? 'on' : ''}"><span>${x.e}</span>${esc(x.name)}</button>`).join('')}<button data-h="custom" class="${arcHeat === 'custom' ? 'on' : ''}"><span>✍️</span>Own</button></div>
        ${arcHeat === 'custom' ? `<input class="field" id="arcCustom" maxlength="200" placeholder="Loser has to…" value="${esc(arcCustom)}" style="margin-top:10px">` : arcHeat ? `<p class="muted small" style="margin:8px 2px 0">${hz[arcHeat] ? hz[arcHeat] + ' · ' : ''}a random card from the ${esc((A.heats.find(x => x.k === arcHeat) || {}).name || '')} deck. You'll both see it before anyone plays.</p>` : ''}
        <button class="btn wide al-go" id="arcStart">Challenge ${them} · ${arcStake} pts${arcHeat ? ' + forfeit' : ''}</button></div>`;
    }
    h += '</div>';
  }
  // --- forfeit wallet
  const open = A.forfeits.filter(f => !f.paid), paid = A.forfeits.filter(f => f.paid);
  if (A.forfeits.length) {
    const toMe = open.filter(f => f.owes === 'them'), byMe = open.filter(f => f.owes === 'me');
    const tab = arcWal || (byMe.length && !toMe.length ? 'owe' : 'owed'), list = tab === 'owed' ? toMe : byMe, hx = k => (A.heats.find(x => x.k === k) || {}).e || (k === 'custom' ? '✍️' : '🎟️');
    h += `<div class="al-card"><div class="al-h"><h3>Forfeit wallet</h3><small>${open.length ? `${open.length} unpaid` : 'All square'}</small></div>
      <div class="al-wtab" role="tablist"><button data-wal="owed" class="${tab === 'owed' ? 'on' : ''}">Owed to you · ${toMe.length}</button><button data-wal="owe" class="${tab === 'owe' ? 'on' : ''}">You owe · ${byMe.length}</button></div>
      ${list.map(f => { const left = 24 - Math.floor((Date.now() - f.at) / 3600000), soon = f.rem && Date.now() - f.rem < 3600000;
        return `<div class="al-f"><span>${hx(f.heat)}</span><div><p>${esc(f.text)}</p><small>${esc(arcName(f.game))} · ${arcAgo(f.at)}${tab === 'owe' && left > 0 ? ` · <b class="hot">pay within ${left}h for 🤝 Good for It</b>` : ''}${tab === 'owed' && soon ? ' · nudged' : ''}</small></div>
        ${tab === 'owed' ? `<div class="al-fb"><button class="btn" data-paid="${f.id}">Paid ✅</button><button class="btn ghost" data-remind="${f.id}"${soon ? ' disabled' : ''}>${soon ? 'Reminded' : 'Remind 😏'}</button></div>` : ''}</div>`; }).join('')
        || `<p class="al-empty">${tab === 'owed' ? `${them} doesn't owe you a thing. Fix that: win something.` : `You're debt-free. Smug, but earned.`}</p>`}
      ${paid.map(f => `<div class="al-f paid"><span>✅</span><div><p>${esc(f.text)}</p><small>${f.owes === 'me' ? 'You paid' : `${them} paid`} · ${arcAgo(f.paid)}</small></div></div>`).join('')}</div>`;
  }
  // --- trophy shelf
  if (X.trophies && X.trophies.length) {
    const mine = X.trophies.filter(t => t.me).length, theirs = X.trophies.filter(t => t.them).length;
    h += `<div class="al-card"><div class="al-h"><h3>Trophy shelf</h3><small>You ${mine} · ${them} ${theirs} of ${X.trophies.length}</small></div><div class="al-tro">${X.trophies.map(t =>
      `<div class="al-t ${t.me ? 'me' : t.them ? 'them' : ''}" title="${esc(t.d)}">${t.me ? '<i>YOU</i>' : ''}${t.them ? `<i class="th">${ini(s.partner.name)}</i>` : ''}<span>${t.e}</span><b>${esc(t.name)}</b><br>${esc(t.d)}</div>`).join('')}</div></div>`;
  }
  $('arcBody').innerHTML = h;
  if ($('arcAll')) $('arcAll').onclick = () => { arcAll = !arcAll; play('tap', .5); drawArcade(true); };
  const call = async (path, b) => { const r = await api(path, b || {}); if (r.error) toast({ busy: 'Finish the current match first', solo: 'You need a partner to play', none: 'That match has ended', soon: 'Already nudged. Give them an hour 😇' }[r.error] || 'Try again'); arcKey = ''; await route(); drawArcade(true); return r; };
  $('arcBody').querySelectorAll('[data-g]').forEach(b => b.onclick = () => { arcPick = arcPick === b.dataset.g ? null : b.dataset.g; play('tap'); haptic(8); drawArcade(true); if (arcPick && $('arcSheet')) $('arcSheet').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  $('arcBody').querySelectorAll('[data-st]').forEach(b => b.onclick = () => { arcStake = +b.dataset.st; play('tap', .5); drawArcade(true); });
  $('arcBody').querySelectorAll('[data-h]').forEach(b => b.onclick = () => { if ($('arcCustom')) arcCustom = $('arcCustom').value; arcHeat = b.dataset.h; play('tap', .5); drawArcade(true); if (arcHeat === 'custom' && $('arcCustom')) $('arcCustom').focus(); });
  $('arcBody').querySelectorAll('[data-wal]').forEach(b => b.onclick = () => { arcWal = b.dataset.wal; drawArcade(true); });
  if ($('arcCustom')) $('arcCustom').oninput = e => { arcCustom = e.target.value; };
  if ($('arcStart')) $('arcStart').onclick = async () => {
    const custom = arcHeat === 'custom' ? ($('arcCustom').value || '').trim() : ''; if (arcHeat === 'custom' && !custom) return $('arcCustom').focus();
    const pick = arcPick, r = await call('/a/start', { game: pick, stake: arcStake, heat: arcHeat === 'custom' ? '' : arcHeat, custom });
    if (r.ok && r2live(pick)) { arcPick = null; arcCustom = ''; const m = state.arcade.match; if (m && m.live) return arcStart(m); }
    if (r.ok) { toast(`Challenge sent to ${s.partner.name} ${arcName(pick).split(' ').pop()}`); play('spark', .6); arcPick = null; arcCustom = ''; drawArcade(true); }
  };
  if ($('arcAgain')) $('arcAgain').onclick = () => call('/a/start', { game: M.game, stake: M.stake, heat: M.heat === 'custom' ? '' : M.heat || '', custom: M.heat === 'custom' ? M.forfeit : '' }).then(r => r.ok && toast(`Rematch sent to ${s.partner.name} 🔁`));
  if ($('arcCancel')) $('arcCancel').onclick = async () => { if (await ask('Call it off?', 'No points and no forfeit for anyone.', 'Call it off', 'Keep playing')) call('/a/cancel'); };
  if ($('arcGo')) $('arcGo').onclick = () => arcStart(M);
  $('arcBody').querySelectorAll('[data-paid]').forEach(b => b.onclick = () => { b.disabled = true; call('/a/paid', { id: b.dataset.paid }); confetti(40); play('win', .6); haptic([20, 30, 20]); });
  $('arcBody').querySelectorAll('[data-remind]').forEach(b => b.onclick = () => { b.disabled = true; call('/a/remind', { id: b.dataset.remind }).then(r => r.ok && toast('Reminder sent 😏')); });
}

// ----- the game stage -----
const AW = 360, AH = 480;
function arcStop() { if (arcRun) { arcRun.dead = true; cancelAnimationFrame(arcRun.raf); arcRun = null; } $('arcPlay').hidden = true; $('arcBody').hidden = false; }
function arcStage(hud, tip) {
  $('arcBody').hidden = true; $('arcPlay').hidden = false; setH($('arcHud'), hud); setT($('arcTip'), tip || '');
  const cv = $('arcCv'), dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = AW * dpr; cv.height = AH * dpr;
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); $('arcPlay').scrollIntoView({ block: 'center' });
  return c;
}
const arcPt = e => { const r = $('arcCv').getBoundingClientRect(); return { x: (e.clientX - r.left) * AW / r.width, y: (e.clientY - r.top) * AH / r.height, t: performance.now() }; };
function arcLoop(R, frame) { const step = t => { if (R.dead) return; frame(t); R.raf = requestAnimationFrame(step); }; R.raf = requestAnimationFrame(step); }
async function arcDone(M, score) {   // a duel round is over
  const R = arcRun; if (R) R.dead = true;
  setT($('arcTip'), 'Sending your score…');
  const r = await api('/a/score', { id: M.id, score }); play(r.ok ? 'win' : 'nope', .6);
  await new Promise(res => setTimeout(res, 1100)); arcStop(); arcKey = ''; await route(); drawArcade(true);
}
async function arcLeft(M) {   // one attempt per duel round: a round you walked out of can only be forfeited
  if (!await ask('You already started this round', `Each round gets one go, so a walk-out can't become a do-over. Forfeit it and lock in the lowest score (${esc(fmtScore(M.game, M.worst))})?`, 'Forfeit the round', 'Not now')) return;
  const r = await api('/a/score', { id: M.id, score: M.worst }); play(r.ok ? 'nope' : 'tap', .5);
  if (!r.ok) toast(r.status === 0 ? "You're offline. Try again in a moment" : 'That match has ended');
  arcKey = ''; await route(); drawArcade(true);
}
let arcBusy = false;
async function arcStart(M) {
  audio(); const g = ARC_GAMES[M.game]; if (!g) return toast('Update the app to play this one');
  if (typeof M.begun === 'boolean' && M.mine == null) {   // duels: claim the attempt first (one request per round)
    if (M.begun) return arcLeft(M);
    if (arcBusy) return; arcBusy = true;
    const r = await api('/a/begin', { id: M.id }); arcBusy = false;
    if (r.error === 'begun') { M.begun = true; return arcLeft(M); }
    if (!r.ok) { toast(r.status === 0 ? "You're offline. Your round will wait for you" : 'That round has ended'); arcKey = ''; await route(); return drawArcade(true); }
    M.begun = true;
  }
  arcStop(); arcRun = { dead: false, raf: 0 }; g(M, arcRun);
}
const arcText = (c, t, x, y, size, col) => { c.font = `700 ${size}px Inter, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col || '#fff'; c.fillText(t, x, y); };
const heartPath = (c, x, y, r) => { c.beginPath(); c.moveTo(x, y + r * .9); c.bezierCurveTo(x - r * 1.6, y - r * .1, x - r * .9, y - r * 1.25, x, y - r * .45); c.bezierCurveTo(x + r * .9, y - r * 1.25, x + r * 1.6, y - r * .1, x, y + r * .9); c.closePath(); };

$('arcBtn').addEventListener('click', openArcade); $('aMini').addEventListener('click', openArcade);
$('arcClose').addEventListener('click', closeArcade);
$('arcQuit').addEventListener('click', async () => {
  const M = state && state.arcade && state.arcade.match, duel = M && typeof M.begun === 'boolean';
  if (await ask('Leave this round?', duel ? "Each round gets one go: if you leave now you can't replay it, only forfeit it with the lowest score." : 'Your progress in this round is lost. You can play it again from the start.', 'Leave', 'Keep playing')) { arcStop(); arcKey = ''; await route(); drawArcade(true); }
});
window.__arc = () => ({ run: !!arcRun, open: arcOpen });

