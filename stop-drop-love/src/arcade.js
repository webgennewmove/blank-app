// The Arcade: quick competitive 2D games for points and forfeits.
// Cup Pong is turn-based (take turns throwing at each other's cups); the rest are duels:
// you both play the same round on your own phone, and the scores are compared once you're both in.
import { gameOfDay } from './daily.js';
import { pensStart, pensApi, pensView } from './arcade-pens.js';
const rid = () => [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(36)).join('').slice(0, 6);
const other = s => s === 'a' ? 'b' : 'a';

export const ARCADE = {
  pong: { name: 'Cup Pong', e: '🥤', d: 'Take turns flicking balls into each other\'s cups. Clear all six to win.', turns: true },
  darts: { name: 'Heart Darts', e: '🎯', d: 'The heart keeps moving. Five darts each, tap to throw. Highest score wins.' },
  draw: { name: 'Quick Draw', e: '⚡', d: 'Wait for it… tap the moment it flashes. Five rounds, fastest total wins. Jump early and it costs you.', low: true },
  hoops: { name: 'Hoops', e: '🏀', d: 'Flick the ball into a moving hoop. Most baskets in 20 seconds wins.' },
  pens: { name: 'Penalty Shootout', e: '⚽', d: 'Five kicks each, taking turns. Pick your spot or your dive in secret. Same zone = saved. Level after five? Sudden death.', turns: true },
};
const LIMITS = { darts: [0, 250], draw: [250, 15000], hoops: [0, 40] };   // plausible scores
const STAKES = [5, 10, 20];

export const FORFEITS = {
  sweet: { name: 'Sweet', e: '🌸', list: [
    'Send a voice note telling me three things you love about me.', 'Make me a playlist of 10 songs that remind you of us.',
    'Breakfast in bed next time we wake up together.', 'Write me a proper handwritten love letter.', 'Give me a 10-minute back massage, no complaining.',
    'Plan our next date, start to finish. I just show up.', 'Send me a photo of you right now, no retakes.', 'Let me pick the next three films we watch.',
    'Tell me the moment you knew you liked me, in detail.', 'Do the washing up next time we eat together.', 'Make me a cup of tea every time I ask, all day.',
    'Recreate our first date photo.', 'Cook me my favourite meal.', 'Send me a "why I love you" text every morning for 3 days.', 'Carry my bags all next date.'] },
  flirty: { name: 'Flirty', e: '😏', list: [
    'Send me your best flirty selfie. I get to request a retake.', 'Whisper something cheeky in a voice note.', 'Give me 20 kisses, wherever I point.',
    'Wear what I pick on our next date.', 'Text me the most flirty line you can think of, and mean it.', 'Slow dance with me to a song I choose.',
    'Describe our perfect night in, in a voice note, slowly.', 'Let me give you a new pet name and you answer to it for a week.',
    'Send me a photo of your lips.', 'Kiss me for a full minute next time we meet.', 'Tell me your favourite thing about how I look.',
    'Sit on my lap for the whole next film.', 'Send me a voice note in your most seductive voice reading the last text I sent.'] },
  spicy: { name: 'Spicy', e: '🌶️', list: [
    'I choose what you wear to bed next time.', 'Give me a massage, and I choose where.', 'Tell me a fantasy you\'ve never said out loud.',
    'Send me a photo that makes me blush.', 'Tonight, I\'m in charge. You do what I say (within our limits).', 'Describe in a voice note what you\'d do if I was there right now.',
    'Kiss my neck until I say stop.', 'Strip one item of clothing every time I say your name on our next call.', 'Let me plan the bedroom part of our next date.',
    'Send me a text describing exactly how you\'ll greet me next time.', 'Blindfold game next time we\'re together. You\'re blindfolded.'] },
};

async function finish(pair, A, M, ctx, winner) {   // points, forfeit, record
  const { bonus, played, notify } = ctx, x2 = gameOfDay(pair, M.game) ? 2 : 1, award = (w, n, why) => ctx.award(w, n * x2, x2 > 1 ? `${why} · game of the day ×2` : why);
  M.state = 'done'; M.winner = winner; M.at = Date.now();
  A.record = A.record || { a: 0, b: 0 }; A.byGame = A.byGame || {};
  const G = A.byGame[M.game] = A.byGame[M.game] || { a: 0, b: 0 };
  if (winner === 'tie') { award('a', 2, `${ARCADE[M.game].name} tie 🤝`); award('b', 2, `${ARCADE[M.game].name} tie 🤝`); }
  else {
    const loser = other(winner); A.record[winner]++; G[winner]++;
    award(winner, M.stake, `Won ${ARCADE[M.game].name} ${ARCADE[M.game].e}`);
    bonus(loser, -Math.ceil(M.stake / 2), `Lost ${ARCADE[M.game].name} 😤`);
    if (M.forfeit) { A.forfeits = A.forfeits || []; A.forfeits.unshift({ id: rid(), from: loser, to: winner, text: M.forfeit, game: M.game, at: Date.now(), paid: null }); A.forfeits = A.forfeits.slice(0, 40); }
    await notify(loser, `${pair[winner].name} won ${ARCADE[M.game].name} ${ARCADE[M.game].e}`, M.forfeit ? `You owe them a forfeit: ${M.forfeit}` : 'Rematch?');
    await notify(winner, `You won ${ARCADE[M.game].name} 🏆`, M.forfeit ? `${pair[loser].name} owes you: ${M.forfeit}` : `+${M.stake} points`);
  }
  played('game');
}

export async function arcadeApi(path, body, ctx) {
  const { pair, side, save, notify } = ctx, them = other(side), nm = pair[side].name;
  const A = pair.arcade = pair.arcade || { match: null, record: { a: 0, b: 0 }, forfeits: [] };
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
    if (g === 'pong') A.match.pong = { cups: { a: [1, 1, 1, 1, 1, 1], b: [1, 1, 1, 1, 1, 1] }, turn: them, throws: 0, hits: 0, log: [] };
    const st = `${stake} points${forfeit ? ' + a forfeit' : ''}`;
    await notify(them, `${nm} challenged you to ${ARCADE[g].name} ${ARCADE[g].e}`, g === 'pong' ? `For ${st}. You throw first.` : `For ${st}. Play your round!`);
    return ok();
  }
  if (path.startsWith('/a/pens/')) return pensApi(path, body, { ...ctx, M, finish: w => finish(pair, A, M, ctx, w) });
  if (path === '/a/cancel') {
    if (!M || M.state === 'done') return { ok: true };
    A.match = null; await notify(them, `${nm} called off the match`, 'No points, no forfeit.'); return ok();
  }
  if (path === '/a/score') {   // a duel round finished
    if (!M || M.state !== 'play' || ARCADE[M.game].turns || body.id !== M.id) return { error: 'none' };
    if (M.scores[side] != null) return { ok: true };
    const [lo, hi] = LIMITS[M.game], sc = Math.round(+body.score);
    if (!(sc >= lo && sc <= hi)) return { error: 'score' };
    M.scores[side] = sc;
    if (M.scores[them] == null) { await notify(them, `${nm} played their ${ARCADE[M.game].name} round`, 'Your turn. Can you beat it?'); return ok(); }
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
      else { P.turn = them; await notify(them, 'Your throw 🥤', `${nm} threw. Cup Pong is waiting.`); }
      P.throws = 0; P.hits = 0;
    }
    return ok({ hit, again });
  }
  if (path === '/a/paid') {   // the winner says the forfeit's been done
    const F = (A.forfeits || []).find(x => x.id === body.id && x.to === side && !x.paid); if (!F) return { error: 'none' };
    F.paid = Date.now(); await notify(them, 'Forfeit paid ✅', `${nm} says you're square.`); return ok();
  }
  if (path === '/a/remind') {
    const F = (A.forfeits || []).find(x => x.id === body.id && x.to === side && !x.paid); if (!F) return { error: 'none' };
    await ctx.push(them, 'Pay up 😏', `You still owe ${nm}: ${F.text}`); return { ok: true };
  }
  return null;
}

export function arcadeView(pair, side) {
  const A = pair.arcade || { match: null, record: { a: 0, b: 0 }, forfeits: [] }, them = other(side), M = A.match;
  const rel = s => s === side ? 'me' : s === them ? 'them' : s;
  let match = null;
  if (M && !(M.state === 'done' && Date.now() - M.at > 12 * 3600000)) {
    match = { id: M.id, game: M.game, by: rel(M.by), stake: M.stake, heat: M.heat, forfeit: M.forfeit, seed: M.seed, state: M.state, winner: rel(M.winner),
      mine: M.scores[side] ?? null, theirsIn: M.scores[them] != null, theirs: M.state === 'done' || M.scores[side] != null ? M.scores[them] ?? null : null };
    if (M.pong) match.pong = { mine: M.pong.cups[side], theirs: M.pong.cups[them], turn: rel(M.pong.turn), throws: M.pong.throws, hits: M.pong.hits,
      log: M.pong.log.map(x => ({ by: rel(x.by), cup: x.cup, at: x.at })) };
    if (M.pens) Object.assign(match, pensView(M, side));
  }
  const R = A.record || { a: 0, b: 0 };
  return {
    games: Object.entries(ARCADE).map(([k, g]) => ({ k, name: g.name, e: g.e, d: g.d, low: !!g.low, wins: { me: ((A.byGame || {})[k] || {})[side] || 0, them: ((A.byGame || {})[k] || {})[them] || 0 } })),
    heats: Object.entries(FORFEITS).map(([k, f]) => ({ k, name: f.name, e: f.e })), stakes: STAKES,
    match, record: { me: R[side] || 0, them: R[them] || 0 },
    forfeits: (A.forfeits || []).filter(f => !f.paid || Date.now() - f.paid < 3 * 86400000).map(f => ({ id: f.id, owes: rel(f.from), text: f.text, game: f.game, at: f.at, paid: f.paid })),
  };
}
