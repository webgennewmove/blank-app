/* Their sky: the partner's local time and a tiny sky (dawn/day/dusk/night) beside their avatar,
   "you're X hours apart", and a gentle check before Drop now rings them in the middle of their night.
   Pure client-side: computed from state.partner.tz (minutes, as getTimezoneOffset). No server calls except
   the one save when you flip "late rings are fine by me". */
(() => {
  const css = `
.couple { position: relative; }
.skyb { position: absolute; width: 26px; height: 26px; border-radius: 50%; overflow: hidden; pointer-events: none; z-index: 2;
  box-shadow: 0 0 0 2px rgba(11,6,20,.9), 0 4px 10px rgba(0,0,0,.45); transition: background 1.2s ease; }
.skyb svg { display: block; width: 100%; height: 100%; }
.skyb .tw { animation: skyTw 2.8s ease-in-out infinite; }
.skyb .tw:nth-child(2n) { animation-delay: -1.3s; }
@keyframes skyTw { 50% { opacity: .25; } }
.skyline { margin-top: 4px; font-size: 13px; color: var(--muted); display: flex; align-items: center; justify-content: center; gap: 6px; flex-wrap: wrap; }
.skyline b { color: var(--gold); font-weight: 600; font-variant-numeric: tabular-nums; }
.skyline .sep { opacity: .45; }
.skyset { font-size: 13px; color: var(--muted); line-height: 1.5; }
.skyset b { color: var(--gold); font-weight: 600; }
@media (prefers-reduced-motion: reduce) { .skyb .tw { animation: none; } .skyb { transition: none; } }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const S = () => (typeof state !== 'undefined' && state) || null;   // index.html's `let state` (shared global, not on window)
  const P = () => (S() && S().partner) || null;
  const myTz = () => new Date().getTimezoneOffset();
  const theirDate = p => new Date(Date.now() - (p.tz || 0) * 60000);   // read with getUTC*
  const hourOf = p => { const d = theirDate(p); return d.getUTCHours() + d.getUTCMinutes() / 60; };
  const clock = p => { const d = theirDate(p), h = d.getUTCHours(); return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`; };
  const phase = h => h >= 5 && h < 7.5 ? 'dawn' : h >= 7.5 && h < 17.5 ? 'day' : h >= 17.5 && h < 20.5 ? 'dusk' : 'night';
  const EMO = { dawn: '🌅', day: '☀️', dusk: '🌇', night: '🌙' };
  const BG = { dawn: ['#3b2a6b', '#ff9a8b', '#ffd9a8'], day: ['#3d8fd6', '#7cc0f0', '#cfeaff'], dusk: ['#3a1f63', '#c2508a', '#ff9d7a'], night: ['#070a24', '#141a4a', '#2a1f5c'] };
  const apart = p => { const m = Math.abs((p.tz || 0) - myTz()), h = Math.floor(m / 60), r = m % 60;
    return r === 30 ? `${h || ''}½ hours` : r ? `${h}h ${r}m` : `${h} hour${h === 1 ? '' : 's'}`; };
  const ahead = p => (p.tz || 0) < myTz();

  function skySvg(h) {   // 26x26: gradient sky, the sun or moon riding an arc, stars at night
    const ph = phase(h), [a, b, c] = BG[ph], day = h >= 6 && h < 18;
    const t = day ? (h - 6) / 12 : ((h - 18 + 24) % 24) / 12, x = 4 + t * 18, y = 21 - Math.sin(t * Math.PI) * 14;
    const orb = day
      ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="#fff3c4"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5" fill="#ffe08a" opacity=".35"/>`
      : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.8" fill="#fdf3dc"/><circle cx="${(x + 1.8).toFixed(1)}" cy="${(y - 1.2).toFixed(1)}" r="3.3" fill="${b}"/>`;
    const stars = ph === 'night' ? [[5, 6], [19, 5], [13, 9], [21, 13], [8, 13]].map(([sx, sy]) => `<circle class="tw" cx="${sx}" cy="${sy}" r=".7" fill="#fff"/>`).join('') : '';
    return `<svg viewBox="0 0 26 26" aria-hidden="true"><defs><linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>
      <rect width="26" height="26" fill="url(#skyG)"/>${stars}${orb}<rect y="22" width="26" height="4" fill="rgba(11,6,20,.55)"/></svg>`;
  }

  let lastKey = '';
  function draw() {
    const p = P(), home = document.getElementById('vHome'); if (!home) return;
    let badge = document.getElementById('skyBadge'), line = document.getElementById('skyLine');
    if (!p || p.demo) { if (badge) badge.hidden = true; if (line) line.hidden = true; return; }
    const av = document.getElementById('avThem'), couple = av && av.parentElement;
    if (!badge && couple) { badge = document.createElement('div'); badge.className = 'skyb'; badge.id = 'skyBadge'; badge.setAttribute('role', 'img'); couple.appendChild(badge); }
    if (!line) { const pres = document.getElementById('presence'); if (!pres) return; line = document.createElement('div'); line.className = 'skyline'; line.id = 'skyLine'; pres.insertAdjacentElement('afterend', line); }
    const h = hourOf(p), ph = phase(h), diff = (p.tz || 0) !== myTz(), name = p.name, tm = clock(p);
    const key = [name, tm, ph, diff, p.tz, myTz()].join('|');
    if (badge && av) { badge.hidden = false; badge.style.left = (av.offsetLeft + av.offsetWidth - 20) + 'px'; badge.style.top = (av.offsetTop + av.offsetHeight - 20) + 'px'; }
    if (key === lastKey) return; lastKey = key;
    if (badge) { badge.innerHTML = skySvg(h); badge.setAttribute('aria-label', `${tm} for ${name}`); badge.title = `${tm} for ${name}`; }
    line.hidden = !diff;
    if (diff) line.innerHTML = `<span><b>${tm}</b> for ${esc(name)} ${EMO[ph]}</span><span class="sep">·</span><span>you're ${apart(p)} apart</span>`;
    drawSettings();
  }

  function drawSettings() {   // a quiet line + one switch inside the Quiet hours card
    const qOn = document.getElementById('qOn'), card = qOn && qOn.closest('.glass'); if (!card || !S()) return;
    let box = document.getElementById('skySet');
    if (!box) {
      box = document.createElement('div'); box.id = 'skySet'; box.className = 'stack'; box.style.gap = '10px';
      box.innerHTML = `<label class="setrow"><span>Late rings are fine by me</span><input type="checkbox" class="switch" id="skyAny"></label><p class="skyset" id="skyApart"></p>`;
      card.appendChild(box);
      document.getElementById('skyAny').addEventListener('change', async e => {
        const on = e.target.checked, r = await api('/settings', { anyTime: on });
        if (!r.ok) { e.target.checked = !on; return toast("Couldn't save that. Check your connection."); }
        if (state.settings) state.settings.anyTime = on;
        toast(on ? 'Ring away 💗 they won\'t be asked first, even at 3am' : 'Got it. Late-night rings get a gentle "are you sure?"');
      });
    }
    const any = document.getElementById('skyAny'); if (document.activeElement !== any) any.checked = !!(state.settings && state.settings.anyTime);
    const p = P(), ap = document.getElementById('skyApart');
    if (!p || p.demo) { ap.hidden = true; return; }
    const diff = (p.tz || 0) !== myTz(); ap.hidden = false;
    ap.innerHTML = diff
      ? `It's <b>${clock(p)}</b> for ${esc(p.name)} ${EMO[phase(hourOf(p))]}. You're ${apart(p)} apart; they're ${ahead(p) ? 'ahead of' : 'behind'} you. Unless this is on, ${esc(p.name)} gets a gentle check before ringing you between 11pm and 7am your time.`
      : `You share a sky with ${esc(p.name)} ${EMO[phase(hourOf(p))]}. If you're ever apart, unless this is on, ${esc(p.name)} gets a gentle check before ringing you between 11pm and 7am your time.`;
  }

  // before Drop now: 1 = go ahead, 2 = asked and they said ring anyway (send force), 0 = don't ring
  window.skyGuard = async () => {
    const p = P(); if (!p || p.demo) return 1;
    const quiet = !!(state.settings && state.settings.partnerQuiet), h = hourOf(p), late = h >= 23 || h < 7;
    // same clock as you: you already know it's late, so only quiet hours ask (long-distance is where this saves a 3am wake-up)
    if (!quiet && (!late || p.anyTime || (p.tz || 0) === myTz())) return 1;
    const name = esc(p.name), tm = clock(p), q = state.settings.partnerQuietTo;
    const go = quiet
      ? await ask(`It's ${tm} for ${p.name} 🌙`, `${name} is in quiet hours${q ? ` until ${esc(q)}` : ''}. Ring anyway? If they miss it, it won't cost them points.`, 'Ring anyway', 'Let them be')
      : await ask(`It's ${tm} for ${p.name}. Ring anyway?`, `${EMO[phase(h)]} They might be fast asleep. A 💭 <b>Thinking of you</b> is the softer option.`, 'Ring anyway 📞', 'Let them sleep');
    return go ? 2 : 0;
  };

  const orig = window.render;
  if (typeof orig === 'function') window.render = function (s) { const out = orig.apply(this, arguments); try { draw(); } catch (e) {} return out; };
  setInterval(() => { if (!document.hidden) draw(); }, 30000);   // the clock moves; nothing here talks to the server
  window.addEventListener('resize', () => { lastKey = ''; draw(); });
  if (S()) draw();
})();
