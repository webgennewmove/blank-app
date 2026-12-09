# Stop, Drop & Love: copy deck

Voice: warm, cheeky, specific, a little flirty, never needy or guilt-trippy. Write like one partner texting the other, not like an app.
Rules: name the partner, say what's waiting, and keep it under ~60 characters for the title and ~90 for the body (lock screens truncate).
Each push says **what happened + why it's worth a tap**, nothing else. No "Don't forget!", no "You haven't…".

Placeholders: `${name}` = the actor's first name (in code: `name`, `nm` or `pair[side].name`), `${them}` = the recipient's partner.
Line numbers are from the current `stop-drop-love` tree and will drift, so grep for the quoted current text.
Where there are several options, they're meant to rotate (pick at random, like `/thinking` already does).

---

## 1. Rings (sacred channel: keep them short and unmistakable)

| Where | Current | New |
|---|---|---|
| `src/worker.js` ~522 `msg = n => ({ title: \`📞 ${from} is calling…\`` | 📞 {from} is calling… / Stop, drop & love 💗 Hang up, wrap up and tap to answer. | **📞 ${from} is ringing. Drop it all 💗** / Whatever you're doing can wait. They can't. Tap to answer. |
| same, repeats (`n > 0`, iOS re-rings) | (same text) | n=1: **📞 Still ringing… ${from} is waiting 💗** / n=2: **📞 Last ring. ${from}'s holding on** |
| `src/worker.js` ~537 (caller side) | {name} is being rung 💗 / Keep your phone close. They're all yours. | **Ringing ${them} now 💗** / Phone close. The second they answer, they're all yours. |
| `src/worker.js` ~479 (answered) | 💗 {name} answered / They dropped everything for you. {len} minutes, all yours. Call them now 📞 | **💗 ${name} dropped everything** / ${len} minutes, just you two. Call them before they change their mind 📞 |
| `src/worker.js` ~504 (complete) | Session complete 💞 / {mins} minutes of undivided attention. | **${mins} minutes of only you 💞** / +10 each. That's going in the memory jar. |
| `src/worker.js` ~295 (rule set on you) | {name} set a Stop, Drop & Love on you 😏 / You won't know when. Keep notifications on. | **${name} has plans for you 😏** / A secret ring is coming. You won't know when. That's the point. |
| `src/worker.js` ~251 (test ring) | 📞 Test ring / This is how a ring arrives 💗 Hold this to change its sound. | **📞 This is what ${them} sounds like** / Test ring. Long-press to pick a louder sound 💗 |
| `src/worker.js` ~589 (missed: to the person who missed) | You missed a ring 💔 / {other} was waiting. −5 love points. Ring them back 💗 | **🌧️ You owe ${them} a rain check** / You missed their ring. Ring back within 24h and you both get +5. (Pair with strategy #9; until then keep the points line but drop the 💔.) |
| `src/worker.js` ~590 (missed: to the caller) | {name} missed your ring / They'll ring you back when they can 💗 | **${name} was busy being busy** / They owe you a rain check. Collect it 😏 |
| `src/worker.js` ~187 (paired) | {name} joined you 💞 / You're officially Stop, Drop & Love partners. | **${name} is in 💞** / It's official. You can ring each other now. Try it. |
| `src/worker.js` ~277 (unpaired) | {name} unpaired 💔 | Keep as is: neutral and clear. Don't be cute here. |

## 2. Nudges and love notes

| Where | Current | New |
|---|---|---|
| `src/worker.js` ~302-303 `/thinking` title | 💗 {name} is thinking of you | Rotate titles: **💭 ${name} is thinking of you** · **💓 A little heartbeat from ${name}** · **🤍 ${name} just squeezed your hand** |
| same, `lines` bodies | (4 lines) | Add: "No reply needed. Just felt like you should know." · "You crossed their mind. Again. Third time today." · "Somewhere, ${name} is smiling at their phone." · "This one's a hug that couldn't wait." |
| `src/worker.js` ~316 (new letter) | 💌 {name} left you a letter | **💌 ${name} sealed something for you** / body: if `when`: "Open when ${when}. Not a second before 😌", else "It's yours. Go on." |
| `src/worker.js` ~326 (letter opened) | 💌 {name} just opened your letter | **💌 Your letter landed** / ${name} just read it. Expect a very soft text. |
| `src/worker.js` ~571 (timed letter unlock) | 💌 Your sealed letter from {name} just opened | **💌 It's time** / ${name} wrote this for exactly now. Go read it 🤍 |
| `src/loops.js` ~107 (watered) | 💧 {name} watered your garden | **💧 ${name} watered our seedling** / Your turn. Two drops a day and it grows double 🌱 |
| `src/loops.js` ~115 (flower) | {e} A new flower bloomed / {name} named it "{text}" | **{e} Something bloomed** / ${name} named it "${text}". Go smell it. |
| `src/loops.js` ~132 (mission claim) | {e} {name} says you did a mission | **{e} ${name} says you two did it** / "${text}": confirm and you both get +20 💞 |
| `src/loops.js` ~128 (mission confirm) | ✅ {name} confirmed your mission | **✅ Officially done together** / +20 each. The garden noticed too 🌱 |
| `src/loops.js` ~150 (map grew) | 🗺️ {name}'s love map grew | **🗺️ ${name} told the app a secret** / ${n} things about them now. How many do you really know? |
| `src/loops.js` ~168 (guessed right) | 🗺️ {name} knows you | **🗺️ ${name} knows you scarily well** / They got your ${field} right. Show-off 💗 |
| reward/coupon pushes `src/worker.js` ~438, 453, 463, 470 | {name} redeemed a reward 🎁 / {text}. Whenever you're ready 💌 | **🎁 ${name} cashed in: ${text}** / Payment due, in kind 💌 |
| | {name} honoured your coupon 💌 | **💌 Coupon stamped** / ${name} delivered: ${text}. Leave a review 😉 |

## 3. Game turns (`src/games.js`)

| Line ~ | Current | New |
|---|---|---|
| 160 | {name} started a word search race 🔎 / First to find the most words wins. Go! | **🔎 ${name} hid words for you to find** / Race is on. They're already hunting. |
| 191 | Four Hearts: your move 💗 / {name} wants a game. You go first. | **💗 ${name} wants Four Hearts** / You go first. Be gentle. Or don't. |
| 203 | Your move 💗 / {name} played. Four Hearts is waiting. | **💗 Your move** / ${name} dropped a heart. Block it or regret it. |
| 201 | {name} won Four Hearts 😏 / Rematch? | **😏 ${name} got four in a row** / Rematch, or let them gloat all evening? |
| 222 | Would you rather… 🤔 / {name} picked. Your turn. | **🤔 ${name} has chosen** / Would you rather… pick yours to see if you match. |
| 235 | {name} said yes 💗 / Truth or dare is on. | **🔥 ${name} said yes** / Truth or dare is on. Mood: ${mood}. |
| 238 | {name} suggested a mood 🎭 | **🎭 ${name} is in a ${mood} mood** / Say yes, or turn the heat down. No reason needed. |
| 262 | {name} picked Truth / Your turn to watch 👀 | Truth: **🫣 ${name} picked truth** / Ask something worth answering. · Dare: **😈 ${name} picked dare** / Make it count. Keep it kind. |
| 279 | {name} passed 💛 | **💛 ${name} passed** / Fair. Next card, no questions asked. |
| 285 | Truth or dare? 😏 / Your turn to pick. | **😏 Truth or dare?** / Your turn. ${name} is waiting with a look. |
| 300 | Who's more likely… 👉 | **👉 ${name} pointed at someone** / Agree and you both score. |
| 315 | Never have I ever… 🙈 | **🙈 ${name} owned up to something** / Your turn to confess. |
| 323 | Two truths and a lie 🤥 / {name} wrote theirs. Spot the lie. | **🤥 ${name} just lied to you (once)** / Find it. |
| 354/355 | {name} answered today's spark ✨ / Answer yours to see what they said. | **✨ ${name} answered today's question** / Their answer is sealed until you write yours. |
| 349 | 🏆 You two completed {nm} | **🏆 Season complete: ${nm}** / +50 each. Your recap is ready, and it's very you two. |
| worker.js ~398 | {name} is guessing your answer 🎲 | **🔮 ${name} thinks they know you** / Answer honestly and see if they're right. |
| worker.js ~399 | Your turn to guess 🔮 | **🔮 What would ${name} say?** / Guess right for points and smugness. |
| worker.js ~411 | Perfect match! 💞 | **💞 Mind reader** / ${guesser} got it exactly right. |

## 4. Arcade challenges and forfeits (`src/arcade.js`)

| Line ~ | Current | New |
|---|---|---|
| 71 | {nm} challenged you to {game} {e} / For {stake}. Play your round! | **{e} ${nm} challenged you to ${game}** / Stakes: ${stake}. Their score is hidden until you play. |
| 71 (pong) | … You throw first. | **🥤 ${nm} racked up the cups** / Stakes: ${stake}. You throw first. |
| 84 | {nm} played their {game} round / Your turn. Can you beat it? | **{e} ${nm} has set a score** / It's hidden. Beat it blind. |
| 100 | Your throw 🥤 / {nm} threw. Cup Pong is waiting. | **🥤 Your throw** / ${nm} just sank one. Probably. Go see. |
| 47 (loser) | {winner} won {game} / You owe them a forfeit: {forfeit} | **😏 ${winner} won ${game}** / You owe them: ${forfeit}. Rematch for double or nothing? |
| 48 (winner) | You won {game} 🏆 / {loser} owes you: {forfeit} | **🏆 You won ${game}** / ${loser} owes you: ${forfeit}. Collect wisely. |
| 76 | {nm} called off the match / No points, no forfeit. | **🏳️ ${nm} called it off** / No points, no forfeit. Suspiciously convenient. |
| 107 | Forfeit paid ✅ / {nm} says you're square. | **✅ Debt settled** / ${nm} says you're square. Was it worth it? |
| 111 (pay up nudge) | Pay up 😏 / You still owe {nm}: {text} | **😏 A little reminder from ${nm}** / You still owe them: ${text}. They're counting. |
| 111 rotate (2nd+ nudge) | n/a | "😏 Still waiting…" / "${nm} has been very patient about: ${text}" |

Suggested forfeit additions for `FORFEITS` (`src/arcade.js` ~16):
- **Sweet:** "Describe our first kiss from your side, in detail, in a voice note." · "Name three tiny things I do that you secretly love." · "Plan a 20-minute surprise for our next call."
- **Flirty:** "Send me a photo of what you're wearing right now, captioned honestly." · "Tell me what you'd do if I walked in right now. Keep it PG-13 and cruel." · "You pick my lock-screen photo for a week." · "Next time we're together, you owe me a slow dance in the kitchen, no music."
- **Bold (consent-forward):** "Whisper the most specific thing you miss about me." · "Choose my outfit for our next night out, and I wear it, no vetoes."

## 5. Empty states and onboarding (`public/index.html`, `public/arc-core.js`)

| Where | Current | New |
|---|---|---|
| index.html ~575 hero (`vStart`) | When it rings, you're all mine. | Keep. It's perfect. Sub (~576): "One button. Their phone rings. They drop everything for you." |
| index.html ~586 | Your partner opens the app and types this in. It works once. | **Send this to them. It works once, and only for them 💌** |
| index.html ~1372 `bigState` (no ring set) | {from} hasn't set a ring on you yet | **No secret ring from ${from}… yet 😌** (or, if you set none on them either: "Set one on ${from}. They'll never see it coming.") |
| index.html ~1360 `tday` (0 of 4) | Four little rituals a day keep you close | **Spark, session, game, thought. Four tiny ways to say "you".** · n=4: "All four today. Disgustingly in love ✨" |
| index.html ~643 `notifyText` | Turn on notifications so it rings you even when the app is closed. | **Let ${them} reach you. Turn on rings so it works with the app closed.** |
| index.html ~1465 `partnerPushTxt` | {n}'s phone can't be rung while the app is closed… | **${n} can't hear your rings yet.** Send them the fix: on iPhone open from the Home Screen icon → tap Turn on notifications. [Send ${n} the steps] |
| index.html ~680 | Sessions together: 0 | 0: "Your first session is one tap away 💥" · n: "${n} times you dropped everything for each other" |
| index.html ~713 `sessTitle` | Just you two now. | Keep. Rotate occasionally: "World on mute." · "Nothing else exists for ${len} minutes." |
| index.html ~1820 streak | 🔥 start a streak | **🔥 Day one starts with your answer** · at risk: "🔥 ${n} days, needs you both today" |
| index.html ~1832 | Send my answer ✨ | **Seal my answer ✨** (it is sealed until they answer) |
| index.html ~2285 garden empty | Your first flower blooms at 25. Water it, answer sparks, do a mission 🌱 | **25 more and your first flower blooms. You get to name it after a moment that's only yours 🌱** |
| index.html ~2367 letters, none from them | No letters from {them} yet. Maybe write one first… | **Nothing from ${them} yet. Write the first one; it's contagious 😉** |
| index.html ~2367 letters, none from you | You haven't written {them} anything yet. Leave one for a moment they'll need it 🤍 | **Leave one for a bad day, a long flight, or a 2am wobble. They'll know when to open it 🤍** |
| Us room empty sparks ("Answer today's spark together and your first memory lands here ✨") | (see text) | **Every question you both answer gets kept here. In a year, this page will make you cry (nicely) ✨** |
| Us room anniversary ("Add your anniversary in Settings 💍") | (see text) | **When did this start? Add your date in ⚙️ and we'll count every day 💍** |
| arc-core.js ~33 `arcRec` (no games yet) | Quick games, real stakes. | **Quick games. Real stakes. Very real gloating.** |
| arc-core.js ~61 game card | Not played yet | **Unplayed. Who's brave?** |
| arc-core.js ~46 | Rematch 🔁 | Winner sees "Rematch 🔁"; loser sees **"Double or nothing 🔁"** |

### Onboarding slides (`ONB()` index.html ~2451)

1. 📞 **Ring each other**: "Tap **Drop now** and ${t}'s phone rings like a call. Or set a secret ring. They'll never know when it's coming 😏"
2. 💗 **When it rings, drop everything**: "Answer and a timer starts for you both. Stay till the end and you each get +10. Busy? You'll owe them a rain check, never during quiet hours."
3. 🎮 **Play, tease, spoil**: "Games, sparks and arcade duels earn love points. Spend them on rewards you invent for each other. Forfeits are binding 😌"
4. 🌙 **Make it yours**: "Set quiet hours and your anniversary in ⚙️. Then turn on rings so ${t} can actually reach you."
5. (new, iPhone only, shown when `partner.apple` or own UA is iOS) 📲 **One iPhone thing**: "Rings only work if you open the app from the Home Screen icon. Share → Add to Home Screen → open it from there. Worth it, promise."

### Toasts worth adding (client, `toast(...)`)
- Thought sent: "💭 Sent. They'll feel it."
- Thought rate-limited (`soon: true`): "Easy, tiger. One heartbeat a minute 💓"
- Spark sealed, waiting: "Sealed ✨ You'll see theirs the moment they answer."
- Ring set: "😏 Done. ${them} has no idea."
