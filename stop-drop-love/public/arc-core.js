// Stop, Drop & Love · Arcade. Classic script: shares globals ($, api, state, play, haptic, toast...) with index.html.
const ARC_GAMES = {}, ARC_CARDS = {};   // ARC_CARDS.key = (match, themName, arcadeState) => html for an in-progress turn-based match card   // each game file registers itself: ARC_GAMES.key = (match, run) => {...}
// ======================= ARCADE =======================
// Quick competitive 2D games for points and forfeits. Cup Pong takes turns; the others are duels on the same seeded round.
let arcOpen = false, arcKey = '', arcPick = null, arcStake = 10, arcHeat = '', arcCustom = '', arcRun = null;
const arcRng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const arcName = k => { const g = state && state.arcade && state.arcade.games.find(x => x.k === k); return g ? `${g.name} ${g.e}` : k; };
const fmtScore = (g, v) => v == null ? '–' : g === 'draw' ? (v / 1000).toFixed(2) + 's' : g === 'hoops' ? v + (v === 1 ? ' basket' : ' baskets') : v + ' pts';
function arcNeeds(A) {   // is the Arcade waiting on me?
  const M = A && A.match; if (!M || M.state !== 'play') return false;
  if (M.needs != null) return !!M.needs;   // turn-based games say whose move it is
  return M.pong ? M.pong.turn === 'me' : M.mine == null;
}
function drawHomeArcade(s) {
  const A = s.arcade; if (!A) return; const them = esc(s.partner ? s.partner.name : ''), M = A.match;
  const owe = A.forfeits.filter(f => !f.paid && f.owes === 'me'), owed = A.forfeits.filter(f => !f.paid && f.owes === 'them');
  let h = '';
  if (M && M.state === 'play' && arcNeeds(A)) h = `<span class="gp" style="animation:none">${esc(arcName(M.game).split(' ').pop())}</span><span style="flex:1"><b>${M.pong ? 'Your throw!' : M.by === 'them' ? `${them} challenged you` : 'Play your round'}</b><small>${esc(arcName(M.game))} · ${M.stake} pts${M.forfeit ? ' + a forfeit' : ''}${!M.pong && M.theirsIn ? ` · ${them} has played` : ''}</small></span>`;
  else if (owe.length) h = `<span class="gp" style="animation:none">🫣</span><span style="flex:1"><b>You owe ${them} a forfeit</b><small>${esc(owe[0].text)}</small></span>`;
  else if (owed.length) h = `<span class="gp" style="animation:none">😏</span><span style="flex:1"><b>${them} owes you</b><small>${esc(owed[0].text)}</small></span>`;
  setH($('aMini'), h); $('aMini').hidden = !h;
  const dn = $('arcBtn').querySelector('.dotn'), hot = arcNeeds(A);
  if (dn && !hot) dn.remove(); else if (hot && !dn) $('arcBtn').insertAdjacentHTML('beforeend', '<i class="dotn"></i>');
}
function openArcade() { audio(); arcOpen = true; arcKey = ''; arcPick = null; show('scArcade'); drawArcade(true); route().then(() => arcOpen && drawArcade()); }
function closeArcade() { arcStop(); arcOpen = false; $('over').classList.remove('show'); route(); }
function drawArcade(force) {
  const s = state; if (!s || !s.arcade || !arcOpen || arcRun) return; const A = s.arcade, M = A.match, them = esc(s.partner.name);
  const key = JSON.stringify([A, arcPick, arcStake, arcHeat]);
  if (!force && key === arcKey) return;
  if (document.activeElement && document.activeElement.id === 'arcCustom') return;
  arcKey = key;
  setT($('arcRec'), A.record.me + A.record.them ? `You ${A.record.me} – ${A.record.them} ${s.partner.name}` : 'Quick games, real stakes.');
  let h = '';
  const open = A.forfeits.filter(f => !f.paid), paid = A.forfeits.filter(f => f.paid);
  if (open.length || paid.length) h += `<div class="glass stack" style="text-align:left"><h3>Forfeits 🫣</h3>${open.map(f => `<div class="fcard"><p><small class="muted">${f.owes === 'me' ? `You owe ${them}` : `${them} owes you`} · ${esc(arcName(f.game))}</small><br>${esc(f.text)}</p>${f.owes === 'them' ? `<span style="display:grid;gap:6px"><button class="btn" data-paid="${f.id}" style="min-height:36px;padding:0 12px;font-size:13px">Paid ✅</button><button class="link" data-remind="${f.id}" style="min-height:0;font-size:12px">Remind</button></span>` : ''}</div>`).join('')}
    ${paid.map(f => `<div class="fcard" style="opacity:.55"><p><small class="muted">${f.owes === 'me' ? 'You paid' : `${them} paid`} ✅</small><br>${esc(f.text)}</p></div>`).join('')}</div>`;
  if (M) {
    const g = A.games.find(x => x.k === M.game), stakes = `${M.stake} pts${M.forfeit ? ` + ${M.heat === 'custom' ? 'their own' : 'a ' + (A.heats.find(x => x.k === M.heat) || {}).name} forfeit` : ''}`;
    h += `<div class="glass stack center"><p class="muted small">${M.by === 'me' ? `You challenged ${them}` : `${them} challenged you`} · ${esc(stakes)}</p><h3 class="serif" style="font-size:28px;margin:2px 0">${g.e} ${esc(g.name)}</h3>`;
    if (M.state === 'done') {
      const win = M.winner === 'me', tie = M.winner === 'tie';
      h += `<p style="font-size:20px;font-weight:700;margin:6px 0">${tie ? "It's a tie 🤝" : win ? 'You won! 🏆' : `${them} won 😤`}</p>`;
      if (!M.pong) h += `<div class="rstat2"><div><b>${fmtScore(M.game, M.mine)}</b>You</div><div><b>${fmtScore(M.game, M.theirs)}</b>${them}</div></div>`;
      if (M.forfeit && !tie) h += `<p class="small" style="margin-top:8px">${win ? `${them} owes you` : `You owe ${them}`}: <b>${esc(M.forfeit)}</b></p>`;
      h += `<button class="btn wide" id="arcAgain" style="margin-top:10px">Rematch 🔁</button>`;
    } else if (ARC_CARDS[M.game] && !M.pong) { h += ARC_CARDS[M.game](M, them, A);
    } else if (M.pong) {
      const P = M.pong, cups = c => [[0, 1, 2], [3, 4], [5]].map(r => r.map(i => c[i] ? '🥤' : '◌').join(' ')).join('<br>');
      h += `<div class="racks"><div><small class="muted">${them}'s cups</small><p>${cups(P.theirs)}</p></div><div><small class="muted">Your cups</small><p>${cups(P.mine)}</p></div></div>`;
      const last = P.log.filter(x => x.by === 'them').slice(-2);
      if (P.turn === 'me' && last.length) h += `<p class="muted small">${them}'s last throws: ${last.map(x => x.cup >= 0 ? 'in! 💦' : 'miss').join(', ')}</p>`;
      h += P.turn === 'me' ? `<button class="btn wide" id="arcGo">Take your shot 🥤${P.throws ? ' (1 ball left)' : ''}</button>` : `<p class="muted small">Waiting for ${them} to throw…</p>`;
    } else if (M.mine == null) {
      h += `<p class="muted small">${g.d}</p>${M.theirsIn ? `<p class="small">${them} has played. Their score stays hidden until you've played yours 👀</p>` : ''}<button class="btn wide" id="arcGo">Play your round ▶️</button>`;
    } else h += `<p class="small">Your score: <b>${fmtScore(M.game, M.mine)}</b></p><p class="muted small">Waiting for ${them} to play…</p>`;
    if (M.state !== 'done') h += `<button class="link" id="arcCancel" style="min-height:0">Call it off</button>`;
    h += '</div>';
  }
  if (!M || M.state === 'done') {
    h += `<div class="glass stack" style="text-align:left"><h3>Pick a game</h3><div class="arcg">${A.games.map(g => `<button data-g="${g.k}" class="${arcPick === g.k ? 'on' : ''}"><span class="ae">${g.e}</span><b>${esc(g.name)}</b><small>${g.wins.me + g.wins.them ? `You ${g.wins.me} – ${g.wins.them} ${them}` : 'Not played yet'}</small></button>`).join('')}</div>`;
    if (arcPick) {
      const g = A.games.find(x => x.k === arcPick);
      h += `<p class="muted small" style="margin-top:10px">${g.d}</p><p class="small" style="margin-top:8px"><b>Points</b> (winner gets them, loser drops half)</p><div class="ideas wpick">${A.stakes.map(n => `<button data-st="${n}" class="${arcStake === n ? 'on' : ''}">${n} pts</button>`).join('')}</div>
        <p class="small" style="margin-top:8px"><b>Forfeit for the loser</b></p><div class="ideas wpick"><button data-h="" class="${!arcHeat ? 'on' : ''}">None</button>${A.heats.map(x => `<button data-h="${x.k}" class="${arcHeat === x.k ? 'on' : ''}">${x.e} ${x.name}</button>`).join('')}<button data-h="custom" class="${arcHeat === 'custom' ? 'on' : ''}">✍️ Write one</button></div>
        ${arcHeat === 'custom' ? `<input class="field" id="arcCustom" maxlength="200" placeholder="Loser has to…" value="${esc(arcCustom)}">` : arcHeat ? '<p class="muted small">A random one from the deck. Revealed now, so you both know what\'s on the line.</p>' : ''}
        <button class="btn wide" id="arcStart" style="margin-top:10px">Challenge ${them} ${g.e}</button>`;
    }
    h += '</div>';
  }
  $('arcBody').innerHTML = h;
  const call = async (path, b) => { const r = await api(path, b || {}); if (r.error) toast({ busy: 'Finish the current match first', solo: 'You need a partner to play', none: 'That match has ended' }[r.error] || 'Try again'); arcKey = ''; await route(); drawArcade(true); return r; };
  $('arcBody').querySelectorAll('[data-g]').forEach(b => b.onclick = () => { arcPick = arcPick === b.dataset.g ? null : b.dataset.g; play('tap'); drawArcade(true); });
  $('arcBody').querySelectorAll('[data-st]').forEach(b => b.onclick = () => { arcStake = +b.dataset.st; drawArcade(true); });
  $('arcBody').querySelectorAll('[data-h]').forEach(b => b.onclick = () => { if ($('arcCustom')) arcCustom = $('arcCustom').value; arcHeat = b.dataset.h; drawArcade(true); });
  if ($('arcCustom')) $('arcCustom').oninput = e => { arcCustom = e.target.value; };
  if ($('arcStart')) $('arcStart').onclick = async () => {
    const custom = arcHeat === 'custom' ? ($('arcCustom').value || '').trim() : ''; if (arcHeat === 'custom' && !custom) return $('arcCustom').focus();
    const r = await call('/a/start', { game: arcPick, stake: arcStake, heat: arcHeat === 'custom' ? '' : arcHeat, custom });
    if (r.ok) { toast(`Challenge sent to ${s.partner.name} ${arcName(arcPick).split(' ').pop()}`); arcPick = null; arcCustom = ''; }
  };
  if ($('arcAgain')) $('arcAgain').onclick = () => call('/a/start', { game: M.game, stake: M.stake, heat: M.heat === 'custom' ? '' : M.heat || '', custom: M.heat === 'custom' ? M.forfeit : '' });
  if ($('arcCancel')) $('arcCancel').onclick = async () => { if (await ask('Call it off?', 'No points and no forfeit for anyone.', 'Call it off', 'Keep playing')) call('/a/cancel'); };
  if ($('arcGo')) $('arcGo').onclick = () => arcStart(M);
  $('arcBody').querySelectorAll('[data-paid]').forEach(b => b.onclick = () => { call('/a/paid', { id: b.dataset.paid }); confetti(30); play('win', .6); });
  $('arcBody').querySelectorAll('[data-remind]').forEach(b => b.onclick = () => api('/a/remind', { id: b.dataset.remind }).then(r => toast(r.ok ? 'Reminder sent 😏' : 'Try again')));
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
function arcStart(M) {
  audio(); arcStop(); arcRun = { dead: false, raf: 0 };
  const g = ARC_GAMES[M.game]; if (!g) { arcStop(); return toast('Update the app to play this one'); } g(M, arcRun);
}
const arcText = (c, t, x, y, size, col) => { c.font = `700 ${size}px Inter, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col || '#fff'; c.fillText(t, x, y); };
const heartPath = (c, x, y, r) => { c.beginPath(); c.moveTo(x, y + r * .9); c.bezierCurveTo(x - r * 1.6, y - r * .1, x - r * .9, y - r * 1.25, x, y - r * .45); c.bezierCurveTo(x + r * .9, y - r * 1.25, x + r * 1.6, y - r * .1, x, y + r * .9); c.closePath(); };

$('arcBtn').addEventListener('click', openArcade); $('aMini').addEventListener('click', openArcade);
$('arcClose').addEventListener('click', closeArcade);
$('arcQuit').addEventListener('click', async () => { if (await ask('Leave this round?', 'Your progress in this round is lost. You can play it again from the start.', 'Leave', 'Keep playing')) { arcStop(); arcKey = ''; drawArcade(true); } });
window.__arc = () => ({ run: !!arcRun, open: arcOpen });

