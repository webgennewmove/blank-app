// Stop, Drop & Love · quick question games. Classic script: shares globals with index.html.
const qTop = (t, chip) => `<div class="gtop"><b class="qh">${t}</b><span class="sc me">${chip}</span></div>`;
const qPop = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
// ---------- Same Brain: both say one word, match it, keep the streak ----------
let teleDraft = '';
function drawTELE(Q, c, them, prev) {
  if ($('teleTxt') && document.activeElement === $('teleTxt') && !Q.mine && prev && prev.id === Q.id) { teleDraft = $('teleTxt').value; if (Q.theirsIn && !prev.theirsIn) { setT($('teleSt'), `${state.partner.name} has said theirs 👀`); play('check', .6); } return; }
  const just = Q.both && c.dataset.q !== Q.id + Q.hit; if (Q.both) c.dataset.q = Q.id + Q.hit;
  const flames = Q.run ? '🔥'.repeat(Math.min(5, Q.run)) : '';
  c.innerHTML = `${qTop('Same Brain 🧠', `Best ${Q.best}`)}
    <div class="qrun${Q.run ? ' on' : ''}"><b>${Q.run}</b><span>${Q.run ? `in a row ${flames}` : 'streak'}</span></div>
    <div class="tdcard center qq">${esc(Q.q)}</div>
    ${Q.both ? `<div class="tele2 ${Q.hit ? 'hit' : 'miss'}${just ? ' go' : ''}"><div><small>You</small><b>${esc(Q.mine)}</b></div><i>${Q.hit ? '💗' : '⚡'}</i><div><small>${them}</small><b>${esc(Q.theirs)}</b></div></div>
      <p class="center qres">${Q.hit ? (Q.soft ? 'Close enough. Streak saved 😌' : ['Same brain! 🧠', 'Get out of my head 😳', 'Scary. Do it again.', 'You two share one brain cell 💞'][Q.run % 4]) : Q.was > 1 ? `Streak of ${Q.was} gone 😭` : 'Not this time. So close.'}</p>
      ${Q.hit ? '' : '<button class="btn wide ghost" id="teleOk">That counts! Same thing 😤</button>'}<button class="btn wide" id="gNext" style="margin-top:10px">${Q.hit ? 'Keep the streak →' : 'Go again →'}</button>`
    : Q.mine ? `<div class="tele2"><div><small>You</small><b>${esc(Q.mine)}</b></div><i>…</i><div class="wt"><small>${them}</small><b>🤫</b></div></div><p class="center">Locked in 🔒 waiting for ${them}</p>`
    : `<input class="field" id="teleTxt" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="First word in your head…" value="${esc(teleDraft)}"><button class="btn wide" id="teleGo" style="margin-top:10px">Lock it in 🔒</button><p class="center muted small" id="teleSt" style="margin-top:10px">${Q.theirsIn ? `${them} has said theirs 👀` : `Think like ${them}. You both need the same word.`}</p>`}`;
  if (just) { if (Q.hit) { play('win'); confetti(40 + Math.min(80, Q.run * 15)); haptic([30, 40, 90]); } else { play('reveal'); haptic(60); } }
  if ($('teleGo')) { const go = () => { const t = $('teleTxt').value.trim(); if (!t) { qPop($('teleTxt'), 'nudgeX'); return $('teleTxt').focus(); } teleDraft = ''; $('teleTxt').blur(); play('lock', .7); haptic(20); gAct('/g/tele/say', { id: Q.id, text: t }); }; $('teleGo').onclick = go; $('teleTxt').onkeydown = e => { if (e.key === 'Enter') go(); }; }
  if ($('teleOk')) $('teleOk').onclick = () => gAct('/g/tele/count', { id: Q.id });
  if ($('gNext')) $('gNext').onclick = () => { teleDraft = ''; gAct('/g/tele/next'); };
}
// ---------- Speed Match: ten either/ors, four seconds each ----------
let bz = null; const BZ_MS = 4000;
function drawBLITZ(Q, c, them) {
  if (bz && bz.id === Q.id && !Q.mine) return;   // mid-run: the clock owns the card
  clearTimeout(bz && bz.t); bz = null;
  if (Q.both) {
    const first = c.dataset.q !== Q.id; c.dataset.q = Q.id; const n = Q.n;
    c.innerHTML = `${qTop('Speed Match ⚡', `Best ${Q.best}/10`)}<div class="bzring" style="--p:${n * 36}deg"><div><b id="bzN">${first ? 0 : n}</b><small>of 10 in sync</small></div></div>
      <p class="center qres">${n === 10 ? 'Perfect ten. Marry each other 💍' : n >= 8 ? 'Basically one person 💞' : n >= 6 ? 'Very in sync ✨' : n >= 4 ? 'Opposites attract 🧲' : 'Do you two even know each other? 😂'}${Q.record && n > 1 ? '<br><b class="hot">New best!</b>' : ''}</p>
      <div class="bzl">${Q.set.map((p, i) => { const a = Q.mine[i], b = Q.theirs[i], ok = a != null && a === b; return `<div class="${ok ? 'ok' : ''}" style="--i:${first ? i : 0}"><span>${a == null ? '⏱️ too slow' : esc(p[a])}</span><i>${ok ? '💗' : '⚡'}</i><span>${b == null ? '⏱️ too slow' : esc(p[b])}</span></div>`; }).join('')}</div>
      <button class="btn wide" id="gNext" style="margin-top:14px">Ten more →</button>`;
    if (first) { countUp($('bzN'), 0, n); setTimeout(() => { if (n >= 7) { play('win'); confetti(n * 10); haptic([30, 40, 90]); } else play('reveal'); }, 500); }
    $('gNext').onclick = () => gAct('/g/blitz/next'); return;
  }
  c.innerHTML = `${qTop('Speed Match ⚡', `Best ${Q.best}/10`)}${Q.mine ? `<div class="qbig">🔒</div><p class="center">Your ten are in. Waiting for ${them}…</p>`
    : `<div class="qbig">⚡</div><p class="center">Ten quick picks. Four seconds each. No thinking.</p><p class="center muted small">${Q.theirsIn ? `${them} has finished theirs 👀` : `Pick what <b>you</b> prefer, then see how many you share.`}</p><button class="btn wide" id="bzGo">Start ⚡</button>`}`;
  if ($('bzGo')) $('bzGo').onclick = () => { bz = { id: Q.id, i: -1, picks: [], t: 0 }; bzNext(Q, c); };
}
function bzNext(Q, c) {
  const me = bz; if (!me || playing !== 'blitz' || $('scPlay').hidden) { clearTimeout(me && me.t); bz = null; return; }
  if (++me.i >= 10) { const picks = me.picks; bz = null; c.innerHTML = `<div class="qbig">✨</div><p class="center">Comparing…</p>`; gAct('/g/blitz/done', { id: Q.id, picks }).then(r => { if (!r.ok && r.status === 0) toast("You're offline. Try that one again"); }); return; }
  const p = Q.set[me.i]; let done = false;
  c.innerHTML = `<div class="bzp">${Q.set.map((_, i) => `<i class="${i < me.i ? 'd' : i === me.i ? 'n' : ''}"></i>`).join('')}</div><div class="bzbar"><i style="animation-duration:${BZ_MS}ms"></i></div>
    <div class="bz2"><button data-p="0">${esc(p[0])}</button><em>or</em><button data-p="1">${esc(p[1])}</button></div>`;
  const pick = v => { if (done || bz !== me) return; done = true; clearTimeout(me.t); me.picks.push(v); if (v == null) { play('nope', .4); haptic(60); } else { play('lock', .5); haptic(12); c.querySelector(`[data-p="${v}"]`).classList.add('on'); c.querySelector(`[data-p="${1 - v}"]`).classList.add('off'); } setTimeout(() => bzNext(Q, c), 230); };
  c.querySelectorAll('[data-p]').forEach(b => b.onpointerdown = e => { e.preventDefault(); pick(+b.dataset.p); });
  c.querySelectorAll('[data-p]').forEach(b => b.onclick = () => pick(+b.dataset.p));
  me.t = setTimeout(() => pick(null), BZ_MS);
}
// ---------- Mind Dial: one clue, one hidden spot on a scale ----------
let dialV = 50, dialId = '', dialSent = 0;
const dialArc = (a, b, r, cls) => { const p = v => { const t = Math.PI * (1 - v / 100); return [150 + Math.cos(t) * r, 150 - Math.sin(t) * r]; }, [x1, y1] = p(Math.max(0, a)), [x2, y2] = p(Math.min(100, b)); return `<path class="${cls}" d="M150 150 L${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}Z"/>`; };
function dialSVG(target, v, go) {
  const z = target == null ? '' : `<g class="dz${go ? ' go' : ''}">${dialArc(target - 17, target + 17, 128, 'z2')}${dialArc(target - 10, target + 10, 128, 'z3')}${dialArc(target - 4, target + 4, 128, 'z4')}</g>`;
  return `<svg class="dial" id="dialS" viewBox="0 0 300 172"><defs><linearGradient id="dlG" x1="0" x2="1"><stop offset="0" stop-color="#c77dff"/><stop offset=".5" stop-color="#3a1450"/><stop offset="1" stop-color="#ff5c93"/></linearGradient></defs>
    <path d="M12 150 A138 138 0 0 1 288 150Z" fill="url(#dlG)" opacity=".55" stroke="#ffd9a8" stroke-opacity=".5" stroke-width="2"/>${z}
    ${[...Array(21)].map((_, i) => { const t = Math.PI * i / 20, r = i % 5 ? 132 : 126; return `<line x1="${150 + Math.cos(t) * 137}" y1="${150 - Math.sin(t) * 137}" x2="${150 + Math.cos(t) * r}" y2="${150 - Math.sin(t) * r}" stroke="#fff" stroke-opacity=".5"/>`; }).join('')}
    ${v == null ? '' : `<g id="dialN" style="transform:rotate(${v * 1.8 - 90}deg)"><path d="M146 150 L149 30 L151 30 L154 150Z" fill="#fff"/><circle cx="150" cy="34" r="8" fill="#ff5c93" stroke="#fff" stroke-width="2.5"/></g>`}<circle cx="150" cy="150" r="17" fill="#fff"/><path d="M150 160c-13-9-9-19 0-13 9-6 13 4 0 13z" fill="#ff5c93"/></svg>`;
}
function dialSet(v) { dialV = Math.max(0, Math.min(100, v)); const n = $('dialN'); if (n) n.style.transform = `rotate(${dialV * 1.8 - 90}deg)`; }
function dialLive(o) { const Q = state && state.games && state.games.dial; if (playing === 'dial' && Q && Q.id === o.i && Q.role === 'giver' && Q.status === 'guess') dialSet(+o.v || 0); }
function drawDIAL(Q, c, them, prev) {
  if (dialId !== Q.id) { dialId = Q.id; dialV = 50; }
  if ($('dialTxt') && document.activeElement === $('dialTxt') && Q.status === 'clue' && prev) return;
  const giver = Q.role === 'giver', done = Q.status === 'done', first = done && c.dataset.q !== Q.id; if (done) c.dataset.q = Q.id;
  const ends = `<div class="dends"><span>← ${esc(Q.s[0])}</span><span>${esc(Q.s[1])} →</span></div>`, clue = Q.clue ? `<div class="tdcard center qq">“${esc(Q.clue)}”</div>` : '';
  const avg = Q.stats.n ? `${Q.stats.bull} bullseye${Q.stats.bull === 1 ? '' : 's'}` : 'First dial';
  let h = qTop('Mind Dial 🎯', avg);
  if (Q.status === 'clue') h += giver ? `${dialSVG(Q.target, null)}${ends}<p class="center">Only you can see the target.<br>Give a clue that sits right there on the scale.</p><input class="field" id="dialTxt" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="A thing, a person, a memory…"><button class="btn wide" id="dialGo" style="margin-top:10px">Send the clue</button>`
    : `${dialSVG(null, 50)}${ends}<p class="center">${them} is thinking of a clue… 🤔</p>`;
  else if (!done) h += `${clue}${dialSVG(giver ? Q.target : null, dialV)}${ends}${giver ? `<p class="center">Watch ${them} move the needle. No hints 🤐</p>` : `<p class="center muted small">Drag the needle to where ${them}'s clue belongs</p><button class="btn wide" id="dialLock">Lock it in 🔒</button>`}`;
  else h += `${clue}${dialSVG(Q.target, Q.guess, first)}${ends}<p class="center qres">${Q.pts === 4 ? 'BULLSEYE 🎯 You read minds' : Q.pts === 3 ? 'So close! 💞' : Q.pts === 2 ? 'Warm. Same postcode 😅' : 'Completely different planets 🪐'}${Q.pts ? `<br><b class="hot">+${Q.pts * 2 - 1} each</b>` : ''}</p><button class="btn wide" id="gNext">Swap roles →</button>`;
  c.innerHTML = h;
  if (first) { FX.sfx('drumroll', .35); setTimeout(() => { if (Q.pts >= 3) { play('win'); confetti(Q.pts === 4 ? 110 : 50); haptic([30, 40, 120]); } else { play('reveal'); haptic(50); } }, 700); }
  if ($('dialGo')) { const go = () => { const t = $('dialTxt').value.trim(); if (!t) { qPop($('dialTxt'), 'nudgeX'); return $('dialTxt').focus(); } $('dialTxt').blur(); play('lock', .7); gAct('/g/dial/clue', { id: Q.id, text: t }); }; $('dialGo').onclick = go; $('dialTxt').onkeydown = e => { if (e.key === 'Enter') go(); }; }
  if ($('dialLock')) {
    const s = $('dialS'); let on = false, tk = -1;
    const mv = e => { const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 300 - 150, y = 150 - (e.clientY - r.top) / r.height * 172; dialSet((1 - Math.atan2(Math.max(0, y), x) / Math.PI) * 100); const k = Math.round(dialV / 5); if (k !== tk) { tk = k; haptic(4); } if (Date.now() - dialSent > 90) { dialSent = Date.now(); rtSend({ k: 'dial', i: Q.id, v: Math.round(dialV) }); } };
    s.style.touchAction = 'none'; s.onpointerdown = e => { on = true; s.setPointerCapture(e.pointerId); mv(e); }; s.onpointermove = e => { if (on) mv(e); }; s.onpointerup = s.onpointercancel = () => { on = false; rtSend({ k: 'dial', i: Q.id, v: Math.round(dialV) }); };
    $('dialLock').onclick = () => { play('lock', .7); haptic(25); gAct('/g/dial/guess', { id: Q.id, v: Math.round(dialV) }); };
  }
  if ($('gNext')) $('gNext').onclick = () => gAct('/g/dial/next');
}

{ const st = document.createElement('style'); st.textContent = `
.qh { font: 600 22px 'Cormorant Garamond', serif; } .qq { font-size: 24px !important; animation: qIn .45s cubic-bezier(.2,1.4,.4,1) both; } .qres { font-size: 18px; font-weight: 600; margin: 14px 0; } .hot { color: var(--gold); } .qbig { font-size: 74px; text-align: center; line-height: 1.3; animation: qBeat 1.4s ease-in-out infinite; }
.qrun { text-align: center; margin: 4px 0 10px; color: var(--muted); } .qrun b { display: block; font: 700 52px/1 Inter, sans-serif; color: rgba(255,255,255,.35); } .qrun.on b { color: #ffd9a8; text-shadow: 0 0 26px rgba(255,150,90,.9); animation: qBeat 1s ease-in-out infinite; }
.tele2 { display: grid; grid-template-columns: 1fr auto 1fr; gap: 10px; align-items: center; margin-top: 14px; } .tele2 > div { padding: 16px 8px; border-radius: 20px; text-align: center; background: rgba(255,255,255,.08); overflow-wrap: anywhere; } .tele2 small { display: block; color: var(--muted); } .tele2 b { font-size: 19px; } .tele2 i { font-style: normal; font-size: 26px; }
.tele2.go > div:first-child { animation: qL .5s cubic-bezier(.3,1.6,.5,1) both; } .tele2.go > div:last-child { animation: qR .5s cubic-bezier(.3,1.6,.5,1) both; } .tele2.go i { animation: qPopI .5s .35s cubic-bezier(.3,1.8,.5,1) both; } .tele2.hit > div { background: linear-gradient(180deg, #ffd1e3, #ff8fb8); color: #3a0d24; box-shadow: 0 0 34px rgba(255,92,147,.55); } .tele2.hit small { color: #7a2a50; } .tele2.miss > div { background: rgba(120,60,160,.28); } .tele2 .wt b { display: inline-block; animation: qBeat 1.2s infinite; }
.bzp { display: flex; gap: 5px; } .bzp i { flex: 1; height: 5px; border-radius: 5px; background: rgba(255,255,255,.14); } .bzp .d { background: #ff8fb8; } .bzp .n { background: #ffd9a8; box-shadow: 0 0 10px #ffd9a8; } .bzbar { height: 8px; margin: 14px 0; border-radius: 8px; background: rgba(255,255,255,.1); overflow: hidden; } .bzbar i { display: block; height: 100%; border-radius: 8px; background: linear-gradient(90deg, #ff5c93, #ffd9a8); transform-origin: left; animation: bzT linear both; }
.bz2 { display: grid; gap: 8px; text-align: center; } .bz2 em { color: var(--muted); } .bz2 button { min-height: 132px; border: 0; border-radius: 26px; font: 700 24px Inter, sans-serif; color: #fff; cursor: pointer; padding: 12px; touch-action: manipulation; background: linear-gradient(160deg, #ff7aa9, #b3246a); box-shadow: inset 0 1px 0 rgba(255,255,255,.5), 0 12px 30px rgba(255,92,147,.3); animation: qIn .28s cubic-bezier(.2,1.4,.4,1) both; transition: transform .18s, opacity .18s, box-shadow .18s; } .bz2 button:last-child { background: linear-gradient(160deg, #b98aff, #5a2599); animation-delay: .04s; } .bz2 .on { transform: scale(1.05); box-shadow: 0 0 0 4px #ffd9a8, 0 0 50px rgba(255,217,168,.6); } .bz2 .off { opacity: .25; transform: scale(.94); }
.bzring { width: 170px; height: 170px; margin: 10px auto; border-radius: 50%; display: grid; place-items: center; background: conic-gradient(#ffd9a8, #ff5c93 var(--p), rgba(255,255,255,.1) var(--p)); box-shadow: 0 0 44px rgba(255,92,147,.35); animation: qPopI .5s cubic-bezier(.3,1.6,.5,1) both; } .bzring > div { width: 138px; height: 138px; border-radius: 50%; background: #1d0b2c; display: grid; place-content: center; text-align: center; } .bzring b { font: 700 58px/1 Inter, sans-serif; } .bzring small { color: var(--muted); }
.bzl > div { display: grid; grid-template-columns: 1fr 30px 1fr; align-items: center; text-align: center; font-size: 14px; padding: 9px 6px; margin-top: 6px; border-radius: 14px; background: rgba(255,255,255,.05); animation: qIn .35s both; animation-delay: calc(var(--i) * 90ms); } .bzl .ok { background: linear-gradient(90deg, rgba(255,143,184,.32), rgba(199,125,255,.24)); } .bzl i { font-style: normal; }
.dial { display: block; width: 100%; margin: 12px auto 2px; cursor: grab; } #dialN { transform-origin: 150px 150px; transition: transform .1s linear; } .dends { display: flex; justify-content: space-between; gap: 14px; font-weight: 600; font-size: 14px; margin-bottom: 14px; } #dialS ~ p { margin-bottom: 14px; } .dends span:last-child { text-align: right; } .z2 { fill: #ff8fb8; opacity: .55; } .z3 { fill: #ff5c93; } .z4 { fill: #ffd9a8; } .dz.go { transform-origin: 150px 150px; animation: dzO .8s cubic-bezier(.3,1.3,.5,1) both; }
.nudgeX { animation: nX .35s; } @keyframes nX { 25% { transform: translateX(-7px); } 50% { transform: translateX(6px); } 75% { transform: translateX(-3px); } } @keyframes dzO { from { transform: scale(0) rotate(-50deg); opacity: 0; } } @keyframes bzT { from { transform: scaleX(1); } to { transform: scaleX(0); } } @keyframes qIn { from { transform: translateY(16px) scale(.92); opacity: 0; } } @keyframes qPopI { from { transform: scale(0); opacity: 0; } } @keyframes qL { from { transform: translateX(-60px); opacity: 0; } } @keyframes qR { from { transform: translateX(60px); opacity: 0; } } @keyframes qBeat { 50% { transform: scale(1.09); } }
/* ----- feedback used everywhere ----- */
#edge { position: fixed; inset: 0; z-index: 57; pointer-events: none; opacity: 0; } #edge.win { box-shadow: inset 0 0 90px 12px rgba(255,200,130,.75); } #edge.nope { box-shadow: inset 0 0 55px 2px rgba(255,70,100,.5); } #edge.reveal { box-shadow: inset 0 0 80px 8px rgba(199,125,255,.6); } #edge.go { animation: edgeF .9s ease-out; } @keyframes edgeF { 12% { opacity: 1; } 100% { opacity: 0; } }
.gain { position: fixed; z-index: 66; left: 50%; top: calc(10px + var(--safe-t)); pointer-events: none; font: 700 20px Inter, sans-serif; padding: 9px 18px; border-radius: 99px; color: #3a2208; background: linear-gradient(180deg, #fff1d8, #ffc983); box-shadow: 0 10px 34px rgba(255,190,110,.55), inset 0 1px 0 #fff; animation: gainF 1.7s cubic-bezier(.2,1.3,.4,1) both; } @keyframes gainF { 0% { transform: translate(-50%, 26px) scale(.4); opacity: 0; } 18%, 65% { transform: translate(-50%, 0) scale(1); opacity: 1; } 100% { transform: translate(-50%, -34px) scale(.9); opacity: 0; } }
.btn.opt.mine { animation: optP .4s cubic-bezier(.3,1.7,.5,1); box-shadow: 0 0 0 3px rgba(255,217,168,.8), 0 0 34px rgba(255,143,184,.5); } @keyframes optP { 0% { transform: scale(.94); } 55% { transform: scale(1.04); } }
/* while a round is on, the game gets the whole screen */
#scArcade:has(#arcPlay:not([hidden])) > .glass.center, #scArcade:has(#arcPlay:not([hidden])) > #arcClose { display: none; } #scArcade:has(#arcPlay:not([hidden])) { justify-content: center; }
#arcPlay:not([hidden]) { animation: apIn .5s cubic-bezier(.2,1.25,.4,1) both; } #arcCv { box-shadow: 0 0 0 1.5px rgba(255,190,215,.4), 0 0 44px rgba(255,92,147,.32), 0 24px 50px rgba(0,0,0,.5); } @keyframes apIn { from { transform: scale(.86); opacity: 0; } }
/* ----- session clock over games, spotlight cards ----- */
#sessPill { position: fixed; z-index: 56; left: 50%; top: calc(8px + env(titlebar-area-height, 0px) + env(safe-area-inset-top)); transform: translateX(-50%); border: 0; border-radius: 99px; padding: 0 16px; min-height: 40px; font: 600 14px Inter, sans-serif; color: #3a0d24; background: linear-gradient(180deg, #ffe3ee, #ff9cc2); box-shadow: 0 8px 24px rgba(255,92,147,.4); cursor: pointer; font-variant-numeric: tabular-nums; } body.insess .screen { padding-top: 44px !important; }
.gcard.spot { grid-template-columns: 70px 1fr auto; padding: 20px 16px; background: linear-gradient(135deg, rgba(255,143,184,.38), rgba(150,80,220,.32)); } .gcard.spot .ge { width: 66px; height: 66px; font-size: 36px; } .gcard em { font: 700 10.5px Inter, sans-serif; letter-spacing: .1em; text-transform: uppercase; color: var(--gold); }
#scArcade .al-tag { position: absolute; z-index: 1; top: 8px; left: 8px; font: 700 10px Inter, sans-serif; letter-spacing: .06em; padding: 4px 8px; border-radius: 99px; color: #fff; background: #ff3d7f; box-shadow: 0 0 14px rgba(255,61,127,.7); } #scArcade .al-tag.g { background: #ffd9a8; color: #3a2208; box-shadow: none; } #scArcade .arcg button:active { transform: scale(.96); }
@media (prefers-reduced-motion: reduce) { #edge.go { animation: none; } }`; document.head.appendChild(st); }

function edgeGlow(kind) { let e = $('edge'); if (!e) { e = document.createElement('div'); e.id = 'edge'; document.body.appendChild(e); } e.className = kind; void e.offsetWidth; e.classList.add('go'); }
function gainPop(n) { const d = document.createElement('div'); d.className = 'gain'; d.textContent = `+${n} 💞`; document.body.appendChild(d); setTimeout(() => d.remove(), 1750); }
// the session clock stays with you while you play; tap it to go back
function sessPill() {
  const on = sess && $('scSession').hidden && $('over').classList.contains('show') && ['scHub', 'scPlay', 'scGame', 'scArcade'].some(x => !$(x).hidden);
  let b = $('sessPill'); document.body.classList.toggle('insess', !!on); if (!on) { if (b) b.hidden = true; return; }
  if (!b) { b = document.createElement('button'); b.id = 'sessPill'; document.body.appendChild(b); b.onclick = async () => { if (arcRun) return; arcOpen = false; hubOpen = false; playing = null; gameFrom = null; backToSess(); }; }
  b.hidden = false; const left = (sess.end - Date.now()) / 1000; setT(b, left > 0 ? `💗 ${fmt(left)}` : "💗 Time's up");
}
function backToSess() { show('scSession'); sessPill(); if (sess && Date.now() >= sess.end) finish(); }
// tonight's games: Four Hearts, two of the new quick-fire ones and three classics that move on every day
const Q_NEW = ['tele', 'blitz', 'dial'], Q_OLD = ['ws', 'wyr', 'td', 'quiz', 'mlt', 'nhie', 'ttl'];
let hubAll = false;
function hubLineup() { const n = Math.floor(Date.now() / 86400000); return [Q_NEW[n % 3], Q_NEW[(n + 1) % 3], 'c4', ...[0, 1, 2].map(i => Q_OLD[(n * 3 + i) % 7])]; }
