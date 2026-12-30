// Sweet Squares: a 5×5 grid. Take turns drawing one line; close a square and it's yours, and you go again.
export const BX = 5, BH = 30;   // lines 0-29 are horizontal (row*5+col), 30-59 vertical (30+row*6+col)
export const boxLines = b => { const r = Math.floor(b / BX), c = b % BX; return [r * 5 + c, (r + 1) * 5 + c, BH + r * 6 + c, BH + r * 6 + c + 1]; };
export const boxesStart = first => ({ lines: '.'.repeat(60), own: '.'.repeat(25), turn: first, n: 0, last: null });
const put = (s, i, v) => s.slice(0, i) + v + s.slice(i + 1);
export async function boxesApi(path, body, { pair, side, M, save, notify, finish }) {
  if (path !== '/a/boxes/line') return null;
  if (!M || M.state !== 'play' || M.game !== 'boxes' || body.id !== M.id) return { error: 'none' };
  const B = M.boxes, them = side === 'a' ? 'b' : 'a', i = Math.round(+body.i);
  if (B.turn !== side) return { error: 'turn' }; if (!(i >= 0 && i < 60) || B.lines[i] !== '.') return { error: 'gone' };
  B.lines = put(B.lines, i, side); B.n++; B.last = i; let got = 0;
  for (let b = 0; b < 25; b++) if (B.own[b] === '.' && boxLines(b).every(k => B.lines[k] !== '.')) { B.own = put(B.own, b, side); got++; }
  const mine = [...B.own].filter(x => x === side).length, theirs = [...B.own].filter(x => x === them).length;
  if (mine + theirs === 25) { M.liveScore = { [side]: mine, [them]: theirs }; await finish(mine > theirs ? side : them); }
  else if (!got) { B.turn = them; await notify(them, '🍬 Your line', `${pair[side].name} drew theirs. ${theirs}–${mine} to ${theirs >= mine ? 'you' : 'them'}.`); }
  await save(); return { ok: true, got };
}
export function boxesView(M, side) {
  const B = M.boxes, them = side === 'a' ? 'b' : 'a', rel = s => s.replace(/[ab]/g, x => x === side ? 'm' : 't');
  return { needs: M.state === 'play' && B.turn === side, boxes: { lines: rel(B.lines), own: rel(B.own), turn: B.turn === side ? 'me' : 'them', n: B.n, last: B.last }, liveScore: M.liveScore ? { me: M.liveScore[side], them: M.liveScore[them] } : null };
}
