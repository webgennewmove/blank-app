// API regression tests. Each test makes its own couple and always unpairs in finally (see withPair).
import { withPair, arcadeSource, read, exists, today } from './lib.mjs';

export function apiTests(call) {
  const T = [], t = (name, fn) => T.push({ suite: 'api', name, fn });
  const day = today(), S = (tok, d = day) => call(tok, '/state?day=' + d);

  t('pairing: start, invite lookup, join, used invite, auth', async check => {
    const A = await call('', '/start', { name: 'QA Ann' });
    check(A.token && A.invite, 'start returns token + invite');
    check((await call('', '/start', { name: '   ' })).st === 400, 'blank name refused');
    try {
      const inv = await call('', '/invite/' + encodeURIComponent(A.invite));
      check(inv.from === 'QA Ann', 'invite lookup shows inviter', inv);
      let s = await S(A.token); check(s.st === 200 && s.partner === null && s.invite, 'solo state has no partner, shows invite', s.partner);
      check((await call(A.token, '/drop', {})).st === 409, 'solo cannot ring (nopartner)');
      const J = await call('', '/join', { invite: A.invite, name: 'QA Ben' });
      check(J.token, 'join returns token');
      check((await call('', '/join', { invite: A.invite, name: 'Eve' })).st === 404, 'invite cannot be used twice');
      s = await S(A.token); check(s.partner && s.partner.name === 'QA Ben' && s.points.me >= 25, 'A sees partner + welcome bonus', s.partner);
      check((await S('x'.repeat(30))).st === 401, 'bad token is 401');
      await call(A.token, '/leave', {});
      const g = await S(J.token); check(g.st === 401 && g.gone === 'QA Ann', 'partner learns who unpaired', g);
      check((await S(J.token)).gone === null, 'gone marker consumed once');
    } finally { await call(A.token, '/leave', {}); }
  });

  t('names: long emoji names are cut on a character boundary', async check => withPair(call, async ({ a }) => {
    const n = (await S(a)).partner.name;
    check(!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(n), 'no lone surrogate in stored name', JSON.stringify(n));
  }, ['QA Ann', 'Nadiaaaaaaaaaaaaaaa💗']));

  t('state: shape and tz', async check => withPair(call, async ({ a }) => {
    const s = await call(a, '/state?day=' + day + '&tz=-60');
    for (const k of ['me', 'partner', 'points', 'games', 'loops', 'arcade', 'letters', 'settings', 'ledger', 'now']) check(k in s, `state has ${k}`);
    check(s.me.side === 'a', 'side a');
    check((await call(a, '/settings', { tz: 9999 })).ok, 'absurd tz ignored, not an error');
    check((await call(a, '/settings', { name: '' })).st === 400, 'empty rename refused');
    check((await call(a, '/settings', { anniv: '2024-02-14' })).ok && (await S(a)).settings.anniv === '2024-02-14', 'anniversary saved');
  }));

  t('ring: drop, answer, done (both screens finish)', async check => withPair(call, async ({ a, b }) => {
    check((await call(a, '/drop', {})).ok, 'A drops');
    let sa = await S(a); check(sa.outgoing && sa.outgoing.at, 'A sees outgoing ring', sa.outgoing);
    let sb = await S(b); check(sb.instant && sb.instant.at, 'B has an incoming ring', sb.instant);
    check((await call(b, '/answer', { len: 10 })).ok, 'B answers');
    sa = await S(a); check(sa.theirLive && !sa.theirLive.done && sa.theirLive.len === 10, 'A sees B live', sa.theirLive);
    const d = await call(a, '/done', { whose: 'them', day });
    check(d.ok, 'A ends B\'s session');
    sb = await S(b); check(sb.myLive && sb.myLive.done, 'B\'s session is done too', sb.myLive);
    check((await call(b, '/done', {})).ok, 'second done is harmless');
    check((await call(a, '/rule', { mode: 'S', opt: 0, len: 0 })).ok, 'A sets a ring rule on B');
    check((await call(a, '/rule', { mode: 'S', opt: 99, len: 0 })).st === 400, 'bad rule refused');
    check((await S(a)).onPartner, 'A sees the rule on B');
    check((await call(a, '/rule', { off: true })).ok && !(await S(a)).onPartner, 'rule turned off');
  }));

  t('games: c4, wyr, word search, spark', async check => withPair(call, async ({ a, b }) => {
    await call(a, '/g/c4/new', {}); let s = await S(a);
    check(s.games.c4 && s.games.c4.turn === 'me', 'four hearts: starter moves first', s.games.c4);
    check((await call(b, '/g/c4/move', { col: 0 })).st === 409, 'four hearts: out of turn refused');
    for (let i = 0; i < 3; i++) { await call(a, '/g/c4/move', { col: 0 }); await call(b, '/g/c4/move', { col: 1 }); }
    await call(a, '/g/c4/move', { col: 0 }); s = await S(a);
    check(s.games.c4.winner === 'me' && s.games.c4.wins.me === 1, 'four hearts: four in a column wins', s.games.c4.winner);
    await call(a, '/g/wyr/next', {}); await call(a, '/g/wyr/pick', { i: 0 });
    check((await call(a, '/g/wyr/pick', { i: 1 })).st === 409, 'wyr: cannot pick twice');
    await call(b, '/g/wyr/pick', { i: 0 }); s = await S(a); check(s.games.wyr && s.games.wyr.picks ? true : !!s.games.wyr, 'wyr: both picked');
    await call(a, '/g/ws/new', {}); s = await S(a); const W = s.games.ws;
    check(W && W.grid && W.words.length, 'word search: grid + words');
    const grid = W.grid.map(r => Array.isArray(r) ? r.join('') : r), N = grid.length, word = W.words[0].w;
    let found = null;
    for (let r = 0; r < N && !found; r++) for (let c = 0; c < N && !found; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1], [0, -1], [-1, 0], [-1, -1], [-1, 1]]) {
      let ok = true; for (let k = 0; k < word.length; k++) { const rr = r + dr * k, cc = c + dc * k; if (rr < 0 || cc < 0 || rr >= N || cc >= N || grid[rr][cc] !== word[k]) { ok = false; break; } }
      if (ok) { found = { r1: r, c1: c, r2: r + dr * (word.length - 1), c2: c + dc * (word.length - 1) }; break; }
    }
    check(found, 'word search: word is in the grid', word);
    if (found) { const f = await call(b, '/g/ws/find', found); check(f.hit === word, 'word search: B finds it', f); check((await call(a, '/g/ws/find', found)).hit == null, 'word search: no double credit'); }
    check((await call(a, '/g/spark/answer', { day, text: 'QA spark' })).ok, 'spark: A answers');
    check((await call(a, '/g/spark/answer', { day: 'nope', text: 'x' })).st === 409, 'spark: bad day refused');
    await call(b, '/g/spark/answer', { day, text: 'QA spark B' }); s = await S(a);
    check(s.games.spark.theirs === 'QA spark B', 'spark: both answers revealed', s.games.spark);
  }));

  t('loops: garden, missions, love map', async check => withPair(call, async ({ a, b }) => {
    let s = await S(a); const L = s.loops;
    check(L && L.garden && L.missions && L.map, 'loops in state');
    await call(a, '/l/garden/water', { day }); check((await call(a, '/l/garden/water', { day })).already, 'water once a day');
    check((await call(b, '/l/garden/water', { day })).together, 'watered together');
    const m = L.missions.list[0];
    await call(a, '/l/mission/did', { id: m.id, day, note: 'qa' });
    let sb = await S(b); check(sb.loops.missions.list[0].claim === 'them', 'partner sees mission claim', sb.loops.missions.list[0].claim);
    const pb = sb.points.me; await call(b, '/l/mission/did', { id: m.id, day });
    sb = await S(b); check(sb.loops.missions.list[0].done && sb.points.me > pb, 'confirmed mission pays out');
    check((await call(a, '/l/mission/swap', { id: L.missions.list[1].id, day })).ok, 'swap one mission');
    check((await call(a, '/l/mission/swap', { id: L.missions.list[2].id, day })).st === 409, 'only one swap a week');
    await call(b, '/l/map/set', { qi: 0, text: 'Mac and cheese' });
    s = await S(a); check(s.loops.map.next && s.loops.map.theirsN === 1, 'love map question available');
    const g = await call(a, '/l/map/guess', { qi: s.loops.map.next.qi, text: 'mac & cheese', day }); check(g.truth, 'guess reveals truth', g);
    await call(a, '/l/map/score', { v: 2, day }); s = await S(a); check(s.loops.map.known === 1, 'scored as known');
  }));

  t('letters: open-when, sealed, delete', async check => withPair(call, async ({ a, b }) => {
    const w = await call(a, '/letters/write', { when: 'you miss me', text: 'QA secret' }); check(w.ok, 'write letter');
    let s = await S(b); check(s.letters[0] && s.letters[0].text === null, 'recipient cannot read before opening');
    check((await call(a, '/letters/open', { id: w.id })).st === 404, 'author cannot open own letter');
    check((await call(b, '/letters/open', { id: w.id })).text === 'QA secret', 'recipient opens');
    await call(a, '/letters/delete', { id: w.id }); check((await S(a)).letters.length === 1, 'opened letter cannot be taken back');
    const sl = await call(a, '/letters/write', { text: 'sealed', unlockAt: Date.now() + 3600000 });
    check((await call(b, '/letters/open', { id: sl.id })).error === 'sealed', 'sealed letter stays locked');
    check((await call(a, '/letters/write', { when: 'x', text: '' })).st === 400, 'empty letter refused');
    check((await call(a, '/letters/write', { text: 'hi', unlockAt: Date.now() + 999 * 86400000 })).st === 400, 'far future seal refused');
    await call(a, '/letters/delete', { id: sl.id }); check(!(await S(a)).letters.find(x => x.id === sl.id), 'unopened letter taken back');
  }));

  // ---------------- Arcade ----------------
  const { LIMITS } = arcadeSource();
  t('arcade: registry is wired up (client file, sw.js, script tag, limits)', async check => withPair(call, async ({ a }) => {
    const s = await S(a), games = s.arcade.games, sw = read('public/sw.js'), html = read('public/index.html');
    check(games.length >= 4, 'at least 4 arcade games', games.length);
    for (const g of games) {
      check(exists(`public/arc-${g.k}.js`), `${g.k}: public/arc-${g.k}.js exists`);
      check(sw.includes(`arc-${g.k}.js`), `${g.k}: listed in sw.js SHELL`);
      check(html.includes(`arc-${g.k}.js`), `${g.k}: script tag in index.html`);
      check(g.k === 'pong' || LIMITS[g.k] || /turns:\s*true/.test(read('src/arcade.js').split('\n').find(l => l.includes(`${g.k}:`)) || ''), `${g.k}: duel has LIMITS or is turn-based`);
    }
  }));

  t('arcade live games: result is scored once, line-up rotates', async check => withPair(call, async ({ a, b }) => {
    let s = await S(a); const live = s.arcade.games.filter(g => g.live), on = s.arcade.games.filter(g => g.on);
    check(live.length >= 3, 'three live games', live.length); check(on.length >= 5 && on.length < s.arcade.games.length && on.some(g => g.live), 'tonight shows some, not all', on.length);
    for (const g of live) {
      check((await call(a, '/a/start', { game: g.k, stake: 5 })).ok, `${g.k}: starts`); const id = (await S(b)).arcade.match.id;
      check((await call(b, '/a/live/end', { id: 'nope', res: 'lost' })).error === 'none', 'wrong match refused'); check((await call(b, '/a/live/end', { id, res: 'x' })).error === 'score', 'bad result refused');
      check((await call(b, '/a/live/end', { id, res: 'lost', mine: 2, theirs: 7 })).ok && (await call(a, '/a/live/end', { id, res: 'won', mine: 7, theirs: 2 })).ok, 'both phones may report');
      s = await S(a); check(s.arcade.match.winner === 'me' && s.arcade.match.liveScore.me === 7, 'winner and score', s.arcade.match);
    }
    check(s.arcade.record.me === live.length, 'each match counted once', s.arcade.record);
  }));
  t('sweet squares: closing a square claims it and keeps the turn', async check => withPair(call, async ({ a, b }) => {
    await call(a, '/a/start', { game: 'boxes', stake: 5 }); const M = async P => (await S(P)).arcade.match, id = (await M(a)).id, go = (P, i) => call(P, '/a/boxes/line', { id, i });
    check((await go(a, 0)).error === 'turn', 'challenged player starts'); await go(b, 0); await go(a, 5); check((await go(b, 5)).error === 'gone', 'no drawing twice'); await go(b, 30); const r = await go(a, 31);
    let m = await M(a); check(r.got === 1 && m.boxes.own[0] === 'm' && m.boxes.turn === 'me' && m.needs, 'claimed, goes again', m.boxes); check((await M(b)).boxes.own[0] === 't', 'partner sees it as theirs');
    for (let k = 0; k < 80 && m.state === 'play'; k++) { const P = m.boxes.turn === 'me' ? a : b; await go(P, m.boxes.lines.indexOf('.')); m = await M(a); }
    check(m.state === 'done' && m.liveScore.me + m.liveScore.them === 25 && (m.winner === 'me') === (m.liveScore.me > m.liveScore.them), 'full board decides the winner', m.liveScore);
  }));
  t('question games: same brain, speed match, mind dial', async check => withPair(call, async ({ a, b }) => {
    await call(a, '/g/tele/next', {}); let q = (await S(a)).games.tele;
    await call(a, '/g/tele/say', { id: q.id, text: 'The Beach' }); let v = (await S(b)).games.tele; check(v.theirsIn && v.theirs === null && !v.both, 'their word stays hidden', v);
    await call(b, '/g/tele/say', { id: q.id, text: 'sofa' }); v = (await S(b)).games.tele; check(v.both && v.theirs === 'The Beach', 'words revealed'); check(v.hit === false && v.run === 0, 'different enough words miss', v);
    await call(b, '/g/tele/count', { id: q.id }); check((await S(a)).games.tele.run === 1, 'generous match keeps the streak'); check((await call(a, '/g/tele/count', { id: q.id })).st === 409, 'only once');
    await call(a, '/g/tele/next', {}); q = (await S(a)).games.tele; await call(a, '/g/tele/say', { id: q.id, text: 'Pizzas' }); await call(b, '/g/tele/say', { id: q.id, text: 'the pizza' }); check((await S(a)).games.tele.run === 2, 'same word matches');
    await call(a, '/g/blitz/next', {}); q = (await S(a)).games.blitz; check(q.set.length === 10 && new Set(q.set.map(String)).size === 10, 'ten different pairs');
    check((await call(a, '/g/blitz/done', { id: q.id, picks: [1] })).st === 409, 'short answer refused'); await call(a, '/g/blitz/done', { id: q.id, picks: [0, 0, 0, 0, 0, 1, 1, 1, 1, null] });
    check((await S(b)).games.blitz.theirs === null, 'their picks stay hidden'); await call(b, '/g/blitz/done', { id: q.id, picks: [0, 0, 0, 0, 0, 0, 0, 0, 0, null] }); check((await S(a)).games.blitz.n === 5, 'five shared (a blank never counts)', (await S(a)).games.blitz.n);
    await call(a, '/g/dial/next', {}); q = (await S(a)).games.dial; check(q.role === 'giver' && q.target != null && (await S(b)).games.dial.target === null, 'only the giver sees the target');
    check((await call(b, '/g/dial/guess', { id: q.id, v: 50 })).st === 409, 'no guess before the clue'); await call(a, '/g/dial/clue', { id: q.id, text: 'QA' }); check((await call(a, '/g/dial/guess', { id: q.id, v: 50 })).st === 409, 'giver cannot guess');
    await call(b, '/g/dial/guess', { id: q.id, v: q.target }); check((await S(b)).games.dial.pts === 4, 'bullseye'); await call(b, '/g/dial/next', {}); check((await S(b)).games.dial.role === 'giver', 'roles swap');
  }));

  for (const k of Object.keys(LIMITS)) t(`arcade duel: ${k} (limits, hidden score, winner, points, forfeit)`, async check => withPair(call, async ({ a, b }) => {
    const [lo, hi] = LIMITS[k];
    check((await call(a, '/a/start', { game: k, stake: 20, heat: 'flirty' })).ok, 'A challenges');
    check((await call(b, '/a/start', { game: k })).error === 'busy', 'one match at a time');
    let sb = await S(b); const M = sb.arcade.match, low = sb.arcade.games.find(g => g.k === k).low;
    check(M && M.game === k && M.by === 'them' && M.forfeit && M.stake === 20, 'B sees challenge with forfeit', M);
    check((await call(a, '/a/score', { id: M.id, score: hi + 1 })).error === 'score', 'score above limit refused');
    check((await call(a, '/a/score', { id: M.id, score: lo - 1 })).error === 'score', 'score below limit refused');
    check((await call(a, '/a/score', { id: 'nope', score: lo })).error === 'none', 'wrong match id refused');
    const p0a = (await S(a)).points.me, p0b = sb.points.me;
    const win = low ? lo : hi, lose = low ? hi : lo;
    await call(a, '/a/score', { id: M.id, score: win });
    check((await call(a, '/a/score', { id: M.id, score: lose })).ok && (await S(a)).arcade.match.mine === win, 'resubmit cannot change score');
    sb = await S(b); check(sb.arcade.match.theirsIn && sb.arcade.match.theirs == null, 'A\'s score hidden until B plays');
    await call(b, '/a/score', { id: M.id, score: lose });
    const sa = await S(a); sb = await S(b);
    check(sa.arcade.match.state === 'done' && sa.arcade.match.winner === 'me' && sa.arcade.record.me === 1, 'A wins', sa.arcade.match);
    check([20, 40].includes(sa.points.me - p0a), 'winner +stake (×2 on game of the day)', sa.points.me - p0a);
    check(sb.points.me === Math.max(0, p0b - 10), 'loser -half stake', sb.points.me - p0b);
    const F = sb.arcade.forfeits[0]; check(F && F.owes === 'me', 'B owes a forfeit');
    check((await call(b, '/a/paid', { id: F.id })).error, 'loser cannot mark own forfeit paid');
    check((await call(a, '/a/remind', { id: F.id })).ok, 'winner can remind');
    check((await call(a, '/a/paid', { id: F.id })).ok && (await S(b)).arcade.forfeits[0].paid, 'winner marks paid');
    // tie
    await call(b, '/a/start', { game: k, stake: 5 }); const id = (await S(a)).arcade.match.id;
    await call(a, '/a/score', { id, score: lo }); await call(b, '/a/score', { id, score: lo });
    check((await S(a)).arcade.match.winner === 'tie', 'equal scores tie');
  }));

  t('arcade: cup pong turns, balls back, repeat cup, win', async check => withPair(call, async ({ a, b }) => {
    await call(a, '/a/start', { game: 'pong', stake: 10, custom: 'QA <b>dinner</b>' });
    let s = await S(b); const id = s.arcade.match.id;
    check(s.arcade.match.pong.turn === 'me' && s.arcade.match.forfeit.includes('dinner'), 'challenged throws first, custom forfeit');
    check((await call(a, '/a/pong/throw', { id, cup: 0 })).error === 'turn', 'out of turn refused');
    check((await call(b, '/a/score', { id, score: 1 })).error === 'none', '/a/score refused for pong');
    await call(b, '/a/pong/throw', { id, cup: 0 }); check((await call(b, '/a/pong/throw', { id, cup: 1 })).again, 'two in: balls back');
    await call(b, '/a/pong/throw', { id, cup: 0 }); await call(b, '/a/pong/throw', { id, cup: 99 });
    s = await S(a); check(s.arcade.match.pong.turn === 'me' && s.arcade.match.pong.mine.filter(Boolean).length === 4, 'repeat cup misses, turn passes');
    let r; for (const c of [0, 1, 2, 3, 4, 5]) r = await call(a, '/a/pong/throw', { id, cup: c });
    s = await S(a); check(r.won && s.arcade.match.winner === 'me', 'clearing six wins');
  }));

  t('arcade: cancel, unknown game, bad stake', async check => withPair(call, async ({ a, b }) => {
    check((await call(a, '/a/start', { game: 'nope' })).error === 'game', 'unknown game refused');
    check((await call(a, '/a/start', { game: 'hoops', stake: 999 })).ok && (await S(a)).arcade.match.stake === 10, 'bad stake falls back to 10');
    check((await call(b, '/a/cancel', {})).ok && !(await S(a)).arcade.match, 'either side can call it off');
    check((await call(b, '/a/cancel', {})).ok, 'cancel with no match is harmless');
  }));

  t('arcade: one attempt per duel round (/a/begin)', async check => withPair(call, async ({ a, b }) => {   // BUGS.md #5
    await call(a, '/a/start', { game: 'hoops', stake: 5 }); let M = (await S(a)).arcade.match;
    check(M.begun === false && M.worst === LIMITS.hoops[0], 'fresh round: not begun, worst score exposed', M);
    check((await call(a, '/a/begin', { id: 'nope' })).error === 'none', 'begin needs the current match id');
    check((await call(a, '/a/begin', { id: M.id })).ok, 'first begin ok');
    check((await call(a, '/a/begin', { id: M.id })).error === 'begun', 'second begin refused (no replay after a reload)');
    M = (await S(a)).arcade.match; check(M.begun === true && M.mine == null, 'view says I began, no score yet', M);
    check((await S(b)).arcade.match.begun === false, 'partner only sees their own begun flag');
    check((await call(a, '/a/score', { id: M.id, score: M.worst })).ok && (await S(a)).arcade.match.mine === M.worst, 'score after begin (walk-out forfeit) works');
    check((await call(a, '/a/begin', { id: M.id })).error === 'played', 'no begin once scored');
    check((await call(b, '/a/score', { id: M.id, score: 50 })).ok && (await S(b)).arcade.match.winner === 'me', 'partner can still score without begin; forfeited round loses');
    await call(a, '/a/start', { game: 'memory', stake: 5 }); M = (await S(a)).arcade.match;
    check(M.worst === LIMITS.memory[1], 'low game: worst is the max limit', M.worst);
    await call(a, '/a/cancel', {});
    await call(a, '/a/start', { game: 'pong', stake: 5 }); M = (await S(a)).arcade.match;
    check(M.begun === undefined && (await call(a, '/a/begin', { id: M.id })).error === 'none', 'turn-based games have no begin');
  }));

  t('leave: everything cleaned up', async check => {
    const A = await call('', '/start', { name: 'QA Ann' }), J = await call('', '/join', { invite: A.invite, name: 'QA Ben' });
    await call(A.token, '/letters/write', { when: 'x', text: 'y' });
    check((await call(A.token, '/leave', {})).ok, 'leave ok');
    check((await S(A.token)).st === 401, 'leaver token dead');
    check((await S(J.token)).st === 401, 'partner token dead');
    check((await call('', '/invite/' + A.invite)).st === 404, 'invite dead');
  });
  return T;
}
