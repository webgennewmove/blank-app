// Stop, Drop & Love · Gym room: "train together, even apart". Classic script sharing globals with index.html.
// Everything arrives with /api/state (state.rooms.gym). One tap = one request. The workout timer is local only:
// both phones count from the same server start time, so nothing is polled.
(() => {
  const css = `
#scGym .gy-h { font: 600 32px/1.1 'Cormorant Garamond', serif; margin: 6px 0 2px; }
#scGym .gy-sub { color: var(--muted); font-size: 14px; margin: 0 0 14px; }
#scGym .gy-card { text-align: left; }
#scGym .gy-k { font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: var(--gold); margin-bottom: 8px; }
#scGym .gy-offer { display: flex; width: 100%; gap: 12px; align-items: flex-start; text-align: left; border: 0; cursor: pointer; color: var(--ink); font: inherit;
  padding: 14px; border-radius: 20px; margin-top: 10px; min-height: 64px; background: linear-gradient(160deg, rgba(255,217,168,.1), rgba(255,143,184,.07)); box-shadow: inset 0 0 0 1px rgba(255,217,168,.2); transition: transform .15s; }
#scGym .gy-offer:active { transform: scale(.97); }
#scGym .gy-offer.on { box-shadow: inset 0 0 0 2px var(--gold), 0 0 22px rgba(255,217,168,.25); }
#scGym .gy-offer .ge { font-size: 30px; line-height: 1; flex: 0 0 36px; text-align: center; }
#scGym .gy-offer b { display: block; font: 600 20px/1.15 'Cormorant Garamond', serif; } #scGym .gy-offer small { display: block; color: var(--muted); font-size: 13px; line-height: 1.45; margin-top: 3px; }
#scGym .gy-top { display: flex; gap: 16px; align-items: center; }
#scGym .gy-ring { flex: 0 0 auto; position: relative; width: 118px; height: 118px; }
#scGym .gy-ring svg { width: 100%; height: 100%; transform: rotate(-90deg); }
#scGym .gy-ring circle { fill: none; stroke-width: 10; stroke-linecap: round; }
#scGym .gy-ring .bg { stroke: rgba(255,255,255,.1); }
#scGym .gy-ring .fg { stroke: url(#gymGrad); transition: stroke-dashoffset 1s cubic-bezier(.3,1.3,.5,1); filter: drop-shadow(0 0 6px rgba(255,143,184,.6)); }
#scGym .gy-ring .in { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; }
#scGym .gy-ring .in b { font: 200 30px/1 'Inter', sans-serif; color: var(--gold); font-variant-numeric: tabular-nums; display: block; }
#scGym .gy-ring .in small { font-size: 10.5px; color: var(--muted); letter-spacing: .08em; text-transform: uppercase; }
#scGym .gy-title { font: 600 22px/1.15 'Cormorant Garamond', serif; } #scGym .gy-what { font-size: 13.5px; line-height: 1.5; color: var(--muted); margin-top: 4px; }
#scGym .gy-week { display: grid; grid-template-columns: 52px repeat(7, 1fr); gap: 5px; align-items: center; margin: 16px 0 6px; font-size: 11px; color: var(--muted); }
#scGym .gy-week span.d { text-align: center; } #scGym .gy-week span.n { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#scGym .gy-week i { display: block; height: 22px; border-radius: 8px; background: rgba(255,255,255,.07); }
#scGym .gy-week i.on { background: linear-gradient(180deg, var(--gold), var(--rose)); box-shadow: 0 0 10px rgba(255,143,184,.45); }
#scGym .gy-week i.today { box-shadow: inset 0 0 0 1.5px rgba(255,217,168,.7); }
#scGym .gy-rival { margin-top: 12px; }
#scGym .gy-rival .rb { position: relative; height: 12px; border-radius: 12px; overflow: hidden; background: rgba(255,255,255,.08); display: flex; }
#scGym .gy-rival .rb i { height: 100%; transition: flex-grow .8s ease; } #scGym .gy-rival .rb i.a { background: linear-gradient(90deg, var(--gold), #ffc59a); } #scGym .gy-rival .rb i.b { background: linear-gradient(90deg, #ff9fc4, var(--rose-deep)); }
#scGym .gy-rival .rl { display: flex; justify-content: space-between; font-size: 12px; color: var(--muted); margin-bottom: 6px; } #scGym .gy-rival .rl b { color: var(--ink); font-weight: 600; }
#scGym .gy-rival p { font-size: 13px; margin: 8px 0 0; color: var(--muted); }
#scGym .gy-row2 { display: flex; gap: 10px; margin-top: 14px; } #scGym .gy-row2 .btn { flex: 1; }
#scGym .gy-done { margin-top: 14px; text-align: center; padding: 14px 12px; border-radius: 18px; color: #2a0f24; background: linear-gradient(180deg, #ffe8c9, #ffb3cf); box-shadow: 0 4px 0 rgba(0,0,0,.25), 0 0 26px rgba(255,170,200,.5); }
#scGym .gy-done b { display: block; font: 600 22px/1.2 'Cormorant Garamond', serif; } #scGym .gy-done span { font-size: 13px; }
#scGym .gy-cheer small, #scGym .gy-note { display: block; font-size: 12px; color: var(--muted); margin-top: 8px; text-align: center; }
#scGym .gy-wo { text-align: center; }
#scGym .gy-wo .wm { font-size: 64px; line-height: 1.1; margin: 6px 0; } #scGym .gy-wo.run .wm { animation: gymBob 1.2s ease-in-out infinite; }
#scGym .gy-wo .wn { font: 600 26px/1.15 'Cormorant Garamond', serif; } #scGym .gy-wo .wd { font-size: 14px; line-height: 1.5; color: var(--muted); margin: 6px auto 0; max-width: 300px; min-height: 42px; }
#scGym .gy-wo .wt { font: 200 56px/1 'Inter', sans-serif; color: var(--gold); font-variant-numeric: tabular-nums; margin: 10px 0 4px; }
#scGym .gy-wo .wp { height: 6px; border-radius: 6px; background: rgba(255,255,255,.08); overflow: hidden; margin: 10px 0 4px; } #scGym .gy-wo .wp i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, var(--gold), var(--rose)); }
#scGym .gy-wo .wl { font-size: 12px; color: var(--muted); }
@keyframes gymBob { 50% { transform: translateY(-6px) scale(1.05); } }
@media (prefers-reduced-motion: reduce) { #scGym .gy-wo.run .wm { animation: none; } #scGym .gy-ring .fg { transition: none; } }
`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
  const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  let skew = 0, tick = null, lastV = null, cue = -2, doneSent = null, busy = false;
  const V = s => s && s.rooms && s.rooms.gym;
  const nm = s => ({ me: (s.me && s.me.name) || 'You', them: (s.partner && s.partner.name) || 'them' });
  const dayAt = (mon, i) => new Date(Date.parse(mon + 'T00:00:00Z') + i * 86400000).toISOString().slice(0, 10);
  const woTotal = v => v.moves.length * v.move + (v.moves.length - 1) * v.rest;

  async function post(path, body) {
    if (busy) return null; busy = true;
    try { return await api('/r/gym/' + path, body || {}); } finally { busy = false; }
  }
  function rivalLine(v, n) {
    const d = v.me - v.them;
    if (!v.me && !v.them) return 'Fresh week. First check-in sets the pace 👟';
    if (d === 0) return 'Neck and neck. Honestly, the cutest kind of rivalry.';
    if (d > 0) return `You're ${d} ahead. Maybe send ${esc(n.them)} a cheer? 💪`;
    return `${esc(n.them)} is ${-d} ahead. Any day you show up counts. No catching up required 💗`;
  }
  function cheerHtml(v) {
    const c = v.cheer, wait = c.next ? Math.ceil(c.next / 60000) : 0;
    const dis = !c.left || wait > 0;
    const note = !c.left ? 'All cheered out for today. They felt it 💗' : wait ? `Next cheer in ${wait} min · ${c.left} left today` : `${c.left} cheer${c.left === 1 ? '' : 's'} left today`;
    return `<button class="btn ghost wide" id="gymCheer"${dis ? ' disabled' : ''}>You've got this 💪</button><small id="gymCheerNote">${note}</small>`;
  }

  function weekHtml(v, s) {
    const n = nm(s), c = v.pick;
    if (!c) return `<div class="glass gy-card"><div class="gy-k">This week's challenges · pick one together</div>
      ${v.offers.map(o => `<button class="gy-offer" data-gpick="${o.i}"><span class="ge">${o.e}</span><span><b>${esc(o.name)}</b><small>${esc(o.what)}</small><small>Goal: ${o.goal} of 7 days each</small></span></button>`).join('')}
      <span class="gy-note">Whoever picks first sets it for both of you. You can swap until someone checks in.</span></div>`;
    const tot = 2 * c.goal, have = Math.min(v.me, c.goal) + Math.min(v.them, c.goal), R = 50, L = 2 * Math.PI * R;
    const row = (who, days) => `<span class="n">${esc(who)}</span>${DOW.map((_, i) => { const d = dayAt(v.mon, i); return `<i class="${days.includes(d) ? 'on' : ''}${d === v.day ? ' today' : ''}"></i>`; }).join('')}`;
    const swap = !v.me && !v.them ? `<div class="gy-note">Not feeling it? <button class="link" id="gymSwap">Swap challenge</button></div>` : '';
    const total = Math.max(1, v.me + v.them);
    return `<div class="glass gy-card"><div class="gy-k">This week · ${esc(v.week.replace('-W', ' · week '))}</div>
      <div class="gy-top"><div class="gy-ring"><svg viewBox="0 0 120 120"><defs><linearGradient id="gymGrad" x1="0" x2="1"><stop offset="0" stop-color="#ffd9a8"/><stop offset="1" stop-color="#ff8fb8"/></linearGradient></defs>
        <circle class="bg" cx="60" cy="60" r="${R}"/><circle class="fg" id="gymRingFg" cx="60" cy="60" r="${R}" stroke-dasharray="${L}" stroke-dashoffset="${L * (1 - have / tot)}"/></svg>
        <div class="in"><div><b id="gymPct">${Math.round(100 * have / tot)}%</b><small>together</small></div></div></div>
        <div><div class="gy-title">${c.e} ${esc(c.name)}</div><div class="gy-what">${esc(c.what)}</div><div class="gy-what">Goal: ${c.goal} days each this week.</div></div></div>
      <div class="gy-week"><span></span>${DOW.map(d => `<span class="d">${d}</span>`).join('')}${row(n.me, v.myDays)}${row(n.them, v.theirDays)}</div>
      <div class="gy-rival"><div class="rl"><span><b id="gymMeN">${v.me}</b> ${esc(n.me)}</span><span>${esc(n.them)} <b id="gymThemN">${v.them}</b></span></div>
        <div class="rb"><i class="a" style="flex-grow:${v.me || (v.them ? 0 : 1)}"></i><i class="b" style="flex-grow:${v.them || (v.me ? 0 : 1)}"></i></div>
        <p id="gymRival">${rivalLine(v, n)}</p></div>
      ${v.won ? `<div class="gy-done" id="gymWon"><b>Week smashed, together 🏆</b><span>+${v.reward} love points each and the garden grew. Rest days are part of training too.</span></div>` : ''}
      <div class="gy-row2"><button class="btn" id="gymCheck"${v.todayMe ? ' disabled' : ''}>${v.todayMe ? 'Checked in today ✓' : 'I did it today ✓'}</button></div>
      <div class="gy-cheer" style="margin-top:10px">${cheerHtml(v)}</div>${swap}</div>`;
  }
  function woHtml(v) {
    if (!v.wo) return `<div class="glass gy-wo" id="gymWo"><div class="gy-k">7-minute couple workout</div><div class="wm">⏱️</div>
      <div class="wd">Twelve partner moves, thirty seconds each. Starts on both phones at the same moment. Go at your own pace, swap any move for a gentler one.</div>
      <button class="btn wide" id="gymWoStart" style="margin-top:12px">Start together 🏋️</button></div>`;
    return `<div class="glass gy-wo run" id="gymWo"><div class="gy-k" id="gymWoK">7-minute couple workout</div><div class="wm" id="gymWoE">⏱️</div><div class="wn" id="gymWoN"></div>
      <div class="wd" id="gymWoD"></div><div class="wt" id="gymWoT"></div><div class="wp"><i id="gymWoP"></i></div><div class="wl" id="gymWoL"></div>
      <button class="link" id="gymWoStop">Stop workout</button></div>`;
  }

  function stopTick() { clearInterval(tick); tick = null; }
  function step() {
    const v = lastV; if (!v || !v.wo || !$('gymWoT')) return stopTick();
    const t = (Date.now() + skew - v.wo.at) / 1000, T = woTotal(v), per = v.move + v.rest;
    let e, name, desc, left, label, idx;
    if (t < 0) { idx = -1; e = '⏳'; name = 'Get ready'; desc = `First up: ${v.moves[0][1]}. Water nearby, phone propped up.`; left = Math.ceil(-t); label = 'Starting together…'; }
    else if (t >= T) {
      idx = 99; e = '🏆'; name = 'You did it, together'; desc = 'Seven minutes, all yours. High-five (real or virtual) and drink some water.'; left = 0; label = 'Done';
      if (doneSent !== v.wo.id && !v.wo.done) { doneSent = v.wo.id; post('workout/done', { id: v.wo.id }).then(r => { if (r && r.ok) { if (r.pts) toast(`+${r.pts} love points 💪`); route(); } }); }
      stopTick();
    } else {
      idx = Math.floor(t / per); const w = t - idx * per, m = v.moves[idx];
      if (w < v.move) { e = m[0]; name = m[1]; desc = m[2]; left = Math.ceil(v.move - w); label = `Move ${idx + 1} of ${v.moves.length}`; }
      else { const nx = v.moves[idx + 1]; e = '🫧'; name = 'Breathe'; desc = `Next: ${nx[1]}`; left = Math.ceil(per - w); label = 'Quick breather'; idx += .5; }
    }
    if (idx !== cue) { if (cue !== -2) { try { play(idx === 99 ? 'win' : Number.isInteger(idx) && idx >= 0 ? 'spark' : 'tap', .5); haptic && haptic(idx === 99 ? [40, 60, 40] : 30); } catch (er) {} if (idx === 99) try { confetti(60); } catch (er) {} } cue = idx; }
    setT($('gymWoE'), e); setT($('gymWoN'), name); setT($('gymWoD'), desc); setT($('gymWoT'), idx === 99 ? '7:00' : `0:${String(left).padStart(2, '0')}`); setT($('gymWoL'), label);
    $('gymWoP').style.width = Math.max(0, Math.min(100, 100 * t / T)) + '%';
    const st = $('gymWoStop'); if (st) st.textContent = idx === 99 ? '' : 'Stop workout'; if (st) st.hidden = idx === 99;
  }
  function startTick() { if (!tick) { cue = -2; step(); tick = setInterval(step, 250); } }

  function draw(s) {
    const v = V(s), box = $('gymBody'); if (!v || !box) return;
    lastV = v; skew = v.now - Date.now();
    if (!s.partner) { setH(box, '<div class="glass"><p class="muted">The gym opens once you\'re paired. Training\'s better with a buddy.</p></div>'); return; }
    setH(box, weekHtml(v, s) + woHtml(v));
    box.querySelectorAll('[data-gpick]').forEach(b => b.addEventListener('click', async () => {
      const r = await post('pick', { i: +b.dataset.gpick }); if (!r) return;
      if (r.ok) { play('check', .6); haptic && haptic(20); } else if (r.error === 'locked') toast('Someone already checked in this week, so the challenge is set 💪');
      route();
    }));
    const ck = $('gymCheck'); if (ck) ck.addEventListener('click', async () => {
      ck.disabled = true; const r = await post('checkin'); if (!r) return;
      if (r.won) { play('win'); confetti(120); toast(`You both did it! +${v.reward} love points each 🏆`); }
      else if (r.ok) { play('coin', .7); haptic && haptic(25); toast(r.n >= v.pick.goal ? 'Goal hit! Anything extra is a bonus 💪' : 'Checked in. Look at you go ✨'); }
      else if (r.error === 'already') toast('Already checked in today. Rest is training too 💗');
      route();
    });
    const ch = $('gymCheer'); if (ch) ch.addEventListener('click', async () => {
      ch.disabled = true; const r = await post('cheer'); if (!r) return;
      if (r.ok) { play('spark', .7); haptic && haptic([20, 40, 20]); toast(`Cheer sent to ${nm(s).them} 💪`); }
      else if (r.error === 'cheer-wait') toast(`Easy, coach 😄 Next cheer in ${Math.ceil(r.wait / 60)} min`);
      else if (r.error === 'cheer-max') toast('Three cheers today already. They know you\'re in their corner 💗');
      route();
    });
    const sw = $('gymSwap'); if (sw) sw.addEventListener('click', () => { const p = v.pick; setH(box, weekHtml({ ...v, pick: null }, s) + woHtml(v)); box.querySelectorAll('[data-gpick]').forEach(b => { if (+b.dataset.gpick === p.i) b.classList.add('on'); b.addEventListener('click', async () => { await post('pick', { i: +b.dataset.gpick }); route(); }); }); });
    const ws = $('gymWoStart'); if (ws) ws.addEventListener('click', async () => {
      ws.disabled = true; const r = await post('workout'); if (r && r.ok) { play('tap'); toast('Starting in 10 seconds on both phones 🏋️'); } route();
    });
    const wst = $('gymWoStop'); if (wst) wst.addEventListener('click', async () => {
      if (!(await ask('Stop the workout?', 'It stops for both of you. Whatever you did still counts 💗', 'Stop', 'Keep going'))) return;
      stopTick(); await post('workout/stop'); route();
    });
    if (v.wo) startTick(); else stopTick();
  }
  function home(s) {
    const v = V(s); if (!v || !s.partner) return roomDot('gym', false);
    // cheers received: show once, even when the push was skipped because they were online
    const raw = localStorage.getItem('sdl-gymCheer'), seen = +raw || 0;
    if (raw === null || v.cheer.got > seen) { localStorage.setItem('sdl-gymCheer', String(v.cheer.got)); if (raw !== null) { toast(`💪 ${nm(s).them} says: you've got this!`); try { play('spark', .6); } catch (e) {} } }
    roomDot('gym', !!(v.wo && !v.wo.done && Date.now() + (v.now - Date.now()) < v.wo.at + woTotal(v) * 1000) || !v.pick || (!!v.pick && !v.todayMe && !v.won));
  }
  addRoom({ key: 'gym', name: 'Gym', sub: 'Train together', emoji: '🏋️', hue: 20,
    html: `<h2 class="gy-h">The Gym 🏋️</h2><p class="gy-sub">Train together, even apart. Every body, every pace.</p><div id="gymBody"></div>`,
    onClose() { stopTick(); }, draw, home });
})();
