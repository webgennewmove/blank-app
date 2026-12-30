// Three quick question games built for "one more round": Same Brain (say the same word, keep the streak),
// Speed Match (ten either/ors against the clock) and Mind Dial (one clue, one hidden spot on a scale).
const rid = () => [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(36)).join('').slice(0, 6);
const other = s => s === 'a' ? 'b' : 'a';
const list = s => s.trim().split('\n').map(x => x.trim()).filter(Boolean);

export const TELE = list(`
A pizza topping
Something you'd find in my bag
Our perfect lazy Sunday activity
A reason to cancel plans
A film we've both seen
Something you do before bed
The first thing you'd save in a fire
A city we should visit
A smell that feels like home
Something that's always in the fridge
The most romantic flower
A song everyone knows the words to
A thing couples argue about
Something you'd bring to a desert island
The best snack for a film night
An animal that's basically one of us
A celebrity crush
The best season
A colour that suits me
Something you'd shout on a rollercoaster
A food you eat with your hands
A word for a really good kiss
Something fluffy
A place to have a first date
The worst household chore
A drink for a hot day
Something that makes you cry
A superpower
Something you can't leave the house without
A breakfast food
A thing you'd never lend to anyone
Something that's better together
An excuse for being late
A board game
Something you do on a plane
A sweet treat
A pet name
Something people pretend to like
A thing that's red
A holiday activity
Something you'd find at a wedding
A cartoon character
The best part of the day
Something that smells amazing
A sport to watch
An ice cream flavour
Something scary
What you'd spend a lottery win on first
A thing you'd whisper
A part of the body to kiss
A takeaway
Something you do when it rains
Something in every bathroom
A reason to smile today
A thing that goes missing constantly
A perfect gift
A dance move
Something you'd put on toast
A fruit
A name for our future pet
A thing you'd do with one day off together
Something loud
A villain
A romantic film
Something warm
A thing you'd wear on a date
An emoji we use too much
A karaoke song
Something you'd find on a beach
A famous couple
A midnight snack
Something with wheels
A thing you'd do if nobody was watching
A word that describes us
Something shiny
A school subject
Something you only do on holiday
A bad habit
A flavour of crisps
Something people collect`);

export const BLITZ = list(`
Sea|Mountains
Big spoon|Little spoon
Text|Call
Sweet|Salty
Early night|All nighter
Sunrise|Sunset
Cook together|Order in
Beach day|City break
Bath|Shower
Kiss on the neck|Kiss on the forehead
Comedy|Horror
Window seat|Aisle seat
Plan everything|Wing it
Cats|Dogs
Hold hands|Arm around you
Netflix in bed|Cinema trip
Lights on|Lights off
Love letter|Voice note
Tea|Coffee
Fancy dinner|Street food
Dance floor|Quiet corner
Make up first|Wait for a sorry
Summer|Winter
Breakfast in bed|Midnight snack
Matching outfits|Never ever
Road trip|Fly there
Slow kiss|Quick kiss
Surprise me|Tell me first
Big wedding|Just us two
Pool|Ocean
Hoodie|Dressed up
Tickles|Massage
Morning cuddles|Night cuddles
Give the gift|Get the gift
Win the argument|Win the cuddle
Pizza|Burgers
Karaoke|Board games
Spontaneous|Scheduled
Selfie|Candid
Say it first|Show it first
Chocolate|Sweets
Camping|Hotel
Sing in the car|DJ in the car
Read minds|Teleport
Past|Future
Rain on the window|Sun on your face
Flirty|Romantic
Sofa|Bed
Shop online|Shop in town
Ice cream|Cake
Double date|Just us
Whisper|Shout it
Be late|Be an hour early
Theme park|Spa day
Rich and busy|Comfy and free
Truth|Dare
Silk|Cotton
Candlelight|Fairy lights
Meet famous you|Meet old you
Never argue|Always make up
Music on|Total silence
Spicy|Mild
Teddy bear|Flowers
Snow day|Heatwave
Live in a cabin|Live in a penthouse
Best friend first|Love at first sight
Phone at dinner|Phone in a drawer
Lie in|Up and out
Long hug|Long kiss
First move|Wait for it`).map(x => x.split('|'));

export const DIAL = list(`
Freezing|Boiling
Underrated|Overrated
Bad kisser energy|Amazing kisser energy
Terrible first date|Perfect first date
Unromantic|Ridiculously romantic
Easy to forgive|Impossible to forgive
Useless superpower|Best superpower
Smells awful|Smells divine
Something I hate|Something I love
Very you|Very me
Boring|Thrilling
Cheap|Expensive
Quiet|Loud
Weird thing to own|Normal thing to own
Turn-off|Turn-on
Bad gift|Dream gift
Forgettable|Unforgettable
Sad song|Happy song
Harmless|Dangerous
Guilty pleasure|Proud pleasure
Not worth queueing for|Worth queueing hours for
Child's food|Grown-up food
Hard to say|Easy to say
Soft|Hard
Would never do|Would do tomorrow
Ugly animal|Beautiful animal
Bad habit|Good habit
Awkward|Smooth
Innocent|Naughty
Something we never do|Something we always do
Rough day|Best day ever
Needs less|Needs more
Bad pet name|Perfect pet name
Lazy|Ambitious
Fast|Slow
Tiny problem|Huge problem
Dry|Wet
Friend zone|Marriage material
Ordinary|Magical
Terrible holiday|Dream holiday`).map(x => x.split('|'));

const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^\s*(the|a|an|my|your|our)\s+/, '').replace(/[^\p{L}\p{N}]/gu, '').replace(/(.{3,})s$/, '$1');
export function sameWord(a, b) {   // same word, allowing plurals and one slip of the thumb on longer words
  a = norm(a); b = norm(b); if (!a || !b) return false; if (a === b) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}
const fresh = (pair, key, n, take = 1) => {   // no repeats until most of the deck has been seen
  let used = pair[key] || []; if (n - used.length < take) used = used.slice(-Math.floor(n * .3));
  const pool = [...Array(n).keys()].filter(i => !used.includes(i)), out = [];
  while (out.length < take) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  pair[key] = [...used, ...out]; return out;
};
const BZ = 10;

export async function qgamesApi(path, body, ctx) {
  const { pair, side, them, award, save, notify, played } = ctx, G = pair.games, name = pair[side].name;
  const ok = async x => { await save(); return { ok: true, ...(x || {}) }; }, both = (n, why) => { award(side, n, why); award(them, n, why); };
  // ----- Same Brain -----
  if (path === '/g/tele/next') {
    const Q = G.tele; if (Q && !(Q.ans.a && Q.ans.b)) return { ok: true };
    G.tele = { id: rid(), q: TELE[fresh(pair, 'teleUsed', TELE.length)[0]], ans: { a: null, b: null }, hit: null, run: Q ? Q.run : 0 }; return ok();
  }
  if (path === '/g/tele/say') {
    const Q = G.tele, t = String(body.text || '').trim().slice(0, 40); if (!Q || body.id !== Q.id || Q.ans[side] || !norm(t)) return { ok: false };
    Q.ans[side] = t;
    if (!Q.ans[them]) { await notify(them, `🧠 ${name} said a word`, `"${Q.q}". Say the same one to keep the streak.`); return ok(); }
    Q.hit = sameWord(Q.ans.a, Q.ans.b); Q.was = Q.run;
    if (Q.hit) { Q.run++; both(Math.min(8, 2 + Q.run), `Same brain 🧠 ×${Q.run}`); } else Q.run = 0;
    pair.teleBest = Math.max(pair.teleBest || 0, Q.run); played(); return ok();
  }
  if (path === '/g/tele/count') {   // "that counts!": sofa / couch. Only for the person whose word would have to give way: either may be generous
    const Q = G.tele; if (!Q || body.id !== Q.id || Q.hit !== false) return { ok: false };
    Q.hit = true; Q.soft = side; Q.run = (Q.was || 0) + 1; pair.teleBest = Math.max(pair.teleBest || 0, Q.run); both(2, 'Close enough 🧠'); return ok();
  }
  // ----- Speed Match -----
  if (path === '/g/blitz/next') {
    const Q = G.blitz; if (Q && !(Q.ans.a && Q.ans.b)) return { ok: true };
    G.blitz = { id: rid(), set: fresh(pair, 'blitzUsed', BLITZ.length, BZ), ans: { a: null, b: null } }; return ok();
  }
  if (path === '/g/blitz/done') {
    const Q = G.blitz, p = body.picks; if (!Q || body.id !== Q.id || Q.ans[side] || !Array.isArray(p) || p.length !== BZ) return { ok: false };
    Q.ans[side] = p.map(x => x === 0 || x === 1 ? x : null);
    if (!Q.ans[them]) { await notify(them, `⚡ ${name} finished a Speed Match`, 'Ten quick picks. See how in sync you are.'); return ok(); }
    const n = Q.ans.a.filter((x, i) => x != null && x === Q.ans.b[i]).length; Q.n = n; Q.best = n > (pair.blitzBest || 0);
    pair.blitzBest = Math.max(pair.blitzBest || 0, n); both(n === BZ ? 12 : Math.max(1, Math.round(n / 2)), `Speed Match ${n}/${BZ} ⚡`); played();
    await notify(them, `⚡ ${n}/${BZ} in sync`, `${name} just finished. See where you split.`); return ok();
  }
  // ----- Mind Dial -----
  if (path === '/g/dial/next') {
    const Q = G.dial; if (Q && Q.status !== 'done') return { ok: true };
    G.dial = { id: rid(), giver: Q ? other(Q.giver) : side, s: DIAL[fresh(pair, 'dialUsed', DIAL.length)[0]], target: 6 + Math.floor(Math.random() * 89), clue: null, guess: null, status: 'clue' }; return ok();
  }
  if (path === '/g/dial/clue') {
    const Q = G.dial, t = String(body.text || '').trim().slice(0, 60); if (!Q || body.id !== Q.id || Q.status !== 'clue' || Q.giver !== side || !t) return { ok: false };
    Q.clue = t; Q.status = 'guess'; await notify(them, `🎯 ${name}'s clue: "${t}"`, `Where is it between ${Q.s[0]} and ${Q.s[1]}?`); return ok();
  }
  if (path === '/g/dial/guess') {
    const Q = G.dial, v = Math.round(+body.v); if (!Q || body.id !== Q.id || Q.status !== 'guess' || Q.giver === side || !(v >= 0 && v <= 100)) return { ok: false };
    const d = Math.abs(v - Q.target); Q.guess = v; Q.status = 'done'; Q.pts = d <= 4 ? 4 : d <= 10 ? 3 : d <= 17 ? 2 : 0;
    const S = pair.dialStats = pair.dialStats || { n: 0, pts: 0, bull: 0 }; S.n++; S.pts += Q.pts; if (Q.pts === 4) S.bull++;
    if (Q.pts) both(Q.pts * 2 - 1, Q.pts === 4 ? 'Mind Dial bullseye 🎯' : 'Mind Dial 🎯'); played();
    await notify(them, Q.pts === 4 ? '🎯 Bullseye!' : '🎯 The guess is in', `${name} answered your clue "${Q.clue}".`); return ok();
  }
  return null;
}

export function qgamesView(pair, side, out) {
  const G = pair.games || {}, them = other(side);
  if (G.tele) { const Q = G.tele, b = !!(Q.ans.a && Q.ans.b); out.tele = { id: Q.id, q: Q.q, mine: Q.ans[side], theirsIn: !!Q.ans[them], theirs: b ? Q.ans[them] : null, both: b, hit: Q.hit, soft: !!Q.soft, run: Q.run, was: Q.was || 0, best: pair.teleBest || 0 }; }
  if (G.blitz) { const Q = G.blitz, b = !!(Q.ans.a && Q.ans.b); out.blitz = { id: Q.id, set: Q.set.map(i => BLITZ[i]), mine: Q.ans[side], theirsIn: !!Q.ans[them], theirs: b ? Q.ans[them] : null, both: b, n: b ? Q.n : null, record: !!Q.best, best: pair.blitzBest || 0 }; }
  if (G.dial) { const Q = G.dial, mine = Q.giver === side; out.dial = { id: Q.id, role: mine ? 'giver' : 'guesser', s: Q.s, target: mine || Q.status === 'done' ? Q.target : null, clue: Q.clue, guess: Q.guess, status: Q.status, pts: Q.pts == null ? null : Q.pts, stats: pair.dialStats || { n: 0, pts: 0, bull: 0 } }; }
}
