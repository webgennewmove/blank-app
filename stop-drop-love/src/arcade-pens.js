// Penalty Shootout: 5 kicks each, alternating, then sudden death.
// Each kick the shooter secretly picks one of 6 goal zones (0-2 top row, 3-5 bottom, left to right) and the keeper picks a dive zone.
// Nothing about the other's pick leaves the server until both are in: same zone = saved, anything else = goal.
const other = s => s === 'a' ? 'b' : 'a';
const REG = 5, MAX_ROUNDS = 15;   // after 15 rounds each it's a tie (it never gets there in practice)
const NUDGE_MS = 15 * 60000;      // at most one "your move" push per person per 15 minutes (and only if they're away)

export function pensStart(first) {   // the challenged one shoots first
  return { first, kicks: [], cur: { shot: null, dive: null }, nudged: { a: 0, b: 0 } };
}
const shooterOf = (P, n) => n % 2 === 0 ? P.first : other(P.first);
const tally = P => {
  const t = { a: { n: 0, g: 0 }, b: { n: 0, g: 0 } };
  for (const k of P.kicks) { t[k.s].n++; if (k.goal) t[k.s].g++; }
  return t;
};
function decided(P) {   // 'a' | 'b' | 'tie' | null
  const { a, b } = tally(P);
  if (a.n <= REG && b.n <= REG) {   // regulation: stop as soon as one side can't catch up
    if (a.g > b.g + (REG - b.n)) return 'a';
    if (b.g > a.g + (REG - a.n)) return 'b';
    if (a.n < REG || b.n < REG) return null;
  }
  if (a.n !== b.n) return null;     // sudden death: only after both have kicked
  if (a.g !== b.g) return a.g > b.g ? 'a' : 'b';
  return a.n >= MAX_ROUNDS ? 'tie' : null;
}

// /a/pens/pick { id, n, zone }: n is the kick number the phone is answering, so a stale tap can't land on the next kick
export async function pensApi(path, body, ctx) {
  const { M, side, pair, save, notify, finish } = ctx;
  if (path !== '/a/pens/pick') return { error: 'none' };
  if (!M || M.state !== 'play' || M.game !== 'pens' || body.id !== M.id || !M.pens) return { error: 'none' };
  const P = M.pens, n = P.kicks.length, zone = Math.round(+body.zone);
  if (+body.n !== n) return { error: 'stale' };
  if (!(zone >= 0 && zone <= 5)) return { error: 'zone' };
  const role = shooterOf(P, n) === side ? 'shot' : 'dive', them = other(side);
  if (P.cur[role] != null) return { ok: true, waiting: true };   // already locked in; picks can't be changed
  P.cur[role] = zone;
  const theirs = role === 'shot' ? 'dive' : 'shot';
  if (P.cur[theirs] == null) {   // first one in: maybe nudge the other, gently
    if (Date.now() - (P.nudged[them] || 0) > NUDGE_MS) {
      P.nudged[them] = Date.now();
      await notify(them, `${pair[side].name} is ready ⚽`, role === 'shot' ? 'Get in goal. Pick your dive.' : 'Step up. Pick your spot.');
    }
    await save(); return { ok: true, waiting: true };
  }
  const k = { s: shooterOf(P, n), shot: P.cur.shot, dive: P.cur.dive, at: Date.now() };
  k.goal = k.shot !== k.dive;
  P.kicks = [...P.kicks, k]; P.cur = { shot: null, dive: null };
  const t = tally(P); M.scores = { a: t.a.g, b: t.b.g };
  const w = decided(P);
  if (w) await finish(w);
  await save();
  return { ok: true, kick: { by: k.s === side ? 'me' : 'them', shot: k.shot, dive: k.dive, goal: k.goal }, done: !!w };
}

// What one phone may see: every finished kick in full, but for the kick in progress only its own pick and whether the other is in.
export function pensView(M, side) {
  const P = M.pens, them = other(side), n = P.kicks.length, t = tally(P);
  const role = shooterOf(P, n) === side ? 'shoot' : 'keep';
  const mine = role === 'shoot' ? P.cur.shot : P.cur.dive, theirsIn = (role === 'shoot' ? P.cur.dive : P.cur.shot) != null;
  const pens = {
    goals: { me: t[side].g, them: t[them].g }, taken: { me: t[side].n, them: t[them].n }, first: P.first === side ? 'me' : 'them',
    kicks: P.kicks.map(k => ({ by: k.s === side ? 'me' : 'them', shot: k.shot, dive: k.dive, goal: k.goal })),
    cur: M.state === 'play' ? { n, role, mine, theirsIn } : null,
  };
  return { pens, needs: M.state === 'play' && mine == null };
}
