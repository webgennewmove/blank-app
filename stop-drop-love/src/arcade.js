// The Arcade: quick competitive 2D games for points and forfeits.
// Cup Pong is turn-based (take turns throwing at each other's cups); the rest are duels:
// you both play the same round on your own phone, and the scores are compared once you're both in.
import { gameOfDay } from './daily.js';
import { pensStart, pensApi, pensView } from './arcade-pens.js';
import { boxesStart, boxesApi, boxesView } from './arcade-boxes.js';
import { chipStart, chipApi, chipView } from './arcade-chip.js';
const rid = () => [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(36)).join('').slice(0, 6);
const other = s => s === 'a' ? 'b' : 'a';

// live: both phones at the table at once, moves relayed over the open connection (public/arc-live.js)
export const ARCADE = {
  hockey: { name: 'Air Hockey', e: '🏒', d: 'Live, both at the table. Drag your paddle, smash the puck past theirs. First to seven.', turns: true, live: true },
  trails: { name: 'Light Trails', e: '💫', d: 'Live. Your heart leaves a glowing wall behind it. Swipe to turn, box them in, don\'t crash. First to three.', turns: true, live: true },
  tug: { name: 'Tug of Hearts', e: '💪', d: 'Live. Tap as fast as you can to drag the heart to your side. Surges count double.', turns: true, live: true },
  paint: { name: 'Paint Battle', e: '🎨', d: 'Live. 40 seconds to cover the board in your colour, including over theirs. Grab the bombs.', turns: true, live: true },
  pong: { name: 'Cup Pong', e: '🥤', d: 'Take turns flicking balls into each other\'s cups. Clear all six to win.', turns: true },
  boxes: { name: 'Sweet Squares', e: '🍬', d: 'Take turns drawing one line. Close a square to claim it and go again. Most squares wins.', turns: true },
  hoops: { name: 'Hoops', e: '🏀', d: 'Flick the ball into a moving hoop. Most baskets in 20 seconds wins.' },
  chip: { name: 'Spicy Chip', e: '🌶️', d: 'Each of you hides a chilli under one heart in secret. Take turns eating hearts. Bite their chilli and you lose.', turns: true },
  pens: { name: 'Penalty Shootout', e: '⚽', d: 'Five kicks each, taking turns. Pick your spot or your dive in secret. Same zone = saved. Level after five? Sudden death.', turns: true },
  stack: { name: 'Love Tower', e: '🏰', d: 'Blocks swing above your tower: tap to drop. Overhang gets sliced off, perfect drops keep it wide. Miss completely and it\'s over. Tallest tower wins.' },
  pop: { name: 'Pop the Hearts', e: '💥', d: '30 seconds of hearts floating up: tap to pop. Small fast ones score more, golden ones are a bonus, broken ones cost you. Chain pops for combos, and the last 5 seconds are a double-points frenzy.' },
  memory: { name: 'Love Match', e: '🃏', d: 'Same deck, flip two at a time, find all eight pairs. Fastest clear wins. Four free misses, then each one adds 1.5s.', low: true },
};
const LIMITS = { hoops: [0, 60], stack: [0, 200], pop: [0, 500], memory: [3000, 600000] };   // plausible scores
const STAKES = [5, 10, 20];

// Forfeit decks: { name, e, list }. Sweet = tender acts of service, Flirty = teasing and kisses,
// Spicy = sensual, slow and consent-forward (either of you can pause or swap, always).
export const FORFEITS = {
  sweet: { name: 'Sweet', e: '🌸', list: [
    'Make me a cup of tea or coffee exactly how I like it, delivered with a kiss on the forehead.',
    'Warm my side of the bed before I get in tonight.',
    'Send me a voice note listing three tiny things I do that you secretly love.',
    'Run me a bath: bubbles, candles, your phone on the other side of the room.',
    'Ten-minute shoulder rub while I tell you about my day. No fixing, just listening.',
    'Breakfast in bed next time we wake up together. Toast soldiers are acceptable.',
    'Write me a proper handwritten note and hide it somewhere I\'ll find it this week.',
    'Make me a playlist called "us": 10 songs, one line on why each made it in.',
    'Take one chore off my list this week, my choice, no sighing.',
    'Plan our next date start to finish. I just turn up looking cute.',
    'Brush my hair, slowly, for one whole song.',
    'Cook my comfort food next time I\'ve had a long day.',
    'Tell me, in detail, the exact moment you knew you liked me.',
    'Send me a "good morning, gorgeous" text before 8am for the next three days.',
    'Foot rub during the next episode we watch. Socks off, no tickling.',
    'Pack me a snack or a little treat for tomorrow, with a note on it.',
    'Let me pick the next three films. No vetoes, no tutting.',
    'Recreate a photo from early in our relationship, pose and all.',
    'Read to me before sleep: any book, your best narrator voice.',
    'Carry my bags and hold every door on our next day out.',
    'Text my best friend one lovely thing about me. Screenshot as proof.',
    'Fresh sheets on our bed tonight, hotel corners and all.',
    'Charge my phone, fill my water bottle and lay out my things for tomorrow.',
    'Draw a tiny portrait of us. Talent optional, effort not.',
    'Hold me for five whole minutes. No phones, no talking unless I start it.',
    'Play me a song that reminds you of me, with a one-line explanation.',
    'Write three things you\'re looking forward to doing with me this year.',
  ] },
  flirty: { name: 'Flirty', e: '😏', list: [
    'Send me your best flirty selfie. I\'m allowed one retake request.',
    'Twenty kisses, placed wherever I point. I\'m counting.',
    'Voice note: whisper the cheekiest compliment you can think of.',
    'Wear the outfit I pick for our next date, top to toe.',
    'Slow dance with me in the kitchen to a song I choose. Lights low.',
    'Text me your best pick-up line, then deliver it in person with a straight face.',
    'I pick a new pet name for you, and you answer to it for a week.',
    'Kiss me for a full sixty seconds next time we see each other. I\'ll time it.',
    'Tell me your favourite thing about how I look. Specifics only, vague answers get sent back.',
    'Sit on my lap for the whole opening scene of the next film.',
    'Read my last text back in your most seductive voice, as a voice note.',
    'Wink at me across a room when I least expect it, and don\'t break.',
    'Send me a photo of your lips captioned "saved for you".',
    'Describe the first time you found me attractive, like a romance novel narrator.',
    'Leave a kiss mark somewhere I\'ll find it.',
    'Flirt with me like we\'ve just met: ten texts minimum, stay in character.',
    'Forehead, nose, chin, then lips. Kisses in that order, slowly.',
    'Tell me three things you\'d do on a date if nobody we knew could see us.',
    'Hold my hand under the table all through our next meal out.',
    'Write me a cheeky two-line poem and send it as a voice note.',
    'I choose your phone wallpaper for a week. It will be me.',
    'Change my contact name in your phone to whatever I pick, and show me.',
    'Voice note finishing this sentence: "The thing I can\'t stop thinking about is…"',
    'Greet me next time with a kiss that makes me forget what I was saying.',
    'Mirror selfie in the outfit you\'d wear to seduce me. Keep it classy.',
    'Rate my best features out of ten, in writing. Anything under ten needs a reason.',
    'Call me "my love" every single time you speak to me for a whole evening.',
  ] },
  spicy: { name: 'Spicy', e: '🌶️', list: [
    'I choose what you wear to bed next time. You can swap one item if it\'s not your vibe.',
    'Fifteen-minute warm-oil massage. I choose where, you go slow, and I can stop it whenever.',
    'Tell me one fantasy you\'ve never said out loud. Just tell it, no pressure to do it.',
    'Kiss my neck, slowly, until I say stop.',
    'Tonight I set the pace and you follow my lead. Either of us can pause, any time.',
    'Lights-off voice note: describe exactly how you\'d greet me if I walked in right now.',
    'Blindfold game next time we\'re together: you wear it, I give the instructions, you can lift it whenever.',
    'Plan the "after" part of our next date night: music, lighting, the lot. Run it by me first.',
    'Send me a photo that makes me blush. Your call how much. Just for us.',
    'Undress me one item at a time, with a kiss for each. Slowly.',
    'Tell me where you most love being kissed, then let me test the theory.',
    'Text me our perfect night in, starting from the moment we close the front door.',
    'Run your fingertips along my back for a full song without saying a word.',
    'Choose tonight\'s playlist and dim the lights. I\'ll bring the rest.',
    'Shower together, and you wash my hair.',
    'Whisper three things you want tonight. I pick one we both say yes to.',
    'Kiss me somewhere you never have before. Ask first.',
    'I trace a word on your skin with one finger. Guess it; wrong guesses cost a kiss.',
    'Wear something under your clothes on our next date that you know drives me wild. Tell me which.',
    'Ice cube or warm breath: I choose, you lie still for one minute.',
    'Voice note: your favourite memory of us in bed, in delicious detail.',
    'A slow undress for me to a song of your choice. Lights however you like.',
    'Massage my hands, then my feet, then wherever I ask for next. Check in as you go.',
    'Ten minutes of kissing only. Nothing else allowed, which is the whole point.',
    'Tell me one thing you\'d love me to do more often. I\'ll tell you one I can\'t wait to do.',
    'Next time we\'re out, whisper what you\'re planning for later. Then make it true.',
    'Text me at 3pm tomorrow with one line about tonight. Make my afternoon hard to focus on.',
  ] },
};

// ----- Arcade meta: rivalry, streaks, trophies. Updated only inside finish() and /a/paid: no timers, no extra requests. -----
export const TROPHIES = {
  first: { name: 'First Win', e: '🥇', d: 'Win your first match' },
  hat: { name: 'Hat-trick', e: '🎩', d: 'Win 3 in a row' },
  fire: { name: 'On Fire', e: '🔥', d: 'Win 5 in a row' },
  breaker: { name: 'Streak Breaker', e: '💥', d: 'End a 3+ win streak' },
  sweep: { name: 'Clean Sweep', e: '🧹', d: 'Win Cup Pong without losing a cup' },
  clutch: { name: 'Last Cup Standing', e: '🥤', d: 'Win Cup Pong with one cup left' },
  allround: { name: 'All-Rounder', e: '🎪', d: 'Win at every game' },
  high: { name: 'High Roller', e: '💎', d: 'Win 3 matches played for 20' },
  spicy: { name: 'Hot Stakes', e: '🌶️', d: 'Win with a Spicy forfeit on the line' },
  royal: { name: 'Arcade Royalty', e: '👑', d: 'Win 10 matches' },
  prompt: { name: 'Good for It', e: '🤝', d: 'Pay a forfeit within 24 hours' },
  bond: { name: 'Word Is Bond', e: '💌', d: 'Pay 5 forfeits' },
  sport: { name: 'Good Sport', e: '🫶', d: 'Lose 5 matches and keep smiling' },
};
const meta = A => {
  const X = A.meta = A.meta || {};
  X.streak = X.streak || { who: null, n: 0 }; X.best = X.best || { a: 0, b: 0 }; X.lost = X.lost || { a: 0, b: 0 };
  X.high = X.high || { a: 0, b: 0 }; X.paid = X.paid || { a: 0, b: 0 }; X.tro = X.tro || { a: {}, b: {} }; X.last = X.last || {}; X.ties = X.ties || 0;
  return X;
};
const award1 = (X, s, k) => { if (!X.tro[s][k]) X.tro[s][k] = Date.now(); };

async function finish(pair, A, M, ctx, winner) {   // points, forfeit, record
  const { bonus, played, notify } = ctx, x2 = gameOfDay(pair, M.game) ? 2 : 1, award = (w, n, why) => ctx.award(w, n * x2, x2 > 1 ? `${why} · game of the day ×2` : why);
  M.state = 'done'; M.winner = winner; M.at = Date.now();
  A.record = A.record || { a: 0, b: 0 }; A.byGame = A.byGame || {};
  const G = A.byGame[M.game] = A.byGame[M.game] || { a: 0, b: 0 };
  const X = meta(A); X.last[M.game] = { w: winner, at: M.at };
  if (winner === 'tie') { X.ties++; award('a', 2, `${ARCADE[M.game].name} tie 🤝`); award('b', 2, `${ARCADE[M.game].name} tie 🤝`); }
  else {
    const loser = other(winner); A.record[winner]++; G[winner]++;
    // meta: streaks and trophies
    if (X.streak.who === loser && X.streak.n >= 3) award1(X, winner, 'breaker');
    X.streak = X.streak.who === winner ? { who: winner, n: X.streak.n + 1 } : { who: winner, n: 1 };
    X.best[winner] = Math.max(X.best[winner], X.streak.n); X.lost[loser]++;
    if (M.stake === 20) X.high[winner]++;
    award1(X, winner, 'first');
    if (X.streak.n >= 3) award1(X, winner, 'hat');
    if (X.streak.n >= 5) award1(X, winner, 'fire');
    if (M.pong) { const left = M.pong.cups[winner].filter(Boolean).length; if (left === 6) award1(X, winner, 'sweep'); if (left === 1) award1(X, winner, 'clutch'); }
    if (Object.keys(ARCADE).every(k => ((A.byGame[k] || {})[winner] || 0) > 0)) award1(X, winner, 'allround');
    if (X.high[winner] >= 3) award1(X, winner, 'high');
    if (M.heat === 'spicy' && M.forfeit) award1(X, winner, 'spicy');
    if (A.record[winner] >= 10) award1(X, winner, 'royal');
    if (X.lost[loser] >= 5) award1(X, loser, 'sport');
    award(winner, M.stake, `Won ${ARCADE[M.game].name} ${ARCADE[M.game].e}`);
    bonus(loser, -Math.ceil(M.stake / 2), `Lost ${ARCADE[M.game].name} 😤`);
    if (M.forfeit) { A.forfeits = A.forfeits || []; A.forfeits.unshift({ id: rid(), from: loser, to: winner, text: M.forfeit, game: M.game, heat: M.heat, at: Date.now(), paid: null }); A.forfeits = A.forfeits.slice(0, 40); }
    await notify(loser, `😏 ${pair[winner].name} won ${ARCADE[M.game].name}`, M.forfeit ? `You owe them: ${M.forfeit}. Rematch?` : 'Rematch?');
    await notify(winner, `You won ${ARCADE[M.game].name} 🏆`, M.forfeit ? `${pair[loser].name} owes you: ${M.forfeit}. Collect wisely.` : `+${M.stake} points`);
  }
  played('game');
}

export async function arcadeApi(path, body, ctx) {
  const { pair, side, save, notify } = ctx, them = other(side), nm = pair[side].name;
  const A = pair.arcade = pair.arcade || { match: null, record: { a: 0, b: 0 }, forfeits: [] };
  if (A.match && !ARCADE[A.match.game]) A.match = null;   // a match in a game that has since been retired
  const M = A.match;
  const ok = async (x) => { await save(); return { ok: true, ...(x || {}) }; };

  if (path === '/a/start') {
    const g = body.game; if (!ARCADE[g]) return { error: 'game' };
    if (M && M.state !== 'done') return { error: 'busy' };
    if (!pair[them]) return { error: 'solo' };
    const stake = STAKES.includes(+body.stake) ? +body.stake : 10;
    let forfeit = null;
    if (body.custom) forfeit = String(body.custom).trim().slice(0, 200) || null;
    else if (FORFEITS[body.heat]) { const L = FORFEITS[body.heat].list; forfeit = L[Math.floor(Math.random() * L.length)]; }
    A.match = { id: rid(), game: g, by: side, stake, heat: body.custom ? 'custom' : (FORFEITS[body.heat] ? body.heat : null), forfeit,
      seed: Math.floor(Math.random() * 1e9), state: 'play', scores: {}, winner: null, at: Date.now() };
    if (g === 'pens') A.match.pens = pensStart(them);
    if (g === 'boxes') A.match.boxes = boxesStart(them);
    if (g === 'chip') A.match.chip = chipStart(them);
    if (g === 'pong') A.match.pong = { cups: { a: [1, 1, 1, 1, 1, 1], b: [1, 1, 1, 1, 1, 1] }, turn: them, throws: 0, hits: 0, log: [] };
    const st = `${stake} points${forfeit ? ' + a forfeit' : ''}`;
    await notify(them, `${ARCADE[g].e} ${nm} challenged you to ${ARCADE[g].name}`, ARCADE[g].live ? `Live game! Come to the table. Stakes: ${st}.` : g === 'pong' ? `Stakes: ${st}. You throw first.` : g === 'boxes' ? `Stakes: ${st}. You draw the first line.` : g === 'chip' ? `Stakes: ${st}. Hide your chilli 🌶️` : `Stakes: ${st}. Their score stays hidden until you play.`);
    return ok();
  }
  if (path.startsWith('/a/boxes/')) return boxesApi(path, body, { ...ctx, M, finish: w => finish(pair, A, M, ctx, w) });
  if (path.startsWith('/a/chip/')) return chipApi(path, body, { ...ctx, M, finish: w => finish(pair, A, M, ctx, w) });
  if (path.startsWith('/a/pens/')) return pensApi(path, body, { ...ctx, M, finish: w => finish(pair, A, M, ctx, w) });
  if (path === '/a/live/end') {   // a live game finished: either phone may report it, the first report counts
    if (!M || body.id !== M.id || !ARCADE[M.game].live) return { error: 'none' };
    if (M.state === 'done') return { ok: true };
    if (!['won', 'lost', 'tie'].includes(body.res)) return { error: 'score' };
    const n = v => Math.max(0, Math.min(999, Math.round(+v) || 0));
    M.liveScore = { [side]: n(body.mine), [them]: n(body.theirs) };
    await finish(pair, A, M, ctx, body.res === 'tie' ? 'tie' : body.res === 'won' ? side : them); return ok();
  }
  if (path === '/a/cancel') {
    if (!M || M.state === 'done') return { ok: true };
    A.match = null; await notify(them, `🏳️ ${nm} called it off`, 'No points, no forfeit. Suspiciously convenient.'); return ok();
  }
  if (path === '/a/begin') {   // a duel round starts on this phone: one attempt per round, so quitting or reloading can't buy a replay
    if (!M || M.state !== 'play' || ARCADE[M.game].turns || body.id !== M.id) return { error: 'none' };
    if (M.scores[side] != null) return { error: 'played' };
    M.begun = M.begun || {};
    if (M.begun[side]) return { error: 'begun' };
    M.begun[side] = Date.now(); return ok();
  }
  if (path === '/a/score') {   // a duel round finished
    if (!M || M.state !== 'play' || ARCADE[M.game].turns || body.id !== M.id) return { error: 'none' };
    if (M.scores[side] != null) return { ok: true };
    const [lo, hi] = LIMITS[M.game], sc = Math.round(+body.score);
    if (!(sc >= lo && sc <= hi)) return { error: 'score' };
    M.scores[side] = sc;
    if (M.scores[them] == null) { await notify(them, `${ARCADE[M.game].e} ${nm} has set a score`, `${ARCADE[M.game].name}: it's hidden. Beat it blind.`); return ok(); }
    const low = ARCADE[M.game].low, a = M.scores[side], b = M.scores[them];
    await finish(pair, A, M, ctx, a === b ? 'tie' : (low ? a < b : a > b) ? side : them);
    return ok();
  }
  if (path === '/a/pong/throw') {   // cup: -1 for a miss, or 0..5
    if (!M || M.state !== 'play' || M.game !== 'pong' || body.id !== M.id) return { error: 'none' };
    const P = M.pong; if (P.turn !== side) return { error: 'turn' };
    const rack = P.cups[them], cup = Math.round(+body.cup);
    const hit = cup >= 0 && cup < 6 && rack[cup] === 1;
    if (hit) { rack[cup] = 0; P.hits++; }
    P.throws++; P.log = [...P.log, { by: side, cup: hit ? cup : -1, at: Date.now() }].slice(-6);
    if (!rack.includes(1)) { await finish(pair, A, M, ctx, side); return ok({ hit, won: true }); }
    let again = false;
    if (P.throws >= 2) {
      if (P.hits === 2) again = true;   // both balls in: balls back
      else { P.turn = them; await notify(them, '🥤 Your throw', `${nm} took their shots. Go see the damage.`); }
      P.throws = 0; P.hits = 0;
    }
    return ok({ hit, again });
  }
  if (path === '/a/paid') {   // the winner says the forfeit's been done
    const F = (A.forfeits || []).find(x => x.id === body.id && x.to === side && !x.paid); if (!F) return { error: 'none' };
    F.paid = Date.now(); const X = meta(A); X.paid[F.from]++;
    if (F.paid - F.at < 86400000) award1(X, F.from, 'prompt');
    if (X.paid[F.from] >= 5) award1(X, F.from, 'bond');
    await notify(them, '✅ Debt settled', `${nm} says you're square. Was it worth it?`); return ok();
  }
  if (path === '/a/remind') {   // one nudge an hour per forfeit
    const F = (A.forfeits || []).find(x => x.id === body.id && x.to === side && !x.paid); if (!F) return { error: 'none' };
    if (F.rem && Date.now() - F.rem < 3600000) return { error: 'soon' };
    F.rem = Date.now(); await ctx.push(them, `😏 A little reminder from ${nm}`, `You still owe them: ${F.text}. They're counting.`); return ok();
  }
  return null;
}

// tonight's machines: two live tables plus three others that move on every day , and the game of the day
function lineup(pair) {
  const n = Math.floor(Date.now() / 86400000), K = Object.keys(ARCADE), live = K.filter(k => ARCADE[k].live), rest = K.filter(k => !ARCADE[k].live);
  return new Set([live[(n * 2) % live.length], live[(n * 2 + 1) % live.length], ...[0, 1, 2].map(i => rest[(n * 3 + i) % rest.length]), ...K.filter(k => gameOfDay(pair, k))]);
}
export function arcadeView(pair, side) {
  const A = pair.arcade || { match: null, record: { a: 0, b: 0 }, forfeits: [] }, them = other(side), M = A.match && ARCADE[A.match.game] ? A.match : null;
  const rel = s => s === side ? 'me' : s === them ? 'them' : s;
  let match = null;
  if (M && !(M.state === 'done' && Date.now() - M.at > 12 * 3600000)) {
    match = { id: M.id, game: M.game, by: rel(M.by), stake: M.stake, heat: M.heat, forfeit: M.forfeit, seed: M.seed, state: M.state, winner: rel(M.winner),
      mine: M.scores[side] ?? null, theirsIn: M.scores[them] != null, theirs: M.state === 'done' || M.scores[side] != null ? M.scores[them] ?? null : null };
    if (LIMITS[M.game]) { match.begun = !!(M.begun && M.begun[side]); match.worst = ARCADE[M.game].low ? LIMITS[M.game][1] : LIMITS[M.game][0]; }   // duels: did I already start my one attempt, and what a walk-out scores
    if (M.pong) match.pong = { mine: M.pong.cups[side], theirs: M.pong.cups[them], turn: rel(M.pong.turn), throws: M.pong.throws, hits: M.pong.hits,
      log: M.pong.log.map(x => ({ by: rel(x.by), cup: x.cup, at: x.at })) };
    if (M.pens) Object.assign(match, pensView(M, side));
    if (M.chip) Object.assign(match, chipView(M, side));
    if (M.boxes) Object.assign(match, boxesView(M, side));
    if (ARCADE[M.game].live) Object.assign(match, { live: true, needs: M.state === 'play', liveScore: M.liveScore ? { me: M.liveScore[side], them: M.liveScore[them] } : null });
  }
  const R = A.record || { a: 0, b: 0 }, X = A.meta || {}, T = X.tro || { a: {}, b: {} }, L = X.last || {};
  const tonight = lineup(pair);
  return {
    games: Object.entries(ARCADE).map(([k, g]) => ({ k, name: g.name, e: g.e, d: g.d, low: !!g.low, live: !!g.live, on: tonight.has(k), x2: gameOfDay(pair, k), wins: { me: ((A.byGame || {})[k] || {})[side] || 0, them: ((A.byGame || {})[k] || {})[them] || 0 },
      last: L[k] ? { w: rel(L[k].w), at: L[k].at } : null })),
    heats: Object.entries(FORFEITS).map(([k, f]) => ({ k, name: f.name, e: f.e, n: f.list.length })), stakes: STAKES,
    match, record: { me: R[side] || 0, them: R[them] || 0, ties: X.ties || 0 },
    forfeits: (A.forfeits || []).filter(f => !f.paid || Date.now() - f.paid < 3 * 86400000).map(f => ({ id: f.id, owes: rel(f.from), text: f.text, game: f.game, heat: f.heat || null, at: f.at, paid: f.paid, rem: f.rem || null })),
    meta: { streak: X.streak && X.streak.who ? { who: rel(X.streak.who), n: X.streak.n } : null, best: { me: (X.best || {})[side] || 0, them: (X.best || {})[them] || 0 },
      trophies: Object.entries(TROPHIES).map(([k, t]) => ({ k, ...t, me: T[side][k] || null, them: T[them][k] || null })) },
  };
}
