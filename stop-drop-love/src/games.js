// Stop, Drop & Love: two-player games played live between the two phones.
// Every game lives on the pair record (pair.games) and is shown relative to the viewer ('me' / 'them').

const pick = a => a[Math.floor(Math.random() * a.length)];
const rid = () => Math.random().toString(36).slice(2, 8);

// ---------------- word search ----------------
const WS_WORDS = ['KISS', 'HUG', 'CUDDLE', 'ROMANCE', 'DARLING', 'HONEY', 'CRUSH', 'BABE', 'PASSION', 'ADORE', 'CHERISH', 'SPARK',
  'SOULMATE', 'DATE', 'FLIRT', 'HEART', 'ROSES', 'CANDLE', 'DANCE', 'DREAM', 'WINK', 'BLUSH', 'STARS', 'PICNIC', 'SUNSET', 'MOVIE',
  'PIZZA', 'WINE', 'LAUGH', 'SMILE', 'TOGETHER', 'CALL', 'PROMISE', 'DEVOTED', 'SWEET', 'CUTIE', 'LOVER', 'FOREVER', 'TENDER',
  'MOON', 'BLOSSOM', 'COSY', 'SNUGGLE', 'GIGGLE', 'DIMPLES', 'GORGEOUS', 'HANDSOME', 'BEAUTY', 'ANGEL', 'TREASURE', 'VELVET',
  'CHOCOLATE', 'SERENADE', 'POETRY', 'LOCKET', 'VALENTINE', 'AMOUR', 'BELOVED', 'DESIRE', 'EMBRACE', 'FOND', 'GLOW', 'HONEYMOON'];
const WS_N = 10, DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
function makeWordSearch() {
  const g = Array.from({ length: WS_N }, () => Array(WS_N).fill(''));
  const pool = WS_WORDS.filter(w => w.length <= WS_N).sort(() => Math.random() - .5), words = [];
  for (const w of pool) {
    if (words.length >= 8) break;
    for (let t = 0; t < 150; t++) {
      const [dr, dc] = words.length < 3 ? pick(DIRS.slice(0, 3)) : pick(DIRS), r = Math.floor(Math.random() * WS_N), c = Math.floor(Math.random() * WS_N);
      const er = r + dr * (w.length - 1), ec = c + dc * (w.length - 1);
      if (er < 0 || er >= WS_N || ec < 0 || ec >= WS_N) continue;
      let ok = true;
      for (let i = 0; i < w.length; i++) { const x = g[r + dr * i][c + dc * i]; if (x && x !== w[i]) { ok = false; break; } }
      if (!ok) continue;
      for (let i = 0; i < w.length; i++) g[r + dr * i][c + dc * i] = w[i];
      words.push({ w, r, c, dr, dc }); break;
    }
  }
  const AZ = 'ABCDEFGHIJKLMNOPRSTUVWY';
  return { id: rid(), grid: g.map(row => row.map(x => x || pick(AZ)).join('')), words, found: {}, start: Date.now(), done: false, winner: null };
}

// ---------------- four hearts (drop discs, four in a row wins) ----------------
const C4_R = 6, C4_C = 7;
function c4Line(b, r, c, who) {
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const cells = [[r, c]];
    for (const s of [1, -1]) for (let k = 1; k < 4; k++) {
      const rr = r + dr * k * s, cc = c + dc * k * s;
      if (rr < 0 || rr >= C4_R || cc < 0 || cc >= C4_C || b[rr * C4_C + cc] !== who) break;
      cells.push([rr, cc]);
    }
    if (cells.length >= 4) return cells;
  }
  return null;
}

// ---------------- would you rather ----------------
const WYR = [['A cosy night in', 'A fancy night out'], ['A beach holiday', 'A city break'], ['Morning cuddles', 'Midnight talks'],
  ['Love letters', 'Surprise gifts'], ['Pizza forever', 'Sushi forever'], ['Read my mind', 'Know our future'], ['Dance in the rain', 'Stargaze on a rooftop'],
  ['A road trip', 'A flight somewhere new'], ['Breakfast in bed', 'Dinner under the stars'], ['Only text', 'Only call'], ['Matching tattoos', 'Matching outfits'],
  ['Cook together', 'Order in'], ['A movie marathon', 'A game night'], ['Live by the sea', 'Live in the mountains'], ['Sweet', 'Savoury'], ['A cat', 'A dog'],
  ['Sunrise', 'Sunset'], ['Give up music', 'Give up films'], ['Hug for an hour', 'Kiss for a minute'], ['Picnic in the park', 'A fancy restaurant'],
  ['A big wedding', 'A tiny elopement'], ['A snow holiday', 'A sun holiday'], ['A theme park', 'A spa day'], ['Travel to the past', 'Travel to the future'],
  ['Be famous together', 'Be secret millionaires'], ['A coffee date', 'An ice cream date'], ['Long voice notes', 'Long texts'], ['Plan every date', 'Be surprised every date'],
  ['Stay up all night talking', 'Fall asleep on call'], ['Paris', 'Tokyo'], ['A pet together', 'A garden together'], ['A song written about you', 'A painting of you'],
  ['A lazy Sunday', 'An adventure Sunday'], ['Always be 10 minutes early', 'Always be 10 minutes late'], ['Know every language', 'Play every instrument'],
  ['Never have to sleep', 'Never have to eat'], ['A private chef', 'A private driver'], ['Relive our first date', 'Skip ahead to our 10th anniversary'],
  ['Be stuck in a lift together', 'Be stuck on a desert island together'], ['Fight a goose', 'Sing in public'], ['Rainy day indoors', 'Sunny day outdoors'],
  ['Unlimited flights', 'Unlimited takeaways'], ['A slow dance', 'A pillow fight'], ['Be the big spoon', 'Be the little spoon']];

// ---------------- truth or dare (phone and video friendly) ----------------
const TRUTHS = ['What did you first notice about me?', 'When did you know you liked me?', "What's a habit of mine you secretly love?",
  "What's the most romantic thing you've imagined us doing?", "What's one thing you've never told me?", 'Which outfit of mine is your favourite?',
  "What's your most embarrassing moment with me?", 'When did you last get jealous? Be honest.', "What's a dream date you haven't told me about?",
  'Rate our first kiss out of 10. Be honest.', 'What song makes you think of me?', "What's something I do that makes you blush?",
  "What's the cheesiest thing you've thought about me today?", "What's your favourite memory of us?", 'What nickname do you secretly want me to call you?',
  "What's one thing you want us to try together?", 'Have you ever scrolled way back through my photos? How far?', 'What would you write in a love letter to me right now?',
  'What small thing I did do you still think about?', "What's the weirdest dream you've had about me?", 'When do you miss me the most?',
  'If we had a song, what would it be?', 'What do you think we will be doing in 5 years?', "What's a compliment you've never said out loud?",
  'What was your first impression of me, honestly?', 'What do you love most about my voice?', 'What made you smile today, apart from me?',
  "What's the most attractive thing about my personality?", 'If you could relive one day with me, which one?', 'What do you do when you can\'t stop thinking about me?'];
const DARES = ['Send me the last photo in your camera roll.', 'Sing me the chorus of a love song right now.', "Say 'I love you' in your silliest voice.",
  'Send a selfie with your most dramatic pout.', 'Describe me in 3 words, slowly and seriously.', 'Change my contact name to something cute and show me.',
  'Do your best impression of me.', 'Send me a voice note saying something sweet.', 'Make up a 4-line poem about me, right now.', 'Tell me a joke so bad I groan.',
  'Blow me a kiss on camera.', 'Hold eye contact on video for 30 seconds without laughing.', 'Talk in a fake accent for the next 2 minutes.',
  'Dance for 15 seconds to the next song that plays.', 'Write my name on your hand and show me.', 'Tell me 3 things you love about me in 30 seconds.',
  'Do 10 squats while saying my name each time.', 'Show me your best flirty wink.', 'Send the silliest selfie you dare.', 'Make a heart with your hands on camera and hold it for 10 seconds.',
  'Plan our next date out loud in 60 seconds.', 'Make up a song about my eyes.', 'Pretend to propose to me, as dramatically as possible.', 'Let me pick your phone wallpaper for a day.',
  'Tell your most embarrassing story in 60 seconds.', 'Do your best runway walk on video.', 'Give me a 20-second compliment without pausing.', 'Whisper something sweet into the mic.',
  'Show me the funniest meme on your phone.', 'Recreate your best "missing you" face.'];

// ---------------- API ----------------
export async function gamesApi(path, body, ctx) {
  const { pair, side, them, award, save, notify } = ctx;
  const G = pair.games = pair.games || {};
  const name = pair[side].name;
  const ok = async () => { await save(); return { ok: true }; };

  if (path === '/g/ws/new') {
    if (G.ws && !G.ws.done && !body.force) return { ok: true };
    G.ws = makeWordSearch();
    await notify(them, `${name} started a word search race 🔎`, 'First to find the most words wins. Go!');
    return ok();
  }
  if (path === '/g/ws/find') {
    const W = G.ws; if (!W || W.done) return { ok: false };
    const { r1, c1, r2, c2 } = body; const hit = W.words.find(x => !W.found[x.w] && (() => {
      const er = x.r + x.dr * (x.w.length - 1), ec = x.c + x.dc * (x.w.length - 1);
      return (x.r === r1 && x.c === c1 && er === r2 && ec === c2) || (x.r === r2 && x.c === c2 && er === r1 && ec === c1);
    })());
    if (!hit) return { ok: true, hit: null };
    W.found[hit.w] = side; award(side, 3, `Found ${hit.w} in the word search 🔎`);
    if (Object.keys(W.found).length === W.words.length) {
      W.done = true; const n = s => Object.values(W.found).filter(v => v === s).length;
      W.winner = n(side) === n(them) ? 'tie' : n(side) > n(them) ? side : them;
      if (W.winner === 'tie') { award(side, 5, 'Word search tie 🤝'); award(them, 5, 'Word search tie 🤝'); } else award(W.winner, 10, 'Won the word search 🏆');
    }
    await save(); return { ok: true, hit: hit.w };
  }

  if (path === '/g/c4/new') {
    const C = G.c4; if (C && !C.winner && !body.force) return { ok: true };
    const first = C ? (C.winner && C.winner !== 'draw' ? other(C.winner) : other(C.first)) : side;
    G.c4 = { id: rid(), board: '.'.repeat(C4_R * C4_C), turn: first, first, winner: null, line: null, last: null };
    if (first === them) await notify(them, 'Four Hearts: your move 💗', `${name} wants a game. You go first.`);
    return ok();
  }
  if (path === '/g/c4/move') {
    const C = G.c4, col = +body.col; if (!C || C.winner || C.turn !== side || !(col >= 0 && col < C4_C)) return { ok: false };
    let row = -1; for (let r = C4_R - 1; r >= 0; r--) if (C.board[r * C4_C + col] === '.') { row = r; break; }
    if (row < 0) return { ok: false };
    const b = C.board.split(''); b[row * C4_C + col] = side; C.board = b.join(''); C.last = [row, col];
    const line = c4Line(C.board, row, col, side);
    pair.c4wins = pair.c4wins || { a: 0, b: 0 };
    if (line) { C.winner = side; C.line = line; pair.c4wins[side]++; award(side, 15, 'Won Four Hearts 🏆'); await notify(them, `${name} won Four Hearts 😏`, 'Rematch?'); }
    else if (!C.board.includes('.')) { C.winner = 'draw'; award(side, 5, 'Four Hearts draw 🤝'); award(them, 5, 'Four Hearts draw 🤝'); }
    else { C.turn = them; await notify(them, 'Your move 💗', `${name} played. Four Hearts is waiting.`); }
    return ok();
  }

  if (path === '/g/wyr/next') {
    const Q = G.wyr; if (Q && !(Q.picks.a != null && Q.picks.b != null) && !body.force) return { ok: true };
    pair.wyrUsed = pair.wyrUsed || []; const pool = WYR.map((_, i) => i).filter(i => !pair.wyrUsed.includes(i));
    const i = pick(pool.length ? pool : WYR.map((_, i) => i)); pair.wyrUsed = [...pair.wyrUsed, i].slice(-30);
    G.wyr = { id: rid(), q: WYR[i], picks: { a: null, b: null } };
    return ok();
  }
  if (path === '/g/wyr/pick') {
    const Q = G.wyr, i = +body.i; if (!Q || Q.picks[side] != null || !(i === 0 || i === 1)) return { ok: false };
    Q.picks[side] = i;
    if (Q.picks[them] != null) {
      pair.wyrStats = pair.wyrStats || { match: 0, total: 0 }; pair.wyrStats.total++;
      if (Q.picks[them] === i) { pair.wyrStats.match++; award(side, 3, 'Same wavelength ✨'); award(them, 3, 'Same wavelength ✨'); }
      else { award(side, 1, 'Opposites attract 🧲'); award(them, 1, 'Opposites attract 🧲'); }
    } else await notify(them, 'Would you rather… 🤔', `${name} picked. Your turn.`);
    return ok();
  }

  if (path === '/g/td/start') {
    if (G.td) return { ok: true };
    G.td = { id: rid(), turn: side, status: 'choose', kind: null, card: null, result: null };
    return ok();
  }
  if (path === '/g/td/choose') {
    const T = G.td, kind = body.kind; if (!T || T.turn !== side || T.status !== 'choose' || !['truth', 'dare'].includes(kind)) return { ok: false };
    pair.tdUsed = pair.tdUsed || []; const list = kind === 'truth' ? TRUTHS : DARES;
    const pool = list.filter(x => !pair.tdUsed.includes(x)); const card = pick(pool.length ? pool : list);
    pair.tdUsed = [...pair.tdUsed, card].slice(-40);
    Object.assign(T, { kind, card, status: 'doing', result: null });
    await notify(them, `${name} picked ${kind === 'truth' ? 'Truth 🤫' : 'Dare 🔥'}`, 'Open the app to judge it.');
    return ok();
  }
  if (path === '/g/td/judge') {
    const T = G.td; if (!T || T.turn === side || T.status !== 'doing') return { ok: false };
    T.result = body.ok ? 'done' : 'chicken'; T.status = 'done';
    if (body.ok) award(T.turn, 4, T.kind === 'truth' ? 'Told the truth 🤫' : 'Did the dare 🔥');
    return ok();
  }
  if (path === '/g/td/next') {
    const T = G.td; if (!T || T.status !== 'done') return { ok: true };
    Object.assign(T, { id: rid(), turn: other(T.turn), status: 'choose', kind: null, card: null, result: null });
    if (T.turn !== side) await notify(T.turn, 'Truth or dare? 😏', 'Your turn to pick.');
    return ok();
  }
  return null;
}
const other = s => s === 'a' ? 'b' : 'a';

export function gamesView(pair, side) {
  const G = pair.games || {}, them = other(side), rel = s => s === side ? 'me' : s === them ? 'them' : s;
  const out = {};
  if (G.ws) {
    const W = G.ws;
    out.ws = { id: W.id, grid: W.grid, done: W.done, winner: rel(W.winner),
      words: W.words.map(x => W.found[x.w] ? { w: x.w, by: rel(W.found[x.w]), r: x.r, c: x.c, dr: x.dr, dc: x.dc } : { w: x.w, by: null }),
      score: { me: Object.values(W.found).filter(v => v === side).length, them: Object.values(W.found).filter(v => v === them).length } };
  }
  if (G.c4) {
    const C = G.c4;
    out.c4 = { id: C.id, board: C.board.replace(/[ab]/g, x => x === side ? 'm' : 't'), turn: rel(C.turn), winner: rel(C.winner), line: C.line, last: C.last,
      wins: { me: (pair.c4wins || {})[side] || 0, them: (pair.c4wins || {})[them] || 0 } };
  }
  if (G.wyr) {
    const Q = G.wyr, both = Q.picks.a != null && Q.picks.b != null;
    out.wyr = { id: Q.id, q: Q.q, mine: Q.picks[side], theirsIn: Q.picks[them] != null, theirs: both ? Q.picks[them] : null, both,
      stats: pair.wyrStats || { match: 0, total: 0 } };
  }
  if (G.td) { const T = G.td; out.td = { id: T.id, turn: rel(T.turn), status: T.status, kind: T.kind, card: T.card, result: T.result }; }
  return out;
}
