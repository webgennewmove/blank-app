// Stop, Drop & Love · the Bar 🍸 "Both Yes". Classic script sharing index.html globals ($, api, state, route, play, haptic, toast, confetti, esc, ask).
// Each of you privately swipes cards yes / maybe / no. Only mutual yes (and yes + maybe) is ever shown; never a no, never a single answer.
// Server: src/room-bar.js (POST /r/bar/answer|seen|add|unadd|plan, state.rooms.bar). One swipe = one request; nothing polls.
(() => {
  const CAT = {
    sweet: { e: '🍓', n: 'Sweet', h: 340 }, out: { e: '🌃', n: 'Out & about', h: 260 }, play: { e: '🎲', n: 'Playful', h: 200 },
    flirt: { e: '💋', n: 'Flirty', h: 320 }, spicy: { e: '🌶️', n: 'Spicy', h: 8 },
  };
  // The house deck. Ids are stored answers: never renumber, only append.
  const DECK = [
    ['sw01', 'sweet', 'Breakfast in bed, made badly with love', 'Burnt toast counts. The tray is mandatory.'],
    ['sw02', 'sweet', 'A night of our old photos with a bottle of wine', 'Narrate every picture like a nature documentary.'],
    ['sw03', 'sweet', 'Write each other a letter to open in a year', 'Seal it. Hide it. Forget it. Cry later.'],
    ['sw04', 'sweet', 'Cook the meal from our first date', 'Or our best guess at it.'],
    ['sw05', 'sweet', 'A no-phones evening, just us and candles', 'Phones go in a drawer at 8. First one to check does the dishes.'],
    ['sw06', 'sweet', 'Slow dance in the kitchen to "our song"', 'Socks on the floor, lights low.'],
    ['sw07', 'sweet', 'Make a playlist for each other and swap', 'Twelve songs that sound like how you feel about them.'],
    ['sw08', 'sweet', 'A blanket fort movie night', 'Fairy lights, snacks inside, no adults allowed.'],
    ['sw09', 'sweet', 'Read to each other before sleep', 'A chapter each. Silly voices encouraged.'],
    ['sw10', 'sweet', 'A long hug at the door every time one of us comes home', 'Twenty seconds minimum. Bags down first.'],
    ['sw11', 'sweet', 'Plant something together and name it', 'Watch it grow. Blame each other if it dies.'],
    ['sw12', 'sweet', 'Tell each other three things we never said out loud', 'Small or huge. Kind only.'],
    ['sw13', 'sweet', 'Recreate our very first photo together', 'Same pose, same faces, years later.'],
    ['ou01', 'out', 'A sunrise date with coffee in a flask', 'Alarm at an ungodly hour. Worth it.'],
    ['ou02', 'out', 'Pretend to be strangers meeting in a bar', 'New names, new backstories, same chemistry.'],
    ['ou03', 'out', 'A surprise day trip: one plans, the other just packs', 'Destination revealed at the station.'],
    ['ou04', 'out', 'Dress up for a fancy dinner on a random Tuesday', 'For no reason except each other.'],
    ['ou05', 'out', 'A cooking class together', 'Pasta, sushi or dumplings. Flour fights allowed.'],
    ['ou06', 'out', 'Stargazing somewhere properly dark', 'Blanket, hot chocolate, make up our own constellations.'],
    ['ou07', 'out', 'Go dancing, even if we are terrible', 'Salsa, a club, a wedding band. Commit to it.'],
    ['ou08', 'out', 'A weekend away with no plans at all', 'Sleep in. Wander. Eat when hungry.'],
    ['ou09', 'out', 'Karaoke duet, chosen by the other person', 'No vetoes. Full performance.'],
    ['ou10', 'out', 'A picnic with only food we have never tried', 'International aisle roulette.'],
    ['ou11', 'out', '£20 charity shop challenge: dress each other', 'Then wear it to dinner.'],
    ['ou12', 'out', 'Swim in the sea, a lake, or the rain', 'Something a little cold and a little wild.'],
    ['ou13', 'out', 'Go back to the place we first met', 'Tell each other what we were really thinking.'],
    ['pl01', 'play', 'A blindfolded taste test', 'Chocolate, fruit, something sour. Guess or pay a forfeit.'],
    ['pl02', 'play', 'Strip-free "Truth or Kiss" on the sofa', 'Every dodged truth costs a kiss. Choose wisely.'],
    ['pl03', 'play', 'Draw each other’s portrait in five minutes', 'Hang the worst one on the fridge.'],
    ['pl04', 'play', 'A pillow fight with an actual referee (the cat?)', 'Best of three. Winner picks dinner.'],
    ['pl05', 'play', 'Swap phones for an hour', 'Nothing to hide. Lots to tease.'],
    ['pl06', 'play', 'A whole evening speaking only in accents', 'First to break character makes tea.'],
    ['pl07', 'play', 'Build a bucket list for the next five years', 'Ten each. Star the overlaps.'],
    ['pl08', 'play', 'A bath with bubbles, candles and a ridiculous playlist', 'Rubber duck optional.'],
    ['pl09', 'play', 'A cocktail night where we invent one named after us', 'Taste-test, rename, repeat.'],
    ['pl10', 'play', 'Role swap: plan the other person’s perfect day', 'From breakfast to bedtime.'],
    ['pl11', 'play', 'A dare jar we both fill and draw from weekly', 'Kind dares, brave dares, silly dares.'],
    ['pl12', 'play', 'Couples yoga, with lots of falling over', 'Trust exercises, but wobbly.'],
    ['pl13', 'play', '"Yes Day": one of us says yes to everything (within reason)', 'Rules agreed before sunrise.'],
    ['fl01', 'flirt', 'Leave a lipstick note on the mirror', 'Something that makes them grin while brushing their teeth.'],
    ['fl02', 'flirt', 'Send a voice note describing what I’d do if I were there', 'Whispered. At an inconvenient time.'],
    ['fl03', 'flirt', 'A slow, lazy make-out session with nowhere to be', 'Like teenagers. No skipping ahead.'],
    ['fl04', 'flirt', 'Flirt with each other across a crowded room', 'Pretend we just noticed each other.'],
    ['fl05', 'flirt', 'Wear something the other picked out', 'Under or over. Their choice, your call.'],
    ['fl06', 'flirt', 'A long kiss goodbye every single morning', 'Not a peck. A proper one.'],
    ['fl07', 'flirt', 'Hide a cheeky note in their pocket or bag', 'Found at the worst (best) moment.'],
    ['fl08', 'flirt', 'Get ready together for a night out', 'Zip each other up. Make each other late.'],
    ['fl09', 'flirt', 'A compliment war: whoever runs out first loses', 'Specific ones only. No "you’re nice".'],
    ['fl10', 'flirt', 'Hold hands under the table at dinner with friends', 'Our little secret all evening.'],
    ['fl11', 'flirt', 'Recreate our first kiss, exactly as it was', 'Where we stood. What we said. Better this time.'],
    ['fl12', 'flirt', 'Send a photo that says "come home"', 'Tasteful. Suggestive. Your rules.'],
    ['fl13', 'flirt', 'A dance that is just for them, in the living room', 'Lights low, one song, no laughing (lots of laughing).'],
    ['sp01', 'spicy', 'A slow massage with warm oil, no rushing', 'Twenty minutes each. Say what feels good.'],
    ['sp02', 'spicy', 'Tell each other one fantasy, no judgement', 'Just say it out loud. Doing it is a separate yes.'],
    ['sp03', 'spicy', 'Blindfold play: one of us leads, the other trusts', 'Safe word agreed first. Go slow.'],
    ['sp04', 'spicy', 'Shower together, unhurried', 'Hot water, wandering hands, no clock.'],
    ['sp05', 'spicy', 'A night of lingerie or something new to wear', 'A reveal worth waiting for.'],
    ['sp06', 'spicy', '"Tell me what you want" in full sentences', 'Out loud, eyes open. Brave is sexy.'],
    ['sp07', 'spicy', 'A hotel night just for us', 'Room service, robes, a do-not-disturb sign.'],
    ['sp08', 'spicy', 'Tease all day by message, pay off at night', 'Build it up from breakfast.'],
    ['sp09', 'spicy', 'Kiss somewhere new on each other', 'Map the territory. Take notes.'],
    ['sp10', 'spicy', 'A game where the winner gives instructions', 'Cards, dice, darts. Loser follows (within agreed lines).'],
    ['sp11', 'spicy', 'Candlelit evening with an ice cube and a feather', 'Hot and cold, soft and slow.'],
    ['sp12', 'spicy', 'Undress each other slowly, no talking', 'Eye contact only. Harder than it sounds.'],
    ['sp13', 'spicy', 'Set a mood with a "yes, no, maybe" chat about new things', 'A talk first, a try later. Every no is respected.'],
  ].map(([id, cat, t, s]) => ({ id, cat, t, s }));
  const byId = Object.fromEntries(DECK.map(c => [c.id, c]));

  const css = `
#scBar .bhead { text-align: center; }
#scBar .bhead h2 { font: 700 30px/1.1 'Inter', sans-serif; letter-spacing: -.03em; }
#scBar .bhead h2 span { color: var(--rose); }
#scBar h3 { font: 700 19px/1.2 'Inter', sans-serif; letter-spacing: -.02em; }
#scBar .btabs { display: flex; gap: 6px; padding: 5px; border-radius: 999px; background: rgba(0,0,0,.25); box-shadow: inset 0 0 0 1px rgba(255,255,255,.1); margin: 14px 0 0; }
#scBar .btabs button { flex: 1; min-height: 44px; border: 0; border-radius: 999px; background: none; color: var(--muted); font: 600 14px 'Inter', sans-serif; cursor: pointer; position: relative; }
#scBar .btabs button[aria-selected="true"] { color: #3b0d22; background: linear-gradient(180deg, #ffe2bd, #ff8fb8); box-shadow: 0 6px 18px rgba(255,143,184,.3); }
#scBar .btabs .dotn { top: 6px; right: 10px; }
#scBar .bchips { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding: 2px 0 6px; margin: 0 -4px; }
#scBar .bchips::-webkit-scrollbar { display: none; }
#scBar .bchips button { flex: 0 0 auto; min-height: 36px; padding: 0 12px; border-radius: 999px; border: 0; color: var(--ink); background: rgba(255,255,255,.07); box-shadow: inset 0 0 0 1px rgba(255,255,255,.12); font: 500 13px 'Inter', sans-serif; cursor: pointer; }
#scBar .bchips button.on { background: rgba(255,143,184,.14); box-shadow: inset 0 0 0 1px rgba(255,143,184,.6); color: var(--gold); }
#scBar .bstage { position: relative; height: 360px; margin: 8px 0 4px; perspective: 900px; }
#scBar .bcard { position: absolute; inset: 0; border-radius: 30px; padding: 22px 22px 20px; display: flex; flex-direction: column; text-align: left; touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab; will-change: transform;
  background: radial-gradient(120% 80% at 20% 0%, hsla(var(--h),90%,75%,.34), transparent 60%), linear-gradient(165deg, hsl(var(--h),45%,24%), #0b1028);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.4), inset 0 0 0 1px rgba(255,255,255,.12), 0 24px 50px rgba(0,0,0,.55); }
#scBar .bcard.under { transform: scale(.94) translateY(14px); opacity: .55; pointer-events: none; transition: transform .3s, opacity .3s; }
#scBar .bcard.fly { transition: transform .32s cubic-bezier(.3,.7,.4,1), opacity .32s; }
#scBar .bcard.back { transition: transform .4s cubic-bezier(.3,1.6,.5,1); }
#scBar .bcard .bcat { font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: var(--gold); display: flex; justify-content: space-between; gap: 8px; }
#scBar .bcard .bt { font: 700 27px/1.12 'Inter', sans-serif; letter-spacing: -.025em; margin: auto 0 10px; text-wrap: balance; overflow-wrap: anywhere; }
#scBar .bcard .bs { font-size: 14px; line-height: 1.45; color: var(--muted); }
#scBar .bcard .bsec { font: 600 13px 'Inter', sans-serif; color: var(--violet); margin-top: 6px; }
#scBar .bcard .bemo { position: absolute; right: 18px; bottom: 16px; font-size: 44px; opacity: .22; pointer-events: none; }
#scBar .stamp { position: absolute; top: 26px; padding: 6px 14px; border-radius: 12px; font: 800 22px 'Inter', sans-serif; letter-spacing: .08em; opacity: 0; pointer-events: none; border: 3px solid; }
#scBar .stamp.y { left: 18px; color: #7dffb0; transform: rotate(-12deg); }
#scBar .stamp.n { right: 18px; color: #ff8a8a; transform: rotate(12deg); }
#scBar .stamp.m { left: 50%; top: auto; bottom: 90px; color: var(--gold); transform: translateX(-50%); }
#scBar .bacts { display: flex; justify-content: center; align-items: center; gap: 18px; margin-top: 10px; }
#scBar .bact { width: 64px; height: 64px; border-radius: 50%; border: 0; cursor: pointer; font-size: 26px; display: grid; place-items: center; color: var(--ink); background: rgba(255,255,255,.08); box-shadow: inset 0 1px 0 rgba(255,255,255,.35), inset 0 0 0 1px rgba(255,255,255,.14), 0 10px 24px rgba(0,0,0,.35); transition: transform .3s cubic-bezier(.3,1.6,.5,1); }
#scBar .bact:active { transform: scale(.9); }
#scBar .bact.m { width: 52px; height: 52px; font-size: 20px; color: var(--gold); }
#scBar .bact.y { background: linear-gradient(180deg, #ffe2bd, #ff8fb8); color: #3b0d22; box-shadow: inset 0 1px 0 rgba(255,255,255,.8), 0 3px 0 #a8456f, 0 10px 24px rgba(255,143,184,.3); }
#scBar .bmeta { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--muted); margin-top: 8px; min-height: 44px; }
#scBar .bempty { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; padding: 20px; border-radius: 30px; background: rgba(0,0,0,.2); box-shadow: inset 0 0 0 1px rgba(255,255,255,.1); }
#scBar .bempty h3 { margin-bottom: 6px; }
#scBar .mlist { display: grid; gap: 10px; margin-top: 10px; }
#scBar .mrow { border-radius: 20px; padding: 14px; text-align: left; background: rgba(0,0,0,.22); box-shadow: inset 0 0 0 1px rgba(255,255,255,.1); }
#scBar .mrow.done { opacity: .7; }
#scBar .mrow.fresh { box-shadow: inset 0 0 0 1px rgba(255,143,184,.7), 0 0 24px rgba(255,143,184,.2); }
#scBar .mrow .mt { font: 600 17px/1.3 'Inter', sans-serif; letter-spacing: -.015em; }
#scBar .mrow .mtag { font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--gold); }
#scBar .mrow .mbtn { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px; align-items: center; }
#scBar .mrow .mbtn .btn.small { min-height: 44px; }
#scBar .msec { margin-top: 18px; text-align: left; }
#scBar textarea.field { min-height: 96px; padding: 12px 16px; resize: none; line-height: 1.4; }
#barReveal { position: fixed; inset: 0; z-index: 60; display: grid; place-items: center; padding: 24px; background: radial-gradient(circle at 50% 40%, rgba(199,125,255,.38), rgba(6,10,26,.94) 70%); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }
#barReveal .rin { width: min(100%, 380px); text-align: center; animation: barPop .6s cubic-bezier(.3,1.6,.5,1) both; }
#barReveal .rk { font-size: 12px; letter-spacing: .2em; text-transform: uppercase; color: var(--gold); }
#barReveal h2 { margin: 6px 0 14px; font: 700 28px/1.15 'Inter', sans-serif; letter-spacing: -.03em; }
#barReveal .rc { border-radius: 24px; padding: 16px; margin: 8px 0; background: rgba(255,255,255,.08); box-shadow: inset 0 0 0 1px rgba(255,143,184,.45); font: 600 19px/1.3 'Inter', sans-serif; }
#barReveal .rc small { display: block; font: 500 12px 'Inter', sans-serif; color: var(--gold); letter-spacing: .1em; text-transform: uppercase; margin-bottom: 4px; }
#barReveal .glasses { font-size: 54px; display: inline-block; animation: barClink 1.2s ease-in-out infinite; }
@keyframes barPop { from { transform: scale(.7) translateY(30px); opacity: 0; } }
@keyframes barClink { 50% { transform: rotate(-8deg) scale(1.08); } }
@media (prefers-reduced-motion: reduce) { #barReveal .rin, #barReveal .glasses { animation: none; } #scBar .bcard.fly { transition-duration: .12s; } }
`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);

  const html = `
<div class="glass bhead"><h2>Both <span>Yes</span> 🍸</h2>
  <p class="muted small" style="line-height:1.5">Swipe privately. Only things you <b>both</b> want are ever revealed. Your no's stay yours, forever.</p>
  <div class="btabs" role="tablist"><button id="barTabDeck" role="tab" aria-selected="true">Deck</button><button id="barTabMatch" role="tab" aria-selected="false">Matches <span id="barMatchN"></span></button><button id="barTabAdd" role="tab" aria-selected="false">Secret card</button></div>
</div>
<div class="glass" id="barDeck">
  <div class="bchips" id="barChips"></div>
  <div class="bstage" id="barStage"></div>
  <div class="bacts"><button class="bact n" id="barNo" aria-label="No">✕</button><button class="bact m" id="barMaybe" aria-label="Maybe">〜</button><button class="bact y" id="barYes" aria-label="Yes">♥</button></div>
  <div class="bmeta"><span id="barLeft"></span><button class="link" id="barUndo" hidden>Undo</button></div>
</div>
<div class="glass" id="barMatches" hidden></div>
<div class="glass stack" id="barAdd" hidden style="text-align:left">
  <h3>Slip a secret card in 🤫</h3>
  <p class="muted small" style="line-height:1.5">Something you'd love to do with them. It lands in their deck with no clue it's from you until they swipe. If they say yes, it's a match. If not, you'll never know they said no.</p>
  <textarea class="field" id="barAddT" maxlength="140" placeholder="e.g. Dinner on the roof, then dancing in the lift"></textarea>
  <select id="barAddCat"></select>
  <button class="btn wide" id="barAddBtn">Slip it in their deck</button>
  <div id="barMine"></div>
</div>`;

  let tab = 'deck', cat = 'all', revisit = false, pend = {}, history = [], busy = false, revealing = false, seenSent = 0;
  const B = () => (state && state.rooms && state.rooms.bar) || { mine: {}, cards: [], matches: [] };
  const mine = () => ({ ...B().mine, ...pend });
  const them = () => (state && state.partner && state.partner.name) || 'them';
  const cardOf = id => byId[id] || B().cards.find(c => c.id === id);
  function queue() {
    const a = mine(), list = [...B().cards.filter(c => c.by === 'them').map(c => ({ ...c, sec: true })), ...DECK];
    return list.filter(c => (cat === 'all' || c.cat === cat) && (revisit ? a[c.id] === 'm' : !(c.id in a)));
  }

  function cardHtml(c, under) {
    const C = CAT[c.cat] || CAT.flirt;
    return `<div class="bcard${under ? ' under' : ''}" data-id="${esc(c.id)}" style="--h:${C.h}">
      <div class="bcat"><span>${C.e} ${esc(C.n)}</span>${revisit ? '<span>a maybe of yours</span>' : ''}</div>
      ${c.sec ? `<div class="bsec">🤫 From ${esc(them())}'s secret stash</div>` : ''}
      <div class="bt">${esc(c.t)}</div>${c.s ? `<div class="bs">${esc(c.s)}</div>` : ''}<div class="bemo">${C.e}</div>
      <div class="stamp y">YES</div><div class="stamp n">NOPE</div><div class="stamp m">MAYBE</div></div>`;
  }
  function drawDeck() {
    const a = mine(), all = [...B().cards.filter(c => c.by === 'them'), ...DECK];
    const chips = [['all', '✨ All']].concat(Object.entries(CAT).map(([k, C]) => [k, `${C.e} ${C.n}`]));
    setH($('barChips'), chips.map(([k, n]) => { const left = all.filter(c => (k === 'all' || c.cat === k) && !(c.id in a)).length;
      return `<button data-c="${k}" class="${cat === k ? 'on' : ''}">${n}${left ? ` · ${left}` : ''}</button>`; }).join(''));
    const q = queue(), top = $('barStage').querySelector('.bcard:not(.under):not(.fly)');
    if (top && q[0] && top.dataset.id === q[0].id && !$('barStage').querySelector('.bempty')) { setLeft(q); bindTop(); return; }   // don't rebuild under a finger
    const maybes = Object.values(a).filter(v => v === 'm').length;
    setH($('barStage'), q.length ? (q[1] ? cardHtml(q[1], true) : '') + cardHtml(q[0])
      : `<div class="bempty"><div><h3>${revisit ? 'Maybes all sorted ✨' : cat === 'all' ? 'You’ve seen every card 🥂' : 'This shelf is empty'}</h3>
        <p class="muted small" style="line-height:1.5">${revisit ? 'Nice and decisive.' : `Matches appear the moment ${esc(them())} says yes too.`} Add a secret card of your own to keep it going.</p>
        <div class="stack" style="margin-top:12px">${!revisit && maybes ? `<button class="btn small" id="barRevisit">Revisit my ${maybes} maybe${maybes > 1 ? 's' : ''}</button>` : ''}
        ${revisit || cat !== 'all' ? '<button class="btn ghost small" id="barAll">Back to all cards</button>' : ''}
        <button class="btn ghost small" id="barToAdd">Write a secret card</button></div></div></div>`);
    ['barNo', 'barMaybe', 'barYes'].forEach(id => $(id).disabled = !q.length);
    setLeft(q); bindTop();
  }
  function setLeft(q) { setT($('barLeft'), q.length ? `${q.length} card${q.length > 1 ? 's' : ''} ${revisit ? 'to rethink' : 'left'}` : ''); $('barUndo').hidden = !history.length; }

  // ----- swipe -----
  function bindTop() {
    const el = $('barStage').querySelector('.bcard:not(.under)'); if (!el || el.dataset.bound) return; el.dataset.bound = 1;
    let sx = 0, sy = 0, dx = 0, dy = 0, on = false;
    const st = el.querySelectorAll('.stamp');
    const paint = () => {
      el.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 14}deg)`;
      st[0].style.opacity = Math.max(0, Math.min(1, dx / 90)); st[1].style.opacity = Math.max(0, Math.min(1, -dx / 90));
      st[2].style.opacity = Math.abs(dx) < 60 ? Math.max(0, Math.min(1, -dy / 90)) : 0;
    };
    el.addEventListener('pointerdown', e => { if (busy) return; on = true; sx = e.clientX; sy = e.clientY; dx = dy = 0; el.classList.remove('back'); el.style.cursor = 'grabbing'; try { el.setPointerCapture(e.pointerId); } catch (x) {} });
    el.addEventListener('pointermove', e => { if (!on) return; dx = e.clientX - sx; dy = Math.min(40, e.clientY - sy); paint(); });
    const end = () => {
      if (!on) return; on = false; el.style.cursor = '';
      if (dx > 90) answer('y'); else if (dx < -90) answer('n'); else if (dy < -80 && Math.abs(dx) < 70) answer('m');
      else { el.classList.add('back'); dx = dy = 0; paint(); }
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  async function answer(v) {
    const el = $('barStage').querySelector('.bcard:not(.under):not(.fly)'); if (!el || busy) return;
    const id = el.dataset.id, prev = mine()[id];
    busy = true; pend[id] = v; history.push({ id, prev }); history = history.slice(-5);
    el.classList.add('fly'); el.classList.remove('back');
    const out = { y: 'translate(130%, -10px) rotate(24deg)', n: 'translate(-130%, -10px) rotate(-24deg)', m: 'translate(0, -120%) scale(.9)' }[v];
    el.style.transform = out; el.style.opacity = '0'; el.querySelector('.stamp.' + v).style.opacity = 1;
    play(v === 'y' ? 'spark' : v === 'n' ? 'nope' : 'tap', .5); haptic(v === 'y' ? [12, 40, 12] : 10);
    setTimeout(() => { if (el.isConnected) { el.remove(); const u = $('barStage').querySelector('.bcard.under'); if (u) u.classList.remove('under'); } busy = false; drawDeck(); }, 200);
    const r = await api('/r/bar/answer', { id, v });
    if (!r.ok) { delete pend[id]; history.pop(); toast(r.error === 'offline' ? 'Offline, that one didn’t count' : 'Couldn’t save that swipe'); drawDeck(); return; }
    B().mine[id] = v; delete pend[id];
    if (r.match) { localMatch(r.match); reveal([{ id: r.match.id, k: r.match.k }], true); }
  }
  async function undo() {
    const h = history.pop(); if (!h || busy) return;
    pend[h.id] = h.prev; if (h.prev == null) delete pend[h.id];
    const r = await api('/r/bar/answer', { id: h.id, v: h.prev == null ? null : h.prev });
    if (r.ok) { if (h.prev == null) delete B().mine[h.id]; else B().mine[h.id] = h.prev; delete pend[h.id];
      const L = B().matches, i = L.findIndex(m => m.id === h.id && m.p !== 'done'); if (i >= 0 && !(h.prev === 'y' || h.prev === 'm')) L.splice(i, 1); }
    $('barStage').innerHTML = ''; drawDeck(); drawTabs(); play('tap', .4);
  }
  function localMatch(m) {
    const L = B().matches, c = cardOf(m.id), i = L.findIndex(x => x.id === m.id);
    const row = { id: m.id, k: m.k, at: Date.now(), fresh: false, p: i >= 0 ? L[i].p : null, ...(c && c.by ? { t: c.t, cat: c.cat, by: c.by } : {}) };
    if (i >= 0) L.splice(i, 1); L.unshift(row); drawTabs();
  }

  // ----- the reveal -----
  function reveal(list, own) {
    if (revealing || !list.length) return; revealing = true;
    const yes = list.filter(m => m.k === 'yes').length;
    document.body.insertAdjacentHTML('beforeend', `<div id="barReveal" role="dialog" aria-label="New match"><div class="rin">
      <div class="glasses">🥂</div><div class="rk">${yes ? 'It’s a match' : 'A maybe-match'}</div>
      <h2>${yes ? `You & ${esc(them())} both said yes` : `One yes, one maybe`}</h2>
      ${list.slice(0, 3).map(m => { const c = cardOf(m.id) || m; const C = CAT[c.cat] || CAT.flirt; return `<div class="rc"><small>${C.e} ${m.k === 'yes' ? 'Both yes' : 'Maybe-match'}</small>${esc(c.t || 'A secret card')}</div>`; }).join('')}
      ${list.length > 3 ? `<p class="muted small">+ ${list.length - 3} more in Matches</p>` : ''}
      <div class="stack" style="margin-top:16px">${list.length === 1 ? `<button class="btn wide" id="barRvPlan">Let's do it 📅</button>` : `<button class="btn wide" id="barRvSee">See our matches</button>`}
      <button class="link" id="barRvKeep">Keep swiping</button></div></div></div>`);
    play('win', .7); haptic([20, 60, 20, 60, 40]); try { confetti(80); } catch (e) {}
    const close = () => { const r = $('barReveal'); if (r) r.remove(); revealing = false;
      const more = B().matches.filter(m => m.fresh); if (more.length && ROOMS.bar.isOpen) setTimeout(() => reveal(more, false), 350); };
    $('barRvKeep').onclick = () => { close(); };
    if ($('barRvSee')) $('barRvSee').onclick = () => { close(); setTab('match'); };
    if ($('barRvPlan')) $('barRvPlan').onclick = () => { close(); setTab('match'); plan(list[0].id, 'planned'); };
    if (!own) { list.forEach(m => m.fresh = false); api('/r/bar/seen', { ids: list.map(m => m.id) }); }
  }

  // ----- matches -----
  async function plan(id, st) {
    const m = B().matches.find(x => x.id === id); if (!m) return;
    if (st === 'done' && !(await ask('Did you actually do it? 😏', `Mark it done for both of you: <b>+6 points each</b> and the garden grows.`, 'We did it ✓', 'Not yet'))) return;
    const r = await api('/r/bar/plan', { id, st });
    if (!r.ok) { toast('Couldn’t update that'); return; }
    m.p = st; m.mine = true;
    if (st === 'done') { play('coin'); confetti(50); toast('Done together 🍸 +6 each, and the garden grew'); }
    else if (st === 'planned') { play('check', .6); toast(`Planned 📅 ${them()} will see it on your list`); }
    drawMatches();
  }
  function drawMatches() {
    const L = B().matches, row = m => {
      const c = cardOf(m.id) || m, C = CAT[c.cat] || CAT.flirt;
      const st = m.p === 'done' ? '<span class="mtag">✓ Done together</span>'
        : m.p === 'planned' ? `<button class="btn small" data-done="${esc(m.id)}">We did it ✓</button><button class="link" data-unplan="${esc(m.id)}">Not yet</button>`
        : `<button class="btn small" data-plan="${esc(m.id)}">Let's do it 📅</button>`;
      return `<div class="mrow${m.p === 'done' ? ' done' : ''}${m.fresh ? ' fresh' : ''}"><div class="mtag">${C.e} ${esc(C.n)}${m.p === 'planned' ? ' · planned' : ''}${m.fresh ? ' · new' : ''}${c.by ? ` · secret card by ${c.by === 'me' ? 'you' : esc(them())}` : ''}</div>
        <div class="mt">${esc(c.t || 'A secret card')}</div>${c.s ? `<div class="muted small">${esc(c.s)}</div>` : ''}<div class="mbtn">${st}</div></div>`;
    };
    const yes = L.filter(m => m.k === 'yes'), may = L.filter(m => m.k === 'maybe');
    const order = a => [...a.filter(m => m.p === 'planned'), ...a.filter(m => !m.p), ...a.filter(m => m.p === 'done')];
    setH($('barMatches'), !L.length ? `<div class="center"><h3>No matches yet</h3><p class="muted small" style="line-height:1.5;margin-top:6px">Keep swiping. When you and ${esc(them())} both say yes to the same card, it appears here with a little fanfare. Nobody ever sees a no.</p></div>`
      : `<div class="msec" style="margin-top:0"><h3>Both yes 💞</h3>${yes.length ? `<div class="mlist">${order(yes).map(row).join('')}</div>` : '<p class="muted small">None yet. The maybes are flirting with you below.</p>'}</div>
        ${may.length ? `<div class="msec"><h3>Maybe-matches 🤔</h3><p class="muted small">One of you said yes, the other maybe. A conversation, not a promise.</p><div class="mlist">${order(may).map(row).join('')}</div></div>` : ''}`);
  }
  function drawAdd() {
    const M = B().cards.filter(c => c.by === 'me'), matched = new Set(B().matches.map(m => m.id));
    setH($('barMine'), M.length ? `<h3 style="margin-top:8px">Your secret cards</h3><div class="mlist">${M.slice().reverse().map(c => `<div class="mrow"><div class="mtag">${(CAT[c.cat] || CAT.flirt).e} ${matched.has(c.id) ? 'Matched 💞' : `In ${esc(them())}'s deck`}</div><div class="mt">${esc(c.t)}</div>${matched.has(c.id) ? '' : `<div class="mbtn"><button class="link" data-unadd="${esc(c.id)}">Take it back</button></div>`}</div>`).join('')}</div>` : '');
  }
  function drawTabs() {
    const L = B().matches, fresh = L.some(m => m.fresh);
    setT($('barMatchN'), L.length ? `· ${L.length}` : '');
    const b = $('barTabMatch'), d = b.querySelector('.dotn'); if (fresh && !d) b.insertAdjacentHTML('beforeend', '<i class="dotn"></i>'); else if (!fresh && d) d.remove();
    [['deck', 'barTabDeck', 'barDeck'], ['match', 'barTabMatch', 'barMatches'], ['add', 'barTabAdd', 'barAdd']].forEach(([k, t, p]) => { $(t).setAttribute('aria-selected', tab === k); $(p).hidden = tab !== k; });
    if (tab === 'match') drawMatches(); if (tab === 'add') drawAdd();
  }
  function setTab(k) { tab = k; drawTabs(); if (k === 'deck') drawDeck(); }

  addRoom({
    key: 'bar', name: 'Bar', sub: 'Both yes', emoji: '🍸', hue: 160, html,
    onOpen() { tab = 'deck'; revisit = false; $('barStage').innerHTML = ''; },
    onClose() { const r = $('barReveal'); if (r) r.remove(); revealing = false; },
    draw(s) {
      drawTabs(); if (tab === 'deck') drawDeck();
      const fresh = B().matches.filter(m => m.fresh);
      if (fresh.length && !revealing && Date.now() - seenSent > 3000) { seenSent = Date.now(); reveal(fresh, false); }
    },
    home(s) {
      const b = s.rooms && s.rooms.bar; if (!b) return;
      const a = b.mine || {}, waiting = b.cards.some(c => c.by === 'them' && !(c.id in a));
      roomDot('bar', b.matches.some(m => m.fresh) || waiting);
    },
  });

  // ----- wiring (once) -----
  $('barNo').onclick = () => answer('n'); $('barMaybe').onclick = () => answer('m'); $('barYes').onclick = () => answer('y');
  $('barUndo').onclick = undo;
  $('barTabDeck').onclick = () => setTab('deck'); $('barTabMatch').onclick = () => setTab('match'); $('barTabAdd').onclick = () => setTab('add');
  setH($('barAddCat'), Object.entries(CAT).map(([k, C]) => `<option value="${k}"${k === 'flirt' ? ' selected' : ''}>${C.e} ${C.n}</option>`).join(''));
  $('barChips').addEventListener('click', e => { const b = e.target.closest('button[data-c]'); if (!b) return; cat = b.dataset.c; revisit = false; $('barStage').innerHTML = ''; drawDeck(); play('tap', .3); });
  $('barStage').addEventListener('click', e => {
    if (e.target.id === 'barRevisit') { revisit = true; cat = 'all'; $('barStage').innerHTML = ''; drawDeck(); }
    else if (e.target.id === 'barAll') { revisit = false; cat = 'all'; $('barStage').innerHTML = ''; drawDeck(); }
    else if (e.target.id === 'barToAdd') setTab('add');
  });
  $('barMatches').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.plan) plan(b.dataset.plan, 'planned'); else if (b.dataset.done) plan(b.dataset.done, 'done'); else if (b.dataset.unplan) plan(b.dataset.unplan, null);
  });
  $('barAddBtn').onclick = async () => {
    const t = $('barAddT').value.trim(); if (t.length < 4) { toast('Give it a few more words 😉'); return; }
    $('barAddBtn').disabled = true;
    const r = await api('/r/bar/add', { t, cat: $('barAddCat').value });
    $('barAddBtn').disabled = false;
    if (!r.ok) { toast(r.error === 'full' ? 'Your stash is full' : 'Couldn’t add that'); return; }
    B().cards.push({ id: r.id, t, cat: $('barAddCat').value, by: 'me', at: Date.now() });
    $('barAddT').value = ''; play('lock', .6); haptic(15); toast(`Slipped into ${them()}'s deck 🤫`); drawAdd();
  };
  $('barMine').addEventListener('click', async e => {
    const id = e.target.dataset && e.target.dataset.unadd; if (!id) return;
    const r = await api('/r/bar/unadd', { id }); if (!r.ok) { toast('Too late, it matched 💞'); return; }
    const L = B().cards, i = L.findIndex(c => c.id === id); if (i >= 0) L.splice(i, 1); drawAdd();
  });
  document.addEventListener('keydown', e => {
    if (!ROOMS.bar.isOpen || tab !== 'deck' || $('barReveal') || /input|textarea|select/i.test(e.target.tagName)) return;
    if (e.key === 'ArrowRight') answer('y'); else if (e.key === 'ArrowLeft') answer('n'); else if (e.key === 'ArrowUp') answer('m');
  });
})();
