// Three more core loops: a garden you grow together (daily), real-life missions (weekly), and a love map (learn each other).
const rid = () => [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(36)).join('').slice(0, 6);
const other = s => s === 'a' ? 'b' : 'a';
// a real 'today' somewhere on Earth: within about a day and a half of now, so days can't be backfilled or faked ahead
const validDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && Math.abs(Date.parse(d + 'T12:00:00Z') - Date.now()) < 40 * 3600000;
const dayNum = d => Math.round(Date.parse(d + 'T12:00:00Z') / 86400000);
const hashStr = t => { let h = 7; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

// ======================= LOVE GARDEN =======================
export const STAGES = [
  [0, 'Seed', '🌰', 'Plant it with love. Water it together.'],
  [10, 'Sprout', '🌱', 'Something is starting here.'],
  [30, 'Seedling', '🌿', 'Small, but it knows who tends it.'],
  [70, 'Little plant', '🪴', 'Roots are taking hold.'],
  [130, 'Young tree', '🌳', 'Steady. Like you two.'],
  [220, 'Blossoming', '🌸', 'People notice something about you two.'],
  [350, 'Love tree', '💮', 'Years of tiny moments, all here.'],
];
export const BLOOM_EVERY = 25;
const FLOWERS = ['🌷', '🌹', '🌼', '🌻', '🌺', '🪻', '💐', '🌸', '🏵️', '🪷'];
export function grow(pair, n) {   // everything you do together feeds the garden
  const G = pair.garden = pair.garden || { xp: 0, water: {}, flowers: [], pend: 0 };
  const before = Math.floor(G.xp / BLOOM_EVERY); G.xp += n;
  const after = Math.floor(G.xp / BLOOM_EVERY); if (after > before) G.pend = (G.pend || 0) + (after - before);
}
const stageOf = xp => { let i = 0; for (let k = 0; k < STAGES.length; k++) if (xp >= STAGES[k][0]) i = k; return i; };

// ======================= MISSIONS (real life, weekly) =======================
export const MISSIONS = [
  ['🍳', 'Cook something together you\'ve never made before.'],
  ['🎙️', 'Send each other a voice note saying three things you love about the other.'],
  ['📸', 'Recreate your first photo together (or your first date) as closely as you can.'],
  ['🚶', 'Take a 20-minute walk with no phones. Talk about anything but work.'],
  ['💌', 'Hide a handwritten note somewhere they\'ll find it this week.'],
  ['🎶', 'Make each other a 5-song playlist. Explain one song.'],
  ['🌅', 'Watch a sunrise or sunset together, even over video.'],
  ['🛁', 'Plan a "no screens" evening: candles, music, just you two.'],
  ['🍫', 'Leave their favourite snack somewhere they\'ll find it, with a one-line note.'],
  ['🧺', 'Have a picnic. A blanket on the living-room floor counts.'],
  ['🗺️', 'Go somewhere in your town neither of you has been.'],
  ['🎨', 'Draw each other in 2 minutes. Swap. Keep them.'],
  ['📖', 'Read each other a page of something you love.'],
  ['💃', 'Slow dance to one song in the kitchen.'],
  ['🌟', 'Tell them one specific thing they did this week that you admired.'],
  ['🎲', 'Play a board game or card game. Loser gives a massage.'],
  ['🍜', 'Order or cook food from a country you want to visit together.'],
  ['🎬', 'Watch the film one of you loved as a kid, together.'],
  ['📝', 'Write down 5 things you\'re looking forward to doing together. Compare lists.'],
  ['☕', 'Make them breakfast or their drink exactly how they like it.'],
  ['🤳', 'Take one silly selfie together every day this week. Same pose, new place.'],
  ['🌙', 'Stay up and talk until one of you falls asleep.'],
  ['🎁', 'Give a gift that costs under £5 but means something.'],
  ['📞', 'Call (don\'t text) in the middle of the day just to say you\'re thinking of them.'],
  ['🧘', 'Do a 10-minute stretch or breathing session together.'],
  ['🏃', 'Do something active together: a run, a swim, a gym session, a dance video.'],
  ['🤫', 'Tell them a secret you\'ve never told anyone.'],
  ['🧁', 'Bake something and decorate it for each other.'],
  ['🖼️', 'Print or frame one photo of the two of you.'],
  ['🌧️', 'Go out in the rain together on purpose.'],
  ['👂', 'Ask "how are you, really?" and just listen for 10 minutes.'],
  ['🕯️', 'Dress up properly for a date night, even if it\'s on the sofa. Shoes on.'],
  ['🧩', 'Learn something small together: 10 words in a language, a card trick, a dance step.'],
  ['💋', 'Kiss for a full ten seconds, at a moment they don\'t expect.'],
  ['📮', 'Post or deliver an actual letter to them.'],
  ['🛒', 'Go food shopping together and each pick one thing the other must try.'],
  ['🎤', 'Sing a song to them. Badly is fine. Badly is better.'],
  ['🌌', 'Look at the stars together and each make a wish out loud.'],
  ['🧸', 'Swap a hoodie or something that smells like you for a few days.'],
  ['🗓️', 'Pick a date and plan a trip, even a tiny one.'],
  ['💆', 'Give a 10-minute massage. Then swap.'],
  ['📚', 'Each recommend a book, film or show the other must start this week.'],
  ['🙏', 'Thank them for something from the past you never properly thanked them for.'],
  ['🎈', 'Build a blanket fort, smuggle in sweets, and tell each other a ghost story.'],
  ['🔥', 'Plan a night where they\'re in charge of everything. You just say yes (within limits).'],
  ['🧭', 'Take a mystery walk: at every corner the other one picks left, right or straight.'],
  ['🕰️', 'Tell each other the full story of one day from your childhood, smells and sounds included.'],
  ['💐', 'Bring them flowers. Hand-picked weeds count if delivered with confidence.'],
  ['🎧', 'Listen to one album start to finish together, lights low, no talking till the end.'],
  ['🥂', 'Raise a toast at dinner to one specific thing you\'re proud of them for.'],
  ['✉️', 'Each write a letter to open on your next anniversary. Seal it. No peeking.'],
  ['🌃', 'Go for a late-night drive or walk with a playlist made for the occasion.'],
  ['🧖', 'Have a pamper night: face masks, nails or hair, done for each other.'],
  ['🍷', 'Blind taste-test three cheap wines or juices and rank them like snobs.'],
  ['🗣️', 'Ask "what\'s been on your mind lately?" and follow up three times before changing the subject.'],
  ['🪞', 'Get ready side by side for a night out and hype each other up the whole time.'],
  ['🌱', 'Plant something together, even a herb in a mug, and give it a name.'],
  ['🎟️', 'Book something to look forward to: a gig, a class, a day trip.'],
  ['👣', 'Re-walk the route of an early date and say what you were really thinking back then.'],
  ['🫧', 'Do one thing together you\'d normally do alone: a chore, the commute, a long bath.'],
];
export const MISSION_PTS = 20, MISSION_ALL = 30;
const weekStart = day => { const n = dayNum(day), dow = (n + 3) % 7; return n - dow; };   // Monday-based week number (day 0 = 1970-01-01, a Thursday)

// ======================= LOVE MAP =======================
export const MAPQ = [
  ['🍲', 'Your ultimate comfort food'], ['🎵', 'A song that always gets to you'], ['😨', 'Something that genuinely scares you'], ['🏝️', 'Your dream trip'],
  ['🌧️', 'What you need after a bad day'], ['👶', 'Your childhood best friend\'s name'], ['💞', 'Your main love language'], ['🎬', 'A film you could watch a hundred times'],
  ['🧁', 'The dessert you\'d never share'], ['🌅', 'Morning person or night owl, and why'], ['🏆', 'Something you\'re quietly proud of'], ['😤', 'Your biggest pet peeve'],
  ['🎁', 'The best present you\'ve ever received'], ['📍', 'A place that feels like home to you'], ['🧠', 'Something you\'re overthinking at the moment'], ['🌟', 'A dream you haven\'t told many people'],
  ['☕', 'Your perfect hot drink order'], ['🐾', 'The animal you\'d be, and why'], ['📺', 'Your guilty-pleasure show'], ['🎂', 'Your perfect birthday'],
  ['🫶', 'What makes you feel most loved by me'], ['😂', 'What always makes you laugh'], ['🙈', 'Your most embarrassing memory'], ['🍕', 'Your go-to takeaway order, extras and all'],
  ['🌈', 'The colour you\'re always drawn to, and the memory behind it'], ['🧸', 'A childhood toy you loved'], ['👟', 'Your favourite thing to wear'], ['💤', 'What helps you fall asleep'],
  ['🗣️', 'A word or phrase you overuse'], ['🎯', 'A goal for this year'], ['🤒', 'What you want when you\'re ill'], ['💸', 'What you\'d do with a surprise £1,000'],
  ['🍂', 'Your favourite season, and why'], ['📱', 'The app you open most'], ['👨‍👩‍👧', 'The family member you\'re closest to'], ['🎨', 'Something you\'d love to be good at'],
  ['😢', 'The last thing that made you cry'], ['🕰️', 'An era you\'d time-travel to'], ['🌶️', 'Your spice tolerance, honestly'], ['🫂', 'How you like to be comforted'],
  ['🎒', 'Your most treasured possession'], ['🔊', 'A sound that instantly calms you'], ['🧳', 'The thing you always overpack'], ['🌍', 'The place you\'d move to tomorrow if you could'],
  ['🫠', 'Your secret sign that you\'re stressed'], ['📚', 'A book or story that changed you'], ['👃', 'A smell that takes you straight back to childhood'], ['🏅', 'A compliment you\'ve never forgotten'],
  ['🥪', 'Your ideal sandwich, in full detail'], ['💭', 'A worry you carry but rarely mention'], ['🎤', 'Your karaoke song'], ['🕊️', 'Someone you\'d love to make peace with'],
  ['🛋️', 'Your perfect lazy Sunday'], ['💌', 'A small gesture from me you\'d love more of'], ['🌙', 'What you think about just before sleep'], ['🧗', 'Something you want to be braver about'],
];
export const MAPQ3 = ["{n}'s ultimate comfort food", 'A song that always gets to {n}', 'Something that genuinely scares {n}', "{n}'s dream trip", 'What {n} needs after a bad day', "{n}'s childhood best friend's name", "{n}'s main love language", 'A film {n} could watch a hundred times', "The dessert {n} would never share", 'Is {n} a morning person or a night owl, and why', 'Something {n} is quietly proud of', "{n}'s biggest pet peeve", 'The best present {n} has ever received', 'A place that feels like home to {n}', 'Something {n} is overthinking at the moment', "A dream {n} hasn't told many people", "{n}'s perfect hot drink order", 'The animal {n} would be, and why', "{n}'s guilty-pleasure show", "{n}'s perfect birthday", 'What makes {n} feel most loved by you', 'What always makes {n} laugh', "{n}'s most embarrassing memory", "{n}'s go-to takeaway order, extras and all", "The colour {n} is always drawn to, and the memory behind it", 'A childhood toy {n} loved', "{n}'s favourite thing to wear", 'What helps {n} fall asleep', 'A word or phrase {n} overuses', 'A goal {n} has for this year', "What {n} wants when they're ill", 'What {n} would do with a surprise £1,000', "{n}'s favourite season, and why", 'The app {n} opens most', 'The family member {n} is closest to', 'Something {n} would love to be good at', 'The last thing that made {n} cry', 'An era {n} would time-travel to', "{n}'s spice tolerance, honestly", 'How {n} likes to be comforted',
  "{n}'s most treasured possession", 'A sound that instantly calms {n}', 'The thing {n} always overpacks', "The place {n} would move to tomorrow if they could",
  "{n}'s secret sign that they're stressed", 'A book or story that changed {n}', 'A smell that takes {n} straight back to childhood', "A compliment {n} has never forgotten",
  "{n}'s ideal sandwich, in full detail", 'A worry {n} carries but rarely mentions', "{n}'s karaoke song", "Someone {n} would love to make peace with",
  "{n}'s perfect lazy Sunday", "A small gesture from you {n} would love more of", 'What {n} thinks about just before sleep', 'Something {n} wants to be braver about'];
const REQUIZ_DAYS = 30, QUIZ_DAY_CAP = 15;
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

// ======================= API =======================
export async function loopsApi(path, body, ctx) {
  const { pair, side, them, save, notify, bonus } = ctx, name = pair[side].name, tname = pair[them].name, day = body.day;
  const ok = () => { save(); return { ok: true }; };
  // ----- garden -----
  if (path === '/l/garden/water') {
    if (!validDay(day)) return { ok: false };
    const G = pair.garden = pair.garden || { xp: 0, water: {}, flowers: [], pend: 0 }; G.water = G.water || {};
    if (G.water[side] === day) return { ok: true, already: true };
    G.water[side] = day; grow(pair, 1);
    let together = false;
    if (G.water[them] === day) { together = true; grow(pair, 2); bonus(side, 2, 'Watered the garden together 💧'); bonus(them, 2, 'Watered the garden together 💧'); }
    else await notify(them, `💧 ${name} watered our garden`, 'Your turn. Water it today too and it grows double 🌱');
    G.lastAt = Date.now(); save(); return { ok: true, together };
  }
  if (path === '/l/garden/name') {   // a new bloom: whoever names it gets to say what moment it's for
    const G = pair.garden; const text = String(body.text || '').trim().slice(0, 60);
    if (!G || !(G.pend > 0) || !text) return { ok: false };
    G.pend--; G.flowers = G.flowers || [];
    G.flowers.push({ id: rid(), e: FLOWERS[G.flowers.length % FLOWERS.length], name: text, by: side, at: Date.now() });
    await notify(them, `${FLOWERS[(G.flowers.length - 1) % FLOWERS.length]} Something bloomed`, `${name} named it “${text}”. Go smell it.`);
    return ok();
  }
  // ----- missions -----
  if (path === '/l/mission/did') {   // one of you says you did it; the other confirms
    const M = missionsFor(pair, day, true), x = M && M.list.find(y => y.id === body.id); if (!x) return { ok: false };
    if (x.done) return { ok: true };
    if (x.claim && x.claim.by === them) {   // confirming theirs
      x.done = Date.now(); x.note = x.note || String(body.note || '').trim().slice(0, 200) || null;
      bonus(side, MISSION_PTS, `Mission done: ${x.e}`); bonus(them, MISSION_PTS, `Mission done: ${x.e}`); grow(pair, 6);
      pair.stats = pair.stats || {}; pair.stats.missions = (pair.stats.missions || 0) + 1;
      pair.memories = pair.memories || []; pair.memories.push({ day, q: `${x.e} Mission: ${x.text}`, sk: 'mission', a: { [x.claim.by]: x.claim.note || 'We did it ✅', [side]: x.note && x.claim.note !== x.note ? x.note : 'Confirmed 💞' } }); pair.memories = pair.memories.slice(-400);
      if (M.list.every(y => y.done) && !M.allPaid) { M.allPaid = true; bonus(side, MISSION_ALL, 'All 3 missions this week 🏅'); bonus(them, MISSION_ALL, 'All 3 missions this week 🏅'); }
      await notify(them, '✅ Officially done together', `+${MISSION_PTS} love points each. The garden noticed too 🌱`);
      return ok();
    }
    x.claim = { by: side, at: Date.now(), note: String(body.note || '').trim().slice(0, 200) || null };
    await notify(them, `${x.e} ${name} says you two did it`, `“${x.text}”: confirm and you both get +${MISSION_PTS} 💞`);
    return ok();
  }
  if (path === '/l/mission/undo') { const M = missionsFor(pair, day, true), x = M && M.list.find(y => y.id === body.id); if (x && !x.done && x.claim && x.claim.by === side) x.claim = null; return ok(); }
  if (path === '/l/mission/swap') {   // each of you can swap one mission a week
    const M = missionsFor(pair, day, true), i = M ? M.list.findIndex(y => y.id === body.id) : -1; if (i < 0 || M.list[i].done || M.list[i].claim) return { ok: false };
    M.swaps = M.swaps || {}; if (M.swaps[side]) return { ok: false, error: 'swapped' };
    M.swaps[side] = true; const used = new Set([...(pair.missionUsed || []), ...M.list.map(y => y.mi)]);
    const pool = MISSIONS.map((_, k) => k).filter(k => !used.has(k)), mi = pool.length ? pool[Math.floor(Math.random() * pool.length)] : Math.floor(Math.random() * MISSIONS.length);
    M.list[i] = { id: rid(), mi, e: MISSIONS[mi][0], text: MISSIONS[mi][1] }; pair.missionUsed = [...(pair.missionUsed || []), mi].slice(-36);
    return ok();
  }
  // ----- love map -----
  if (path === '/l/map/set') {   // fill in your own map
    const qi = +body.qi, text = String(body.text || '').trim().slice(0, 120); if (!MAPQ[qi] || !text) return { ok: false };
    const L = pair.lovemap = pair.lovemap || { a: {}, b: {}, know: { a: {}, b: {} } };
    const was = L[side][qi]; L[side][qi] = { t: text, at: Date.now() };
    if (was && norm(was.t) !== norm(text)) delete (L.know[them] || {})[qi];   // it changed: they have to learn it again
    if (!was) { const n = Object.keys(L[side]).length; if (n === 5 || n === 15 || n === 30) await notify(them, `🗺️ ${name} told the app a secret`, `${n} things about them now. How many do you really know? 💭`); }
    return ok();
  }
  if (path === '/l/map/guess') {   // guess something about them, see the truth, score yourself honestly
    const qi = +body.qi, L = pair.lovemap; if (!L || !L[them][qi]) return { ok: false };
    const g = String(body.text || '').trim().slice(0, 120); if (!g) return { ok: false };
    const truth = L[them][qi].t, auto = norm(g) === norm(truth);
    L.pending = L.pending || {}; L.pending[side] = { qi, g, auto };
    save(); return { ok: true, truth, auto };
  }
  if (path === '/l/map/score') {   // 2 = nailed, 1 = close, 0 = missed
    const L = pair.lovemap, P = L && L.pending && L.pending[side]; if (!P) return { ok: false };
    const v = P.auto ? 2 : Math.max(0, Math.min(2, +body.v || 0)); delete L.pending[side];
    L.know = L.know || { a: {}, b: {} }; L.know[side] = L.know[side] || {}; L.know[side][P.qi] = { v, at: Date.now(), g: P.g };
    L.quizDay = L.quizDay || {}; const qd = L.quizDay[side] && L.quizDay[side].day === day ? L.quizDay[side] : { day, n: 0 };
    const pts = [0, 1, 3][v], give = Math.max(0, Math.min(pts, QUIZ_DAY_CAP - qd.n)); qd.n += give; L.quizDay[side] = qd;
    if (give) bonus(side, give, v === 2 ? `Knew ${tname}'s ${MAPQ[P.qi][1].toLowerCase()}` : `Nearly knew ${tname}'s ${MAPQ[P.qi][1].toLowerCase()}`);
    if (v) grow(pair, 1);
    if (v === 2) await notify(them, `🗺️ ${name} knows you scarily well`, `They got your ${MAPQ[P.qi][1].toLowerCase()} right. Show-off 💗`);
    return ok();
  }
  return null;
}

function missionsFor(pair, day, make) {
  if (!validDay(day)) return null;
  const wk = weekStart(day), M = pair.missions;
  if (M && M.wk === wk) return M;
  if (!make) {   // preview without saving: deterministic draw so both partners see the same three before anyone acts
    return { wk, list: draw(pair, wk).map((mi, k) => ({ id: 'p' + wk + k, mi, e: MISSIONS[mi][0], text: MISSIONS[mi][1] })), preview: true };
  }
  if (M) { pair.missionHist = [...(pair.missionHist || []), { wk: M.wk, done: M.list.filter(x => x.done).length }].slice(-52); }
  const list = draw(pair, wk).map((mi, k) => ({ id: 'p' + wk + k, mi, e: MISSIONS[mi][0], text: MISSIONS[mi][1] }));
  pair.missionUsed = [...(pair.missionUsed || []), ...list.map(x => x.mi)].slice(-36);
  return pair.missions = { wk, list };
}
function draw(pair, wk) {
  const used = new Set(pair.missionUsed || []), out = []; let h = hashStr(pair.id + ':' + wk);
  const pool = MISSIONS.map((_, k) => k).filter(k => !used.has(k)), src = pool.length >= 3 ? pool : MISSIONS.map((_, k) => k);
  while (out.length < 3) { h = (h * 1103515245 + 12345) >>> 0; const k = src[h % src.length]; if (!out.includes(k)) out.push(k); }
  return out;
}

// ======================= VIEW =======================
export function loopsView(pair, side, day) {
  const them = other(side), out = {};
  const G = pair.garden || { xp: 0, water: {}, flowers: [], pend: 0 }, si = stageOf(G.xp), W = G.water || {};
  const lastW = [W.a, W.b].filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d || '')).sort().pop(), dry = validDay(day) && lastW ? dayNum(day) - dayNum(lastW) : (G.xp ? 0 : null);
  out.garden = { xp: G.xp, stage: si, name: STAGES[si][1], e: STAGES[si][2], line: STAGES[si][3], next: STAGES[si + 1] ? { at: STAGES[si + 1][0], name: STAGES[si + 1][1], e: STAGES[si + 1][2] } : null,
    from: STAGES[si][0], mine: W[side] === day, theirs: W[them] === day, wilt: dry != null && dry >= 3, pend: G.pend || 0, toBloom: BLOOM_EVERY - G.xp % BLOOM_EVERY,
    flowers: (G.flowers || []).map(f => ({ e: f.e, name: f.name, mine: f.by === side, at: f.at })) };
  const M = missionsFor(pair, day, false);
  if (M) out.missions = { list: M.list.map(x => ({ id: x.id, e: x.e, text: x.text, done: !!x.done, claim: x.claim ? (x.claim.by === side ? 'me' : 'them') : null, note: x.claim && x.claim.note || null })),
    canSwap: !(M.swaps && M.swaps[side]), done: M.list.filter(x => x.done).length, total: (pair.stats && pair.stats.missions) || 0,
    left: validDay(day) ? 7 - ((dayNum(day) + 3) % 7) : null };
  const L = pair.lovemap || { a: {}, b: {}, know: { a: {}, b: {} } }, K = (L.know && L.know[side]) || {}, now = Date.now();
  const theirs = Object.keys(L[them] || {}).map(Number), mine = L[side] || {};
  const fresh = qi => K[qi] && K[qi].v === 2 && now - K[qi].at < REQUIZ_DAYS * 86400000;
  const known = theirs.filter(qi => K[qi] && K[qi].v === 2).length;
  const quizzable = theirs.filter(qi => !fresh(qi));
  const theyKnow = Object.keys(mine).filter(qi => L.know && L.know[them] && L.know[them][qi] && L.know[them][qi].v === 2).length;
  out.map = { qs: MAPQ.map(([e, q], i) => ({ i, e, q, mine: mine[i] ? mine[i].t : null })), filled: Object.keys(mine).length, total: MAPQ.length,
    theirsN: theirs.length, known, pct: theirs.length ? Math.round(known / theirs.length * 100) : 0, theyKnow,
    next: quizzable.length ? (() => { const qi = quizzable[hashStr(side + day + known) % quizzable.length]; return { qi, e: MAPQ[qi][0], q: MAPQ[qi][1], q3: MAPQ3[qi].replace('{n}', pair[them].name), again: !!K[qi] }; })() : null,
    pending: L.pending && L.pending[side] ? { qi: L.pending[side].qi, q3: MAPQ3[L.pending[side].qi].replace('{n}', pair[them].name), g: L.pending[side].g, truth: (L[them][L.pending[side].qi] || {}).t, auto: L.pending[side].auto } : null,
    learned: theirs.filter(qi => K[qi] && K[qi].v === 2).map(qi => ({ e: MAPQ[qi][0], q: MAPQ3[qi].replace('{n}', pair[them].name), t: L[them][qi].t })) };
  return out;
}
