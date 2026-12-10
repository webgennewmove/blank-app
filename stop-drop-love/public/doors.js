// Lit doors: every room door on home says what's waiting inside, worked out from `state` alone (no extra requests).
// A door with something for you glows softly. The app icon badge counts what's waiting (where the browser supports it).
// Rooms added with addRoom() write their own subtitle via home(state); we leave those alone.
(() => {
  const css = `
.door.lit::after { content: ''; position: absolute; inset: -1px; border-radius: inherit; pointer-events: none;
  box-shadow: 0 0 0 1px hsl(var(--hue) 95% 80% / .55), 0 0 22px 2px hsl(var(--hue) 95% 66% / .55), inset 0 0 18px hsl(var(--hue) 95% 75% / .22);
  opacity: .55; animation: doorGlow 2.8s ease-in-out infinite; }
.door.feat.lit::after { box-shadow: 0 0 0 1px rgba(255,190,225,.6), 0 0 30px 4px rgba(255,92,160,.55), inset 0 0 24px rgba(255,170,215,.2); }
.door.lit .qi { animation: doorLamp 2.8s ease-in-out infinite; }
.door.lit .ds { color: #ffe3b0; font-weight: 600; }
.door.feat.lit .ds { color: #ffe3b0; }
.door .ds.dsw { animation: dsIn .45s var(--spring, cubic-bezier(.3,1.4,.5,1)) both; }
@keyframes doorGlow { 0%, 100% { opacity: .35; } 50% { opacity: .95; } }
@keyframes doorLamp { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.06); } }
@keyframes dsIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .door.lit::after { animation: none; opacity: .8; } .door.lit .qi, .door .ds.dsw { animation: none; } }`;
  document.head.insertAdjacentHTML('beforeend', `<style id="doorsCss">${css}</style>`);

  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const DEF = {};   // the door's original subtitle, restored when nothing is going on
  let lastBadge = -1;

  function setDoor(id, text, lit) {
    const b = document.getElementById(id); if (!b) return;
    const ds = b.querySelector('.ds'); if (!ds) return;
    if (!(id in DEF)) DEF[id] = ds.textContent;
    const t = text || DEF[id];
    if (ds.textContent !== t) { ds.textContent = t; ds.classList.remove('dsw'); void ds.offsetWidth; ds.classList.add('dsw'); }
    b.classList.toggle('lit', !!lit);
  }

  function letters(s) {
    const now = Date.now(), L = (s.letters || []).filter(x => !x.mine && !x.openedAt);
    const ready = L.filter(x => !x.unlockAt || x.unlockAt <= now).length;
    if (ready) return [`💌 ${ready} sealed for you`, true, ready];
    const next = L.filter(x => x.unlockAt > now).sort((a, b) => a.unlockAt - b.unlockAt)[0];
    if (next) { const m = Math.max(1, Math.round((next.unlockAt - now) / 60000)); return [`Opens in ${m < 60 ? plural(m, 'min', 'min') : m < 2880 ? plural(Math.round(m / 60), 'hour', 'hours') : plural(Math.round(m / 1440), 'day', 'days')}`, false, 0]; }
    const sent = (s.letters || []).filter(x => x.mine && !x.openedAt).length;
    return sent ? [`${plural(sent, 'letter', 'letters')} with ${s.partner.name}`, false, 0] : [null, false, 0];
  }

  function games(s) {
    if (typeof GAMES === 'undefined' || typeof badge !== 'function') return [null, false, 0];
    const hot = GAMES.filter(g => { try { return badge(g.k, s)[1]; } catch (e) { return false; } });
    if (!hot.length) return [null, false, 0];
    const g = hot[0], b = badge(g.k, s)[0];
    const what = g.k === 'c4' ? 'Your move in' : /pick/i.test(b) ? 'Your pick in' : /judge/i.test(b) ? 'Judge them in' : /yes/i.test(b) ? 'Say yes in' : 'Your turn in';
    return [hot.length > 1 ? `${plural(hot.length, 'game', 'games')} need you` : `${what} ${g.t}`, true, hot.length];
  }

  function garden(s) {
    const G = s.loops && s.loops.garden; if (!G) return [null, false, 0];
    if (G.pend) return ['🌷 Ready to bloom', true, 1];
    if (!G.mine) return [G.wilt ? 'Wilting 🥀 water me' : 'Thirsty 💧', true, 1];
    if (!G.theirs) return [`Waiting for ${s.partner.name} 💧`, false, 0];
    return [G.toBloom ? `${G.toBloom} to bloom` : 'In full bloom', false, 0];
  }

  function missions(s) {
    const M = s.loops && s.loops.missions; if (!M || !M.list) return [null, false, 0];
    const confirm = M.list.filter(x => x.claim === 'them' && !x.done).length;
    if (confirm) return [`${s.partner.name} says done. Confirm?`, true, confirm];
    const left = M.list.filter(x => !x.done).length;
    return [left ? `${left} left this week` : 'All done 🏅', false, 0];
  }

  function map(s) {
    const P = s.loops && s.loops.map; if (!P) return [null, false, 0];
    if (P.pending) return ['Your reveal is waiting 👀', true, 1];
    const fresh = Math.max(0, (P.theirsN || 0) - (P.known || 0));
    if (fresh) return [`${plural(fresh, 'new question', 'new questions')}`, true, 1];
    if (!P.filled) return ['Fill in yours first', false, 0];
    return P.theirsN ? [`You know ${P.pct}%`, false, 0] : [null, false, 0];
  }

  function us(s) {
    const n = (s.memories || []).length, nx = typeof usDoorText === 'function' ? usDoorText(s) : null;   // next-time countdown wins
    return [nx || (n ? plural(n, 'memory', 'memories') : null), false, 0];
  }

  function arcade(s) {
    const A = s.arcade; if (!A) return [null, false, 0];
    const M = A.match, them = s.partner.name, needs = typeof arcNeeds === 'function' ? arcNeeds(A) : false;
    const nm = M && ((A.games || []).find(g => g.k === M.game) || {}).name;
    if (M && M.state === 'play' && needs) return [M.pong ? `Your throw in ${nm || 'Cup Pong'}` : M.by === 'them' ? `${them} challenged you${nm ? ` to ${nm}` : ''}` : `Play your round${nm ? ` of ${nm}` : ''}`, true, 1];
    const owe = (A.forfeits || []).filter(f => !f.paid && f.owes === 'me').length;
    if (owe) return [owe > 1 ? `You owe ${owe} forfeits 🫣` : 'You owe a forfeit 🫣', true, 1];
    if (M && M.state === 'play') return [`Waiting on ${them}${nm ? ` · ${nm}` : ''}`, false, 0];
    const owed = (A.forfeits || []).filter(f => !f.paid && f.owes === 'them').length;
    if (owed) return [`${them} owes you ${owed > 1 ? owed + ' forfeits' : 'a forfeit'} 😏`, false, 0];
    return [null, false, 0];
  }

  const DOORS = [['letBtn', letters], ['playBtn', games], ['gardenBtn', garden], ['misBtn', missions], ['mapBtn', map], ['usBtn', us], ['arcBtn', arcade]];

  window.drawDoors = function (s) {
    if (!s || !s.partner) return;
    let n = 0;
    for (const [id, fn] of DOORS) {
      let r; try { r = fn(s); } catch (e) { console.error('door', id, e); continue; }
      setDoor(id, r[0], r[1]); if (r[1]) n += r[2] || 1;
    }
    if (n !== lastBadge && 'setAppBadge' in navigator) {
      lastBadge = n;
      try { (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch (e) {}
    }
  };
})();
