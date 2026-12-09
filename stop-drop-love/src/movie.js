// Movie night: watch parties (a synced YouTube player, or a countdown + pause helper for Netflix and co),
// live reactions and chat, a shared watchlist with ratings, and movie-night invites.
import { ytLookup } from './radio.js';
const rid = () => [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(36)).join('').slice(0, 6);
const other = s => s === 'a' ? 'b' : 'a';
export const SERVICES = ['Netflix', 'Disney+', 'Prime Video', 'Apple TV+', 'Max', 'NOW', 'BBC iPlayer', 'YouTube', 'Other'];
const REACTS = ['😂', '😭', '😍', '😱', '🔥', '👏', '💋', '🍿', '🥺', '💀'];
const COUNT = 4000;   // countdown before an outside-app play starts (ms)

function posOf(P, now) {   // where the film is, on the shared clock
  if (!P) return 0;
  if (P.state === 'playing') return Math.max(0, now - P.at);
  if (P.state === 'countdown') return Math.max(0, now >= P.go ? now - P.at : P.go - P.at);
  return P.pos || 0;
}

export async function movieApi(path, body, { pair, side, notify, push, bonus, grow }) {
  const them = other(side), nm = pair[side].name, M = pair.movie = pair.movie || { party: null, chat: [], reacts: [], list: [], invite: null };
  const now = Date.now(), P = M.party;
  // ----- start a watch party -----
  if (path === '/mv/start') {
    let party;
    if (body.kind === 'yt') {
      const L = await ytLookup(body.url); if (!L.ok) return { error: L.error };
      party = { id: rid(), kind: 'yt', vid: L.track.uri.slice(3), title: L.raw, art: L.track.art, sub: L.channel, state: 'paused', pos: 0, by: side, at: now };
    } else {
      const title = String(body.title || '').trim().slice(0, 100); if (!title) return { error: 'title' };
      const svc = SERVICES.includes(body.service) ? body.service : 'Other';
      party = { id: rid(), kind: 'ext', title, service: svc, state: 'ready', ready: { [side]: false }, pos: Math.max(0, Math.min(6 * 3600000, +body.from || 0)), by: side, at: now };
    }
    if (body.listId) { const x = M.list.find(y => y.id === body.listId); if (x) party.listId = x.id; }
    M.party = party; M.chat = []; M.reacts = [];
    await push(them, `🍿 ${nm} started a watch party`, `${party.title}${party.service ? ` on ${party.service}` : ''}. Come watch together 💞`);
    return { ok: true };
  }
  if (!P && path.startsWith('/mv/') && ['/mv/ready', '/mv/play', '/mv/pause', '/mv/seek', '/mv/end'].includes(path)) return { error: 'none' };
  if (path === '/mv/ready') {   // outside-app party: both say ready, then a shared countdown
    P.ready = P.ready || {}; P.ready[side] = true;
    if (P.ready[side] && P.ready[them]) { P.state = 'countdown'; P.go = now + COUNT; P.at = P.go - (P.pos || 0); }
    else await notify(them, `🍿 ${nm} is ready`, `${P.title}${P.service ? ` on ${P.service}` : ''}. Tap Ready when you are`);
    return { ok: true };
  }
  if (path === '/mv/play') {
    const pos = body.pos != null ? Math.max(0, +body.pos) : posOf(P, now);
    if (P.kind === 'ext') { P.state = 'countdown'; P.go = now + 3000; P.at = P.go - pos; }   // a short count so you both press play together
    else { P.state = 'playing'; P.at = now - pos; }
    P.lastBy = side; return { ok: true };
  }
  if (path === '/mv/pause') {
    const pos = body.pos != null ? Math.max(0, +body.pos) : posOf(P, now);
    P.state = 'paused'; P.pos = pos; P.lastBy = side;
    if (P.kind === 'ext') await push(them, `⏸️ ${nm} paused`, `${P.title} at ${fmtT(pos)}. Pause yours too`);
    return { ok: true };
  }
  if (path === '/mv/seek') {
    const pos = Math.max(0, +body.pos || 0); P.lastBy = side;
    if (P.state === 'playing') P.at = now - pos; else P.pos = pos;
    return { ok: true };
  }
  if (path === '/mv/end') {
    const mins = Math.round(posOf(P, now) / 60000);
    if (mins >= 10 || body.finished) {   // counts as a movie night
      pair.stats = pair.stats || {}; pair.stats.movies = (pair.stats.movies || 0) + 1; grow(4);
      let x = P.listId && M.list.find(y => y.id === P.listId);
      if (!x) { x = { id: rid(), title: P.title, service: P.service || 'YouTube', by: P.by, at: now }; M.list.unshift(x); }
      x.watched = now; x.ratings = x.ratings || {};
      M.lastWatched = x.id;
    }
    M.party = null; M.reacts = [];
    return { ok: true, rate: M.lastWatched || null };
  }
  // ----- reactions & chat -----
  if (path === '/mv/react') {
    if (!REACTS.includes(body.e)) return { error: 'emoji' };
    M.reacts = [...M.reacts.filter(r => now - r.at < 20000), { id: rid(), by: side, e: body.e, at: now }].slice(-30); return { ok: true };
  }
  if (path === '/mv/chat') {
    const t = String(body.t || '').trim().slice(0, 300); if (!t) return { error: 'empty' };
    M.chat = [...M.chat, { by: side, t, at: now }].slice(-60);
    await notify(them, `💬 ${nm}`, t);
    return { ok: true };
  }
  // ----- watchlist -----
  if (path === '/mv/list/add') {
    const title = String(body.title || '').trim().slice(0, 100); if (!title) return { error: 'title' };
    if (M.list.some(x => !x.watched && x.title.toLowerCase() === title.toLowerCase())) return { error: 'dupe' };
    if (M.list.length >= 150) M.list = M.list.filter(x => !x.watched).concat(M.list.filter(x => x.watched).slice(0, 60));
    M.list.unshift({ id: rid(), title, service: SERVICES.includes(body.service) ? body.service : 'Other', by: side, at: now });
    await notify(them, `🎬 ${nm} added to your watchlist`, `${title}`);
    return { ok: true };
  }
  if (path === '/mv/list/del') { M.list = M.list.filter(x => !(x.id === body.id && !x.watched)); return { ok: true }; }
  if (path === '/mv/list/rate') {
    const x = M.list.find(y => y.id === body.id), st = Math.round(+body.stars); if (!x || !(st >= 1 && st <= 5)) return { error: 'rate' };
    x.watched = x.watched || now; x.ratings = x.ratings || {}; const first = !x.ratings[side];
    x.ratings[side] = { s: st, note: String(body.note || '').trim().slice(0, 140) || null };
    if (first && x.ratings[them]) {   // both rated: it becomes a memory
      pair.memories = pair.memories || [];
      pair.memories.push({ day: new Date(now).toISOString().slice(0, 10), q: `🍿 Movie night: ${x.title}`, sk: 'movie',
        a: { [side]: '★'.repeat(st) + (x.ratings[side].note ? ' ' + x.ratings[side].note : ''), [them]: '★'.repeat(x.ratings[them].s) + (x.ratings[them].note ? ' ' + x.ratings[them].note : '') } });
      pair.memories = pair.memories.slice(-400); bonus(side, 5, `Rated ${x.title} together 🍿`); bonus(them, 5, `Rated ${x.title} together 🍿`);
    } else if (first) await notify(them, `⭐ ${nm} rated ${x.title}`, 'Rate it too to see their stars');
    if (M.lastWatched === x.id && x.ratings.a && x.ratings.b) M.lastWatched = null;
    return { ok: true };
  }
  // ----- invites -----
  if (path === '/mv/invite') {
    const when = +body.when; if (!(when > now - 3600000 && when < now + 60 * 86400000)) return { error: 'when' };
    M.invite = { id: rid(), by: side, when, title: String(body.title || '').trim().slice(0, 100) || null, ans: null };
    await push(them, `🍿 Movie night?`, `${nm} is asking you to a movie night${M.invite.title ? `: ${M.invite.title}` : ''}. Open to say yes 💞`);
    return { ok: true };
  }
  if (path === '/mv/invite/answer') {
    const I = M.invite; if (!I || I.by === side) return { error: 'none' };
    I.ans = body.yes ? 'yes' : 'no';
    await push(them, body.yes ? `🍿 ${nm} said yes!` : `🍿 ${nm} can't make that one`, body.yes ? "It's a date 💞" : 'Maybe pick another night?');
    return { ok: true };
  }
  if (path === '/mv/invite/clear') { M.invite = null; return { ok: true }; }
  // ----- your own saved links (shared between you both) -----
  if (path === '/mv/link/add') {
    M.links = M.links || [];
    const name = String(body.name || '').trim().slice(0, 40); let u;
    try { u = new URL(String(body.url || '').trim()); } catch (e) { return { error: 'url' }; }
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return { error: 'url' };
    if (M.links.length >= 30) return { error: 'full' };
    M.links.push({ id: rid(), name: name || u.hostname.replace(/^www\./, ''), url: u.href, by: side }); return { ok: true };
  }
  if (path === '/mv/link/del') { M.links = (M.links || []).filter(x => x.id !== body.id); return { ok: true }; }
  return null;
}
const fmtT = ms => { const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };

export function movieView(pair, side) {
  const them = other(side), M = pair.movie || { party: null, chat: [], reacts: [], list: [], invite: null }, P = M.party, now = Date.now();
  const rel = s => s === side ? 'me' : 'them';
  // an outside-app countdown turns into "playing" once it reaches zero
  const st = P && P.state === 'countdown' && now >= P.go ? 'playing' : P && P.state;
  return {
    party: P ? { id: P.id, kind: P.kind, vid: P.vid || null, title: P.title, art: P.art || null, sub: P.sub || null, service: P.service || null, state: st, by: rel(P.by), lastBy: P.lastBy ? rel(P.lastBy) : null,
      pos: P.state === 'countdown' && now < P.go ? P.go - P.at : posOf({ ...P, state: st }, now), go: P.state === 'countdown' ? P.go : null,
      ready: P.ready ? { me: !!P.ready[side], them: !!P.ready[them] } : null } : null,
    chat: M.chat.slice(-40).map(c => ({ by: rel(c.by), t: c.t, at: c.at })),
    reacts: M.reacts.filter(r => now - r.at < 20000).map(r => ({ id: r.id, by: rel(r.by), e: r.e, at: r.at })),
    list: M.list.slice(0, 80).map(x => ({ id: x.id, title: x.title, service: x.service, by: rel(x.by), watched: x.watched || null,
      mine: x.ratings && x.ratings[side] ? x.ratings[side] : null, theirs: x.ratings && x.ratings[side] && x.ratings[them] ? x.ratings[them] : null, theyRated: !!(x.ratings && x.ratings[them]) })),
    rate: M.lastWatched || null,
    links: (M.links || []).map(x => ({ id: x.id, name: x.name, url: x.url, by: rel(x.by) })),
    invite: M.invite ? { by: rel(M.invite.by), when: M.invite.when, title: M.invite.title, ans: M.invite.ans } : null,
    services: SERVICES, reactSet: REACTS, now,
  };
}
