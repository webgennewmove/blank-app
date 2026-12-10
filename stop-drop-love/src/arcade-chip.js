// Spicy Chip: 16 hearts on a plate. Each of you secretly hides a chilli under one heart.
// Then you take turns eating a heart. Eat the heart your partner spiced and you lose. You can't eat your own chilli.
// Neither chilli leaves the server until the match is over.
const other = s => s === 'a' ? 'b' : 'a';
export const CHIP_N = 16;
const NUDGE_MS = 15 * 60000;   // at most one "your turn" push per person per 15 minutes

export function chipStart(first) {   // the challenged one eats first
  return { bombs: { a: null, b: null }, gone: [], turn: first, nudged: { a: 0, b: 0 } };
}
const cell = v => { const n = Math.round(+v); return n >= 0 && n < CHIP_N ? n : null; };

async function nudge(C, ctx, who, title, body) {
  if (Date.now() - (C.nudged[who] || 0) < NUDGE_MS) return;
  C.nudged[who] = Date.now(); await ctx.notify(who, title, body);
}

// POST /a/chip/hide { id, cell }   ·   POST /a/chip/eat { id, n, cell } (n = hearts eaten so far, so a stale tap can't land twice)
export async function chipApi(path, body, ctx) {
  const { M, side, pair, save, finish } = ctx, them = other(side), nm = pair[side].name;
  if (!M || M.state !== 'play' || M.game !== 'chip' || !M.chip || body.id !== M.id) return { error: 'none' };
  const C = M.chip, x = cell(body.cell);
  if (x == null) return { error: 'cell' };
  if (path === '/a/chip/hide') {
    if (C.bombs[side] != null) return { ok: true };   // hidden is hidden: no moving it
    C.bombs[side] = x;
    if (C.bombs[them] == null) await nudge(C, ctx, them, `🌶️ ${nm} hid their chilli`, 'Hide yours, then the eating starts.');
    else await nudge(C, ctx, C.turn, '🌶️ Both chillies are hidden', C.turn === them ? 'You eat first. Pick a heart… carefully.' : `${nm} is about to eat first.`);
    await save(); return { ok: true };
  }
  if (path === '/a/chip/eat') {
    if (C.bombs.a == null || C.bombs.b == null) return { error: 'hiding' };
    if (C.turn !== side) return { error: 'turn' };
    if (+body.n !== C.gone.length) return { error: 'stale' };
    if (C.gone.some(g => g.c === x)) return { error: 'gone' };
    if (x === C.bombs[side]) return { error: 'own' };
    const hot = x === C.bombs[them];
    C.gone = [...C.gone, { c: x, by: side, hot }];
    M.scores = { a: C.gone.filter(g => g.by === 'a' && !g.hot).length, b: C.gone.filter(g => g.by === 'b' && !g.hot).length };
    if (hot) { await finish(them); await save(); return { ok: true, hot: true, done: true }; }
    C.turn = them;
    const left = n => [...Array(CHIP_N).keys()].filter(i => !C.gone.some(g => g.c === i) && i !== C.bombs[n]);
    if (!left(them).length) { await finish('tie'); await save(); return { ok: true, hot: false, done: true }; }   // only a shared chilli is left
    await nudge(C, ctx, them, `🌶️ ${nm} survived. Your turn`, `${CHIP_N - C.gone.length} hearts left. One of them bites.`);
    await save(); return { ok: true, hot: false };
  }
  return { error: 'none' };
}

// What one phone may see: your own chilli, whether theirs is hidden, every heart eaten so far. Both chillies once it's over.
export function chipView(M, side) {
  const C = M.chip, them = other(side), rel = s => s === side ? 'me' : 'them', over = M.state === 'done';
  const phase = C.bombs[side] == null || C.bombs[them] == null ? 'hide' : over ? 'over' : 'eat';
  const chip = { phase, mine: C.bombs[side], theirsIn: C.bombs[them] != null, theirs: over ? C.bombs[them] : null, turn: rel(C.turn),
    gone: C.gone.map(g => ({ c: g.c, by: rel(g.by), hot: g.hot })), n: C.gone.length };
  return { chip, needs: M.state === 'play' && (C.bombs[side] == null || (phase === 'eat' && C.turn === side)) };
}
