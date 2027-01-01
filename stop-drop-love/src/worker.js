// Stop, Drop & Love: pairing, schedules and push notifications.
// Static files are served from /public; everything under /api is handled here.
// A cron trigger runs every minute and pushes "ring" notifications when a schedule comes due.

import { DurableObject } from 'cloudflare:workers';
import FILES from './assets.js';
import { gamesApi, gamesView, touchDay } from './games.js';
import { loopsApi, loopsView, grow } from './loops.js';
import { arcadeApi, arcadeView } from './arcade.js';
import { dailyApi, dailyView } from './daily.js';
import { roomsApi, roomsView } from './rooms.js';
const bin = Object.fromEntries(Object.entries(FILES).map(([k, v]) => [k, { type: v.type, etag: v.etag, body: Uint8Array.from(atob(v.b64), c => c.charCodeAt(0)) }]));
function serve(path, req) {
  const f = bin[path === '/' ? '/index.html' : path] || bin['/index.html'];
  const headers = { 'content-type': f.type, 'cache-control': path.endsWith('.png') ? 'public, max-age=86400' : 'no-cache' };
  if (f.etag) { headers.etag = f.etag; if (req && req.headers.get('if-none-match') === f.etag) return new Response(null, { status: 304, headers }); }   // unchanged: a few bytes, not the file
  return new Response(f.body, { headers });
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
  [50, 'A long hug, on demand 🤗'], [100, 'You pick the playlist tonight 🎶'], [150, 'Pick the film tonight 🎬'], [250, 'Coffee or breakfast on them ☕'], [400, 'A massage, next time you\'re together 💆'],
  [600, 'A whole hour, phones down, all yours 📵'], [900, 'A date: you plan, they pay 🍝'], [1500, 'A surprise gift 🎁'], [2500, 'A day planned all around you (within limits you both agree) 💖']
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
const hm = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? (+m[1] % 24) * 60 + (+m[2] % 60) : null; };
const localMin = (p, now) => ((Math.floor(now / 60000) - ((p && p.tz) || 0)) % 1440 + 1440) % 1440;
const localDay = (p, now = Date.now()) => new Date(now - (((p && p.tz) || 0) * 60000)).toISOString().slice(0, 10);
function inQuiet(p, now = Date.now()) {   // their own do-not-disturb window, in their own time zone
  const q = p && p.quiet; if (!q) return false;
  const t = localMin(p, now), f = hm(q.from), e = hm(q.to); if (f == null || e == null || f === e) return false;
  return f < e ? t >= f && t < e : t >= f || t < e;
}
const GAME_CAP = 120;   // game points a day each; after that you're playing for love
function gameAward(pair, who, n, why) {
  if (n <= 0) return addPoints(pair, who, n, why);
  const d = localDay(pair[who]); pair.cap = pair.cap || {};
  const c = pair.cap[who] && pair.cap[who].day === d ? pair.cap[who] : (pair.cap[who] = { day: d, n: 0 });
  const give = Math.min(n, GAME_CAP - c.n); if (give <= 0) return 0;
  c.n += give; return addPoints(pair, who, give, why);
}
const QUEST = { sessions: 8, sparks: 15, games: 25 };
function questTick(pair, kind) {   // one shared goal a month: hit all three together and you both win
  const m = new Date().toISOString().slice(0, 7);
  const q = pair.quest && pair.quest.m === m ? pair.quest : (pair.quest = { m, sessions: 0, sparks: 0, games: 0, done: false });
  q[kind] = (q[kind] || 0) + 1;
  if (!q.done && Object.keys(QUEST).every(k => q[k] >= QUEST[k])) {
    q.done = true; stat(pair, 'quests');
    for (const s of ['a', 'b']) addPoints(pair, s, 100, 'Monthly couple quest complete 🏆');
  }
}
const stat = (pair, k, n = 1) => { pair.stats = pair.stats || {}; pair.stats[k] = (pair.stats[k] || 0) + n; };
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com|push\.api\.chromium\.org)$/;
function cleanSub(sub) {   // only real push services, only the fields we need
  try {
    const u = new URL(sub.endpoint), k = sub.keys || {};
    if (u.protocol !== 'https:' || !PUSH_HOSTS.test(u.hostname) || sub.endpoint.length > 1000) return null;
    if (typeof k.p256dh !== 'string' || typeof k.auth !== 'string' || k.p256dh.length > 200 || k.auth.length > 100) return null;
    return { endpoint: sub.endpoint, keys: { p256dh: k.p256dh, auth: k.auth } };
  } catch (e) { return null; }
}
const cleanName = n => [...String(n || '').replace(/[<>&"]/g, '').trim()].slice(0, 20).join('').trim();   // cut on characters, never mid-emoji
const other = s => s === 'a' ? 'b' : 'a';
const getJ = async (env, k) => { const v = await env.KV.get(k); return v ? JSON.parse(v) : null; };
const putJ = (env, k, v) => env.KV.put(k, JSON.stringify(v));

async function who(env, req) {
  const token = req.headers.get('x-token');
  if (!token || token.length < 20) return null;
  const u = await getJ(env, 'user:' + token);
  return u ? { token, side: u.side, id: u.pair } : null;
}
const addToIndex = (env, id) => env.KV.listAdd('pairs', id);
const dropFromIndex = (env, id) => env.KV.listDel('pairs', id);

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
    await putJ(env, 'pair:' + id, { id, a: { name, token, sub: null, tz: +body.tz || 0 }, b: null, invite, rules: { a: null, b: null }, instant: { a: null, b: null }, points: { a: 0, b: 0 }, round: null, redeemed: [], used: [], created: Date.now() });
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
    if (!id) return json({ error: 'used' }, 404);
    await env.KV.lock(id);
    try {
    const pair = await getJ(env, 'pair:' + id);
    if (!pair || pair.b) return json({ error: 'used' }, 404);
    const old = req.headers.get('x-token'), mine = old && await getJ(env, 'user:' + old);
    if (mine && mine.pair === id) return json({ error: 'self' }, 409);
    if (mine && mine.pair !== id) {   // you'd started your own invite too: drop it, you're joining theirs
      const op = await getJ(env, 'pair:' + mine.pair);
      if (op && !op.b) { if (op.invite) await env.KV.delete('invite:' + op.invite); await env.KV.delete('pair:' + op.id); await dropFromIndex(env, op.id); await env.KV.delete('user:' + old); }
    }
    const token = rand();
    pair.b = { name, token, sub: null, tz: +body.tz || 0 }; pair.invite = null;
    for (const s of ['a', 'b']) addPoints(pair, s, 25, 'Welcome bonus: you found each other 💞');
    await putJ(env, 'pair:' + id, pair);
    await putJ(env, 'user:' + token, { pair: id, side: 'b' });
    await env.KV.delete('invite:' + key);
    await addToIndex(env, id);
    await push(env, pair.a.sub, { always: true, title: `${name} is in 💞`, body: "It's official. You can ring each other now. Try it." }, pair, 'a');
    return json({ token });
    } finally { await env.KV.unlock(id); }
  }

  const w = await who(env, req);
  if (!w) {
    const t = req.headers.get('x-token'), gone = t && t.length >= 20 && await env.KV.get('gone:' + t);
    if (gone) await env.KV.delete('gone:' + t);
    return json({ error: 'auth', gone: gone || null }, 401);
  }
  await env.KV.lock(w.id);
  try {
    const pair = await getJ(env, 'pair:' + w.id);
    if (!pair) return json({ error: 'auth' }, 401);
    return await authed(req, env, url, body, path, pair, w.side);
  } finally { await env.KV.unlock(w.id); }
}

async function authed(req, env, url, body, path, pair, side) {
  const them = other(side);

  pair.points = pair.points || { a: 0, b: 0 }; pair.redeemed = pair.redeemed || []; pair.used = pair.used || [];
  pair.ledger = pair.ledger || []; pair.streak = pair.streak || { a: 0, b: 0 };
  const save = () => putJ(env, 'pair:' + pair.id, pair);
  if (!pair.shop) {   // one shared reward list; anything one of you offered becomes a suggestion for the other to agree to
    pair.shop = []; pair.shopProps = (pair.custom || []).map(x => ({ id: x.id, by: x.by, op: 'add', item: { text: x.text, cost: x.cost }, at: Date.now() }));
    delete pair.custom;
  }
  if (path === '/state') {
    await env.KV.put(`seen:${pair.id}:${side}`, String(Date.now()));
    const tzp = url.searchParams.get('tz'), tz = tzp == null || tzp === '' ? NaN : Number(tzp);
    if (Number.isFinite(tz) && Math.abs(tz) <= 900 && pair[side].tz !== tz) { pair[side].tz = tz; await save(); }
    const seenThem = pair[them] ? +(await env.KV.get(`seen:${pair.id}:${them}`)) || 0 : 0;
    const qd = new Date().toISOString().slice(0, 7), Q = pair.quest && pair.quest.m === qd ? pair.quest : { m: qd, sessions: 0, sparks: 0, games: 0, done: false };
    const capDay = localDay(pair[side]), cap = pair.cap && pair.cap[side] && pair.cap[side].day === capDay ? pair.cap[side].n : 0;
    const th = (pair.thinks || []).filter(x => x.by === them).slice(-1)[0] || null;
    const PB = await pushBudget(env, pair, side), rc = w => { const r = pair.rain && pair.rain[w]; return r && Date.now() < r.until ? { until: r.until, bonus: RAIN.bonus } : null; };
    return json({
      pushBudget: { cap: PUSH_CAP, sent: PB.n, held: PB.held, digest: !!(PB.dg && PB.dg === PB.day), window: ['19:00', '21:00'] },
      rain: { owe: rc(side), owed: pair[them] ? rc(them) : null }, ...(env.PUSH_LOG === '1' ? { pushLog: (await getJ(env, 'pushlog')) || [] } : {}),
      settings: { quiet: pair[side].quiet || null, anyTime: !!pair[side].anyTime, anniv: pair.anniv || null, created: pair.created || null, partnerQuiet: pair[them] ? inQuiet(pair[them]) : false,
        partnerQuietTo: pair[them] && pair[them].quiet ? pair[them].quiet.to : null },
      seenThem, stats: pair.stats || {}, quest: { ...Q, goal: QUEST }, cap: { used: cap, max: GAME_CAP },
      shop: pair.shop, shopProps: (pair.shopProps || []).map(x => ({ id: x.id, op: x.op, item: x.item, target: x.target || null, mine: x.by === side,
        was: x.target ? (pair.shop.find(y => y.id === x.target) || null) : null })),
      memories: (pair.memories || []).slice(-120).reverse().map(x => ({ day: x.day, q: x.q, sk: x.sk || null, me: x.a[side], them: x.a[them] })),
      letters: (pair.letters || []).slice(-120).reverse().map(x => ({ id: x.id, mine: x.by === side, when: x.when, at: x.at, unlockAt: x.unlockAt || null, openedAt: x.openedAt || null,
        text: x.by === side || x.openedAt ? x.text : null })),
      lastSess: pair.lastSess || null, thinkFrom: th ? th.at : null,
      next: pair.next ? { at: pair.next.at, place: pair.next.place || '', mine: pair.next.by === side, since: pair.next.since || null, set: pair.next.set || null } : null, met: (pair.met || []).slice(-60),
      recovery: pair[side].token,
      games: gamesView(pair, side, url.searchParams.get('day')), arcade: arcadeView(pair, side), loops: loopsView(pair, side, url.searchParams.get('day')),
      daily: dailyView(pair, side, url.searchParams.get('day')), rooms: roomsView(pair, side, url.searchParams.get('day')),
      me: { name: pair[side].name, side, notify: !!pair[side].sub, ep: pair[side].sub ? pair[side].sub.endpoint.slice(-24) : null },
      partner: pair[them] ? { name: pair[them].name, demo: !!pair[them].demo, notify: !!pair[them].sub, apple: !!(pair[them].sub && /push\.apple\.com/.test(pair[them].sub.endpoint)),
        tz: pair[them].tz || 0, anyTime: !!pair[them].anyTime } : null,
      invite: pair.invite,
      onMe: pair.rules[side], onPartner: pair.rules[them],
      instant: pair.instant[side], now: Date.now(),
      outgoing: pair.instant[them] || null, theirLive: (pair.live || {})[them] || null, myLive: (pair.live || {})[side] || null,
      points: { me: pair.points[side], them: pair.points[them] || 0 }, rewards: (pair.shop || []).map(x => [x.cost, x.text]), ideas: REWARDS,
      redeemed: pair.redeemed.slice(-40).reverse().map(x => ({ at: x.at, mine: x.by === side, text: x.text || REWARDS[x.i][1], cost: x.cost || REWARDS[x.i][0], done: x.done, doneAt: x.doneAt || null,
        code: x.code || ('SDL-' + String(x.at).slice(-6)), to: pair[x.by] ? pair[x.by].name : '', from: pair[other(x.by)] ? pair[other(x.by)].name : '' })),
      round: roundView(pair.round, side, them), streak: { me: pair.streak[side], them: pair.streak[them] || 0 },
      ledger: pair.ledger.filter(x => x.s === side).slice(-30).reverse().map(x => ({ n: x.n, why: x.why, at: x.at }))
    });
  }
  if (path === '/testring' && req.method === 'POST') {   // lets you hear (and set) the ring sound on your own phone
    if (!pair[side].sub) return json({ error: 'nosub' }, 409);
    await push(env, pair[side].sub, { title: '📞 Test ring', body: 'This is how a ring arrives 💗 Long-press it to pick a louder sound.', ring: true }, pair, side);
    return json({ ok: true });
  }
  if (path === '/sub' && req.method === 'POST') {
    const sub = body.sub ? cleanSub(body.sub) : null; if (body.sub && !sub) return json({ error: 'badsub' }, 400);
    pair[side].sub = sub; await save();
    return json({ ok: true });
  }
  if (path === '/settings' && req.method === 'POST') {
    if (body.name !== undefined) { const n = cleanName(body.name); if (!n) return json({ error: 'name' }, 400); pair[side].name = n; }
    if (body.quiet !== undefined) pair[side].quiet = body.quiet && hm(body.quiet.from) != null && hm(body.quiet.to) != null ? { from: body.quiet.from, to: body.quiet.to } : null;
    if (body.anyTime !== undefined) pair[side].anyTime = !!body.anyTime;   // "ring me whenever": skips the partner's late-night check
    if (body.anniv !== undefined) pair.anniv = /^\d{4}-\d{2}-\d{2}$/.test(body.anniv || '') ? body.anniv : null;
    if (Number.isFinite(+body.tz) && Math.abs(+body.tz) <= 900) pair[side].tz = +body.tz;
    await save(); return json({ ok: true });
  }
  if (path === '/export') {   // everything about the two of you, minus the keys
    const copy = JSON.parse(JSON.stringify(pair));
    delete copy.movie; delete copy.radio;
    for (const s of ['a', 'b']) if (copy[s]) { delete copy[s].token; delete copy[s].sub; delete copy[s].spotify; }
    return new Response(JSON.stringify(copy, null, 2), { headers: { 'content-type': 'application/json', 'content-disposition': 'attachment; filename="stop-drop-love.json"', 'cache-control': 'no-store' } });
  }
  if (path === '/leave' && req.method === 'POST') {
    if (pair.invite) await env.KV.delete('invite:' + pair.invite);
    for (const s of ['a', 'b']) if (pair[s]) await env.KV.delete('user:' + pair[s].token);
    if (pair[them]) {
      await env.KV.put('gone:' + pair[them].token, pair[side].name);
      await push(env, pair[them].sub, { title: `${pair[side].name} unpaired 💔`, body: 'Your Stop, Drop & Love pairing has ended.' }, null, them);
    }
    await env.KV.delete('pair:' + pair.id); await dropFromIndex(env, pair.id);
    await env.KV.delete(`seen:${pair.id}:a`); await env.KV.delete(`seen:${pair.id}:b`);
    pair.deleted = true;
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
    if (!body.off && target === them) await push(env, pair[them].sub, { title: `${pair[side].name} has plans for you 😏`, body: "A secret ring is coming. You won't know when. That's the point." }, pair, them);
    return json({ ok: true, rule: pair.rules[target] });
  }
  if (path === '/thinking' && req.method === 'POST') {   // a gentle buzz: no ring, no obligation
    pair.thinks = pair.thinks || []; const last = pair.thinks.filter(x => x.by === side).slice(-1)[0];
    if (last && Date.now() - last.at < 60000) return json({ ok: true, soon: true });
    pair.thinks.push({ by: side, at: Date.now() }); pair.thinks = pair.thinks.slice(-20); stat(pair, 'thinks'); await save();
    const lines = ['Just a little heartbeat from them 💓', 'No need to reply. They just love you.', 'You crossed their mind. Again. 💭', 'Sending you a soft squeeze 🤍', 'No reply needed. Just felt like you should know.', `Somewhere, ${pair[side].name} is smiling at their phone.`, "This one's a hug that couldn't wait."];
    await push(env, pair[them].sub, { title: `💗 ${pair[side].name} is thinking of you`, body: lines[Math.floor(Math.random() * lines.length)], think: true }, pair, them);
    return json({ ok: true });
  }
  // ----- "Next time together": either of you sets the date; both phones count down locally (no polling) -----
  if (path === '/us/next' && req.method === 'POST') {
    const now = Date.now(), prev = pair.next;
    if (prev && prev.at < now) { pair.met = (pair.met || []).concat({ at: prev.at, place: prev.place || '' }).slice(-60); }   // that one happened: keep it for the story
    if (body.clear) { pair.next = null; await save(); return json({ ok: true, next: null }); }
    const at = Math.round(Number(body.at)), place = String(body.place || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!Number.isFinite(at) || at < now - 86400000 || at > now + 800 * 86400000) return json({ error: 'date' }, 400);
    let since = Number(body.since) || (prev ? (prev.at < now ? prev.at : prev.since) : null) || now;
    if (!(since <= now && since > now - 3 * 365 * 86400000)) since = now;
    const moved = prev && prev.at >= now;
    pair.next = { at, place, by: side, since, set: now }; await save();
    const d = new Date(at - (pair[them].tz || 0) * 60000).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
    await push(env, pair[them].sub, { title: moved ? `🗓️ ${pair[side].name} moved your next time together` : `💞 ${pair[side].name} set your next time together`,
      body: `${d}${place ? ' · ' + place : ''}. The countdown is on 🥂` }, pair, them);
    return json({ ok: true, next: pair.next });
  }
  // ----- "Open when…" letters: written now, opened when the moment comes (or sealed until a date) -----
  if (path === '/letters/write' && req.method === 'POST') {
    const when = String(body.when || '').trim().slice(0, 60), text = String(body.text || '').trim().slice(0, 2000);
    let unlockAt = Number(body.unlockAt) || null;
    if (!text || (!when && !unlockAt)) return json({ error: 'empty' }, 400);
    if (unlockAt && (unlockAt < Date.now() - 60000 || unlockAt > Date.now() + 400 * 86400000)) return json({ error: 'date' }, 400);
    pair.letters = pair.letters || [];
    if (pair.letters.filter(x => x.by === side && !x.openedAt).length >= 60) return json({ error: 'full' }, 409);
    const L = { id: crypto.randomUUID().slice(0, 8), by: side, when, text, at: Date.now(), unlockAt, openedAt: null };
    pair.letters.push(L); pair.letters = pair.letters.slice(-200); stat(pair, 'letters'); await save();
    await push(env, pair[them].sub, { title: `💌 ${pair[side].name} sealed something for you`,
      body: unlockAt ? `It's sealed for now… you'll be told the moment it opens ⏳` : `Open when ${when}. Not a second before 😌` }, pair, them);
    return json({ ok: true, id: L.id });
  }
  if (path === '/letters/open' && req.method === 'POST') {
    const L = (pair.letters || []).find(x => x.id === body.id && x.by === them);
    if (!L) return json({ error: 'none' }, 404);
    if (L.unlockAt && L.unlockAt > Date.now()) return json({ error: 'sealed', unlockAt: L.unlockAt }, 409);
    if (!L.openedAt) {
      L.openedAt = Date.now(); grow(pair, 3); await save();
      await push(env, pair[them].sub, { title: '💌 Your letter landed', body: L.when ? `${pair[side].name} just opened “Open when ${L.when}” 🤍` : `${pair[side].name} just read it. Expect a very soft text.` }, pair, them);
    }
    return json({ ok: true, text: L.text });
  }
  if (path === '/letters/delete' && req.method === 'POST') {
    const before = (pair.letters || []).length;
    pair.letters = (pair.letters || []).filter(x => !(x.id === body.id && x.by === side && !x.openedAt));
    if (pair.letters.length !== before) await save();
    return json({ ok: true });
  }
  if (path === '/drop' && req.method === 'POST') {
    if (inQuiet(pair[target]) && !body.force) return json({ error: 'quiet', until: pair[target].quiet.to }, 409);
    const len = pair.rules[target] ? pair.rules[target].len : 10;
    if (pair.instant[target] && Date.now() - pair.instant[target].at < 30000) return json({ ok: true });   // a double tap rings once
    pair.instant[target] = { at: Date.now(), len };
    const RC = pair.rain && pair.rain[side], rain = RC && Date.now() < RC.until ? RAIN.bonus : 0;   // ringing back pays off your rain check
    if (RC) delete pair.rain[side];
    if (rain) for (const s of ['a', 'b']) addPoints(pair, s, rain, 'Rain check, paid back 🌧️💗');
    await putJ(env, 'pair:' + pair.id, pair);
    await ringPush(env, pair, target);
    return json({ ok: true, rain });
  }
  // ----- game: How well do you know me? (one question about one of you per round) -----
  const demo = !!pair[them].demo;
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  const award = (who, n, why) => gameAward(pair, who, n, why);
  if (path.startsWith('/g/') && req.method === 'POST') {   // the games hub
    const notify = async (who, title, msg) => {   // only nudge someone who isn't already looking at the app
      const seen = +(await env.KV.get(`seen:${pair.id}:${who}`)) || 0;
      if (Date.now() - seen > 40000) await push(env, pair[who].sub, { title, body: msg }, pair, who);
    };
    const res = await gamesApi(path, body, { pair, side, them, award, save, notify, bonus: (w, n, why) => addPoints(pair, w, n, why),
      played: k => { questTick(pair, k === 'spark' ? 'sparks' : 'games'); grow(pair, k === 'spark' ? 3 : 1); } });
    if (res) return json(res, res.ok === false ? 409 : 200);
  }
  if (path.startsWith('/a/') && req.method === 'POST') {   // the Arcade
    const notify = async (who, title, msg) => {
      const seen = +(await env.KV.get(`seen:${pair.id}:${who}`)) || 0;
      if (Date.now() - seen > 40000) await push(env, pair[who].sub, { title, body: msg }, pair, who);
    };
    const res = await arcadeApi(path, body, { pair, side, save, notify, award, bonus: (w, n, why) => addPoints(pair, w, n, why),
      push: (w, title, msg) => push(env, pair[w].sub, { title, body: msg }, pair, w),
      played: () => { questTick(pair, 'games'); grow(pair, 1); } });
    if (res) return json(res, res.error ? 409 : 200);
  }
  if (path.startsWith('/d/') && req.method === 'POST') {   // today at the centre
    const notify = async (who, title, msg) => { const seen = +(await env.KV.get(`seen:${pair.id}:${who}`)) || 0; if (Date.now() - seen > 40000) await push(env, pair[who].sub, { title, body: msg }, pair, who); };
    let dirty = false;
    const res = await dailyApi(path, body, { pair, side, them, notify, grow, save: () => { dirty = true; }, bonus: (w, n, why) => addPoints(pair, w, n, why) });
    if (dirty) await save();
    if (res) return json(res, res.ok === false ? 409 : 200);
  }
  if (path.startsWith('/r/') && req.method === 'POST') {   // leisure-centre rooms (src/rooms.js)
    const notify = async (who, title, msg) => { const seen = +(await env.KV.get(`seen:${pair.id}:${who}`)) || 0; if (Date.now() - seen > 40000) await push(env, pair[who].sub, { title, body: msg }, pair, who); };
    let dirty = false;
    const res = await roomsApi(path, body, { pair, side, them, notify, grow, localDay: w => localDay(pair[w]), save: () => { dirty = true; }, bonus: (w, n, why) => addPoints(pair, w, n, why), award, stat: k => stat(pair, k) });
    if (dirty) await save();
    if (res) return json(res, res.error || res.ok === false ? 409 : 200);
  }
  if (path.startsWith('/l/') && req.method === 'POST') {   // garden, missions, love map
    const notify = async (who, title, msg) => {
      const seen = +(await env.KV.get(`seen:${pair.id}:${who}`)) || 0;
      if (Date.now() - seen > 40000) await push(env, pair[who].sub, { title, body: msg }, pair, who);
    };
    let dirty = false;
    const res = await loopsApi(path, body, { pair, side, them, notify, save: () => { dirty = true; }, bonus: (w, n, why) => addPoints(pair, w, n, why) });
    if (dirty) await save();
    if (res) return json(res, res.ok === false ? 409 : 200);
  }
  function settle(R, v, auto) {
    R.verdict = v; R.auto = !!auto; R.status = 'done';
    const g = R.guesser, subj = pair[R.subject].name;
    pair.streak[g] = v === 2 ? (pair.streak[g] || 0) + 1 : 0;
    R.bonus = v === 2 && pair.streak[g] % 3 === 0 ? 10 : 0;
    award(g, v ? v * 5 : -2, `${['Missed', 'Close on', 'Nailed'][v]} ${subj}'s answer: ${R.q.replace(/^What('s| was| would)? ?(your )?/i, '').replace(/\?$/, '')}`);
    award(g, R.bonus, `🔥 ${pair.streak[g]} in a row bonus`); questTick(pair, 'games');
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
      ? { title: `🔮 ${pair[side].name} thinks they know you`, body: `${QUESTIONS[q]} Answer it in the app.` }
      : { title: `🔮 What would ${pair[side].name} say?`, body: `What will ${pair[side].name} say? Open the app to guess.` }, pair, them);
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
        ? { title: 'Mind reader 💞', body: `${pair[R.guesser].name} got it exactly right.` }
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
  // ----- the reward list: either of you suggests a change, it only happens when the other agrees -----
  if (path === '/shop/propose' && req.method === 'POST') {
    const op = body.op, P = pair.shopProps = pair.shopProps || [];
    if (!['add', 'edit', 'del'].includes(op)) return json({ error: 'bad' }, 400);
    const target = op === 'add' ? null : pair.shop.find(x => x.id === body.target); if (op !== 'add' && !target) return json({ error: 'gone' }, 404);
    let item = null;
    if (op !== 'del') {
      const text = String(body.text || '').replace(/[<>]/g, '').trim().slice(0, 80), cost = Math.round(+body.cost);
      if (text.length < 3 || !(cost >= 10 && cost <= 5000)) return json({ error: 'bad' }, 400);
      item = { text, cost };
    }
    if (P.length >= 30) return json({ error: 'full' }, 409);
    P.push({ id: rand(4), by: side, op, item, target: target ? target.id : null, at: Date.now() }); await save();
    const what = op === 'add' ? `add “${item.text}” for ${item.cost}` : op === 'edit' ? `change “${target.text}” to “${item.text}” for ${item.cost}` : `remove “${target.text}”`;
    await push(env, pair[them].sub, { title: `${pair[side].name} wants to ${op === 'add' ? 'add' : op === 'edit' ? 'change' : 'remove'} a reward 🎁`, body: `They'd like to ${what}. Open the wallet to agree.` }, pair, them);
    return json({ ok: true });
  }
  if (path === '/shop/answer' && req.method === 'POST') {
    const P = pair.shopProps || [], x = P.find(y => y.id === body.id);
    if (!x) return json({ error: 'gone' }, 404);
    if (x.by === side && body.yes) return json({ error: 'self' }, 409);   // the other one has to agree
    pair.shopProps = P.filter(y => y !== x);
    if (body.yes) {
      if (x.op === 'add') pair.shop.push({ id: rand(4), ...x.item });
      else if (x.op === 'edit') { const t = pair.shop.find(y => y.id === x.target); if (t) Object.assign(t, x.item); }
      else pair.shop = pair.shop.filter(y => y.id !== x.target);
      pair.shop.sort((p, q) => p.cost - q.cost);
    }
    await save();
    if (x.by !== side) await push(env, pair[them].sub, body.yes ? { title: `${pair[side].name} agreed 💞`, body: 'Your reward list is updated.' } : { title: `${pair[side].name} said not this one`, body: 'Your reward suggestion was declined. Talk it over 💬' }, pair, them);
    return json({ ok: true });
  }
  if (path === '/redeem' && req.method === 'POST') {
    const cu = (pair.shop || []).find(x => x.id === body.id);
    const i = -1, rw = cu ? [cu.cost, cu.text] : null; if (!rw) return json({ error: 'bad' }, 400);
    if (pair.points[side] < rw[0]) return json({ error: 'points' }, 409);
    pair.points[side] -= rw[0]; pair.ledger.push({ s: side, n: -rw[0], why: `Redeemed: ${rw[1]}`, at: Date.now() });
    pair.redeemed.push({ by: side, i, text: rw[1], cost: rw[0], at: Date.now(), done: false, code: 'SDL-' + rand(3).toUpperCase().slice(0, 6) }); pair.redeemed = pair.redeemed.slice(-40);
    await save();
    if (!demo) await push(env, pair[them].sub, { title: `🎁 ${pair[side].name} cashed in a reward`, body: `${rw[1]}. Payment due, in kind 💌` }, pair, them);
    return json({ ok: true });
  }
  if (path === '/redeemed/done' && req.method === 'POST') {
    const x = pair.redeemed.find(x => x.at === +body.at && (x.by === them || demo));
    if (x && !x.done) {
      x.done = true; x.doneAt = Date.now(); stat(pair, 'honoured'); await save();
      if (!demo) await push(env, pair[them].sub, { title: '💌 Coupon stamped', body: `${pair[side].name} delivered: ${x.text || REWARDS[x.i][1]}. Leave a review 😉` }, pair, them);
    }
    return json({ ok: true });
  }
  if (path === '/answer' && req.method === 'POST') {   // tell the caller they picked up
    const len = Math.min(60, Math.max(1, +body.len || 10)), now = Date.now(), W = 20 * 60000, R = pair.rules[side];
    const rang = (pair.instant[side] && now - pair.instant[side].at < W) || (pair.pending && pair.pending[side] && now - pair.pending[side] < W) || (R && nextTime(R, now - W) <= now);
    if (!rang) return json({ error: 'noring' }, 409);   // a session only starts from a real ring
    pair.live = pair.live || {}; pair.live[side] = { at: now, len, end: now + len * 60000, done: false };
    if (pair.pending) delete pair.pending[side];
    await putJ(env, 'pair:' + pair.id, pair);
    await push(env, pair[them].sub, { always: true, title: `💗 ${pair[side].name} dropped everything`, body: `${len} minutes, just you two. Call them before they change their mind 📞` }, pair, them);
    return json({ ok: true });
  }
  if (path === '/done' && req.method === 'POST') {   // either of you can end it; both screens finish
    const whose = body.whose === 'them' ? them : side, L = (pair.live || {})[whose];
    if (L && L.done) return json({ ok: true });
    if (!L) return json({ ok: true });   // nothing to finish: no points, no push
    const mins = Math.max(1, +body.mins || Math.round((Date.now() - L.at) / 60000));
    if (L) {
      L.done = true; L.mins = mins; L.doneAt = Date.now();
      const real = Math.min(L.len, Math.max(1, Math.round((Date.now() - L.at) / 60000)));
      stat(pair, 'minutes', real);
      if (Date.now() < L.at + L.len * 60000 * .5) { addPoints(pair, side, -3, 'Ended a session early 🥀'); pair.lastSess = { at: L.at, early: true, by: side }; }
      else {
        touchDay(pair, body.day); stat(pair, 'sessions'); questTick(pair, 'sessions'); grow(pair, 4);
        const d = localDay(pair[side]); pair.sessCap = pair.sessCap && pair.sessCap.day === d ? pair.sessCap : { day: d, n: 0 };
        let pts = 0, mystery = 0;
        if (pair.sessCap.n < 3) {
          pair.sessCap.n++; pts = 10;
          if (pair.stats.sessions % 5 === 0) mystery = 10 + Math.floor(Math.random() * 21);
          for (const s of ['a', 'b']) { addPoints(pair, s, pts, 'Showed up for each other 💞'); if (mystery) addPoints(pair, s, mystery, 'Mystery envelope 💌'); }
        }
        pair.lastSess = { at: L.at, pts, mystery, n: pair.stats.sessions };
      }
      await save();
    }
    await push(env, pair[them].sub, { always: true, title: `${mins} minute${mins > 1 ? 's' : ''} of only you 💞`, body: `Undivided attention. That one's going in the memory jar.` }, pair, them);
    return json({ ok: true, sess: pair.lastSess || null });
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
      for (let n = 1; n <= 6; n++) {   // each alert is one buzz, so close together feels like a call
        await new Promise(r => setTimeout(r, 4000));
        const p = await getJ(env, 'pair:' + pair.id), L = p && (p.live || {})[side];
        if (!p || !p[side] || !p[side].sub || (L && L.at >= started - 2000)) return;   // answered, or unpaired
        await push(env, p[side].sub, msg(n), p, side);
      }
    })();
    env.ctx ? env.ctx.waitUntil(job) : await job;
  }
  await push(env, pair[other(side)].sub, { always: true, title: `Ringing ${pair[side].name} now 💗`, body: 'Phone close. The second they answer, they\'re all yours.' }, pair, other(side));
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
    await env.KV.lock(id);
    try { await cronPair(env, id, when); } catch (e) { console.error('cron', id, e && e.stack); }
    finally { await env.KV.unlock(id); }
  }
}
async function cronPair(env, id, when) {
  {
    const pair = await getJ(env, 'pair:' + id);
    if (!pair || !pair.b) return;
    for (const side of ['a', 'b']) {
      const rule = pair.rules[side];
      if (rule && nextTime(rule, when - 60000) <= when && !inQuiet(pair[side], when)) await ringPush(env, pair, side);
    }
    // sealed letters: tell the other one the moment theirs unlocks (but never during their quiet hours)
    if ((pair.letters || []).some(x => x.unlockAt && x.unlockAt <= when && !x.told)) {
      const P = await getJ(env, 'pair:' + id); let ch = false;
      for (const L of P.letters || []) {
        if (!L.unlockAt || L.unlockAt > when || L.told || L.openedAt) continue;
        const to = other(L.by); if (inQuiet(P[to], when)) continue;
        L.told = true; ch = true;
        await push(env, P[to].sub, { title: '💌 It\'s time', body: `${P[L.by].name} wrote this for exactly now. Go read it 🤍` }, P, to);
      }
      if (ch) await putJ(env, 'pair:' + id, P);
    }
    // the evening digest: one gentle push if anything was held back today (a storage read only inside the 19:00-21:00 window)
    for (const side of ['a', 'b']) {
      const t = localMin(pair[side], when); if (t < DIGEST[0] || t >= DIGEST[1] || inQuiet(pair[side], when) || (!pair[side].sub && env.PUSH_LOG !== '1')) continue;
      const B = await pushBudget(env, pair, side, when); if (!B.held || B.dg === B.day) continue;
      B.dg = B.day; await putJ(env, pbKey(pair, side), B);
      const seen = +(await env.KV.get(`seen:${id}:${side}`)) || 0; if (seen > B.at) continue;   // they've already been in and seen it all
      await push(env, pair[side].sub, { title: `${B.held} thing${B.held > 1 ? 's' : ''} waiting for you at the centre 💗`, body: B.last ? `Including: ${B.last}` : 'Come and see.', always: true }, pair, side);
    }
    // a ring left unanswered for 10 minutes becomes a playful rain check: no penalty, and ringing back within 24h pays you both
    const fresh = await getJ(env, 'pair:' + id); if (!fresh || !fresh.pending) return;
    let changed = false;
    for (const side of ['a', 'b']) {
      const at = fresh.pending[side]; if (!at) continue;
      const L = (fresh.live || {})[side];
      if (L && L.at >= at - 2000) { delete fresh.pending[side]; changed = true; continue; }
      if (when - at > 10 * 60000) {
        delete fresh.pending[side]; changed = true;
        if (inQuiet(fresh[side], at)) continue;   // rang during their quiet hours: that's not a miss
        fresh.rain = fresh.rain || {}; fresh.rain[side] = { to: other(side), at: when, until: when + RAIN.ms };
        const d = localDay(fresh[side], at); fresh.missed = fresh.missed || {};
        const M = fresh.missed[side] && fresh.missed[side].day === d ? fresh.missed[side] : (fresh.missed[side] = { day: d, n: 0 });
        if (++M.n > 2) continue;   // at most two rain-check buzzes a day
        await push(env, fresh[side].sub, { title: `🌧️ You owe ${fresh[other(side)].name} a rain check`, body: `You missed their ring. Ring back within 24h and you both get +${RAIN.bonus}.`, always: true }, fresh, side);
        await push(env, fresh[other(side)].sub, { title: `${fresh[side].name} was busy being busy`, body: 'They owe you a rain check. Collect it 😏', always: true }, fresh, other(side));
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
// Notification budget: rings (and anything marked `always`, the ring flow) always go through. Everything else counts against
// PUSH_CAP a day each, in their own day; past it, or in their quiet hours, it's held (it still lands in the app) and the cron
// sends one gentle evening digest. Counters live under their own key, so a caller saving `pair` can never lose them.
const PUSH_CAP = 6, DIGEST = [19 * 60, 21 * 60], RAIN = { ms: 24 * 3600000, bonus: 5 };
const pbKey = (pair, side) => `pb:${pair.id}:${side}`;
async function pushBudget(env, pair, side, now = Date.now()) {
  const B = (await getJ(env, pbKey(pair, side))) || {}, d = localDay(pair[side], now);
  if (B.day !== d) Object.assign(B, { day: d, n: 0, held: 0, last: null, at: 0 });
  return B;
}
async function push(env, sub, msg, pair, side) {
  const stub = env.PUSH_LOG === '1';   // local dev only (wrangler dev --var PUSH_LOG:1): record pushes instead of sending them
  if (!stub && (!sub || !sub.endpoint || !env.VAPID_PRIVATE)) return;
  if (pair && pair.id && pair[side] && !msg.ring && !msg.always) {
    const B = await pushBudget(env, pair, side);
    if (B.n >= PUSH_CAP || inQuiet(pair[side])) { B.held++; B.last = msg.title || null; B.at = Date.now(); await putJ(env, pbKey(pair, side), B); return; }
    B.n++; await putJ(env, pbKey(pair, side), B);
  }
  if (stub) { const L = (await getJ(env, 'pushlog')) || []; L.push({ to: side || null, title: msg.title, ring: !!msg.ring, at: Date.now() }); await putJ(env, 'pushlog', L.slice(-200)); return; }
  try {
    const origin = (await env.KV.get('origin')) || 'https://example.com';
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      headers: { Authorization: await vapidAuth(sub.endpoint, env, origin), TTL: msg.ring ? '900' : '3600', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' },
      body: await encrypt(JSON.stringify(msg), sub.keys.p256dh, sub.keys.auth)
    });
    if (res.status === 404 || res.status === 410 || res.status === 403) {   // that phone's subscription is dead: forget it, safely
      if (pair && pair[side] && pair[side].sub && pair[side].sub.endpoint === sub.endpoint) pair[side].sub = null;
      if (pair) await env.KV.clearSub(pair.id, side, sub.endpoint);
    } else if (!res.ok) console.error('push', res.status, new URL(sub.endpoint).hostname);
  } catch (e) { console.error('push failed', e && e.message); }   // a failed push never breaks the app
}

// ---------- storage: one Durable Object, always consistent ----------
// a link that always lands on the newest version: throws away this phone's saved copy of the app (never the login or notifications), then opens it
const UPDATE_PAGE = `<!doctype html><meta name="viewport" content="width=device-width"><title>Updating…</title><body style="margin:0;height:100vh;display:grid;place-content:center;text-align:center;background:#120820;color:#fff;font:600 20px system-ui"><p>💗<br>Getting the latest version…</p><script>
(async () => { try { for (const k of await caches.keys()) if (k !== 'sdl-keys') await caches.delete(k); const r = await navigator.serviceWorker.getRegistration('/'); if (r) await Promise.race([r.update(), new Promise(n => setTimeout(n, 6000))]); } catch (e) {} location.replace('/'); })();
</script>`;
const BUDGET = 95000;   // stay a little under the free plan's 100k a day
export class Store extends DurableObject {
  async kget(k) { const v = await this.ctx.storage.get(k); return v === undefined ? null : v; }
  async kput(k, v) { await this.ctx.storage.put(k, v); }
  async kdel(k) { await this.ctx.storage.delete(k); }
  // one request at a time per couple, so two phones never overwrite each other
  async lock(k) {
    this.locks = this.locks || new Map(); const give = Date.now() + 8000;
    while ((this.locks.get(k) || 0) > Date.now() && Date.now() < give) await new Promise(r => setTimeout(r, 15));
    this.locks.set(k, Date.now() + 20000);
  }
  async unlock(k) { this.locks && this.locks.delete(k); }
  async listAdd(k, v) { const a = (await this.ctx.storage.get(k)) || '[]', l = JSON.parse(a); if (!l.includes(v)) { l.push(v); await this.ctx.storage.put(k, JSON.stringify(l)); } }
  async listDel(k, v) { const a = (await this.ctx.storage.get(k)) || '[]'; await this.ctx.storage.put(k, JSON.stringify(JSON.parse(a).filter(x => x !== v))); }
  // Everything runs in here, so each app request or cron tick costs one Durable Object request, not one per read/write.
  // Phones hold a live connection (it sleeps for free between messages) and are told when something changes,
  // instead of asking every few seconds.
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));   // keep-alives never wake us up
  }
  local() {
    if (this.envL) return this.envL;
    const st = this.ctx.storage, mem = this.mem = this.mem || new Map(), saved = this.saved = this.saved || new Map();
    this.dirty = new Set();
    const KV = {
      get: async k => {
        if (k.startsWith('seen:')) { if (this.ctx.getWebSockets('p:' + k.slice(5)).length) return String(Date.now()); if (mem.has(k)) return mem.get(k); }
        const v = await st.get(k); return v === undefined ? null : v;
      },
      put: async (k, v) => {
        if (k.startsWith('seen:')) { mem.set(k, v); if (Date.now() - (saved.get(k) || 0) < 300000) return; saved.set(k, Date.now()); }   // written down at most every 5 minutes
        if (k.startsWith('pair:') && (await st.get(k)) !== v) this.dirty.add(k.slice(5));
        await st.put(k, v);
      },
      delete: async k => { mem.delete(k); if (k.startsWith('pair:')) this.dirty.add(k.slice(5)); await st.delete(k); },
      lock: k => this.lock('L' + k), unlock: k => this.unlock('L' + k),
      listAdd: (k, v) => this.listAdd(k, v), listDel: (k, v) => this.listDel(k, v), clearSub: (id, s, e) => this.clearSub(id, s, e),
    };
    return this.envL = { ...this.env, KV, ctx: this.ctx };
  }
  poke(skip) {   // tell open phones of every changed couple to refresh (not the phone that made the change)
    for (const id of this.dirty) for (const ws of this.ctx.getWebSockets('id:' + id)) {
      if (skip && this.ctx.getTags(ws).includes('c:' + skip)) continue;
      try { ws.send('poke'); } catch (e) {}
    }
    this.dirty.clear();
  }
  // ----- daily budget: Cloudflare's free plan allows ~100k requests a day, resetting at midnight UTC -----
  async count() {
    const day = new Date().toISOString().slice(0, 10);
    if (!this.used || this.used.day !== day) { const v = await this.ctx.storage.get('used'); this.used = v && v.day === day ? v : { day, n: 0 }; }
    this.used.n++; if (this.used.n % 25 === 0) await this.ctx.storage.put('used', this.used);
    const left = BUDGET - this.used.n, secs = (Date.parse(day + 'T00:00:00Z') + 86400000 - Date.now()) / 1000;
    // the slowest pace that two phones polling could keep up until the reset, with a safety margin
    return { used: this.used.n, pace: left <= 0 ? 600 : Math.min(600, Math.max(0, Math.ceil(2 * secs / (left * 0.6)))) };
  }
  async fetch(req) {
    const url = new URL(req.url), env = this.local(), B = await this.count();
    if (url.pathname === '/api/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
      const t = url.searchParams.get('t') || '', c = (url.searchParams.get('c') || '').slice(0, 20);
      const u = t.length >= 20 && await getJ(env, 'user:' + t); if (!u) return new Response('auth', { status: 401 });
      const [client, server] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(server, ['id:' + u.pair, 'p:' + u.pair + ':' + u.side, 'c:' + c]);
      this.dirty.add(u.pair); this.poke(c);   // the partner sees "here now" straight away
      return new Response(null, { status: 101, webSocket: client });
    }
    // local dev only (wrangler dev --var PUSH_LOG:1): run the cron as if it were time t, to test digests and rain checks
    if (env.PUSH_LOG === '1' && url.pathname === '/api/dev/cron') { await this.runCron(+url.searchParams.get('t') || Date.now()); return json({ ok: true }); }
    let r;
    try { r = await api(req, env, url); }
    catch (e) { console.error('api', url.pathname, e && e.stack); r = json({ error: 'server' }, 500); }
    // a refresh never pokes anyone (so two phones can't set each other off); real changes do
    if (url.pathname === '/api/state') this.dirty.clear(); else this.poke(req.headers.get('x-conn'));
    r = new Response(r.body, r); r.headers.set('x-pace', String(B.pace)); r.headers.set('x-used', String(B.used));
    return r;
  }
  async webSocketMessage(ws, m) {
    if (typeof m === 'string' && m[0] === '{') {   // live games: pass the move straight to the partner's phone. Nothing is stored
      if (m.length > 2000) return;
      const p = this.ctx.getTags(ws).find(t => t.startsWith('p:')); if (!p) return;
      const to = p.slice(0, -1) + (p.endsWith('a') ? 'b' : 'a');
      for (const w of this.ctx.getWebSockets(to)) try { w.send(m); } catch (e) {}
      this.rt = (this.rt || 0) + 1; if (this.rt % 20 === 0) await this.count();   // Cloudflare bills 20 incoming messages as one request
      return;
    }
    if (m !== 'ping') try { ws.send('pong'); } catch (e) {}
  }
  async webSocketClose(ws) {   // the partner sees them leave
    const tags = this.ctx.getTags(ws), tag = tags.find(t => t.startsWith('id:')), p = tags.find(t => t.startsWith('p:')); this.local();
    if (p) this.mem.set('seen:' + p.slice(2), String(Date.now()));
    try { ws.close(); } catch (e) {}
    if (tag) { this.dirty.add(tag.slice(3)); this.poke(); }
  }
  async webSocketError(ws) { return this.webSocketClose(ws); }
  async runCron(t) { const env = this.local(); await this.count(); await cron(env, t); this.poke(); }
  async clearSub(id, side, endpoint) {
    const v = await this.ctx.storage.get('pair:' + id); if (!v) return;
    const p = JSON.parse(v); if (p[side] && p[side].sub && p[side].sub.endpoint === endpoint) { p[side].sub = null; await this.ctx.storage.put('pair:' + id, JSON.stringify(p)); }
  }
}

// ---------- entry ----------
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    // the API is handled inside the store: one Durable Object request each
    if (url.pathname.startsWith('/api/')) {
      try { return await env.STORE.get(env.STORE.idFromName('main')).fetch(req); }
      catch (e) { console.error('store', url.pathname, e && e.stack); return json({ error: 'server' }, 500); }
    }
    const jm = url.pathname.match(/^\/join\/([a-z0-9]{8})$/);
    if (jm) {   // bake the invite into the install manifest, so the installed app opens on the join screen
      const html = new TextDecoder().decode(bin['/index.html'].body).replace('href="/manifest.webmanifest"', `href="/manifest.webmanifest?start=/join/${jm[1]}"`);
      return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
    }
    if (url.pathname === '/update') return new Response(UPDATE_PAGE, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
    if (url.pathname === '/manifest.webmanifest') {
      const start = url.searchParams.get('start');
      return new Response(JSON.stringify({
        name: env.TEST_COPY ? 'Drop & Love TEST' : 'Stop, Drop & Love', short_name: env.TEST_COPY ? 'Love TEST' : 'Drop & Love',
        description: 'A love alarm: when it rings, drop everything and give your partner your whole heart.',
        start_url: start && /^\/join\/[a-z0-9]{8}$/.test(start) ? start : '/', id: '/', scope: '/', display: 'standalone', display_override: ['window-controls-overlay', 'standalone'], orientation: 'any',
        launch_handler: { client_mode: ['focus-existing', 'auto'] }, categories: ['lifestyle', 'social', 'games'],
        shortcuts: [{ name: 'Arcade', short_name: 'Arcade', url: '/?go=arcade', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
                    { name: 'Games', short_name: 'Games', url: '/?go=games', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
                    { name: 'Letters', short_name: 'Letters', url: '/?go=letters', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
                    { name: 'Wallet', short_name: 'Wallet', url: '/?go=wallet', icons: [{ src: '/icon-192.png', sizes: '192x192' }] }],
        background_color: '#0b0614', theme_color: '#0b0614',
        icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
                { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
      }), { headers: { 'content-type': 'application/manifest+json' } });
    }
    return serve(url.pathname, req);   // unknown paths like /join/xxxx get the app
  },
  async scheduled(event, env, ctx) { await env.STORE.get(env.STORE.idFromName('main')).runCron(event.scheduledTime); }
};
export { nextTime };
