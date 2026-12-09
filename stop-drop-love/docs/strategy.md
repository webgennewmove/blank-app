# Stop, Drop & Love: retention strategy (Dec 2026)

Owner: market research / retention. Inputs: a desk review of the 2025-2026 couples app market (sources at the end) and a two-phone walkthrough
(Pixel 7 + iPhone 13 in Playwright, port 8812) of every room: Home, Arcade, Garden, Games hub, Missions, Love map, Letters, Us. The walkthrough had no page errors.

The constraint that shapes every recommendation: **this is free and private, so the only goal is that Cuban and Nadia *want* to open it.**
Retention has to come from delight, anticipation and each other, not from guilt or streak anxiety. The free-tier budget (~100k requests/day, no polling) also rules out anything "live" that ticks.

---

## 1. Who this couple is

- **Two platforms, one app.** Cuban is on Android (Samsung), Nadia on iPhone. That rules out GamePigeon (iMessage-only, so Android can't join) and is the main reason a PWA is the right call ([Wikipedia: GamePigeon](https://en.wikipedia.org/wiki/GamePigeon)).
  The catch: on iOS, web push and the app badge only work when the PWA is opened **from the Home Screen** (iOS 16.4+), and permission needs a user tap ([Apple developer docs](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers), [WebKit: Badging](https://webkit.org/blog/14112/badging-for-home-screen-web-apps/)). Nadia's phone is the fragile one. Every ring, nudge and turn depends on her install being right.
- **Possibly long distance, or apart a lot.** The thing they lack is shared ambient presence: knowing what time it is for the other person, whether they're asleep, and when they'll next be together. Long-distance apps sell exactly this: widgets, distance, a tap that arrives as a buzz ([Bond Touch](https://apps.apple.com/app/id1291952832), [Couple Joy](https://apps.apple.com/us/app/couple-joy-relationship-app/id1624758651), [iFeely](https://apps.apple.com/app/6757633184)).
- **Playful, competitive, flirty.** They like stakes: points, forfeits, rematches. Paired users say they are "competitive about keeping their daily streak" ([Woman & Home review](https://www.womanandhome.com/us/health-wellbeing/paired-app-review/)). The owner wants "art of seduction" depth. That means anticipation, specificity and teasing reveals, not explicit content.
- **Short, fragmented attention.** They open the app in a queue or before sleep. The best sessions are 30 to 90 seconds (Candle: "1-minute daily games" ([App Store](https://apps.apple.com/us/app/6743355635))), with an occasional long evening session (ring, truth or dare, letters).

## 2. What the market teaches (condensed)

| App | What people love | What people hate | Lesson for us |
|---|---|---|---|
| **Paired** | Daily question starts conversations "you might not otherwise have had"; Apple App of the Day; a study found measurable gains in relationship quality ([JMIR mHealth 2025](https://mhealth.jmir.org/2025/1/e55433/PDF)) | "ONE question a day free, everything else locked"; sexual prompts started to dominate; glitchy daily notifications ([unitQ](https://unitq.com/unitq-scorecards/paired), [JustUseApp](https://justuseapp.com/en/app/1469609343/paired-relationship-couples/reviews)) | Our spark is the right core loop. Keep heat **opt-in and dialled** and never let one mood take over. |
| **Agapé** | Answer first, then see theirs. Equal space to raise things, builds empathy ([Refinery29](https://www.refinery29.com/en-au/relationship-wellness-app-agape-review)) | Sensitive questions can spark fights; unease about personal data | Reveal-after-answer works (we already do it on sparks). Add a soft "save it for in person" option for heavy questions. Privacy is a feature: say so. |
| **Lovewick** | Free discovery card decks you can use in person or on the phone ([Flamme roundup](https://www.flamme.app/the-5-best-couples-app-alternatives-to-agape-app-updated-2026)) | No daily rhythm, streaks or quizzes | Decks need a ritual wrapped around them, or they get forgotten. |
| **Flamme** | Feature-rich: daily questions, quizzes, date planner ([App Store](https://apps.apple.com/app/id1583601044)) | Heavy; vendor-written comparisons | Breadth only helps if the home screen stays calm (see hub section). |
| **Candle** | 1-minute daily games, shared photos, memories calendar ([App Store](https://apps.apple.com/us/app/6743355635)) | n/a | Tiny daily games plus a **photo** memory layer. We have no photos. |
| **Between** | Private messenger for two, stored memories, anniversaries ([App Store](https://apps.apple.com/tc/app/id458035189?l=en-gb), [TIME](https://time.com/3705848/apps-long-distance-relationship)) | Duplicates WhatsApp/iMessage | Don't build chat. Build the things chat can't do. |
| **Couply** | Fun quizzes, "rewarding to learn about each other" | "free questions are extremely limited"; Play Store 3.7 vs iOS 4.6 ([JustUseApp](https://justuseapp.com/en/app/1484241314/couply-couples-relationship/reviews)) | Android quality matters. Cuban's experience must be as good as Nadia's. |
| **Cupla** | Shared calendar; **hiding things to plan a surprise** is a loved feature; widget ([App Store](https://apps.apple.com/us/app/cupla/id1557764033)) | Small asks (colours) | Surprises and secret planning drive delight. Our secret ring schedule is the same instinct. Lean in. |
| **Desire** | Dares from sweet to saucy | Novelty fades fast ("things we already did anyway"); removal of community dares killed it ([Fox News](https://www.foxnews.com/health/4-apps-for-couples-you-and-your-partner-need-to-try-right-now), [JustUseApp](https://justuseapp.com/en/app/923073855/desire-couples-game/reviews)) | Dares die without **personalisation**. Let them write their own (we do for T/D) and build on the love map. |
| **GamePigeon** | Async turns: "you play your turn when you want, it doesn't have to be real time" ([MetaFilter](https://ask.metafilter.com/368529/Phone-things-for-couples-in-a-long-distance-relationship)) | Long games (chess, gomoku) get abandoned; first-mover-advantage games avoided; thin library ([App Store](https://apps.apple.com/app/gamepigeon/id1124197642)) | Our arcade duels already copy the best part (same seed, play whenever). Keep games **under 2 minutes per turn** and fair. |
| **Couple2 / widget apps** | Presence: photo on partner's widget, distance | "notifications every 10 minutes" ([App Store](https://apps.apple.com/app/id6673890505)) | Notification fatigue is the fastest way to get muted. |
| **Finch** (adjacent: hub/pet metaphor) | A living thing that "has a life even while you're away", evening return hooks, "anti-nag" event-driven design ([Deconstructor of Fun](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl)) | Home hub gets cluttered with shops, journeys and prompts ([Pratt IxD critique](https://ixd.prattsi.org/2026/02/design-critique-finch-self-care-pet-ios-app/)) | Our Garden is our Finch bird. A building metaphor only works if the lobby shows **life and invitations**, not a settings dump. |

**Notifications:** fatigue is the top reason people opt out. About 43% switch alerts off because they're excessive or irrelevant, and iOS opt-in is only about 44% ([Airship 2026 benchmarks](https://www.airship.com/mobile-app-push-notification-benchmarks-for-2026/), [Latinia](https://latinia.com/en/resources/how-to-prevent-push-notification-fatigue-in-banking), [Braze](https://www.braze.com/resources/articles/opt-out-of-push-notifications-why-users-do-it)).
For us one opt-out is fatal, because the **ring** is the product. Rings must stay sacred, and everything else has to fight for space.

**What makes a hub metaphor work** (Finch, cozy games, Animal Crossing-style towns):
1. Every room shows a sign of life from the lobby: a light on, a steaming cup, a note on the door.
2. Rooms have rhythms (a daily spark, a weekly mission, a fortnightly season), so there's always something "just opened".
3. Your partner's footprints are visible ("Nadia was in the Garden 2h ago").
4. Nothing punishes you for being away. Things wait, droop gently, and recover. Our Garden already does this well ("It never dies").

## 3. The 5 biggest gaps vs the best apps

1. **The lobby isn't a lobby.** Home is a long scroll: hero, 7 equal room buttons, garden strip, **two stacked notification warnings**, the ring form, Drop now, then the spark (screenshot: 2,200px tall at 412px wide). Rooms don't show what's waiting inside them. Apart from the Garden dot, nothing says "Nadia left something for you here".
2. **No sense of the other person's world.** The server already stores each partner's timezone (`pair[side].tz`, `localMin()` in `worker.js`), but the client never says "it's 11:40pm for Nadia". There's no countdown to the next time they're together and no "last seen in the Garden". Long-distance apps are built around this.
3. **No sensory memories.** "Us" is stats and milestones. There's no photo, voice or doodle anywhere. Candle, Between and Usie all make a shared photo layer the emotional anchor, and "Our sparks" (text only) can't carry that alone.
4. **Notifications aren't budgeted and can't be tuned.** Every game, garden drop, love-map milestone and arcade round can push (the 40s "seen" guard in `notify()` helps). Missed rings cost -5 points and push a 💔 to both. There are no per-category switches, no daily cap and no digest. This is the classic road to "notifications off", and that kills rings.
5. **Seduction without consent tooling.** Truth or dare has moods and custom cards, and the arcade has flirty forfeits. But there's no **mutual-match** mechanic (each privately marks yes / maybe / no, and only shared yeses are revealed). That mechanic is the safe engine behind the spicy-app category. Desire's reviews show that generic dares go stale fast. Mutual-match keeps it personal and consent-forward.

## 4. Top 15 improvements, ranked by impact / effort

Effort: S = under half a day, M = 1 to 2 days, L = 3+ days. All of these follow the budget rule (one user action = at most one request; no polling) and need no external services.

### 1. Lit doors: a lobby that shows what's waiting (Impact high, Effort S)
- **What they see:** each room tile gets a soft glow and a one-line "door note" taken from the state they already have, e.g. Letters "💌 1 sealed for you", Games "Your move in Four Hearts", Arcade "Nadia set 1,240 in Darts. Beat it?", Missions "Nadia ticked 🌧️, confirm?". Quiet rooms dim slightly. The building feels inhabited.
- **Implementation:** pure client. In `render(s)` build `doors = {arcBtn: ..., letBtn: ...}` from `s.games`, `s.loops`, `s.arcade`, `s.letters`, and set a `data-note` plus `.lit` class on each existing tile (keep the ids). Use CSS `::after` for the note and a gold inner glow. With `prefers-reduced-motion`, show a static glow instead of the pulse. Also call `navigator.setAppBadge(count)` (Android Chrome and iOS Home Screen PWAs) whenever `render` runs.
- **Why:** pending turns are the strongest async hook (GamePigeon), and Finch shows "signs of life" beat nags. No extra requests.

### 2. "Their sky": partner time and presence strip (High, S)
- **What they see:** under the names: "🌙 11:42pm for Nadia · probably winding down" / "☀️ 8:05am for Cuban · coffee o'clock". The Drop now button warns gently if it's 1am for them: "It's 1am for Nadia. Ring anyway, or leave a thought?"
- **Implementation:** expose `partner.tz` (already stored) in the `/state` partner object (one line in `worker.js` line ~237). The client computes local time with `Date.now() - tz*60000` and re-renders the text on its existing clock tick (client-side only, no server calls). Include a "last seen" per room: store `pair[side].room` when they open a room's **existing** request, and don't add new pings.
- **Why:** this is the main long-distance need. It prevents badly timed rings, and that protects opt-in.

### 3. One calm notification card, ring setup in a sheet (High, S)
- **What they see:** the two warning cards merge into one line with a single action ("🔔 Rings can't reach you yet, fix it in 10 seconds"). When it's Nadia's iPhone that's off, Cuban gets a "Send Nadia the 3-step iPhone fix" share button (`navigator.share` with steps). The "Ring Nadia" form collapses into a single row, "⏰ Secret ring: off · Set one", that opens a sheet.
- **Implementation:** HTML/CSS in `index.html` around `#partnerPush`, `#notifyCard` and the ring card (keep all ids; move them into a `<details>`/sheet).
- **Why:** Home becomes about *them*, not plumbing. The Finch critique blames exactly this kind of clutter.

### 4. Notification budget + categories (High, M)
- **What they see:** Settings → "What can buzz me": 📞 Rings (always on, locked), 🎮 Your turn, 💌 Letters & thoughts, 🌱 Garden & missions, 😏 Arcade taunts. There's also a daily cap ("At most 6 non-ring buzzes a day"). Anything over the cap still lands in the app (lit doors). Then, at most once a day, the evening cron push sends a single digest: "3 things waiting for you, including a sealed letter 💌".
- **Implementation:** `pair[side].np = {turn:1, love:1, grow:1, arc:1, cap:6}` plus `pair[side].sent = {day, n}`. In `worker.js` wrap the three `notify` closures (lines ~349, 358, 368) with `allowed(who, cat)`. Each module passes a category as an optional 4th arg (`notify(them, title, msg, 'turn')`), so it's a backwards-compatible change. The digest goes in the existing per-minute cron where quiet hours are already handled.
- **Why:** this protects the ring channel. Lower opt-out with user control is the most consistent finding in the push research.

### 5. "Both Yes" (the mutual-match list) (High, M)
- **What they see:** a deck of 40 tasteful prompts in three heats (🌸 sweet, 😏 flirty, 🔥 spicy, plus a custom card), e.g. "A slow dance in the kitchen, no music", "You choose my outfit for a night out", "Blindfolded taste test", "A whole evening phones-off". Each person swipes Yes / Maybe / Not for me **privately**. Only mutual Yes cards appear, as "You both want…". Maybes and nos are never shown. Any card can be withdrawn at any time.
- **Implementation:** new deck in `content.js`, plus `/g/both` in `games.js`. Store answers as `pair.both[side][id] = 0|1|2`. The view only returns the intersection of 2s and your own answers. One request per swipe batch (send 10 at a time).
- **Why:** this is the consent-forward engine of the spicy-app category. It's personal, not generic, so it avoids Desire's novelty decay, and it delivers on the "art of seduction" brief (anticipation and a shared secret) without anything explicit.

### 6. Next-hug countdown (High, S)
- **What they see:** "Next time together" date on Us and Home: "🫂 12 sleeps until Nadia". On the day, the hero says "Today. Go get them." Any "Open when we're finally together" letter unlocks automatically.
- **Implementation:** reuse the `anniv` settings pattern with `pair.meet = 'YYYY-MM-DD'`, editable by either partner. The client computes days. The existing letter-unlock cron (worker.js ~571) gets a `when === 'meet'` case.
- **Why:** anticipation is the strongest long-distance emotion, and every LDR app has a counter. It costs one request per edit.

### 7. Polaroid of the day (High, M)
- **What they see:** once a day, "Show me your view": take or pick one photo, add a 40-character caption, and it develops (a blur-to-sharp CSS animation) only when both have posted. The photos collect on a contact-sheet wall in Us. There's no feed and no likes.
- **Implementation:** client compresses to 640px JPEG q≈0.6 (~50-80KB) via canvas, then POSTs `/l/photo` with base64. The DO stores it under its own key `photo:<day>:<side>` (Durable Object values are ≤128KiB). Keep the last 60 days and expose them via `GET /api/photo/<day>/<side>` with long cache headers, so each image is fetched once and then served by the service worker cache.
- **Why:** Candle, Locket and Usie show that photos are the emotional anchor. The reveal-when-both pattern is Agapé's mechanic applied to images.

### 8. "Your move" tray (Med-high, S)
- **What they see:** a single row on Home above the rooms when anything is waiting on you: "Your move: Four Hearts · Darts vs 1,240 · Confirm 🌧️ mission". Each chip deep-links to the right screen.
- **Implementation:** derived from `state` in `render`. Uses the same data as #1 and is rendered with `setH`.
- **Why:** GamePigeon's core loop is the open conversation thread showing it's your turn. Keep turns short.

### 9. Kinder missed rings (Med, S)
- **What they see:** a missed ring no longer costs points or pushes 💔. Instead: "🌧️ Rain check: you owe Nadia a 15-minute ring. Ring her back within 24h for +5." If paid back, both get the bonus.
- **Implementation:** in the cron missed-ring branch (worker.js ~585-590) replace the deduction with `pair.rain = {who, until}`. Paying it back on `/drop` within the window awards a bonus. Use the copy in `copy.md`.
- **Why:** guilt mechanics push people to mute. Turning a miss into a playful IOU keeps the ring loving.

### 10. Streak freezes, earned not bought (Med, S)
- **What they see:** "🧊 1 freeze saved" next to the streak. Completing a weekly mission set earns one (max 2). A missed day spends it automatically: "Your freeze kept the 🔥 alive. Life happens."
- **Implementation:** in `games.js` streak calc, add `streak.freezes`. Award it in `loops.js` on the all-three-missions bonus.
- **Why:** competitive streak couples (Paired users) stay. Streak *loss* is the classic churn moment, and freezes are now standard (Hint of Us).

### 11. Sunday "Our week" recap (Med, S)
- **What they see:** Sunday evening a card on Home: "This week: 3 sessions (52 min), Nadia won Darts twice, you both said yes to 'kitchen slow dance', garden grew a 🌷." Share-to-memories button.
- **Implementation:** client computes from `ledger`, `memories`, arcade record (already in `/state`). The only push is the single digest from #4.
- **Why:** reflection builds the "we" story that Paired's design reviews say is missing beyond streak counters.

### 12. Voice notes in Letters ("Pillow talk") (Med, M)
- **What they see:** in Letters, hold to record up to 30s. It's sealed like a letter ("Open when you can't sleep") and plays with a waveform.
- **Implementation:** `MediaRecorder` (Android Chrome webm/opus, iOS Safari mp4/aac). At 32kbps, 30s is about 120KB, so it gets its own DO key per note, base64 or chunked into two keys. GET is cached by the SW like photos.
- **Why:** voice is the most intimate thing a long-distance couple can send. Bond Touch and others sell presence. A voice saved "for when you can't sleep" is stronger.

### 13. Love-map-powered questions (Med, M)
- **What they see:** sparks, dares and forfeits sometimes reference what their partner actually wrote: "Nadia's comfort food is ramen. Make her a 'ramen night' plan in 3 sentences."
- **Implementation:** `games.js`/`arcade.js` pick a filled `loops.map[them]` field with a 1-in-4 chance using templates keyed by MAPQ index. No new storage.
- **Why:** specificity beats generic decks, which is where Desire lost its users. It also rewards filling in the love map, which is currently a 40-row form with no payoff loop.

### 14. Onboarding that pairs the *install* (Med, S)
- **What they see:** after pairing, a two-step checklist per phone: "1 Add to Home Screen (iPhone: Share → Add to Home Screen) 2 Allow rings". Each partner sees the other's checkmarks, plus a test ring that the *partner* sends ("Ring me once so I know it works").
- **Implementation:** `ONB()` in index.html (line ~2451) plus `partner.notify`/`apple` already in `/state`. Reuse `/test-ring` targeting the partner (one line).
- **Why:** iOS PWA push only works from the Home Screen, and that is the number one failure mode for this couple.

### 15. New rooms (see section 5): start with Spa and Bar (Med, M each)

## 5. Next rooms for the leisure centre

Every activity below is client-side or one-request-per-action, with no streaming, AI or third-party services.

| Room | Vibe | Activities |
|---|---|---|
| **🧖 Spa** (calm, bedtime) | Low light, slow, no points pressure | **Breathe together:** a shared box-breathing circle (4-4-4-4) that starts at a scheduled timestamp both phones compute locally; one request to set "breathe at 22:30", then each phone animates on its own clock. **Compliment jar:** drop a compliment in; your partner draws one at random when they need it (letters-style storage). **Wind-down cards:** 3 gentle questions for bed, answered by voice or text. |
| **🍸 Bar** (flirty, evening) | Neon, cheeky | **Both Yes** (#5). **Order for me:** each writes the "drink" (date idea or mood) they'd order for the other from a menu of 12; reveal both. **Last orders:** a one-line dare that must be done before midnight their time, confirmed by the other. |
| **🎬 Cinema (no streaming)** | Velvet, cosy | **Same film tonight:** each proposes 3 films and they vote swipe-style until there's a match. **3-2-1 press play:** one request sets a start time, and both phones show a synced countdown so they hit play on their own apps together. **Ticket stubs:** after the film, each gives it stars and a one-line review, revealed together and kept as stubs in Us. |
| **🏊 Pool** (summer, playful) | Bright blue, splashy | **Pool Pong / Skim stones:** a seeded arcade duel (fits `ARC_GAMES`). **Marco Polo:** guess where on a hidden 6x6 grid the other "hid" (async turns, hot/cold hints). **Lazy river:** a no-score endless "would you rather float" swipe deck for 2-minute breaks. |
| **🏋️ Gym** (accountability, sweaty-cute) | Bold, energetic | **Plank-off:** hold the phone flat, longest steady hold wins (DeviceOrientation; needs a permission tap on iOS). **Step pact:** each self-reports one healthy thing a day; both done grows the garden. **Rep for a kiss:** pick a forfeit, then the loser does 20 squats on a video call. |
| **🔭 Rooftop / Observatory** (romantic, LDR) | Night sky | **Same sky:** shows the moon phase (computed client-side) and "the moon you're both under tonight". **Make a wish:** sealed wishes that open on a chosen date. **Constellation of us:** each memory becomes a star, tap to read. |
| **🍳 Kitchen** | Warm, homely | **Cook-along cards:** pick a recipe from a built-in list and both cook "together" over a call with a shared step counter (one request per step). **Taste test forfeit:** blindfold dares for when they're together. |

Recommended order: **Spa** (it balances the competitive Arcade and gives Nadia a calm bedtime ritual), then **Bar** (it houses Both Yes), then **Cinema**.

## 6. Guardrails

- Rings are sacred. They never get batched, delayed or used for marketing. Everything else is capped.
- No punishment push. Absence makes things wait or droop gently, never shame.
- Heat is opt-in per person and per session, and either person can drop it a level without explanation ("not tonight 💛").
- Say privacy out loud: "Only you two can see this. No ads, no analytics, no one else." That's a real advantage over venture-backed apps (see Agapé review data unease).
- Budget: no feature polls. Time-based things (countdowns, breathe-together, cinema 3-2-1) run on the client clock from a timestamp saved once.

## Sources

- Paired: https://www.womanandhome.com/us/health-wellbeing/paired-app-review/ · https://unitq.com/unitq-scorecards/paired · https://justuseapp.com/en/app/1469609343/paired-relationship-couples/reviews · https://mhealth.jmir.org/2025/1/e55433/PDF · https://screensdesign.com/showcase/paired-couples-relationship
- Agapé: https://www.refinery29.com/en-au/relationship-wellness-app-agape-review · https://apps.apple.com/app/id1507907556
- Lovewick / Flamme / Agapé comparisons (vendor-written, Flamme): https://www.flamme.app/the-5-best-couples-app-alternatives-to-agape-app-updated-2026 · https://www.flamme.app/top-7-couples-apps-like-official-relationship-app-for-2025 · https://apps.apple.com/app/id1583601044
- Candle: https://apps.apple.com/us/app/6743355635
- Between and memory apps: https://apps.apple.com/tc/app/id458035189?l=en-gb · https://time.com/3705848/apps-long-distance-relationship · https://apps.apple.com/app/id6757501446
- Couply: https://justuseapp.com/en/app/1484241314/couply-couples-relationship/reviews · https://apps.apple.com/us/app/couply/id1484241314
- Cupla: https://apps.apple.com/us/app/cupla/id1557764033
- Desire: https://apps.apple.com/us/app/desire42/id923073855 · https://justuseapp.com/en/app/923073855/desire-couples-game/reviews · https://www.foxnews.com/health/4-apps-for-couples-you-and-your-partner-need-to-try-right-now
- GamePigeon: https://apps.apple.com/app/gamepigeon/id1124197642 · https://en.wikipedia.org/wiki/GamePigeon · https://ask.metafilter.com/368529/Phone-things-for-couples-in-a-long-distance-relationship
- Long-distance / widgets: https://apps.apple.com/app/id1291952832 · https://apps.apple.com/us/app/couple-joy-relationship-app/id1624758651 · https://apps.apple.com/app/6757633184 · https://www.theknot.com/content/apps-for-long-distance-couples · https://apps.apple.com/app/id6673890505 (Couple2 notification complaint)
- Streak freezes: https://apps.apple.com/us/app/-/id6751606952 (Hint of Us)
- Notification fatigue: https://www.airship.com/mobile-app-push-notification-benchmarks-for-2026/ · https://www.braze.com/resources/articles/opt-out-of-push-notifications-why-users-do-it · https://latinia.com/en/resources/how-to-prevent-push-notification-fatigue-in-banking · https://buildfire.com/why-users-mute-push-notifications/
- Hub / pet metaphor (Finch): https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl · https://ixd.prattsi.org/2026/02/design-critique-finch-self-care-pet-ios-app/
- iOS PWA push and badging: https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers · https://webkit.org/blog/14112/badging-for-home-screen-web-apps/ · https://firt.dev/notes/pwa-ios/

Caveats: most comparison material is vendor-written (Flamme's blog) or app-store reviews, so treat it as directional. I found no reliable source on "Spicer", so the mutual-match recommendation rests on the general spicy-app category pattern, not on that app.
