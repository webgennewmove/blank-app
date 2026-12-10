# QA findings (build 55b8394, local wrangler dev)

Severity: High = data loss / security / broken core flow, Medium = wrong behaviour users will hit or can abuse, Low = polish.

## 1. Long names with emoji are cut mid-character (Medium)
- Repro: pair with the name `Nadiaaaaaaaaaaaaaaa💗` (19 letters + 1 emoji = 21 UTF-16 units). The partner's `/api/state` returns `"Nadiaaaaaaaaaaaaaaa\ud83d"`: half of the emoji survives as a lone surrogate. It renders as nothing or as a replacement box, and it ends up in push titles too.
- Where: `src/worker.js` `cleanName`: `.slice(0, 20)` counts UTF-16 units. Fix: `[...s].slice(0, 20).join('')`. The same pattern is in `/round/answer` (`cleanName(...).slice(0, 60)`), and `.slice(0, N)` appears on letters, forfeits (`arcade.js` custom forfeit), td custom cards and map answers.
- Test: `api / names: long emoji names are cut on a character boundary` (fails until this is fixed).

## 2. `/answer` starts a live session without a ring (Medium, points abuse)
- Repro: with no ring pending, `POST /api/answer {len: 9999}` returns ok, and the partner's state shows `theirLive` with `len: 60`. After half of that time, `/done` pays session points (10 each, up to 3 a day), adds quest/garden progress and stats, all without anyone ringing.
- Where: `src/worker.js` `/answer`. It never checks `pair.instant[side]` or `pair.pending[side]`. Fix: require a recent ring (for example `pair.instant[side]` within the last 15 min) and clamp `len` to the ring's length.

## 3. Client-chosen `day` accepted for any date (Medium, streak/season cheating; time-zone edge)
- Repro: `POST /api/g/spark/answer {day:'2099-01-01'}` and `{day:'2020-01-01'}` both return ok. The same goes for `/l/garden/water {day:'2099-01-01'}`. Backfilling days fills streaks and seasons (the old scratch test letters.mjs used exactly this to finish a season in seconds).
- Where: `validDay` in `src/games.js:121` and `src/loops.js:4` only checks the format. Fix: accept only a day within ±1 of the server's date in the user's tz (`localDay(pair[side])`). That covers every real time zone, UTC−12 to +14.

## 4. Double-tap "Drop now" rings twice (Low)
- Repro: two concurrent `POST /api/drop` both return ok and both call `ringPush`, so the partner gets two pushes. On iPhone each one also starts its own 4× re-ring loop. The button is disabled during the request, but a slow network plus a second device (or the scheduled cron firing at the same moment) still doubles it.
- Where: `src/worker.js` `/drop`. Fix: if `pair.pending[target]` is newer than ~30 s, return ok without pushing again.

## 5. Duel rounds can be replayed by quitting or reloading (Low, fairness) · FIXED
- Repro: in the Arcade press Play, then reload (or use "Leave this round") before the round ends. `match.mine` stays null and you can replay the same seeded round until you like your score. Because the seed is shared, you also learn the exact layout before your real attempt.
- Where: `public/arc-core.js` `arcStart`/`arcQuit` and `/a/score`. Possible fix: a `POST /a/begin` that marks the round started, with a later quit counting as the minimum score. That costs one extra request per round, so it is a product call.
- Fixed: `POST /a/begin {id}` claims the one attempt per side (second begin → `begun`, after scoring → `played`); the view exposes `match.begun` (mine only) and `match.worst`. `arcStart` calls begin once per round; a round you left shows "Finish (you left mid-round)" and only offers a forfeit at the worst score via `/a/score`. Tests: `api / arcade: one attempt per duel round`, `ui / arcade: leaving a duel mid-round offers a forfeit`.

## 6. `/done` without a session still pushes "Session complete" (Low)
- Repro: `POST /api/done {}` with no live session returns ok, and the partner gets a "Session complete 💞 1 minute…" push.
- Where: `src/worker.js` `/done`. The push sits outside `if (L)`. Fix: return early when `!L`.

## 7. Offline "Drop now" gives no offline banner (Low) · FIXED
- Repro (Playwright `setOffline(true)`): tap Drop now. You get only the generic "Couldn't reach them" toast, and `#offline` stays hidden. It probably only reacts to the `offline` event, which emulation does fire, so check the handler. Minor.
- Where: `public/index.html` `#offline` handling and the `dropBtn` click handler.
- Fixed: `api()` shows `#offline` on any status-0 failure and hides it on any answer; `offline`/`online` window events show/hide it too. Test: `ui / offline banner shows when offline and hides when back`.

## Notes (not bugs, checked OK)
- Custom forfeits store raw HTML (`<img onerror>`). The client escapes it everywhere it renders (`esc()` in arc-core.js). Push bodies are plain text. OK, but any new renderer must keep using `esc`.
- Concurrent `/a/start` from both phones: one wins and the other gets `busy`. Concurrent `/a/score` from both phones: the match resolves once. The per-couple lock works.
- Reload mid-session on both phones: both come back into the session, and ending it on one phone ends it on both.
- 360px width: no room overflowed once its open animation finished. A first run measured the wallet 7px wide during its opening transition, so the test now waits for the animation and names any element that sticks out.
- Idle: 0 `/api` requests in 20 s on both phones while the socket is up. Live updates arrive in under 100 ms.
