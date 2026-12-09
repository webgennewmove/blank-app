// "Our radio": one of you picks a song and it starts on both of your Spotify apps at the same moment.
// Uses Spotify Connect (the Web API's player endpoints). Sign-in is Authorization Code + PKCE, so only a public
// client id is needed: no client secret is stored anywhere. Tokens stay on the server and are never sent to the page.
const SCOPES = 'user-read-playback-state user-modify-playback-state user-read-currently-playing user-read-private';
const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rand = n => b64url(crypto.getRandomValues(new Uint8Array(n)));
const ACC = env => env.SPOTIFY_ACCOUNTS || 'https://accounts.spotify.com';
const API = env => env.SPOTIFY_API || 'https://api.spotify.com';
const TRACK = /^(spotify:track:[A-Za-z0-9]{22}|yt:[A-Za-z0-9_-]{11})$/;
const YTID = /(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([A-Za-z0-9_-]{11})/;
const EST = 240000;   // until a phone has loaded the video and told us its real length
const other = s => s === 'a' ? 'b' : 'a';

async function tokenCall(env, params) {
  const r = await fetch(ACC(env) + '/api/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.SPOTIFY_CLIENT_ID, ...params }) });
  const j = await r.json().catch(() => ({})); return { ok: r.ok, status: r.status, ...j };
}
async function fresh(env, sp) {   // returns false if the connection is dead (revoked / expired refresh token)
  if (sp.access && sp.exp > Date.now() + 60000) return true;
  const t = await tokenCall(env, { grant_type: 'refresh_token', refresh_token: sp.refresh });
  if (!t.ok || !t.access_token) return false;
  sp.access = t.access_token; sp.exp = Date.now() + (t.expires_in || 3600) * 1000; if (t.refresh_token) sp.refresh = t.refresh_token;
  return true;
}
async function sp(env, pair, side, method, path, body) {
  const S = pair[side] && pair[side].spotify; if (!S) return { status: 0 };
  for (let tries = 0; tries < 2; tries++) {
    if (!(await fresh(env, S))) { pair[side].spotify = null; return { status: 0, dead: true }; }
    const r = await fetch(API(env) + path, { method, headers: { authorization: 'Bearer ' + S.access, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 401 && tries === 0) { S.exp = 0; continue; }
    const text = await r.text(); let json = null; try { json = text ? JSON.parse(text) : null; } catch (e) {}
    return { status: r.status, json };
  }
  return { status: 401 };
}
async function playOn(env, pair, side, uris, idx, pos) {   // 'ok' | 'no_device' | 'premium' | 'off' | 'err'
  if (!pair[side] || !pair[side].spotify) return 'off';
  const body = { uris, offset: { position: idx }, position_ms: Math.max(0, Math.round(pos || 0)) };
  let dev = '', r = await sp(env, pair, side, 'PUT', '/v1/me/player/play', body);
  if (r.dead) return 'off';
  if (r.status === 404 || r.status === 502) {   // nothing active right now: wake their phone (or whatever Spotify device they used last)
    const d = await sp(env, pair, side, 'GET', '/v1/me/player/devices'), devs = (d.json && d.json.devices) || [];
    const D = devs.find(x => x.is_active) || devs.find(x => x.type === 'Smartphone') || devs[0];
    if (!D) return 'no_device';
    dev = '?device_id=' + encodeURIComponent(D.id);
    r = await sp(env, pair, side, 'PUT', '/v1/me/player/play' + dev, body);
  }
  if (r.status === 403) return 'premium';
  if (r.status === 404) return 'no_device';
  if (r.status >= 200 && r.status < 300) { await sp(env, pair, side, 'PUT', '/v1/me/player/repeat?state=context' + (dev ? '&' + dev.slice(1) : '')); return 'ok'; }
  return 'err';
}
// The station is a loop of your songs on a shared clock: anyone can work out what's playing, and where, at any moment.
function onAir(St, now) {
  const T = St.tracks, total = T.reduce((a, t) => a + t.dur, 0); if (!T.length || !total) return null;
  let off = St.paused ? St.pos : ((now - St.startAt) % total + total) % total;
  for (let i = 0; i < T.length; i++) { if (off < T[i].dur) return { idx: i, pos: off }; off -= T[i].dur; }
  return { idx: 0, pos: 0 };
}
const startOf = (St, i) => St.tracks.slice(0, i).reduce((a, t) => a + t.dur, 0);
async function tune(env, pair, sides) {   // start (or re-sync) the station on these phones
  const St = pair.station, A = onAir(St, Date.now()); if (!A) return {};
  if (St.tracks.some(t => !t.uri.startsWith('spotify:'))) return {};   // YouTube songs play inside the app itself
  const uris = St.tracks.map(t => t.uri), out = {};
  await Promise.all(sides.map(async s => { out[s] = await playOn(env, pair, s, uris, A.idx, A.pos + 250); }));   // +250ms covers the request
  return out;
}
const trackOut = t => ({ uri: t.uri, name: t.name, artist: (t.artists || []).map(a => a.name).join(', '), dur: t.duration_ms,
  art: ((t.album && t.album.images) || []).slice().sort((a, b) => a.width - b.width).find(i => i.width >= 64)?.url || null, album: t.album && t.album.name });

// ---------- sign-in ----------
export async function radioStart(env, origin, pairId, side) {
  const v = rand(48), ch = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))), nonce = rand(18);
  await env.KV.put('sp:' + nonce, JSON.stringify({ id: pairId, side, v, at: Date.now() }));
  return ACC(env) + '/authorize?' + new URLSearchParams({ response_type: 'code', client_id: env.SPOTIFY_CLIENT_ID, scope: SCOPES,
    redirect_uri: origin + '/spotify/cb', state: nonce, code_challenge_method: 'S256', code_challenge: ch });
}
const page = (title, msg, ok) => new Response(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0614;color:#fff7fb;font:16px/1.5 -apple-system,system-ui,sans-serif;text-align:center;padding:24px">
<div><div style="font-size:64px">${ok ? '📻' : '😕'}</div><h1 style="font:600 28px Georgia,serif">${title}</h1><p style="opacity:.75;max-width:340px">${msg}</p>
<a href="/?radio=1" style="display:inline-block;margin-top:16px;padding:14px 26px;border-radius:999px;background:#ff8fb8;color:#3a0d24;font-weight:600;text-decoration:none">Back to Stop, Drop &amp; Love</a></div>`,
  { headers: { 'content-type': 'text/html; charset=utf-8' } });
export async function radioCallback(env, url, store) {
  const st = url.searchParams.get('state') || '', raw = await env.KV.get('sp:' + st);
  if (raw) await env.KV.delete('sp:' + st);
  const S = raw ? JSON.parse(raw) : null;
  if (!S || Date.now() - S.at > 15 * 60000) return page('That link expired', 'Open the Radio in the app and tap Connect Spotify again.', false);
  if (url.searchParams.get('error')) return page('Spotify said no', url.searchParams.get('error') === 'access_denied'
    ? "You cancelled, or this Spotify account isn't on the app's allowed list yet (Spotify developer dashboard → User Management)." : 'Something went wrong. Try connecting again.', false);
  const t = await tokenCall(env, { grant_type: 'authorization_code', code: url.searchParams.get('code') || '', redirect_uri: url.origin + '/spotify/cb', code_verifier: S.v });
  if (!t.ok || !t.access_token) return page("Couldn't connect", 'Spotify refused the sign-in. Try again in a minute.', false);
  const conn = { access: t.access_token, refresh: t.refresh_token, exp: Date.now() + (t.expires_in || 3600) * 1000 };
  const me = await fetch(API(env) + '/v1/me', { headers: { authorization: 'Bearer ' + conn.access } }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
  conn.name = me.display_name || me.id || 'Spotify'; conn.product = me.product || null;
  const ok = await store(S.id, pair => { if (!pair[S.side]) return false; pair[S.side].spotify = conn; return true; });
  if (!ok) return page("Couldn't connect", 'Your Stop, Drop & Love account was not found.', false);
  return page('Spotify connected', conn.product && conn.product !== 'premium'
    ? `Connected as ${conn.name}. Heads up: Spotify only lets apps press play on <b>Premium</b> accounts, so songs won't start on this phone by themselves.`
    : `Connected as ${conn.name}. Now when either of you plays a song, it starts on both your phones 🎧`, true);
}

// ---------- YouTube link lookup (title + thumbnail via oEmbed, no API key) ----------
export async function ytLookup(url) {
  const m = String(url || '').match(YTID) || (/^[A-Za-z0-9_-]{11}$/.test(url || '') ? [0, url] : null); if (!m) return { error: 'link' };
  const id = m[1], o = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id)).then(r => r.ok ? r.json() : null).catch(() => null);
  if (!o) return { error: 'novideo' };
  const raw = String(o.title || 'Untitled'); let name = raw, artist = String(o.author_name || '').replace(/\s*-\s*Topic$/, '').replace(/VEVO$/i, '');
  const d = name.match(/^(.{1,60}?)\s+[-–—]\s+(.+)$/); if (d) { artist = d[1]; name = d[2]; }
  name = name.replace(/\s*[\(\[](official|lyric|audio|music|video|visuali[sz]er|hd|4k)[^\)\]]*[\)\]]/gi, '').trim() || name;
  return { ok: true, track: { uri: 'yt:' + id, name: name.slice(0, 120), artist: artist.slice(0, 120), art: `https://i.ytimg.com/vi/${id}/mqdefault.jpg` }, raw: raw.slice(0, 150), channel: String(o.author_name || '').slice(0, 80) };
}
// ---------- API ----------
export async function radioApi(path, body, url, { env, pair, side, push, notify }) {
  const them = other(side), St = pair.station = pair.station || { tracks: [], on: false, startAt: 0, paused: false, pos: 0 };
  if (!env.SPOTIFY_CLIENT_ID && (path === '/radio/connect' || path === '/radio/search')) return { error: 'setup' };
  const nm = pair[side].name, live = () => St.on && !St.paused;
  const res = r => ({ ok: true, me: r[side] || null, them: r[them] || null });
  if (path === '/radio/connect') return { ok: true, url: await radioStart(env, url.origin, pair.id, side) };
  if (path === '/radio/disconnect') { pair[side].spotify = null; return { ok: true }; }
  if (path === '/radio/search') {
    const q = String(body.q || '').trim().slice(0, 80); if (!q) return { ok: true, tracks: [] };
    const who = pair[side].spotify ? side : pair[them] && pair[them].spotify ? them : null; if (!who) return { error: 'connect' };
    const r = await sp(env, pair, who, 'GET', '/v1/search?' + new URLSearchParams({ q, type: 'track', limit: '12' }));
    return { ok: r.status === 200, tracks: r.status === 200 ? ((r.json.tracks && r.json.tracks.items) || []).map(trackOut) : [] };
  }
  if (path === '/radio/yt') return ytLookup(body.url);
  if (path === '/radio/dur') {   // a phone loaded the video and knows its real length
    const t = St.tracks.find(x => x.uri === body.uri), d = Math.round(+body.dur || 0); if (!t || !t.est || d < 5000 || d > 30 * 60000) return { ok: true };
    const A = St.on ? onAir(St, Date.now()) : null; t.dur = d; t.est = false;
    if (A) { const ap = St.tracks[A.idx] === t ? Math.min(A.pos, d - 1000) : A.pos; if (St.paused) St.pos = startOf(St, A.idx) + ap; else St.startAt = Date.now() - startOf(St, A.idx) - ap; }
    return { ok: true };
  }
  if (path === '/radio/add') {   // add a song to your station (with an optional little dedication)
    const t = body.track || {}; if (!TRACK.test(t.uri || '')) return { error: 'track' };
    const yt = t.uri.startsWith('yt:'), dur = +t.dur > 5000 ? +t.dur : yt ? EST : 0; if (!dur) return { error: 'track' };
    if (St.tracks.some(x => x.uri === t.uri)) return { error: 'dupe' };
    if (St.tracks.length >= 100) return { error: 'full' };
    const A = St.on ? onAir(St, Date.now()) : null;
    St.tracks.push({ uri: t.uri, name: String(t.name || '').slice(0, 120), artist: String(t.artist || '').slice(0, 120), art: /^https:\/\//.test(t.art || '') ? t.art : null,
      dur: Math.min(30 * 60000, Math.round(dur)), est: yt && !(+t.dur > 5000), note: String(body.note || '').trim().slice(0, 100) || null, by: side, at: Date.now() });
    if (A) St.startAt = Date.now() - startOf(St, A.idx) - A.pos;   // keep the clock where it was
    pair.stats = pair.stats || {}; pair.stats.songs = (pair.stats.songs || 0) + 1;
    let r = {};
    if (body.now) { St.on = true; St.paused = false; St.startAt = Date.now() - startOf(St, St.tracks.length - 1); r = await tune(env, pair, [side, them]); }
    else if (live()) r = await tune(env, pair, [side, them].filter(s => pair[s] && pair[s].spotify));   // the loop got longer: re-sync quietly
    await notify(them, `📻 ${nm} added a song to your station`, `“${St.tracks.at(-1).name}” by ${St.tracks.at(-1).artist}${St.tracks.at(-1).note ? ` · ${St.tracks.at(-1).note}` : ''}`);
    return res(r);
  }
  if (path === '/radio/remove') {
    const i = St.tracks.findIndex(x => x.uri === body.uri); if (i < 0) return { ok: true };
    const A = St.on ? onAir(St, Date.now()) : null; St.tracks.splice(i, 1);
    if (!St.tracks.length) { St.on = false; return { ok: true }; }
    if (A) { const ni = A.idx > i ? A.idx - 1 : A.idx === i ? Math.min(i, St.tracks.length - 1) : A.idx, np = A.idx === i ? 0 : A.pos;
      if (St.paused) St.pos = startOf(St, ni) + np; else St.startAt = Date.now() - startOf(St, ni) - np; }
    return res(live() ? await tune(env, pair, [side, them].filter(s => pair[s] && pair[s].spotify)) : {});
  }
  if (path === '/radio/start' || path === '/radio/jump') {   // go on air for both of you (optionally from a chosen song)
    if (!St.tracks.length) return { error: 'empty' };
    const j = path === '/radio/jump' ? St.tracks.findIndex(x => x.uri === body.uri) : -1;
    const wasLive = live(); St.on = true; St.paused = false;
    if (j >= 0) St.startAt = Date.now() - startOf(St, j); else if (!wasLive) St.startAt = Date.now() - (St.pos || 0);
    const r = await tune(env, pair, [side, them]); const A = onAir(St, Date.now()), T = St.tracks[A.idx];
    await push(them, `📻 ${nm} put your station on`, `Now playing “${T.name}” by ${T.artist}${r[them] === 'ok' ? ' 🎧' : '. Tap to tune in 🎧'}`);
    return res(r);
  }
  if (path === '/radio/tune') { if (!live()) return { error: 'off' }; return res(await tune(env, pair, [side])); }   // just me, catching up
  if (path === '/radio/pause') {
    if (!live()) return { ok: true }; const A = onAir(St, Date.now()); St.paused = true; St.pos = startOf(St, A.idx) + A.pos;
    await Promise.all([side, them].map(s => pair[s] && pair[s].spotify ? sp(env, pair, s, 'PUT', '/v1/me/player/pause') : null));
    await notify(them, `⏸️ ${nm} paused your station`, 'Back in a moment 💗'); return { ok: true };
  }
  if (path === '/radio/stop') { St.on = false; St.paused = false; St.pos = 0;
    await Promise.all([side, them].map(s => pair[s] && pair[s].spotify ? sp(env, pair, s, 'PUT', '/v1/me/player/pause') : null)); return { ok: true }; }
  return null;
}
export function radioView(pair, side, env) {
  const them = other(side), St = pair.station || { tracks: [], on: false }, S = pair[side] && pair[side].spotify, T = pair[them] && pair[them].spotify;
  const A = St.on ? onAir(St, Date.now()) : null;
  return { configured: true, spotify: !!env.SPOTIFY_CLIENT_ID, me: S ? { name: S.name, premium: S.product ? S.product === 'premium' : null } : null,
    them: T ? { premium: T.product ? T.product === 'premium' : null } : null,
    on: !!St.on, paused: !!St.paused, idx: A ? A.idx : null, pos: A ? A.pos : null, at: Date.now(),
    tracks: St.tracks.map(t => ({ uri: t.uri, est: !!t.est, name: t.name, artist: t.artist, art: t.art, dur: t.dur, note: t.note, by: t.by === side ? 'me' : 'them' })) };
}
