// Room: spa (server side). POST /r/spa/* and state.rooms.spa.
// pair.spa = { sess: { id, kind: 'breathe'|'wind', mins, start, end, by, done: { a, b } } | null, jar: [{ id, by, text, at, drawnAt }], rewardDay, last }
// A shared session is just a start time: both phones compute the breathing phase locally from it (no polling).
const LEAD = 5000;                    // ms between "start" and the first breath, so the partner's phone hears the poke in time
const KEEP = 10 * 60 * 1000;          // a finished session stays visible this long
const MINS = { breathe: [1, 3, 5], wind: [1] };
const POINTS = 10, GROW = 4;

const spaOf = pair => { const S = pair.spa = pair.spa || {}; S.jar = S.jar || []; return S; };
const clean = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 240);

export async function api(path, body, ctx) {
  const { pair, side, them } = ctx, S = spaOf(pair), now = Date.now(), b = body || {};
  const nm = pair[side] && pair[side].name || 'Your partner';
  if (path === '/r/spa/start') {
    const kind = b.kind === 'wind' ? 'wind' : 'breathe', mins = Number(b.mins) || 1;
    if (!MINS[kind].includes(mins)) return { error: 'mins' };
    if (S.sess && now < S.sess.end) return { error: 'busy', sess: S.sess };
    if (S.last && now - S.last < 3000) return { error: 'slow' };
    const start = now + LEAD;
    S.sess = { id: now.toString(36), kind, mins, start, end: start + mins * 60000, by: side, done: { a: false, b: false } }; S.last = now;
    ctx.save();
    if (pair[them]) await ctx.notify(them, kind === 'wind' ? '🌙 Wind down with me?' : '🧖 Breathe with me?',
      kind === 'wind' ? `${nm} started a 60-second wind-down for you both. Come lie down with it.` : `${nm} started ${mins} calm minute${mins > 1 ? 's' : ''} of breathing. Join in, in sync.`);
    return { ok: true, sess: S.sess, now: Date.now() };
  }
  if (path === '/r/spa/stop') {
    if (!S.sess || S.sess.id !== b.id) return { error: 'gone' };
    if (now >= S.sess.end) return { ok: true };
    S.sess = null; ctx.save(); return { ok: true };
  }
  if (path === '/r/spa/done') {
    const X = S.sess; if (!X || X.id !== b.id) return { error: 'gone' };
    if (now < X.end - 3000) return { error: 'early' };
    if (!X.done[side]) { X.done[side] = true; ctx.save(); }
    let reward = false; const day = ctx.localDay(side);
    if (X.done[side] && X.done[them] && !X.rewarded && S.rewardDay !== day) {
      X.rewarded = true; S.rewardDay = day; reward = true;
      ctx.grow(pair, GROW); ctx.bonus(side, POINTS, 'Spa: breathed together'); ctx.bonus(them, POINTS, 'Spa: breathed together');
      ctx.save();
    }
    return { ok: true, both: !!(X.done.a && X.done.b), reward };
  }
  if (path === '/r/spa/jar/drop') {
    const text = clean(b.text); if (text.length < 3) return { error: 'short' };
    const mineWaiting = S.jar.filter(x => x.by === side && !x.drawnAt).length;
    if (mineWaiting >= 60) return { error: 'full' };
    S.jar.push({ id: now.toString(36) + Math.random().toString(36).slice(2, 5), by: side, text, at: now, drawnAt: null });
    if (S.jar.length > 300) { const drop = S.jar.findIndex(x => x.drawnAt); S.jar.splice(drop >= 0 ? drop : 0, 1); }
    ctx.save();
    if (pair[them] && mineWaiting === 0) await ctx.notify(them, '🫙 Something in the jar', `${nm} dropped a compliment in your jar. Draw it when you need it.`);
    return { ok: true };
  }
  if (path === '/r/spa/jar/draw') {
    const waiting = S.jar.filter(x => x.by === them && !x.drawnAt);
    if (!waiting.length) return { error: 'empty' };
    const c = waiting[0]; c.drawnAt = now; ctx.save();
    return { ok: true, text: c.text, at: c.at, left: waiting.length - 1 };
  }
  return null;
}

export function view(pair, side, day) {
  const S = pair.spa; if (!S) return { sess: null, jar: { unread: 0, waiting: 0, drawn: [], sent: 0 }, rewardDay: null };
  const them = side === 'a' ? 'b' : 'a', now = Date.now(), X = S.sess && now < S.sess.end + KEEP ? S.sess : null, jar = S.jar || [];
  return {
    sess: X ? { id: X.id, kind: X.kind, mins: X.mins, start: X.start, end: X.end, mine: X.by === side, done: { me: !!X.done[side], them: !!X.done[them] }, rewarded: !!X.rewarded } : null,
    jar: { unread: jar.filter(x => x.by === them && !x.drawnAt).length,   // only a count: the words stay hidden until drawn
      waiting: jar.filter(x => x.by === side && !x.drawnAt).length,
      sent: jar.filter(x => x.by === side).length,
      drawn: jar.filter(x => x.by === them && x.drawnAt).slice(-30).reverse().map(x => ({ text: x.text, at: x.drawnAt })) },
    rewardDay: S.rewardDay || null,
  };
}
