// Stop, Drop & Love · Today at the centre. Classic script: shares globals ($, api, state, route, play, haptic, toast, confetti, esc, store) with index.html.
// The day's programme arrives with /api/state (state.daily); the only request here is posting today's challenge.
(() => {
  const css = `
#dailyCard { margin-top: 14px; text-align: left; overflow: hidden; }
#dailyCard .dtop { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
#dailyCard .dtheme { font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: var(--gold); }
#dailyCard .dgreet { font: italic 500 19px/1.3 'Cormorant Garamond', serif; margin: 8px 0 2px; }
#dailyCard .drule { font-size: 13px; line-height: 1.5; color: var(--muted); padding: 10px 12px; border-radius: 16px; background: rgba(0,0,0,.2); box-shadow: inset 0 0 0 1px rgba(255,255,255,.08); margin: 10px 0 12px; }
#dailyCard .drule b { color: var(--ink); font-weight: 600; }
#dailyCard .dch { border-radius: 22px; padding: 14px; background: linear-gradient(160deg, rgba(255,217,168,.12), rgba(255,143,184,.08)); box-shadow: inset 0 0 0 1px rgba(255,217,168,.22); }
#dailyCard .dct { display: flex; gap: 12px; align-items: flex-start; }
#dailyCard .dct > div { min-width: 0; flex: 1; }
#dailyCard .dce { flex: 0 0 auto; width: 36px; text-align: center; font-size: 30px; line-height: 1; filter: drop-shadow(0 4px 10px rgba(255,143,184,.4)); }
#dailyCard .dch h4 { font: 600 22px/1.15 'Cormorant Garamond', serif; margin: 0 0 4px; }
#dailyCard .dch p { margin: 0; font-size: 14px; line-height: 1.5; }
#dailyCard .dmeta { font-size: 11.5px; color: var(--muted); margin-top: 8px; display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
#dailyCard .dwho { display: inline-flex; align-items: center; gap: 5px; } #dailyCard .dwho i { width: 9px; height: 9px; border-radius: 9px; background: rgba(255,255,255,.2); display: inline-block; }
#dailyCard .dwho i.on { background: var(--gold); box-shadow: 0 0 10px rgba(255,217,168,.8); }
#dailyCard .dform { display: grid; gap: 8px; margin-top: 12px; }
#dailyCard .dans { margin-top: 12px; display: grid; gap: 8px; }
#dailyCard .dans div { padding: 10px 12px; border-radius: 14px; background: rgba(0,0,0,.22); font-size: 14px; line-height: 1.45; }
#dailyCard .dans small { display: block; font-size: 10.5px; letter-spacing: .12em; text-transform: uppercase; color: var(--gold); margin-bottom: 2px; }
#dailyCard .dwait { font-size: 13px; color: var(--muted); margin-top: 12px; }
#dailyCard .dcele { margin-top: 12px; text-align: center; padding: 14px 12px; border-radius: 18px; color: #2a0f24;
  background: linear-gradient(180deg, #ffe8c9, #ffb3cf); box-shadow: 0 4px 0 rgba(0,0,0,.25), 0 0 26px rgba(255,170,200,.5); }
#dailyCard .dcele b { display: block; font: 600 22px/1.2 'Cormorant Garamond', serif; } #dailyCard .dcele span { font-size: 13px; }
#dailyCard .dcele.pop { animation: pop .7s cubic-bezier(.3,1.8,.5,1); }
#dailyCard .dgame { display: flex; width: 100%; align-items: center; gap: 12px; margin-top: 12px; min-height: 56px; padding: 10px 14px; border: 0; border-radius: 18px; cursor: pointer; text-align: left; color: var(--ink);
  font: inherit; background: rgba(255,255,255,.07); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
#dailyCard .dgame:active { transform: scale(.98); }
#dailyCard .dgame .ge { font-size: 26px; } #dailyCard .dgame b { display: block; font-size: 14.5px; } #dailyCard .dgame small { color: var(--muted); font-size: 12px; }
#dailyCard .dx2 { margin-left: auto; font: 700 13px 'Inter', sans-serif; color: #2a0f24; padding: 5px 9px; border-radius: 99px; background: linear-gradient(180deg, #ffe8c9, #ffc06e); }
@media (prefers-reduced-motion: reduce) { #dailyCard .dcele.pop { animation: none; } }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const hello = n => { const h = new Date().getHours(); return `${h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}, ${esc(n)}.`; };
  let busy = false;

  window.drawDaily = s => {
    const el = $('dailyCard'), D = s && s.daily; if (!el) return;
    if (!D || !s.partner) { el.hidden = true; return; }
    if (document.activeElement && document.activeElement.id === 'dlNote') return;   // don't wipe what they're typing
    const key = JSON.stringify([D, s.me.name, s.partner.name]); if (el.dataset.k === key) return; el.dataset.k = key; el.hidden = false;
    const them = esc(s.partner.name), C = D.ch, both = D.mine && D.theirs;
    let h = `<div class="dtop"><span class="dtheme">Today at the centre</span><span class="chip" style="margin:0">${D.theme.e} ${esc(D.theme.name)}</span></div>
      <p class="dgreet">${hello(s.me.name)} ${esc(D.greet).replace(/\{them\}/g, them)}</p>
      <div class="drule"><b>House rule.</b> ${esc(D.theme.rule)}</div>
      <div class="dch"><div class="dct"><span class="dce">${C.e}</span><div><h4>${esc(C.t)}</h4><p>${esc(C.d)}</p></div></div>
      <div class="dmeta"><span>⏱ 2 minutes · both of you · +${D.pts} each</span><span class="dwho"><i class="${D.mine ? 'on' : ''}"></i>You</span><span class="dwho"><i class="${D.theirs ? 'on' : ''}"></i>${them}</span></div>`;
    if (!D.mine) h += `<div class="dform"><input class="field" id="dlNote" maxlength="160" placeholder="${esc(C.ask.replace(/[:…]$/, ''))}… (optional)" aria-label="${esc(C.ask)}">
      <button class="btn wide" id="dlDone">${D.theirs ? `Done. Show me ${them}'s 👀` : 'We did it ✓'}</button></div>
      ${D.theirs ? `<p class="dwait">${them} has done theirs. Their answer unlocks the moment you post yours.</p>` : ''}`;
    else {
      h += `<div class="dans"><div><small>You</small>${esc(D.mine.note || 'Done ✅')}</div>${D.theirs ? `<div><small>${them}</small>${esc(D.theirs.note || 'Done ✅')}</div>` : ''}</div>`;
      if (!D.theirs) h += `<p class="dwait">Yours is in. ${them} sees it once they've done theirs. No rush: it's here all day.</p>`;
    }
    const fresh = both && D.paid && store.get('dailyCele', '') !== D.day;
    if (both && D.paid) h += `<div class="dcele${fresh ? ' pop' : ''}"><b>You both showed up ✨</b><span>+${D.pts} love points each · the garden grew a little${D.together > 1 ? ` · ${D.together} days done together` : ''}</span></div>`;
    h += `</div><button class="dgame" id="dlGame"><span class="ge">${D.game.e}</span><span><b>Game of the day: ${esc(D.game.name)}</b><small>Winner takes double the stake today</small></span><span class="dx2">×2</span></button>`;
    el.innerHTML = h;
    if (fresh) { store.set('dailyCele', D.day); setTimeout(() => { confetti(70); play('win', .7); haptic([60, 80, 120]); }, 250); }
    $('dlGame').onclick = () => { if (!window.openArcade) return; play('tap'); openArcade(); arcPick = D.game.k; drawArcade(true); };
    if ($('dlDone')) $('dlDone').onclick = async () => {
      if (busy) return; busy = true; $('dlDone').disabled = true; play('tap');
      const r = await api('/d/done', { day: D.day, note: ($('dlNote').value || '').trim() });
      busy = false;
      if (!r.ok) { $('dlDone').disabled = false; return toast(r.error === 'day' ? 'That day has passed. A new one is waiting 🌅' : 'Try again'); }
      if (!r.reward) { play('check', .6); toast(D.theirs ? 'Posted 💞' : `Posted. ${s.partner.name} gets a nudge 💌`); }
      $('dlNote').blur(); route();
    };
  };
})();
