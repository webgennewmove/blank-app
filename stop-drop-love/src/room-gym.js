// Room: gym (server side). "Train together, even apart."
// Each ISO week offers three couple challenges (worked out from the week, no storage). Either of you picks one for the week;
// then each of you checks in once a day. Both reach the goal = a weekly reward (points + garden), once per week.
// Cheers push a "you've got this" to your partner (rate-limited). A 7-minute couple workout starts on both phones at a shared time.
// State lives under pair.gym = { w: { [weekKey]: { pick, by, days: { a: [], b: [] }, won } }, cheer: { a: {at, n, day}, b }, wo }.
const other = s => s === 'a' ? 'b' : 'a';
const validDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(Date.parse(d + 'T00:00:00Z'));
const localDay = (p, now = Date.now()) => new Date(now - (((p && p.tz) || 0) * 60000)).toISOString().slice(0, 10);   // same rule as worker.js

export const REWARD = 25, GROW = 6;
export const CHEER_GAP = 10 * 60 * 1000, CHEER_MAX = 3;          // one cheer every 10 minutes, three a day
export const WO_LEAD = 10000, WO_MOVE = 30, WO_REST = 6;         // 10 s to get ready, then 30 s moves with 6 s breathers

// [key, emoji, name, what, days needed each (of 7)]
export const CHALLENGES = [
  ['steps', '👟', '10k steps', 'Ten thousand steps, any way you like: walks, dancing in the kitchen, pacing on calls. Every step counts.', 5],
  ['push', '💪', '50 push-ups a day', 'Fifty push-ups, split however you want. Knees, wall, kitchen counter: all real push-ups.', 5],
  ['water', '💧', '2 litres of water', 'Two litres across the day. Send a cheers emoji every time you finish a glass.', 6],
  ['phone', '📵', 'Phone-free hour', 'One hour, phone in another room. Read, cook, nap, stare at the ceiling. Tell them what you did with it.', 5],
  ['early', '🌙', 'Early night', 'Lights out by 11. Sleep is the most underrated thing you can do for each other.', 5],
  ['stretch', '🧘', 'Stretch together', 'Ten minutes of stretching, side by side or on a call. Groaning is part of the routine.', 5],
  ['outside', '🌤️', 'Twenty minutes outside', 'Twenty minutes of daylight on your face. Send each other one photo of the sky.', 5],
  ['veg', '🥦', 'Five a day', 'Five portions of fruit and veg. Smoothies count. Ketchup, sadly, does not.', 5],
  ['dance', '🪩', 'One-song dance break', 'Dance like nobody\'s watching to one full song a day. Pick it for each other.', 6],
  ['plank', '⏱️', 'Plank a day', 'Hold a plank as long as feels good, then add five seconds tomorrow. Knees down is a plank too.', 5],
  ['squat', '🍑', '30 squats a day', 'Thirty squats, while the kettle boils if you like. Chair squats absolutely count.', 5],
  ['breath', '🌬️', 'Five calm minutes', 'Five minutes of slow breathing or a short meditation. Ending the day softer is the workout.', 6],
];

// ISO week key for a yyyy-mm-dd day, e.g. "2026-W50", plus the Monday it starts on
export function isoWeek(day) {
  const t = Date.parse(day + 'T00:00:00Z'), dow = (new Date(t).getUTCDay() + 6) % 7;   // Mon = 0
  const mon = t - dow * 86400000, thu = new Date(mon + 3 * 86400000), y = thu.getUTCFullYear();
  const jan4 = Date.UTC(y, 0, 4), w1 = jan4 - ((new Date(jan4).getUTCDay() + 6) % 7) * 86400000;
  const n = Math.round((mon - w1) / (7 * 86400000)) + 1;
  return { key: `${y}-W${String(n).padStart(2, '0')}`, mon: new Date(mon).toISOString().slice(0, 10), dow };
}
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export function offers(weekKey) {   // three different challenges per week, the same on both phones
  const idx = CHALLENGES.map((_, i) => i); let h = hash('gym:' + weekKey);
  for (let i = idx.length - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; const j = h % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx.slice(0, 3);
}
const ch = i => { const c = CHALLENGES[i]; return { i, k: c[0], e: c[1], name: c[2], what: c[3], goal: c[4] }; };
const woLen = () => MOVES.length * WO_MOVE + (MOVES.length - 1) * WO_REST;
// partner moves for the 7-minute workout (each works side by side or on a video call)
export const MOVES = [
  ['🙌', 'High-five jacks', 'Jumping jacks. Every tenth one, high-five (or air-five the screen).'],
  ['🪑', 'Wall sit side by side', 'Backs to the wall. Tell each other one thing you\'re looking forward to.'],
  ['💪', 'Push-up peekaboo', 'Push-ups facing each other. Pull a face at the bottom of each one. Knees down is great.'],
  ['🌀', 'Crunch & compliment', 'Crunches. Every time you come up, say one nice thing. Repeats allowed.'],
  ['🪜', 'Step-ups in sync', 'Step up onto a stair or sturdy step. Try to land in sync. Count out loud.'],
  ['🍑', 'Mirror squats', 'One leads, one mirrors. Swap leader at fifteen seconds.'],
  ['🦀', 'Tricep dips', 'Dips off a chair or sofa edge. Cheer the other one through the last five.'],
  ['🧱', 'Plank face-off', 'Plank facing each other. First to drop owes the other a compliment. Knees down still counts.'],
  ['🏃', 'High knees race', 'High knees. Race to fifty, then keep going for the fun of it.'],
  ['🤸', 'Lunge & low-five', 'Alternate lunges. Low-five at the bottom when you can reach.'],
  ['🌙', 'Side plank wave', 'Side plank, wave at each other with your free hand. Switch sides halfway.'],
  ['💃', 'Victory dance', 'Thirty seconds of the silliest dance you have. You did it. Together.'],
];

function G(pair) {
  const g = pair.gym = pair.gym || {}; g.w = g.w || {}; g.cheer = g.cheer || {};
  const keys = Object.keys(g.w).sort(); while (keys.length > 6) delete g.w[keys.shift()];   // keep a few weeks of history
  return g;
}
function week(g, key) { return g.w[key] = g.w[key] || { pick: null, by: null, days: { a: [], b: [] }, won: false }; }

export async function api(path, body, ctx) {
  const { pair, side, them } = ctx, g = G(pair), now = Date.now();
  const day = ctx.localDay(side), W = isoWeek(day), wk = week(g, W.key), offer = offers(W.key);
  const meN = pair[side].name, theyN = pair[them] ? pair[them].name : 'your partner';
  if (!pair[them]) return { error: 'nopartner' };

  if (path === '/r/gym/pick') {   // choose this week's challenge; changeable until anyone has checked in
    const i = Math.round(+body.i);
    if (!offer.includes(i)) return { error: 'notoffered' };
    if (wk.pick != null && (wk.days.a.length || wk.days.b.length)) return { error: 'locked' };
    if (wk.pick === i) return { ok: true };
    const first = wk.pick == null; wk.pick = i; wk.by = side; ctx.save();
    if (first) await ctx.notify(them, `🏋️ ${meN} picked this week's challenge`, `${CHALLENGES[i][1]} ${CHALLENGES[i][2]}. Check in each day, together.`);
    return { ok: true };
  }
  if (path === '/r/gym/checkin') {   // one check-in a day per person, for today only
    if (wk.pick == null) return { error: 'nopick' };
    const mine = wk.days[side];
    if (mine.includes(day)) return { error: 'already' };
    mine.push(day); ctx.save();
    const c = ch(wk.pick), a = wk.days.a.length, b = wk.days.b.length;
    let won = false;
    if (!wk.won && a >= c.goal && b >= c.goal) {   // the weekly reward: once per week, both of you
      wk.won = true; won = true;
      ctx.bonus('a', REWARD, `Gym: ${c.name} week done together 🏋️`); ctx.bonus('b', REWARD, `Gym: ${c.name} week done together 🏋️`); ctx.grow(pair, GROW);
      await ctx.notify(them, '🏆 You both did it!', `${c.e} ${c.name}: week complete. +${REWARD} love points each and the garden grew.`);
    } else if (mine.length === c.goal) {
      await ctx.notify(them, `${c.e} ${meN} hit their goal`, `Your turn when you're ready. No rush, every day counts 💗`);
    }
    return { ok: true, n: mine.length, won };
  }
  if (path === '/r/gym/cheer') {
    const C = g.cheer[side] && g.cheer[side].day === day ? g.cheer[side] : { day, n: 0, at: 0 };
    if (C.n >= CHEER_MAX) return { error: 'cheer-max' };
    if (now - C.at < CHEER_GAP) return { error: 'cheer-wait', wait: Math.ceil((CHEER_GAP - (now - C.at)) / 1000) };
    C.n++; C.at = now; g.cheer[side] = C; ctx.save();
    await ctx.notify(them, `💪 ${meN}: you've got this!`, 'A cheer from your favourite gym buddy. Go get it 💗');
    return { ok: true, left: CHEER_MAX - C.n };
  }
  if (path === '/r/gym/workout') {   // start the 7-minute workout for both phones at a shared moment
    if (g.wo && now < g.wo.at + woLen() * 1000) return { ok: true, at: g.wo.at };   // already running: join it
    g.wo = { at: now + WO_LEAD, by: side, id: now.toString(36), done: {} }; ctx.save();
    await ctx.notify(them, `🏋️ ${meN} started a 7-minute workout`, 'Starts in 10 seconds. Open the gym and join in 💪');
    return { ok: true, at: g.wo.at };
  }
  if (path === '/r/gym/workout/stop') {
    if (g.wo) { g.wo = null; ctx.save(); }
    return { ok: true };
  }
  if (path === '/r/gym/workout/done') {   // finished the whole thing: a small game award, once per workout per person
    if (!g.wo || g.wo.id !== body.id || now < g.wo.at + woLen() * 1000 - 5000) return { error: 'notdone' };
    if (g.wo.done[side]) return { ok: true, pts: 0 };
    g.wo.done[side] = 1; ctx.save(); ctx.grow(pair, 1);
    const pts = ctx.award(side, 5, '7-minute couple workout 🏋️');
    return { ok: true, pts: pts || 0 };
  }
  return { error: 'unknown' };
}

export function view(pair, side, dayQ) {
  if (!pair[side]) return null;
  const them = other(side), g = pair.gym || { w: {}, cheer: {} }, now = Date.now();
  const day = validDay(dayQ) ? dayQ : localDay(pair[side]), W = isoWeek(day);
  const wk = (g.w || {})[W.key] || { pick: null, by: null, days: { a: [], b: [] }, won: false };
  const C = (g.cheer || {})[side], myC = C && C.day === day ? C : { n: 0, at: 0 }, theirC = (g.cheer || {})[them];
  const wo = g.wo && now < g.wo.at + woLen() * 1000 + 60000 ? { at: g.wo.at, id: g.wo.id, mine: g.wo.by === side, done: !!(g.wo.done || {})[side] } : null;
  return {
    week: W.key, mon: W.mon, dow: W.dow, day,
    offers: offers(W.key).map(ch), pick: wk.pick == null ? null : ch(wk.pick), pickedByMe: wk.by === side,
    me: wk.days[side].length, them: wk.days[them].length, todayMe: wk.days[side].includes(day),
    myDays: wk.days[side], theirDays: wk.days[them], won: !!wk.won, reward: REWARD,
    cheer: { left: CHEER_MAX - myC.n, next: myC.n >= CHEER_MAX ? null : Math.max(0, myC.at + CHEER_GAP - now), got: theirC ? theirC.at : 0 },
    wo, moves: MOVES, move: WO_MOVE, rest: WO_REST, now,
  };
}
