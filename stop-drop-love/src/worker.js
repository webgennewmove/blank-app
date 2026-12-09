// Stop, Drop & Love: pairing, schedules and push notifications.
// Static files are served from /public; everything under /api is handled here.
// A cron trigger runs every minute and pushes "ring" notifications when a schedule comes due.

import { DurableObject } from 'cloudflare:workers';
import FILES from './assets.js';
import { gamesApi, gamesView, touchDay } from './games.js';
const bin = Object.fromEntries(Object.entries(FILES).map(([k, v]) => [k, { type: v.type, body: Uint8Array.from(atob(v.b64), c => c.charCodeAt(0)) }]));
function serve(path) {
  const f = bin[path === '/' ? '/index.html' : path] || bin['/index.html'];
  return new Response(f.body, { headers: { 'content-type': f.type, 'cache-control': path.endsWith('.png') ? 'public, max-age=86400' : 'no-cache' } });
}

const RANGES = [[5, 15], [15, 45], [30, 90], [60, 180], [120, 360]];
const EVERY = [30, 60, 120, 180, 240];
const LENS = [10, 15, 20, 30];

// "How well do you know me?" questions, and what love points buy
const QUESTIONS = [
  "What's your favourite colour?",
  "What's your favourite food?",
  "What's your go-to comfort snack?",
  "What's your favourite film of all time?",
  "What song has been stuck in your head lately?",
  "Where's your dream holiday?",
  "What did you want to be when you were little?",
  "What's your biggest fear?",
  "What's your go-to drink order?",
  "What's your favourite season?",
  "Who's your celebrity crush?",
  "What's the one thing you'd save in a fire?",
  "What's your biggest pet peeve?",
  "What's your favourite thing about me?",
  "What's your ideal date night?",
  "What's your favourite memory of us?",
  "What was your first impression of me?",
  "What's your most used emoji?",
  "Which app do you open the most?",
  "What food would you never eat?",
  "What's your guilty-pleasure TV show?",
  "What's your dream car?",
  "What superpower would you pick?",
  "What's your favourite smell?",
  "What makes you laugh the hardest?",
  "What's your love language?",
  "What's your karaoke song?",
  "What phrase do you say way too much?",
  "What's your perfect lazy Sunday?",
  "What's your favourite animal?",
  "What would you do with a million pounds?",
  "What's your favourite dessert?",
  "How many kids do you want?",
  "Where would your dream house be?",
  "What's your hidden talent?"
];
const REWARDS = [
  [150, 'Pick the film tonight 🎬'], [250, 'Coffee or breakfast on them ☕'], [400, 'A massage, next time you\'re together 💆'],
  [600, 'A whole hour, phones down, all yours 📵'], [900, 'A date: you plan, they pay 🍝'], [1500, 'A surprise gift 🎁'], [2500, 'A whole day of yes 💖']
];
const DAY = 86400000;

// ---------- shared schedule maths (same as the app) ----------
function hash(str) { let h = 1779033703; for (const c of str) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; } return h >>> 0; }
function rng(seed) { let a = hash(seed); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function nextTime(rule, after) {
  if (rule.mode === 'E') { const step = EVERY[rule.opt] * 60000; return rule.setAt + (Math.floor(Math.max(0, after - rule.setAt) / step) + 1) * step; }
  const [a, b] = RANGES[rule.opt];
  for (let k = Math.max(0, Math.floor((after - rule.setAt) / DAY)); ; k++) {
    const start = rule.setAt + k * DAY, r = rng(rule.seed + '|' + k);
    for (let t = start + (a + r() * (b - a)) * 60000; t < start + DAY; t += (a + r() * (b - a)) * 60000) {
      const rt = Math.round(t / 1000) * 1000;
      if (rt > after) return rt;
    }
  }
}

// ---------- helpers ----------
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const rand = (n = 16) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';
const shortCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => ALPHA[b % ALPHA.length]).join('');
const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // no O/0, I/1/L lookalikes
const partnerCode = () => [...crypto.getRandomValues(new Uint8Array(6))].map(b => CODE_ABC[b % CODE_ABC.length]).join('');
async function findInvite(env, raw) {   // forgiving: spaces, dashes, lowercase, or a whole pasted link
  const t = String(raw || ''), m = t.match(/join\/([a-z0-9]{8})/i), c = (m ? m[1] : t).replace(/[^a-z0-9]/gi, '');
  for (const k of [c.toUpperCase(), c.toLowerCase()]) { const id = k && await env.KV.get('invite:' + k); if (id) return { id, key: k }; }
  return { id: null, key: null };
}
const cleanName = n => String(n || '').replace(/[<>&"]/g, '').trim().slice(0, 20);
const other = s => s === 'a' ? 'b' : 'a';
const getJ = async (env, k) => { const v = await env.KV.get(k); return v ? JSON.parse(v) : null; };
const putJ = (env, k, v) => env.KV.put(k, JSON.stringify(v));

async function me(env, req) {
  const token = req.headers.get('x-token');
  if (!token || token.length < 20) return null;
  const u = await getJ(env, 'user:' + token);
  if (!u) return null;
  const pair = await getJ(env, 'pair:' + u.pair);
  if (!pair) return null;
  return { token, side: u.side, pair };
}
async function addToIndex(env, id) {
  const ids = (await getJ(env, 'pairs')) || [];
  if (!ids.includes(id)) { ids.push(id); await putJ(env, 'pairs', ids); }
}
async function dropFromIndex(env, id) {
  const ids = (await getJ(env, 'pairs')) || [];
  await putJ(env, 'pairs', ids.filter(x => x !== id));
}

// ---------- API ----------
async function api(req, env, url) {
  const path = url.pathname.slice(4);
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  if (!(await env.KV.get('origin'))) await env.KV.put('origin', url.origin);

  if (path === '/vapid') return json({ key: env.VAPID_PUBLIC || '' });

  if (path === '/start' && req.method === 'POST') {
    const name = cleanName(body.name); if (!name) return json({ error: 'name' }, 400);
    let invite = partnerCode(); while (await env.KV.get('invite:' + invite)) invite = partnerCode();
    const id = rand(8), token = rand();
    await putJ(env, 'pair:' + id, { id, a: { name, token, sub: null }, b: null, invite, rules: { a: null, b: null }, instant: { a: null, b: null }, points: { a: 0, b: 0 }, round: null, redeemed: [], used: [], created: Date.now() });
    await putJ(env, 'user:' + token, { pair: id, side: 'a' });
    await env.KV.put('invite:' + invite, id, { expirationTtl: 7 * 86400 });
    return json({ token, invite });
  }

  if (path.startsWith('/invite/')) {
    const { id } = await findInvite(env, decodeURIComponent(path.slice(8)));
    const pair = id && await getJ(env, 'pair:' + id);
    if (!pair || pair.b) return json({ error: 'used' }, 404);
    return json({ from: pair.a.name });
  }

  if (path === '/join' && req.method === 'POST') {
    const name = cleanName(body.name); if (!name) return json({ error: 'name' }, 400);
    const { id, key } = await findInvite(env, body.invite);
    const pair = id && await getJ(env, 'pair:' + id);
    if (!pair || pair.b) return json({ error: 'used' }, 404);
    const old = req.headers.get('x-token'), mine = old && await getJ(env, 'user:' + old);
    if (mine && mine.pair === id) return json({ error: 'self' }, 409);
    if (mine && mine.pair !== id) {   // you'd started your own invite too: drop it, you're joining theirs
      const op = await getJ(env, 'pair:' + mine.pair);
      if (op && !op.b) { if (op.invite) await env.KV.delete('invite:' + op.invite); await env.KV.delete('pair:' + op.id); await dropFromIndex(env, op.id); await env.KV.delete('user:' + old); }
    }
    const token = rand();
    pair.b = { name, token, sub: null }; pair.invite = null;
    await putJ(env, 'pair:' + id, pair);
    await putJ(env, 'user:' + token, { pair: id, side: 'b' });
    await env.KV.delete('invite:' + key);
    await addToIndex(env, id);
    await push(env, pair.a.sub, { title: `${name} joined you 💞`, body: "You're officially Stop, Drop & Love partners." }, pair, 'a');
    return json({ token });
  }

  const m = await me(env, req);
  if (!m) return json({ error: 'auth' }, 401);
  const { pair, side } = m, them = other(side);

  pair.points = pair.points || { a: 0, b: 0 }; pair.redeemed = pair.redeemed || []; pair.used = pair.used || [];
  pair.ledger = pair.ledger || []; pair.streak = pair.streak || { a: 0, b: 0 };
  if (path === '/state') {
    await env.KV.put(`seen:${pair.id}:${side}`, String(Date.now()));
    return json({
      games: gamesView(pair, side, url.searchParams.get('day')),
      me: { name: pair[side].name, side, notify: !!pair[side].sub },
      partner: pair[them] ? { name: pair[them].name, demo: !!pair[them].demo } : null,
      invite: pair.invite,
      onMe: pair.rules[side], onPartner: pair.rules[them],
      instant: pair.instant[side], now: Date.now(),
      outgoing: pair.instant[them] || null, theirLive: (pair.live || {})[them] || null, myLive: (pair.live || {})[side] || null,
      points: { me: pair.points[side], them: pair.points[them] || 0 }, rewards: REWARDS,
      redeemed: pair.redeemed.slice(-40).reverse().map(x => ({ at: x.at, mine: x.by === side, text: REWARDS[x.i][1], cost: REWARDS[x.i][0], done: x.done, doneAt: x.doneAt || null,
        code: x.code || ('SDL-' + String(x.at).slice(-6)), to: pair[x.by] ? pair[x.by].name : '', from: pair[other(x.by)] ? pair[other(x.by)].name : '' })),
      round: roundView(pair.round, side, them), streak: { me: pair.streak[side], them: pair.streak[them] || 0 },
      ledger: pair.ledger.filter(x => x.s === side).slice(-30).reverse().map(x => ({ n: x.n, why: x.why, at: x.at }))
    });
  }
  if (path === '/testring' && req.method === 'POST') {   // lets you hear (and set) the ring sound on your own phone
    if (!pair[side].sub) return json({ error: 'nosub' }, 409);
    await push(env, pair[side].sub, { title: '📞 Test ring', body: 'This is how a ring arrives 💗 Hold this to change its sound.', ring: true }, pair, side);
    return json({ ok: true });
  }
  if (path === '/sub' && req.method === 'POST') {
    pair[side].sub = body.sub || null; await putJ(env, 'pair:' + pair.id, pair);
    return json({ ok: true });
  }
  if (!pair[them]) return json({ error: 'nopartner' }, 409);
  const target = pair[them].demo ? side : them;   // test partner: everything rings you

  if (path === '/rule' && req.method === 'POST') {
    if (body.off) pair.rules[target] = null;
    else {
      const mode = body.mode === 'E' ? 'E' : 'S', opt = +body.opt, len = +body.len;
      if (!(opt >= 0 && opt < (mode === 'S' ? RANGES : EVERY).length) || !(len >= 0 && len < LENS.length)) return json({ error: 'bad' }, 400);
      pair.rules[target] = { mode, opt, len: LENS[len], seed: rand(6), setAt: Date.now() };
    }
    await putJ(env, 'pair:' + pair.id, pair);
    if (!body.off && target === them) await push(env, pair[them].sub, { title: `${pair[side].name} set a Stop, Drop & Love on you 😏`, body: "You won't know when. Keep notifications on." }, pair, them);
    return json({ ok: true, rule: pair.rules[target] });
  }
  if (path === '/drop' && req.method === 'POST') {
    const len = pair.rules[target] ? pair.rules[target].len : 10;
    pair.instant[target] = { at: Date.now(), len };
    await putJ(env, 'pair:' + pair.id, pair);
    await ringPush(env, pair, target);
    return json({ ok: true });
  }
  // ----- game: How well do you know me? (one question about one of you per round) -----
  const save = () => putJ(env, 'pair:' + pair.id, pair);
  const demo = !!pair[them].demo;
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  const award = (who, n, why) => addPoints(pair, who, n, why);
  if (path.startsWith('/g/') && req.method === 'POST') {   // the games hub
    const notify = async (who, title, msg) => {   // only nudge someone who isn't already looking at the app
      const seen = +(await env.KV.get(`seen:${pair.id}:${who}`)) || 0;
      if (Date.now() - seen > 40000) await push(env, pair[who].sub, { title, body: msg }, pair, who);
    };
    const res = await gamesApi(path, body, { pair, side, them, award, save, notify });
    if (res) return json(res, res.ok === false ? 409 : 200);
  }
  function settle(R, v, auto) {
    R.verdict = v; R.auto = !!auto; R.status = 'done';
    const g = R.guesser, subj = pair[R.subject].name;
    pair.streak[g] = v === 2 ? (pair.streak[g] || 0) + 1 : 0;
    R.bonus = v === 2 && pair.streak[g] % 3 === 0 ? 10 : 0;
    award(g, v ? v * 5 : -2, `${['Missed', 'Close on', 'Nailed'][v]} ${subj}'s answer: ${R.q.replace(/^What('s| was| would)? ?(your )?/i, '').replace(/\?$/, '')}`);
    award(g, R.bonus, `🔥 ${pair.streak[g]} in a row bonus`);
  }
  if (path === '/round/start' && req.method === 'POST') {
    if (pair.round && pair.round.guesser && pair.round.status !== 'done') return json({ ok: true });
    const pool = QUESTIONS.map((_, i) => i).filter(i => !pair.used.includes(i));
    const q = pool[Math.floor(Math.random() * pool.length)];
    pair.used = [...pair.used, q].slice(-25);
    // rounds alternate: each question is about the other person from last time
    const subject = pair.lastSubject ? other(pair.lastSubject) : them;
    pair.lastSubject = subject;
    pair.round = { id: rand(4), q: QUESTIONS[q], subject, guesser: other(subject), answer: null, guess: null, verdict: null, status: 'answer' };
    const pick = () => ['pizza', 'blue', 'paris', 'dogs', 'summer', 'chocolate'][Math.floor(Math.random() * 6)];
    if (demo) { if (subject === them) pair.round.answer = pick(); else pair.round.guess = pick(); }
    await save();
    if (!demo) await push(env, pair[them].sub, subject === them
      ? { title: `${pair[side].name} is guessing your answer 🎲`, body: `${QUESTIONS[q]} Answer it in the app.` }
      : { title: `Your turn to guess 🔮`, body: `What will ${pair[side].name} say? Open the app to guess.` }, pair, them);
    return json({ ok: true });
  }
  if (path === '/round/answer' && req.method === 'POST') {
    const R = pair.round; if (!R || R.status !== 'answer') return json({ error: 'state' }, 409);
    const t = cleanName(body.text).slice(0, 60); if (!t) return json({ error: 'empty' }, 400);
    if (side === R.subject) R.answer = t; else R.guess = t;
    if (R.answer && R.guess) {
      if (norm(R.answer) === norm(R.guess)) settle(R, 2, true);
      else if (demo && R.subject === them) settle(R, Math.floor(Math.random() * 3));
      else R.status = 'judge';
      if (!demo) await push(env, pair[them].sub, R.status === 'done'
        ? { title: 'Perfect match! 💞', body: `${pair[R.guesser].name} got it exactly right.` }
        : { title: 'Both answers are in 👀', body: side === R.guesser ? `Did ${pair[side].name} get it right? You decide.` : `${pair[side].name} answered. See how you did.` }, pair, them);
    }
    await save(); return json({ ok: true });
  }
  if (path === '/round/judge' && req.method === 'POST') {
    const R = pair.round, v = +body.verdict;
    if (!R || R.status !== 'judge' || side !== R.subject || ![0, 1, 2].includes(v)) return json({ error: 'state' }, 409);
    settle(R, v); await save();
    if (!demo) await push(env, pair[them].sub, { title: ['Not quite 😅', 'So close 🤏', 'Nailed it! 💞'][v], body: v ? `+${v * 5 + (R.bonus || 0)} love points for you.` : 'No points this time. Next one!' }, pair, them);
    return json({ ok: true });
  }
  if (path === '/round/skip' && req.method === 'POST') { pair.round = null; await save(); return json({ ok: true }); }
  if (path === '/redeem' && req.method === 'POST') {
    const i = +body.i, rw = REWARDS[i]; if (!rw) return json({ error: 'bad' }, 400);
    if (pair.points[side] < rw[0]) return json({ error: 'points' }, 409);
    pair.points[side] -= rw[0]; pair.ledger.push({ s: side, n: -rw[0], why: `Redeemed: ${rw[1]}`, at: Date.now() }); pair.redeemed.push({ by: side, i, at: Date.now(), done: false, code: 'SDL-' + rand(3).toUpperCase().slice(0, 6) }); pair.redeemed = pair.redeemed.slice(-40);
    await save();
    if (!demo) await push(env, pair[them].sub, { title: `${pair[side].name} redeemed a reward 🎁`, body: `${rw[1]}. Pay up 😌` }, pair, them);
    return json({ ok: true });
  }
  if (path === '/redeemed/done' && req.method === 'POST') {
    const x = pair.redeemed.find(x => x.at === +body.at && (x.by === them || demo));
    if (x && !x.done) {
      x.done = true; x.doneAt = Date.now(); await save();
      if (!demo) await push(env, pair[them].sub, { title: `${pair[side].name} honoured your coupon 💌`, body: `${REWARDS[x.i][1]}. Stamped and done.` }, pair, them);
    }
    return json({ ok: true });
  }
  if (path === '/answer' && req.method === 'POST') {   // tell the caller they picked up
    const len = Math.min(60, Math.max(1, +body.len || 10)), now = Date.now();
    pair.live = pair.live || {}; pair.live[side] = { at: now, len, end: now + len * 60000, done: false };
    if (pair.pending) delete pair.pending[side];
    await putJ(env, 'pair:' + pair.id, pair);
    await push(env, pair[them].sub, { title: `💗 ${pair[side].name} answered`, body: `They dropped everything for you. ${len} minutes, all yours. Call them now 📞` }, pair, them);
    return json({ ok: true });
  }
  if (path === '/done' && req.method === 'POST') {   // either of you can end it; both screens finish
    const whose = body.whose === 'them' ? them : side, L = (pair.live || {})[whose];
    if (L && L.done) return json({ ok: true });
    const mins = Math.max(1, +body.mins || (L ? Math.round((Date.now() - L.at) / 60000) : 1));
    if (L) {
      L.done = true; L.mins = mins; L.doneAt = Date.now();
      if (Date.now() < L.at + L.len * 60000 * .5) addPoints(pair, side, -3, 'Ended a session early 🥀');
      else touchDay(pair, body.day);
      await putJ(env, 'pair:' + pair.id, pair);
    }
    await push(env, pair[them].sub, { title: `Session complete 💞`, body: `${mins} minute${mins > 1 ? 's' : ''} of undivided attention.` }, pair, them);
    return json({ ok: true });
  }
  if (path === '/leave' && req.method === 'POST') {
    await env.KV.delete('user:' + pair.a.token); if (pair.b) await env.KV.delete('user:' + pair.b.token);
    await env.KV.delete('pair:' + pair.id); await dropFromIndex(env, pair.id);
    await env.KV.delete(`seen:${pair.id}:a`); await env.KV.delete(`seen:${pair.id}:b`);
    return json({ ok: true });
  }
  return json({ error: 'notfound' }, 404);
}

function roundView(R, side, them) {
  if (!R || !R.guesser) return null;
  const role = side === R.subject ? 'subject' : 'guesser', both = R.answer && R.guess;
  return {
    id: R.id, q: R.q, status: R.status, role, other: R.subject === side ? R.guesser : R.subject,
    mine: role === 'subject' ? R.answer : R.guess, theirsIn: !!(role === 'subject' ? R.guess : R.answer),
    answer: both ? R.answer : null, guess: both ? R.guess : null, verdict: R.verdict, auto: !!R.auto, bonus: R.bonus || 0
  };
}
async function ringPush(env, pair, side) {
  const cur = await getJ(env, 'pair:' + pair.id);
  if (cur) { cur.pending = cur.pending || {}; if (!cur.pending[side]) { cur.pending[side] = Date.now(); await putJ(env, 'pair:' + pair.id, cur); } }
  const from = pair[other(side)].name, msg = n => ({ title: `📞 ${from} is calling…`, body: 'Stop, drop & love 💗 Hang up, wrap up and tap to answer.', ring: true, from, tag: n ? 'sdl-ring-' + n : 'sdl-ring' });
  await push(env, pair[side].sub, msg(0), pair, side);
  // iPhones play the alert sound once per notification, so ring again a few times, like a phone, until it's answered
  const sub = pair[side].sub;
  if (sub && /push\.apple\.com/.test(sub.endpoint)) {
    const started = Date.now(), job = (async () => {
      for (let n = 1; n <= 4; n++) {
        await new Promise(r => setTimeout(r, 7000));
        const p = await getJ(env, 'pair:' + pair.id), L = p && (p.live || {})[side];
        if (!p || !p[side] || !p[side].sub || (L && L.at >= started - 2000)) return;   // answered, or unpaired
        await push(env, p[side].sub, msg(n), p, side);
      }
    })();
    env.ctx ? env.ctx.waitUntil(job) : await job;
  }
  await push(env, pair[other(side)].sub, { title: `${pair[side].name} is being rung 💗`, body: 'Keep your phone close. They\'re all yours.' }, pair, other(side));
}

// ---------- cron: ring whoever is due this minute ----------
function addPoints(pair, who, n, why) {   // losses never take you below zero
  pair.points = pair.points || { a: 0, b: 0 }; pair.ledger = pair.ledger || [];
  if (n < 0) n = -Math.min(-n, pair.points[who] || 0);
  if (!n) return 0;
  pair.points[who] = (pair.points[who] || 0) + n; pair.ledger.push({ s: who, n, why, at: Date.now() }); pair.ledger = pair.ledger.slice(-120);
  return n;
}
async function cron(env, when) {
  const ids = (await getJ(env, 'pairs')) || [];
  for (const id of ids) {
    const pair = await getJ(env, 'pair:' + id);
    if (!pair || !pair.b) continue;
    for (const side of ['a', 'b']) {
      const rule = pair.rules[side];
      if (rule && nextTime(rule, when - 60000) <= when) await ringPush(env, pair, side);
    }
    // a ring left unanswered for 10 minutes costs 5 points
    const fresh = await getJ(env, 'pair:' + id); if (!fresh || !fresh.pending) continue;
    let changed = false;
    for (const side of ['a', 'b']) {
      const at = fresh.pending[side]; if (!at) continue;
      const L = (fresh.live || {})[side];
      if (L && L.at >= at - 2000) { delete fresh.pending[side]; changed = true; continue; }
      if (when - at > 10 * 60000) {
        delete fresh.pending[side]; changed = true;
        const lost = addPoints(fresh, side, -5, `Left ${fresh[other(side)].name} hanging 💔`);
        if (lost) { await push(env, fresh[side].sub, { title: 'You missed a ring 💔', body: `${fresh[other(side)].name} was waiting. −5 love points.` }, fresh, side);
          await push(env, fresh[other(side)].sub, { title: `${fresh[side].name} left you hanging 💔`, body: 'They lost 5 love points.' }, fresh, other(side)); }
      }
    }
    if (changed) await putJ(env, 'pair:' + id, fresh);
  }
}

// ---------- Web Push (VAPID + aes128gcm, RFC 8291/8292) ----------
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const enc = new TextEncoder();
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}
export async function encrypt(payload, p256dh, auth) {
  const ua = unb64u(p256dh), secret = unb64u(auth);
  const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, kp.privateKey, 256));
  const ikm = await hkdf(secret, shared, cat(enc.encode('WebPush: info\0'), ua, as), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(enc.encode(payload), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return cat(salt, rs, new Uint8Array([as.length]), as, ct);
}
export async function vapidAuth(endpoint, env, sub) {
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub })));
  const key = await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_PRIVATE), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + claims));
  return `vapid t=${head}.${claims}.${b64u(sig)}, k=${env.VAPID_PUBLIC}`;
}
async function push(env, sub, msg, pair, side) {
  if (!sub || !sub.endpoint || !env.VAPID_PRIVATE) return;
  try {
    const origin = (await env.KV.get('origin')) || 'https://example.com';
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      headers: { Authorization: await vapidAuth(sub.endpoint, env, origin), TTL: msg.ring ? '900' : '3600', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' },
      body: await encrypt(JSON.stringify(msg), sub.keys.p256dh, sub.keys.auth)
    });
    if ((res.status === 404 || res.status === 410) && pair) { pair[side].sub = null; await putJ(env, 'pair:' + pair.id, pair); }
  } catch (e) { /* a failed push never breaks the app */ }
}

// ---------- storage: one Durable Object, always consistent ----------
export class Store extends DurableObject {
  async kget(k) { const v = await this.ctx.storage.get(k); return v === undefined ? null : v; }
  async kput(k, v) { await this.ctx.storage.put(k, v); }
  async kdel(k) { await this.ctx.storage.delete(k); }
}
function withStore(env) {
  const db = env.STORE.get(env.STORE.idFromName('main'));
  return { ...env, KV: { get: k => db.kget(k), put: (k, v) => db.kput(k, v), delete: k => db.kdel(k) } };
}

// ---------- entry ----------
export default {
  async fetch(req, env, ctx) {
    env = withStore(env); env.ctx = ctx;
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) return api(req, env, url);
    const jm = url.pathname.match(/^\/join\/([a-z0-9]{8})$/);
    if (jm) {   // bake the invite into the install manifest, so the installed app opens on the join screen
      const html = new TextDecoder().decode(bin['/index.html'].body).replace('href="/manifest.webmanifest"', `href="/manifest.webmanifest?start=/join/${jm[1]}"`);
      return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
    }
    if (url.pathname === '/manifest.webmanifest') {
      const start = url.searchParams.get('start');
      return new Response(JSON.stringify({
        name: 'Stop, Drop & Love', short_name: 'Drop & Love',
        description: 'A love alarm: when it rings, drop everything and give your partner your whole heart.',
        start_url: start && /^\/join\/[a-z0-9]{8}$/.test(start) ? start : '/', scope: '/', display: 'standalone', orientation: 'portrait',
        background_color: '#0b0614', theme_color: '#0b0614',
        icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
                { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
      }), { headers: { 'content-type': 'application/manifest+json' } });
    }
    return serve(url.pathname);   // unknown paths like /join/xxxx get the app
  },
  async scheduled(event, env, ctx) { const e = withStore(env); e.ctx = ctx; await cron(e, event.scheduledTime); }
};
export { nextTime };
