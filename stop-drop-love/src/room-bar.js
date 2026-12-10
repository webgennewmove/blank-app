// Room: bar · "Both Yes". Each of you privately answers cards yes / maybe / no. Only mutual yes (and yes + maybe) is ever revealed.
// The house deck lives in public/room-bar.js (ids like 'sw03'); the server only stores answers, secret cards, matches and plans.
// Privacy: view() never sends the partner's answers, their no's, or whether they have answered a given card.
// State: pair.bar = { ans: { a: {id: 'y'|'m'|'n'}, b: {...} }, cards: [{ id, by, t, cat, at }], m: { id: { k: 'yes'|'maybe', at, a, b, p, pat } }, nt: { a, b }, n: 0 }
const DECK_ID = /^[a-z]{2}\d{2}$/;
const CATS = ['sweet', 'out', 'play', 'flirt', 'spicy'];
const NOTE_GAP = 45 * 60 * 1000;   // at most one "new match" ping per 45 min, however fast you swipe
const DONE_PTS = 6, DONE_GROW = 3;

function B(pair) {
  const b = pair.bar = pair.bar || {};
  b.ans = b.ans || { a: {}, b: {} }; b.cards = b.cards || []; b.m = b.m || {}; b.nt = b.nt || {}; b.n = b.n || 0;
  return b;
}
function kind(x, y) {
  if (x === 'y' && y === 'y') return 'yes';
  if ((x === 'y' && y === 'm') || (x === 'm' && y === 'y')) return 'maybe';
  return null;
}
// the author of a secret card wants it: their answer is an implied yes
const answerOf = (b, side, id) => { const c = id[0] === 'c' && b.cards.find(x => x.id === id); return c && c.by === side ? 'y' : b.ans[side][id]; };

export async function api(path, body, ctx) {
  const { pair, side, them } = ctx, b = B(pair), act = path.split('/')[3];
  body = body || {};

  if (act === 'answer') {
    const id = String(body.id || ''), v = body.v == null ? null : String(body.v);
    if (v !== null && !['y', 'm', 'n'].includes(v)) return { error: 'bad-answer' };
    if (id[0] === 'c') { const c = b.cards.find(x => x.id === id); if (!c) return { error: 'no-card' }; if (c.by === side) return { error: 'own-card' }; }
    else if (!DECK_ID.test(id)) return { error: 'no-card' };
    if (v === null) delete b.ans[side][id];
    else { if (!(id in b.ans[side]) && Object.keys(b.ans[side]).length >= 400) return { error: 'full' }; b.ans[side][id] = v; }
    const k = kind(answerOf(b, side, id), answerOf(b, them, id)), old = b.m[id];
    let match = null;
    if (!k) { if (old && old.p !== 'done') delete b.m[id]; }
    else if (!old || (old.k === 'maybe' && k === 'yes')) {   // a new match, or a maybe that just became a yes
      b.m[id] = { ...(old || {}), k, at: Date.now(), [side]: 1, [them]: 0 };
      match = { id, k };
      const now = Date.now();
      if (now - (b.nt[them] || 0) > NOTE_GAP) {
        b.nt[them] = now;
        await ctx.notify(them, k === 'yes' ? 'Both yes 🍸' : 'A maybe-match 🍸', `You and ${pair[side].name} matched on something in the Bar. Only you two can see it.`);
      }
    } else if (old.k === 'yes' && k === 'maybe') old.k = 'maybe';
    ctx.save();
    return { ok: true, match };
  }

  if (act === 'seen') {   // the reveal was shown on this phone
    const ids = Array.isArray(body.ids) ? body.ids.slice(0, 200).map(String) : Object.keys(b.m);   // only what was actually shown
    let n = 0; for (const id of ids) { const x = b.m[id]; if (x && !x[side]) { x[side] = 1; n++; } }
    if (n) ctx.save();
    return { ok: true, n };
  }

  if (act === 'add') {   // a secret card of your own; your partner answers it blind
    const t = String(body.t || '').replace(/\s+/g, ' ').trim().slice(0, 140), cat = CATS.includes(body.cat) ? body.cat : 'flirt';
    if (t.length < 4) return { error: 'too-short' };
    if (b.cards.filter(c => c.by === side).length >= 40) return { error: 'full' };
    const c = { id: 'c' + (++b.n), by: side, t, cat, at: Date.now() };
    b.cards.push(c); ctx.save();
    return { ok: true, id: c.id };
  }

  if (act === 'unadd') {   // take back a secret card you wrote (only if it hasn't become a match)
    const i = b.cards.findIndex(c => c.id === body.id && c.by === side);
    if (i < 0) return { error: 'no-card' };
    if (b.m[body.id]) return { error: 'matched' };
    b.cards.splice(i, 1); delete b.ans[them][body.id]; ctx.save();
    return { ok: true };
  }

  if (act === 'plan') {   // "Let's do it" -> planned; "We did it" -> done (points for both + the garden grows)
    const m = b.m[String(body.id || '')], st = body.st;
    if (!m) return { error: 'no-match' };
    if (!['planned', 'done', null].includes(st ?? null)) return { error: 'bad-state' };
    if (m.p === 'done') return { error: 'already-done' };
    if (st === 'done') {
      m.p = 'done'; m.pat = Date.now();
      ctx.bonus(side, DONE_PTS, 'Bar: did a both-yes together 🍸'); ctx.bonus(them, DONE_PTS, 'Bar: did a both-yes together 🍸'); ctx.grow(pair, DONE_GROW);
    } else if (st === 'planned') { m.p = 'planned'; m.pat = Date.now(); m.by = side; }
    else { delete m.p; delete m.pat; delete m.by; }
    ctx.save();
    return { ok: true, pts: st === 'done' ? DONE_PTS : 0 };
  }
  return { error: 'unknown' };
}

export function view(pair, side) {
  if (!pair || !pair.a || !pair.b) return null;
  const them = side === 'a' ? 'b' : 'a', b = pair.bar || {}, ans = (b.ans || {}), m = b.m || {}, cards = b.cards || [];
  const matches = Object.entries(m).map(([id, x]) => {
    const c = id[0] === 'c' && cards.find(y => y.id === id);
    return { id, k: x.k, at: x.at, fresh: !x[side], p: x.p || null, pat: x.pat || 0, mine: x.by === side, ...(c ? { t: c.t, cat: c.cat, by: c.by === side ? 'me' : 'them' } : {}) };
  }).sort((p, q) => q.at - p.at);
  return {
    mine: { ...(ans[side] || {}) },   // only your own answers, so your deck knows what's left
    // their secret cards (to answer) and yours (to see what you asked); nothing about how they answered anything
    cards: cards.map(c => ({ id: c.id, t: c.t, cat: c.cat, by: c.by === side ? 'me' : 'them', at: c.at })),
    matches,   // no partner progress counts either: a count that moves without a match would hint at a no
  };
}
