// Today at the centre: a small daily programme so every day at the centre feels a little different.
// Everything is worked out from the date (no storage, no cron): a themed day with a house rule, a two-minute challenge
// for both of you, a greeting, and one Arcade game with double points. Each phone sees its own local day.
// Do the challenge, and you see each other's answers (yours first, then theirs unlocks). Both done = a small reward, once.
import { ARCADE } from './arcade.js';
const other = s => s === 'a' ? 'b' : 'a';
const validDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(Date.parse(d + 'T00:00:00Z'));
const dayN = d => Math.floor(Date.parse(d + 'T00:00:00Z') / 86400000);   // 0 = Thu 1970-01-01
const localDay = (p, now = Date.now()) => new Date(now - (((p && p.tz) || 0) * 60000)).toISOString().slice(0, 10);   // same rule as worker.js
export const DAILY_PTS = 10;

// ---- the seven days (index 0 = Sunday). Each has a house rule and its own five challenges, rotating weekly. ----
export const THEMES = [
  { k: 'soft', name: 'Soft Sunday', e: '☁️', rule: 'Gentle voices, slow replies, no hard topics. Today you\'re each other\'s soft place to land.', ch: [
    ['☁️', 'The best ninety seconds', 'Tell them the best ninety seconds of your week. Small counts. Small is usually the good stuff.', 'My best ninety seconds:'],
    ['🫂', 'What would help', 'Say one thing that would make next week easier for you, then ask what theirs is. Just listen to the answer.', 'What would help me:'],
    ['🕯️', 'Thank you for…', 'Thank them for something from this week they probably think you didn\'t notice.', 'Thank you for…'],
    ['🌬️', 'Ten breaths', 'Call, or sit close, and take ten slow breaths in time with each other. Then say one thing you\'re grateful for.', 'Grateful for:'],
    ['📝', 'Three-word week', 'Describe your week together in three words. Compare. Argue lovingly about the third one.', 'Our week in three words:'],
  ] },
  { k: 'compliment', name: 'Compliment Monday', e: '💐', rule: 'Every message today carries one compliment. Specific only: "you\'re cute" is a warm-up, "the way you hum when you cook" is a compliment.', ch: [
    ['💐', 'The one nobody else notices', 'Compliment something about them that nobody else would ever notice. Not looks, not job. Something only you would catch.', 'What I complimented:'],
    ['🎙️', 'Walk-on intro', 'Send a ten-second voice note introducing them like they\'re walking out on stage. Full announcer voice. Give them a title.', 'Their walk-on title:'],
    ['🪞', 'Better than me', 'Tell them one thing they do better than you, and the exact moment you realised it.', 'They\'re better than me at…'],
    ['👀', 'First thing I noticed', 'Tell them the first thing you ever noticed about them. Be honest, even if it was their shoes.', 'The first thing I noticed:'],
    ['📣', 'The brag text', 'Write the two-line text you\'d send a friend bragging about them. Then send it to them instead.', 'My brag:'],
  ] },
  { k: 'tiny', name: 'Tiny Things Tuesday', e: '🔎', rule: 'Notice one small thing about them today and tell them you noticed. Tiny is the whole point.', ch: [
    ['🔎', 'The tiny habit', 'Name a tiny habit of theirs you secretly love. How they hold a mug, a word they always say slightly wrong.', 'The tiny thing:'],
    ['📸', 'Show me your view', 'Send a photo of exactly what\'s in front of you right now. No tidying, no flattering angles.', 'Where I was:'],
    ['🍬', 'The small fix', 'Tell them the one small treat that would fix their day, then make a real plan to get it to them this week.', 'Their small fix:'],
    ['🎵', 'Stuck in my head', 'Send the song that\'s been stuck in your head, and the exact line that\'s doing it.', 'The song:'],
    ['🌡️', 'Today in one word', 'Each send one word for how today really feels. Then ask one good question about theirs.', 'My word:'],
  ] },
  { k: 'wish', name: 'Wish Wednesday', e: '🌠', rule: 'Say one "one day we should…" out loud today. Nobody is allowed to answer with "but money" or "but time".', ch: [
    ['🌠', 'One day we should…', 'Finish the sentence "one day we should…" with something specific enough to actually book.', 'One day we should…'],
    ['🗺️', 'Pin on the map', 'Pick one place in the world you\'d take them, and the very first thing you\'d do when you land.', 'Where, and the first thing:'],
    ['🏡', 'Someday Sunday', 'Describe a Sunday morning ten years from now in three sentences. Where you are, what\'s cooking, who wakes first.', 'Our someday Sunday:'],
    ['🎟️', 'The trailer', 'Pitch your next date in one line, like a film trailer. "In a world where…" is allowed.', 'My pitch:'],
    ['🪄', 'The wish for us', 'You get three wishes. Tell them the one you\'d spend on the two of you.', 'My wish for us:'],
  ] },
  { k: 'throwback', name: 'Throwback Thursday', e: '📼', rule: 'Bring up one memory of the two of you today, completely unprompted. Bonus if they\'d forgotten it.', ch: [
    ['📼', 'From the vault', 'Dig out a photo of you two from at least a year ago and send it with one line about that day.', 'That day…'],
    ['💬', 'The very first chat', 'Tell them what you remember about your very first conversation. Then settle it: who was more nervous?', 'What I remember:'],
    ['😂', 'Hardest we laughed', 'Name the time you two laughed the hardest. Set the scene in two lines and see if they\'re laughing again.', 'The time we…'],
    ['🕰️', 'I used to think…', 'Tell them something you believed about them early on that turned out to be completely wrong.', 'I used to think…'],
    ['🍽️', 'Tastes like us', 'Name the food or drink that will always taste like the two of you, and the night it started.', 'It tastes like us:'],
  ] },
  { k: 'flirty', name: 'Flirty Friday', e: '😏', rule: 'Flirt like you\'re still trying to win them over. Because, quietly, you are.', ch: [
    ['😏', 'Your worst best line', 'Send them your most outrageous pick-up line. Delivery counts as much as content. Commit to it.', 'My line:'],
    ['💋', 'Where it lands', 'Tell them exactly where the first kiss lands next time you see each other. They\'re allowed to negotiate.', 'The first kiss goes…'],
    ['👗', 'Dress code', 'Choose one thing they wear next time you\'re together. One item, non-negotiable (within their comfort).', 'They\'re wearing…'],
    ['🔥', 'Rate the last kiss', 'Score your last kiss out of ten and give one note for next time. Be kind. Be cheeky.', 'Score and note:'],
    ['🌙', 'The unsent thought', 'Send the thought about them you had today and didn\'t say. Yes, that one.', 'The thought:'],
  ] },
  { k: 'yes', name: 'Say-Yes Saturday', e: '✨', rule: 'One small request each today, and the answer is yes. Kind, doable, and inside both your limits.', ch: [
    ['✨', 'One yes each', 'Each ask for one small thing today. The answer is yes. Keep it kind and keep it doable.', 'I asked for…'],
    ['🍳', 'I\'ll order for you', 'Choose what they eat or drink for one meal today. They have to at least try it.', 'I ordered them…'],
    ['🎬', 'Thirty-second pick', 'One of you picks tonight\'s film or show, the other picks the snack. You have thirty seconds. Go.', 'Tonight is…'],
    ['💃', 'Chorus dance', 'Send them a song. Wherever you both are, you dance to the chorus. Video optional, joy mandatory.', 'The song:'],
    ['🛋️', 'The lazy hour', 'Plan one lazy hour together this weekend, minute by minute, as ridiculously as you can.', 'The plan:'],
  ] },
];
export const GREETINGS = [
  'The lights are low and the doors are open. {them} might already be inside.', 'Welcome back. Your usual table is free.',
  'Somebody left the jukebox on your song.', 'Today\'s forecast: a strong chance of {them} on your mind.',
  'The centre missed you. {them} probably missed you more.', 'Fresh day, fresh chances to make {them} grin.',
  'Coats off. Phones down. Well, mostly down.', 'Every room has been aired out for the two of you.',
  'Rumour has it {them} was looking for you earlier.', 'Good to see you. The staff have been told nothing, as usual.',
  'New day at the centre. Same two favourite regulars.', 'There\'s a corner booth with both your names on it.',
  'Someone has been practising their arcade aim. Watch yourself.', 'The garden noticed you came back.',
  'Tonight\'s special: the two of you, no reservation needed.', 'You walked in and the music got a little louder.',
  'House mood today: soft lights, sharp flirting.', 'Here\'s to small moments that turn into stories.',
  'Candles lit, playlist suspiciously romantic. Carry on.', 'One day closer to being in the same room as {them}.',
  'Your partner in crime is on the guest list.', 'Mind the step: today has a little surprise in it.', 'Pull up a chair. Today\'s programme is on the board.',
];   // 23 lines: not a multiple of 7, so a greeting never sticks to the same weekday

export function programme(day) {   // pure: same date, same programme, on any phone
  const n = dayN(day), dow = ((n + 4) % 7 + 7) % 7, wk = Math.floor((n + 3) / 7), T = THEMES[dow];
  const c = T.ch[((wk % T.ch.length) + T.ch.length) % T.ch.length], keys = Object.keys(ARCADE), g = keys[((n % keys.length) + keys.length) % keys.length];
  return { day, n, theme: { k: T.k, name: T.name, e: T.e, rule: T.rule }, ch: { id: `${T.k}${wk % T.ch.length}`, e: c[0], t: c[1], d: c[2], ask: c[3] },
    greet: GREETINGS[((n % GREETINGS.length) + GREETINGS.length) % GREETINGS.length], game: g };
}
// the Arcade asks: is this game featured today? Counts if it's the game of the day on either partner's local day (generous near midnight).
export const gameOfDay = (pair, g) => ['a', 'b'].some(s => pair[s] && programme(localDay(pair[s])).game === g);

export async function dailyApi(path, body, ctx) {
  const { pair, side, them, save, notify, bonus, grow } = ctx, day = body.day;
  if (path !== '/d/done') return null;
  // only a real "today" (any time zone): a local date is always within a day of UTC's
  if (!validDay(day) || Math.abs(dayN(day) - dayN(new Date().toISOString().slice(0, 10))) > 1) return { ok: false, error: 'day' };
  if (!pair[them]) return { ok: false, error: 'solo' };
  const D = pair.daily = pair.daily || { days: {}, together: 0 }; D.days = D.days || {};
  const R = D.days[day] = D.days[day] || {};
  if (R[side]) return { ok: true, already: true };
  const P = programme(day), note = String(body.note || '').trim().slice(0, 160);
  R[side] = { at: Date.now(), note: note || null };
  let reward = 0;
  if (R[them] && !R.paid) {   // both of you, same day: the reward lands once
    R.paid = Date.now(); D.together = (D.together || 0) + 1; reward = DAILY_PTS;
    for (const s of [side, them]) bonus(s, DAILY_PTS, `Today's challenge, together ${P.ch.e}`);
    grow(pair, 3);
    pair.memories = pair.memories || [];
    pair.memories.push({ day, q: `${P.ch.e} ${P.theme.name}: ${P.ch.t}`, sk: 'daily', a: { [side]: R[side].note || 'Done ✅', [them]: R[them].note || 'Done ✅' } });
    pair.memories = pair.memories.slice(-400);
    await notify(them, `${P.ch.e} You both did today's challenge`, `+${DAILY_PTS} love points each. Come see what ${pair[side].name} said.`);
  } else if (!R[them]) await notify(them, `${P.ch.e} ${pair[side].name} did today's challenge`, `${P.ch.t}. Their answer unlocks when you post yours.`);
  for (const k of Object.keys(D.days).sort().slice(0, -4)) delete D.days[k];   // keep a few days, enough for every time zone
  save();
  return { ok: true, reward };
}

export function dailyView(pair, side, day) {
  if (!validDay(day)) day = localDay(pair[side]);
  const them = other(side), P = programme(day), g = ARCADE[P.game], D = pair.daily || {}, R = (D.days || {})[day] || {};
  const mine = R[side] || null, theirs = R[them] || null;
  return { day, theme: P.theme, greet: P.greet, ch: P.ch, pts: DAILY_PTS,
    game: { k: P.game, name: g.name, e: g.e },
    mine: mine ? { note: mine.note, at: mine.at } : null,
    theirs: theirs ? { at: theirs.at, note: mine ? theirs.note : null } : null,   // no peeking before you've posted yours
    paid: !!R.paid, together: D.together || 0 };
}
