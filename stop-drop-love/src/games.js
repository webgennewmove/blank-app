// Stop, Drop & Love: two-player games played live between the two phones.
// Every game lives on the pair record (pair.games) and is shown relative to the viewer ('me' / 'them').

import { qgamesApi, qgamesView } from './qgames.js';
import { DROP, SWAP, MORE, WYR_SWAP, WYR_MORE, NHIE_DROP, NHIE_MORE, SPARK_SWAP, SPARK_MORE, SEASONS, seasonFor } from './content.js';
const pick = a => a[Math.floor(Math.random() * a.length)];
const rid = () => [...crypto.getRandomValues(new Uint8Array(4))].map(b => b.toString(36)).join('').slice(0, 6);

// ---------------- word search ----------------
const WS_WORDS = ['KISS', 'HUG', 'CUDDLE', 'ROMANCE', 'DARLING', 'HONEY', 'CRUSH', 'BABE', 'PASSION', 'ADORE', 'CHERISH', 'SPARK',
  'SOULMATE', 'DATE', 'FLIRT', 'HEART', 'ROSES', 'CANDLE', 'DANCE', 'DREAM', 'WINK', 'BLUSH', 'STARS', 'PICNIC', 'SUNSET', 'MOVIE',
  'PIZZA', 'WINE', 'LAUGH', 'SMILE', 'TOGETHER', 'CALL', 'PROMISE', 'DEVOTED', 'SWEET', 'CUTIE', 'LOVER', 'FOREVER', 'TENDER',
  'MOON', 'BLOSSOM', 'COSY', 'SNUGGLE', 'GIGGLE', 'DIMPLES', 'GORGEOUS', 'HANDSOME', 'BEAUTY', 'ANGEL', 'TREASURE', 'VELVET',
  'CHOCOLATE', 'SERENADE', 'POETRY', 'LOCKET', 'VALENTINE', 'AMOUR', 'BELOVED', 'DESIRE', 'EMBRACE', 'FOND', 'GLOW', 'HONEYMOON'];
const WS_THEMES = {
  love: { name: 'Love', e: '💗', words: WS_WORDS },
  dates: { name: 'Date night', e: '🍝', words: ['PASTA', 'CANDLELIT', 'DESSERT', 'TIRAMISU', 'COCKTAIL', 'BISTRO', 'RESERVATION', 'WAITER', 'MENU', 'STARTER', 'GELATO', 'SUSHI',
    'RAMEN', 'TACOS', 'BRUNCH', 'PANCAKES', 'PROSECCO', 'CINEMA', 'POPCORN', 'BOWLING', 'KARAOKE', 'ARCADE', 'PICNIC', 'ROOFTOP', 'TABLE', 'NAPKIN', 'CHEERS', 'TOAST', 'DOUGHNUT', 'MOCKTAIL'] },
  travel: { name: 'Travel', e: '✈️', words: ['PASSPORT', 'SUITCASE', 'AIRPORT', 'BOARDING', 'BEACH', 'SUNSCREEN', 'HOTEL', 'VILLA', 'ISLAND', 'LAGOON', 'POSTCARD', 'SOUVENIR',
    'JOURNEY', 'ROADTRIP', 'CABIN', 'MOUNTAIN', 'SAFARI', 'CRUISE', 'PARIS', 'ROME', 'TOKYO', 'LISBON', 'HAVANA', 'COMPASS', 'MAP', 'TICKET', 'LUGGAGE', 'SNORKEL', 'SUNRISE', 'HAMMOCK'] },
  cosy: { name: 'Cosy night', e: '🕯️', words: ['BLANKET', 'PYJAMAS', 'SLIPPERS', 'FIREPLACE', 'COCOA', 'MARSHMALLOW', 'CANDLE', 'PILLOW', 'DUVET', 'SOFA', 'NETFLIX', 'TAKEAWAY',
    'BUBBLEBATH', 'FACEMASK', 'BOARDGAME', 'PUZZLE', 'TEAPOT', 'BISCUIT', 'RAIN', 'THUNDER', 'LAMP', 'SPOON', 'SNUGGLE', 'NAP', 'SOCKS', 'HOODIE', 'COOKIES', 'PLAYLIST', 'MOVIE', 'CUDDLE'] },
  nature: { name: 'Nature', e: '🌸', words: ['BLOSSOM', 'TULIP', 'DAISY', 'LAVENDER', 'ORCHID', 'SUNFLOWER', 'MEADOW', 'FOREST', 'WILLOW', 'RIVER', 'WATERFALL', 'OCEAN',
    'RAINBOW', 'BUTTERFLY', 'FIREFLY', 'HONEYBEE', 'SEASHELL', 'CORAL', 'PEBBLE', 'BREEZE', 'MOONLIGHT', 'STARLIGHT', 'COMET', 'GALAXY', 'PETAL', 'FERN', 'MOSS', 'DEW', 'ACORN', 'ROBIN'] },
};
const WS_N = 12, WS_COUNT = 10, DIRS = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]], DIAG = DIRS.filter(([a, b]) => a && b);
function makeWordSearch(theme) {   // harder: 12x12, all eight directions, words cross, and the filler is made of the theme's own letters plus near-miss decoys
  theme = WS_THEMES[theme] ? theme : 'love';
  const N = WS_N, g = Array.from({ length: N }, () => Array(N).fill(''));
  const pool = WS_THEMES[theme].words.filter(w => w.length <= N && /^[A-Z]+$/.test(w)).sort(() => Math.random() - .5), words = [];
  const fits = (w, r, c, dr, dc) => { for (let i = 0; i < w.length; i++) { const rr = r + dr * i, cc = c + dc * i; if (rr < 0 || rr >= N || cc < 0 || cc >= N) return -1; const x = g[rr][cc]; if (x && x !== w[i]) return -1; } let cross = 0; for (let i = 0; i < w.length; i++) if (g[r + dr * i][c + dc * i]) cross++; return cross; };
  for (const w of pool) {
    if (words.length >= WS_COUNT) break;
    let best = null;
    for (let t = 0; t < 220; t++) {   // prefer placements that cross words already on the grid
      const diag = words.filter(q => q.dr && q.dc).length < 4, [dr, dc] = pick(diag ? DIAG : DIRS), r = Math.floor(Math.random() * N), c = Math.floor(Math.random() * N), x = fits(w, r, c, dr, dc);
      if (x < 0 || x === w.length) continue;
      if (!best || x > best.x) best = { r, c, dr, dc, x };
      if (best.x >= 2) break;
    }
    if (!best) continue;
    for (let i = 0; i < w.length; i++) g[best.r + best.dr * i][best.c + best.dc * i] = w[i];
    words.push({ w, r: best.r, c: best.c, dr: best.dr, dc: best.dc });
  }
  // decoys: the first few letters of other theme words, so the eye keeps catching false starts
  const decoys = pool.filter(w => !words.some(x => x.w === w)).slice(0, 8);
  for (const w of decoys) { const part = w.slice(0, Math.min(w.length - 1, 3 + Math.floor(Math.random() * 2)));
    for (let t = 0; t < 40; t++) { const [dr, dc] = pick(DIRS), r = Math.floor(Math.random() * N), c = Math.floor(Math.random() * N);
      let ok = true; for (let i = 0; i < part.length; i++) { const rr = r + dr * i, cc = c + dc * i; if (rr < 0 || rr >= N || cc < 0 || cc >= N || g[rr][cc]) { ok = false; break; } }
      if (!ok) continue; for (let i = 0; i < part.length; i++) g[r + dr * i][c + dc * i] = part[i]; break; } }
  const letters = words.map(x => x.w).join('');   // filler drawn from the same letters as the hidden words
  const fill = () => Math.random() < .7 ? letters[Math.floor(Math.random() * letters.length)] : pick('ABCDEFGHIKLMNOPRSTUWY');
  return { id: rid(), theme, grid: g.map(row => row.map(x => x || fill()).join('')), words, found: {}, start: Date.now(), done: false, winner: null };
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
const WYR = [['A cosy night in', 'A fancy night out'], ['A week on a Greek island with no plans', 'A week in New York with too many plans'], ['Morning cuddles', 'Midnight talks'],
  ['Love letters', 'Surprise gifts'], ['Pizza forever', 'Sushi forever'], ['Read my mind', 'Know our future'], ['Dance in the rain', 'Stargaze on a rooftop'],
  ['A road trip', 'A flight somewhere new'], ['Breakfast in bed', 'Dinner under the stars'], ['Only hear my voice for a week', 'Only see my face for a week, no talking'], ['Matching tattoos', 'Matching outfits'],
  ['Cook a messy dinner together', 'Be fed by me, blindfolded'], ['A film night where I pick everything', 'A game night where the loser does the washing up'], ['Live by the sea', 'Live in the mountains'], ['Sweet', 'Savoury'], ['A cat', 'A dog'],
  ['Be woken up with kisses', 'Be woken up with breakfast'], ['Lose every photo of us', 'Lose every message of us'], ['Hug for an hour', 'Kiss for a minute'], ['Picnic in the park', 'A fancy restaurant'],
  ['A big wedding', 'A tiny elopement'], ['A snow holiday', 'A sun holiday'], ['A theme park', 'A spa day'], ['Meet me at 16', 'Meet me at 70'],
  ['Be famous together', 'Be secret millionaires'], ['A café date inventing stories about strangers', 'A bookshop date picking each other a book'], ['Long voice notes', 'Long texts'], ['Plan every date', 'Be surprised every date'],
  ['Stay up all night talking', 'Fall asleep on call'], ['Get lost in Tokyo at midnight', 'Get lost in Lisbon at noon'], ['A pet together', 'A garden together'], ['A song written about you', 'A painting of you'],
  ['A lazy Sunday', 'An adventure Sunday'], ['Always be 10 minutes early', 'Always be 10 minutes late'], ['Know every language', 'Play every instrument'],
  ['Never have to sleep', 'Never have to eat'], ['A private chef', 'A private driver'], ['Relive our first date', 'Skip ahead to our 10th anniversary'],
  ['Be stuck in a lift together', 'Be stuck on a desert island together'], ['Fight a goose', 'Sing in public'], ['Be snowed in together for three days', 'Share a sleeper train cabin overnight'],
  ['Unlimited flights', 'Unlimited takeaways'], ['A slow dance', 'A pillow fight'], ['Be the big spoon', 'Be the little spoon']];

// ---------------- truth or dare: a heat ladder that climbs every time you go through with it ----------------
const HEAT = ['Sweet 🌸', 'Flirty 😏', 'Spicy 🌶️', 'Sizzling 🔥', 'Unhinged 😈'];
const HEAT_PTS = [4, 6, 9, 13, 20];
const TD = [
  { truth: ['What did you first notice about me, before you even knew my name?', 'When did you know you liked me?', "What's a habit of mine you secretly love?", 'What song makes you think of me?',
      'Which ordinary moment of ours would you frame if you could?', 'What nickname do you secretly want me to call you?', 'What was your honest first impression of me?', 'What time of day do I wander into your head uninvited?',
      'What made you smile today, apart from me?', "What's a smell that instantly makes you think of me?"],
    dare: ["Say 'I love you' in three languages. Invented ones count.", 'Sing me the chorus of a love song.', "Act out how I look when I'm trying not to laugh.", "Give me a compliment you'd usually be too shy to say.",
      'Show me the photo on your phone that best sums up your week.', 'Make a heart with your hands on camera for 10 seconds.', "Describe my laugh to me as if I'd never heard it.",
      'Describe me in 3 words, slowly and seriously.', 'Send me a selfie of the exact face you make when I text you.', 'Talk in a fake accent for the next 2 minutes.'] },
  { truth: ['Rate our first kiss out of 10. Be honest.', 'Which of my texts have you read more than once?', "What's something I wear that you'd steal if you could?",
      "What's a compliment someone else gave me that you secretly agreed with?", 'Have you ever scrolled way back through my photos? How far?', 'What do you love most about my voice?',
      'When did you last get jealous over me?', "What's the most attractive thing about my personality?", "What's a dream date you haven't told me about?", 'When did you most want to hold my hand and didn\'t?'],
    dare: ['Say my name the way you would across a crowded room.', "Flirt with me for 30 seconds as if we'd just met at a bar.", 'Send me a voice note saying something sweet, slowly.', 'Hold eye contact on video for 30 seconds without laughing.',
      'Give me a 20-second compliment without pausing.', 'Change my contact name to something flirty and show me.', 'Whisper something sweet into the mic.',
      "Use a pickup line on me that only works because it's me.", 'Describe my hands in one sentence, slowly.', "Tell me which photo of me you'd keep as your lock screen, and why."] },
  { truth: ["What's something I do without thinking that you find unreasonably attractive?", "Where were we the last time you wanted to pull me closer and didn't?", "What song would you want playing the next time we're alone?",
      'What do I do that drives you crazy in the best way?', "What's the most attractive thing I've ever worn?", 'Which spot on my neck would you kiss first? Show me on yours.',
      "What's a slow thing you'd want us to do with no clock in the room?", "What's a memory of us you replay when you want to feel warm?", "What's my most dangerous habit, as far as your self-control goes?", "What's a sentence of mine you can still hear in my voice?"],
    dare: ['Describe, in a whisper, the first ten seconds after I walk through your door.', 'Tell me where your eyes go first when I walk into a room. Be precise.', 'Read me a line from a song as though it were written about me.',
      "Write me a text you'd only send after midnight, and send it now.", "Trace on your own arm, on camera, how you'd touch mine.", "Tell me three places you'd kiss me, in the order you'd do it.",
      "Say 'come here' three times, each one more convincing.", "Hum the song you'd want us slow-dancing to, eyes closed.", "Describe the outfit you'd want me to notice first next time.",
      'Sing two lines of a love song as seductively as you can.'] },
  { truth: ["What's a fantasy about us that's more romantic than you'd admit?", "What's the boldest thing you've wanted to whisper to me in public?", "Describe the kiss you'd give me if we had all night and no one waiting.",
      "What's your secret move for getting my attention?", "What's the most daring thing you'd do for me tonight?", "What could I do that would make you forget your own name?",
      'Describe the most irresistible version of me you can imagine.', "What's the most tempting thing I could say to you right now?", "What's something you'd love me to ask for, so you could say yes?",
      "What's the longest you've ever spent thinking about one kiss of ours?"],
    dare: ['Tell me, in under 20 words, what you want tonight. Then stop talking.', "Record a 20-second voice note I'm only allowed to play when I'm alone.", 'Describe the slowest way you could undo one button.',
      'Change your lock screen to a photo of me for a week.', 'Send me a photo of just your lips. Smile or smirk, your choice.', "Give me a 30-second film trailer for our next night together.",
      'Pick a word. Every time I say it tonight, you owe me a kiss.', "Tell me which photo of mine you'd save for a rainy night, and why.", 'Hold my gaze for 30 seconds, then tell me the first thing you wanted.',
      'Let me pick your profile picture for 24 hours.'] },
  { truth: ["Read me the most dramatic message you've ever drafted and never sent.", "What's the most ridiculous thing you've done because you missed me?", "What's something you've thought about us at 3am that you'd never say at noon?",
      "What's the pettiest thing you've ever been jealous of with me?", 'Who was your most embarrassing crush ever? Proof required.', "What's the most shameless thing you've done to get someone's attention?",
      "What's a dream you had about me that you'd only admit tonight?", "What's a secret habit of yours that would make me laugh out loud?", 'If you had to confess one thing about us on live radio, what would it be?',
      "What's the wildest plan you've made in your head to see me sooner?"],
    dare: ['Do a dramatic reading of our first ever messages, doing both voices.', 'Sing me a love song out loud in front of whoever is nearest.', "Give a 45-second acceptance speech for 'Partner of the Year', tears encouraged.",
      'Dance for 60 seconds to a song I pick. Full commitment, no stopping.', 'Let me ask you any three questions. Answer instantly, no thinking time.', 'Let me choose one thing you wear next time we meet. No vetoes.',
      'Re-enact the moment you realised you fancied me, playing both of us.', 'Recite the alphabet as seductively as you can. Yes, all of it.',
      "Lip-sync a song to me like it's the final of a talent show.", "Send me a 60-second voice note of everything you'd say if you weren't shy."] }
];

const ROADS = {"horny": {"name": "Horny", "e": "😈", "d": "Flirty to steamy to unhinged", "lv": ["Warm 🌸", "Flirty 😏", "Steamy 🌶️", "Sizzling 🔥", "Unhinged 😈"], "c": [{"truth": ["What's the first thing you notice when you see me?", "What's your favourite thing I wear?", "What's the most attractive habit I have?", "When did you last catch yourself staring at me?", "What's your favourite way I say your name?", "Which photo of me do you look at most?"], "dare": ["Blow me a kiss on camera.", "Wink at me like you mean it.", "Send me a selfie with your best 'come here' look.", "Say my name as softly as you can.", "Give me your best flirty smile for 10 seconds.", "Tell me I look good, in a slow, low voice."]}, {"truth": ["Where do you most want to kiss me right now?", "What's the flirtiest thing you've never said to me?", "What look of mine makes you weak?", "What do I do that makes you blush?", "What would you do if I sat on your lap right now?", "What's the most tempting thing I've ever texted you?"], "dare": ["Send a voice note saying my name in your most seductive voice.", "Bite your lip and hold eye contact for 15 seconds.", "Text me the flirtiest message you can write in 60 seconds.", "Give me your best bedroom eyes for 20 seconds.", "Describe my lips in one sentence, slowly.", "Run your hand through your hair slowly on camera, like a perfume advert."]}, {"truth": ["Describe the moment you first wanted to kiss me, in detail.", "What's the most seductive thought you've had about me this week?", "Describe our perfect night together, start to finish.", "Where's a place you've daydreamed about kissing me?", "What would you do if I turned up at your door right now?", "What part of me do you think about most? Be honest."], "dare": ["Tell me what you're wearing in the most seductive way possible.", "Slow-dance with your pillow like it's me.", "Whisper what you'd do if I walked in right now.", "Describe our next kiss like a romance novel, out loud.", "Send me the most seductive selfie you dare.", "Read your last message to me in a sultry voice."]}, {"truth": ["What's something you've wanted to try with me but were too shy to say?", "What's the boldest text you've almost sent me?", "Tell me exactly how you'd kiss me right now, step by step.", "What would you do with one hour alone with me, no interruptions?", "What's the most daring place you've imagined us together?", "What do you think about when you can't sleep and I'm on your mind?"], "dare": ["Record a 30-second voice note describing how good I look.", "Do a slow, dramatic outfit reveal on camera.", "Tell me your fantasy date night in a whisper, without breaking eye contact.", "Send me a voice note of what you'd whisper in my ear tonight.", "Describe, slowly, how you'd greet me after a month apart.", "Give me a 30-second slow-motion catwalk on camera."]}, {"truth": ["What's the most shameless thing you've ever wanted to do with me?", "What's your wildest daydream about us? Every detail you dare.", "What would make you lose all self-control around me?", "What's the most seductive thing you could say to me right now? Say it.", "Tell me the moment you found me most irresistible, and what you wanted to do.", "What's one thing you'd do tonight if you knew I'd say yes?"], "dare": ["Do a 60-second seductive dance on camera to a song I pick.", "Send a voice note narrating our perfect night, as seductively as you dare.", "Write me the steamiest text you can and send it right now.", "Hold eye contact and describe what you want from me tonight, for 30 seconds straight.", "Give me a slow, seductive tour of your room on camera, like a hotel advert.", "Let me pick a seductive line for you, and say it on camera with full commitment."]}]}, "corny": {"name": "Corny", "e": "🌽", "d": "Cute to cheesy to unbearable cringe", "lv": ["Cute 🥰", "Cheesy 🧀", "Cringe 😬", "Mega-cringe 🫣", "Unbearable 🌽"], "c": [{"truth": ["What's your favourite cheesy love song?", "What's the cutest nickname you'd give me?", "Which romcom do we most remind you of?", "What's the most cliché romantic thing you secretly want?", "What emoji best describes me?", "What animal would we be as a couple?"], "dare": ["Tell me a pickup line. Any pickup line.", "Make a heart with your hands and say 'you complete me'.", "Say 'I love you' in your silliest voice.", "Tell me a joke so bad I groan.", "Describe me as a food.", "Give me a compliment that rhymes."]}, {"truth": ["What's the cheesiest thing you've thought about me today?", "If our love was a film, what would the trailer say?", "What's the corniest text you've ever sent anyone?", "What would our couple name be?", "What's your go-to cheesy line? Use it on me.", "Which love song lyric is basically about me?"], "dare": ["Use 3 pickup lines on me in a row, straight-faced.", "Make up a 4-line poem about me, right now.", "Sing 'happy birthday' to me, but make it 'happy you-day'.", "Recite a love poem like a dramatic Shakespearean actor.", "Describe our love story as a cereal advert.", "Give me a toast like it's our wedding."]}, {"truth": ["What's the most cringe thing you've ever done for love?", "Have you ever practised a romantic speech in the mirror?", "Which romcom scene would you love to recreate with me?", "What's the most embarrassing love letter you've written?", "Have you ever cried at a romantic film? Which one?", "What's your most cringe memory of us?"], "dare": ["Make up a love song about my eyes and sing it.", "Propose to me with a household object, as dramatically as possible.", "Read the lyrics of a love song like a news reporter.", "Do a romantic slow-motion run towards the camera.", "Give a 30-second speech on why I'm the best, in a TV-presenter voice.", "Rate me out of 10, then argue why it should be 11."]}, {"truth": ["What's the most dramatic romantic gesture you'd do for me?", "Have you ever imagined our wedding? Describe it.", "What would you name our future pets?", "What cringe couple tradition do you want us to start?", "What's the cheesiest compliment you've been saving?", "What's your most embarrassing 'in love' moment?"], "dare": ["Write and perform a 30-second jingle about us.", "Pretend to propose to me, as dramatically as possible.", "Do your best romantic movie monologue, tears included.", "Send me a voice note of you singing our song.", "Make a love heart out of things in your room and show me.", "Speak only in pickup lines for the next 2 minutes."]}, {"truth": ["Read your most cringe old text to me out loud.", "What's the most unhinged cheesy thing you'd do to win me back?", "Show me the cringiest photo of yourself you have.", "What's the corniest thing you've said to someone in real life?", "Tell me your most embarrassing crush story, with full drama.", "Have you ever written my name with a heart? Where?"], "dare": ["Record a full love-song cover for me and send it.", "Serenade me for a full minute with a song you make up.", "Do a romantic interpretive dance about how we met.", "Send your best friend the cheesiest pickup line and show me the reply.", "Make a dramatic 'I love you' video in 3 different accents.", "Write my name in the biggest letters you can and send me a photo."]}]}, "brave": {"name": "Bravery", "e": "🦁", "d": "Bold to embarrassing to fearless", "lv": ["Brave 💪", "Bold 😤", "Daring 😳", "Fearless 🦁", "Insane 🤯"], "c": [{"truth": ["What's your biggest fear?", "What's something you've never told anyone?", "What's the bravest thing you've ever done?", "What's your most embarrassing moment this year?", "What's a habit you're secretly embarrassed about?", "Who was your first crush?"], "dare": ["Send me the last photo in your camera roll.", "Talk in a fake accent for 2 minutes.", "Send the silliest selfie you dare.", "Do 10 squats while saying my name.", "Show me the funniest meme on your phone.", "Do your best impression of me."]}, {"truth": ["What's the most embarrassing thing in your search history?", "Who was your most embarrassing crush? Proof required.", "What's a lie you've told me?", "What's the worst date you've ever been on?", "What's something you're secretly jealous about?", "What's the pettiest thing you've ever done?"], "dare": ["Show me the last thing you searched online.", "Let me pick your phone wallpaper for a day.", "Read your last 3 sent texts out loud (skip anything private).", "Show me your screen time for today.", "Let me choose your profile picture for 24 hours.", "Change my contact name to whatever I choose."]}, {"truth": ["Read out the most embarrassing message you've ever sent anyone.", "Show me the last 5 photos you deleted.", "What's the worst thing you've ever thought about me? Be honest.", "Read your notes app out loud, top note first.", "What's something about you that would shock me?", "Tell me the secret you swore you'd never tell me."], "dare": ["Sing out loud in front of whoever is nearest.", "Text your group chat 'I'm completely in love' and show me the replies.", "Post a photo of us on your story with a caption I choose.", "Let me write and send one text from your phone.", "Let me choose your outfit next time we meet. No vetoes.", "Read your last 10 texts to me in a movie-trailer voice."]}, {"truth": ["Show me your search history from today. No deleting first.", "What's the most shameless thing you've done to get attention?", "What's the most unhinged thought you've had about us?", "Who do you secretly not like, and why?", "What's your most embarrassing moment ever? Full story.", "What's the most childish thing you still do?"], "dare": ["Call a family member and spend 1 minute telling them how amazing I am.", "Send your best friend a voice note saying how obsessed you are with me.", "Do a 60-second dance on camera to a song I pick.", "Let me post one story on your account.", "Go outside and shout 'I love you' followed by my name.", "Do your best runway walk outside, on video."]}, {"truth": ["Let me pick any photo from 3 years ago in your camera roll, and explain it.", "What's the most embarrassing thing you've never told your family?", "What's something you've done that you'd never want anyone to find out?", "What's the most dramatic thing you've done out of jealousy?", "Read me the most embarrassing message you ever sent a crush.", "Tell me something about you that's truly unhinged."], "dare": ["Let me send one text to anyone in your contacts (not your boss).", "Post 'I'm obsessed with my partner' on your story for an hour.", "Call your best friend and sing them a love song about me.", "Let me pick a selfie of you and post it with any caption I want.", "Text your mum 'I've never been more in love' and show me the reply.", "Let me scroll through your camera roll for 30 seconds."]}]}, "deep": {"name": "Deep", "e": "🌙", "d": "Honest to vulnerable to soul-bare", "lv": ["Open 🌙", "Honest 🤍", "Vulnerable 🥺", "Raw 💧", "Soul-bare ✨"], "c": [{"truth": ["What made you smile today?", "What's your favourite memory of us?", "When do you feel most like yourself?", "What small thing I do makes you happy?", "What's a dream you've never said out loud?", "What do you love most about us?"], "dare": ["Tell me 3 things you're grateful for today.", "Describe the day we met from your point of view.", "Tell me one thing you're proud of yourself for.", "Tell me what you want our next year to look like.", "Describe me to someone who's never met me.", "Share a song that means something to you, and why."]}, {"truth": ["When did you know you loved me?", "What's something you've never told me?", "When do you miss me the most?", "What's your biggest worry about us?", "What do you need more of from me?", "When did you feel most loved by me?"], "dare": ["Tell me something you've been holding back.", "Look into the camera and tell me why you chose me.", "Tell me one thing you'd change about yourself, and why.", "Describe the moment you realised you were falling for me.", "Talk about your favourite thing about me for a full minute.", "Tell me something you've never said to anyone."]}, {"truth": ["What scares you most about the future?", "What's something from your past that still hurts?", "What do you wish I understood about you?", "When have you felt most alone?", "What part of yourself do you hide from people?", "What's the hardest thing you've ever been through?"], "dare": ["Tell me about a time you cried, and why.", "Tell me a fear you've never admitted.", "Say something kind to your younger self, out loud.", "Tell me what you'd want me to know if you couldn't talk tomorrow.", "Tell me about someone you miss.", "Tell me something you forgive me for."]}, {"truth": ["What's your biggest insecurity in our relationship?", "Have you ever imagined losing me? What went through your head?", "When have you felt most vulnerable with me?", "What do you need to hear from me right now?", "What promise do you want to make me?", "What have you never forgiven yourself for?"], "dare": ["Write me a short letter out loud, right now, from the heart.", "Tell me your biggest dream and where I fit in it.", "Describe what home feels like to you.", "Tell me what you'd say at our wedding.", "Tell me about the moment you felt closest to me.", "Make me a promise you really mean."]}, {"truth": ["What's the one thing you'd never want me to find out?", "What would you regret not telling me?", "What's your deepest fear about yourself?", "What does love mean to you, honestly?", "What do you want our love to look like in 50 years?", "If this was our last conversation, what would you say?"], "dare": ["Record a voice note telling me everything I mean to you.", "Tell me something you've never told anyone, ever.", "Hold eye contact for 60 seconds, then say the first true thing that comes to mind.", "Say 'I love you' and give every reason why, for a full minute.", "Tell me the thing you're most afraid to say to me.", "Write a promise to me and read it out loud."]}]}};
ROADS.mix = { name: 'Mix it up', e: '🎲', d: 'A bit of everything, climbing to unhinged', lv: HEAT, c: TD };
const ROAD_ORDER = ['horny', 'corny', 'brave', 'deep', 'mix'];
const fixCards = l => l.filter(x => !DROP.has(x)).map(x => SWAP[x] || x);
for (const k of ROAD_ORDER) ROADS[k].c = ROADS[k].c.map((lv, i) => ({ truth: fixCards([...lv.truth, ...((MORE[k] || [])[i] || {}).truth || []]), dare: fixCards([...lv.dare, ...((MORE[k] || [])[i] || {}).dare || []]) }));
for (const [a, b] of WYR) if (WYR_SWAP[a]) { const i = WYR.findIndex(x => x[0] === a); WYR[i] = WYR_SWAP[a]; }
WYR.push(...WYR_MORE);

// ---------------- endless extras ----------------
const MLT = ["fall asleep first on a call", "cry at a film", "forget our anniversary", "start a fight over food", "get lost with a map in hand", "say 'I love you' first after an argument", "send a risky text", "plan a surprise date", "eat the last slice without asking", "become famous for something ridiculous", "stay up all night talking", "laugh at the wrong moment", "get jealous over nothing", "spend all our money on a holiday", "cancel plans to stay in bed", "sing in public", "adopt a pet without asking", "binge a whole series in one night", "text first in the morning", "be late to our own wedding", "flirt with a waiter by accident", "win an argument just by being louder", "cry during a proposal", "make the first move", "get us lost on a road trip", "order for the other person", "fall for the other person all over again", "stalk the other's old photos", "say something cheesy on purpose", "forget where we parked, twice", "survive a zombie apocalypse", "burn dinner", "start a dance in the kitchen", "steal the blanket", "fall asleep mid-sentence", "blush at a compliment", "send 20 messages in a row", "plan our whole future already", "get a matching tattoo", "propose first", "fall asleep during a film", "pretend not to be jealous", "keep a secret gift secret", "laugh until they cry", "eat dessert before dinner", "get chatted up while we're out together", "post a soppy photo of us", "forgive first", "miss the other more", "be the romantic one",
  "text 'I miss you' within an hour of saying goodbye", "cry at the wedding of people they barely know", "befriend a stranger's dog in under a minute", "keep every ticket from our dates",
  "rehearse a romantic speech in the shower", "eat cereal for dinner and call it self-care", "pretend to be annoyed but secretly love it", "start planning a holiday at 2am",
  "flirt their way out of a parking ticket", "know the other's coffee order better than their own", "get emotional over an advert", "accidentally like a very old photo",
  "go quiet when they're actually hurt", "buy something ridiculous at 1am", "give a future pet an absurd name", "get us both shushed in a library for laughing",
  "say yes to a spontaneous trip", "write a love letter and never send it", "lose a staring contest on purpose", "remember exactly what the other wore on our first date", "talk to the houseplants"];
const NHIE = [[0, "Never have I ever stalked my partner's ex online."], [0, "Never have I ever pretended to like a gift."], [0, "Never have I ever fallen asleep on a call with someone."], [0, "Never have I ever re-read our old messages."], [0, "Never have I ever practised a conversation in the mirror."], [0, "Never have I ever lied about being 'nearly there'."], [0, "Never have I ever cried at a cartoon."], [0, "Never have I ever sent a text to the wrong person."], [0, "Never have I ever laughed so hard I snorted."], [0, "Never have I ever eaten the last biscuit and hidden the packet."], [0, "Never have I ever forgotten someone's name mid-conversation."], [0, "Never have I ever pretended to be busy to avoid someone."], [0, "Never have I ever sung into a hairbrush."], [0, "Never have I ever googled myself."], [0, "Never have I ever faked being ill to skip something."], [1, "Never have I ever screenshotted my partner's messages to show a friend."], [1, "Never have I ever had a crush on a teacher."], [1, "Never have I ever written my crush's name in a notebook."], [1, "Never have I ever saved a photo of my partner to look at later."], [1, "Never have I ever imagined our wedding."], [1, "Never have I ever been jealous of my partner's friend."], [1, "Never have I ever deleted a text before they saw it."], [1, "Never have I ever kissed someone on the first date."], [1, "Never have I ever sent a flirty text and instantly regretted it."], [1, "Never have I ever checked when my partner was last online."], [1, "Never have I ever worn my partner's clothes when they weren't around."], [1, "Never have I ever practised my kiss on my hand."], [1, "Never have I ever lied about how many people I've dated."], [1, "Never have I ever dreamt about my partner in a way I'd blush to explain."], [1, "Never have I ever pretended to be asleep to avoid a conversation."], [2, "Never have I ever sent a selfie I'd be embarrassed for anyone else to see."], [2, "Never have I ever had a crush on a friend's partner."], [2, "Never have I ever flirted to get out of trouble."], [2, "Never have I ever thought about my partner during a boring meeting."], [2, "Never have I ever said 'I love you' and not meant it."], [2, "Never have I ever kissed someone I shouldn't have."], [2, "Never have I ever snooped through someone's phone."], [2, "Never have I ever had a dream about a celebrity that I'd never tell anyone."], [2, "Never have I ever sent a voice note I wish I could unsend."], [2, "Never have I ever thought about texting an ex."], [2, "Never have I ever been told I'm a bad kisser."], [2, "Never have I ever faked laughing at my partner's joke."], [2, "Never have I ever wanted to kiss my partner in a totally inappropriate place."], [2, "Never have I ever lied in this game."], [2, "Never have I ever done something daring just to impress someone."]];
const SPARK = ["What's one moment from this week you wish you could replay with me?", "If we could teleport anywhere for tonight, where would we go?", "What's a tiny thing I did recently that made you smile?", "What's something you're looking forward to with me?", "Describe me in one word today, and why.", "What song should be playing right now, for us?", "What's a dream date we haven't done yet?", "What's one thing you want to tell me but haven't yet?", "What made you think of me today?", "If today had a title, what would it be?", "What's your favourite thing about how we talk to each other?", "What would your perfect lazy day with me look like?", "What's something new you'd like us to try this month?", "What do you appreciate about me that you don't say enough?", "What's a memory of us that always makes you laugh?", "What's one goal you want us to chase together?", "When did you last feel really proud of me?", "What would you cook me if we had a date night tonight?", "What's one way I could make your day better tomorrow?", "What do you miss most about me right now?", "What's the best compliment I've ever given you?", "What's a smell, sound or taste from this week you'd want to share with me?", "If we wrote a book about us, what would chapter one be called?", "What's something that reminds you of me when we're apart?", "What tiny thing today are you grateful for that most people would miss?", "What's a promise you want to make me this week?", "Where do you see us a year from today?", "What's your favourite photo of us, and why?", "What's one thing you'd love to learn together?", "If you could relive one day with me, which would it be?", "What small habit of mine do you secretly adore?", "What's the funniest thing I've ever said?", "What would our couple superpower be?", "Which lyric would you quietly dedicate to me?", "What's something you want more of in our relationship?", "What's a place you want to visit with me before we're 30?", "What's your love language today?", "Finish this: 'I knew you were special when…'", "What's one word for how you feel about us right now?", "What should we celebrate this week?"];
for (let i = NHIE.length - 1; i >= 0; i--) if (NHIE_DROP.has(NHIE[i][1])) NHIE.splice(i, 1);
NHIE.push(...NHIE_MORE); NHIE.sort((x, y) => x[0] - y[0]);
for (let i = 0; i < SPARK.length; i++) SPARK[i] = SPARK_SWAP[SPARK[i]] || SPARK[i];
SPARK.push(...SPARK_MORE);
const hashStr = t => { let h = 7; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
// a real 'today' somewhere on Earth: within about a day and a half of now, so days can't be backfilled or faked ahead
const validDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && Math.abs(Date.parse(d + 'T12:00:00Z') - Date.now()) < 40 * 3600000;
const prevDay = d => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() - 1); return t.toISOString().slice(0, 10); };
const dayDiff = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 86400000);
export function touchDay(pair, day) {   // the couple streak: days in a row you showed up for each other
  if (!validDay(day)) return;
  const S = pair.couple = pair.couple || { n: 0, last: null, best: 0 };
  if (S.last === day) return;
  const graceOk = !S.graceAt || dayDiff(S.graceAt, day) >= 7;
  if (S.last === prevDay(day)) S.n++;
  else if (S.last === prevDay(prevDay(day)) && graceOk) { S.n++; S.graceAt = day; }   // one missed day a week is forgiven
  else S.n = 1;
  S.last = day; S.best = Math.max(S.best || 0, S.n);
}
const sparkQ = (pair, day) => hashStr(day + pair.id) % SPARK.length;
function sparkFor(pair, day, make) {   // each local day has its own card, so partners in different time zones never wipe each other
  pair.sparks = pair.sparks || {};
  if (pair.spark && pair.spark.day && !pair.sparks[pair.spark.day]) pair.sparks[pair.spark.day] = pair.spark;   // old single-card format
  delete pair.spark;
  if (!pair.sparks[day] && make) {
    const SN = seasonFor(day); pair.sparks[day] = { day, qi: sparkQ(pair, day), q: SN.q, season: SN.idx, sk: SN.S.k, ans: {} };
    for (const k of Object.keys(pair.sparks).sort().slice(0, -4)) delete pair.sparks[k];
  }
  if (pair.sparks[day]) return pair.sparks[day];
  const SN = seasonFor(day); return { qi: sparkQ(pair, day), q: SN.q, season: SN.idx, sk: SN.S.k, ans: {} };
}
const sparkText = S => S.q || SPARK[S.qi];
export const SEASON_GOAL = 10;
const pickFresh = (pair, key, n) => { const used = pair[key] = pair[key] || []; const pool = [...Array(n).keys()].filter(i => !used.includes(i)); const i = pick(pool.length ? pool : [...Array(n).keys()]); pair[key] = [...used, i].slice(-Math.floor(n * .7)); return i; };

// ---------------- API ----------------
export async function gamesApi(path, body, ctx) {
  const { pair, side, them, award, save, notify, bonus, played } = ctx;
  const G = pair.games = pair.games || {};
  const name = pair[side].name;
  const ok = async () => { await save(); return { ok: true }; };
  if (/^\/g\/(tele|blitz|dial)\//.test(path)) return qgamesApi(path, body, ctx);

  if (path === '/g/ws/new') {
    if (G.ws && !G.ws.done && !body.force) return { ok: true };
    G.ws = makeWordSearch(body.theme || (G.ws && G.ws.theme));
    await notify(them, `🔎 ${name} hid words for you to find`, 'Race is on. They\'re already hunting.');
    return ok();
  }
  if (path === '/g/ws/find') {
    const W = G.ws; if (!W || W.done) return { ok: false };
    const r1 = +body.r1, c1 = +body.c1, r2 = +body.r2, c2 = +body.c2, dr = Math.sign(r2 - r1), dc = Math.sign(c2 - c1), len = Math.max(Math.abs(r2 - r1), Math.abs(c2 - c1)) + 1;
    if (![r1, c1, r2, c2].every(v => v >= 0 && v < W.grid.length) || !(r1 === r2 || c1 === c2 || Math.abs(r2 - r1) === Math.abs(c2 - c1))) return { ok: true, hit: null };
    let txt = ''; for (let k = 0; k < len; k++) txt += W.grid[r1 + dr * k][c1 + dc * k];
    const back = [...txt].reverse().join(''), hit0 = W.words.find(x => !W.found[x.w] && (x.w === txt || x.w === back));
    let hit = null;
    if (hit0) {   // show it where they actually dragged
      const fwd = hit0.w === txt; hit = hit0; Object.assign(hit0, fwd ? { r: r1, c: c1, dr, dc } : { r: r2, c: c2, dr: -dr, dc: -dc });
    }
    if (!hit) { if (Math.max(Math.abs(r2 - r1), Math.abs(c2 - c1)) >= 2) { award(side, -1, 'Wrong guess in the word search'); await save(); return { ok: true, hit: null, lost: 1 }; } return { ok: true, hit: null }; }
    W.found[hit.w] = side; award(side, 3, `Found ${hit.w} in the word search 🔎`);
    if (Object.keys(W.found).length === W.words.length) {
      W.done = true; const n = s => Object.values(W.found).filter(v => v === s).length;
      W.winner = n(side) === n(them) ? 'tie' : n(side) > n(them) ? side : them;
      const both = n(side) > 0 && n(them) > 0;   // a race needs two runners: no bonus or loss for a solo grid
      if (!both) W.solo = true;
      else if (W.winner === 'tie') { award(side, 5, 'Word search tie 🤝'); award(them, 5, 'Word search tie 🤝'); }
      else { award(W.winner, 10, 'Won the word search 🏆'); award(other(W.winner), -3, 'Lost the word search race 😤'); }
      played();
    }
    await save(); return { ok: true, hit: hit.w };
  }

  if (path === '/g/c4/new') {
    const C = G.c4; if (C && !C.winner && !body.force) return { ok: true };
    const first = C ? (C.winner && C.winner !== 'draw' ? other(C.winner) : other(C.first)) : side;
    G.c4 = { id: rid(), board: '.'.repeat(C4_R * C4_C), turn: first, first, winner: null, line: null, last: null };
    if (first === them) await notify(them, `💗 ${name} wants Four Hearts`, 'You go first. Be gentle. Or don\'t.');
    return ok();
  }
  if (path === '/g/c4/move') {
    const C = G.c4, col = +body.col; if (!C || C.winner || C.turn !== side || !(col >= 0 && col < C4_C)) return { ok: false };
    let row = -1; for (let r = C4_R - 1; r >= 0; r--) if (C.board[r * C4_C + col] === '.') { row = r; break; }
    if (row < 0) return { ok: false };
    const b = C.board.split(''); b[row * C4_C + col] = side; C.board = b.join(''); C.last = [row, col];
    const line = c4Line(C.board, row, col, side);
    pair.c4wins = pair.c4wins || { a: 0, b: 0 };
    if (line) { C.winner = side; C.line = line; pair.c4wins[side]++; award(side, 15, 'Won Four Hearts 🏆'); award(them, -5, 'Lost Four Hearts 💔'); played(); await notify(them, `😏 ${name} got four in a row`, 'Rematch, or let them gloat all evening?'); }
    else if (!C.board.includes('.')) { C.winner = 'draw'; played(); award(side, 5, 'Four Hearts draw 🤝'); award(them, 5, 'Four Hearts draw 🤝'); }
    else { C.turn = them; await notify(them, '💗 Your move', `${name} dropped a heart. Block it or regret it.`); }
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
      played();
    } else await notify(them, `🤔 ${name} has chosen`, 'Would you rather… pick yours to see if you match.');
    return ok();
  }

  if (path === '/g/td/start') {   // a fresh night (or a long break) starts with picking a mood
    const T = G.td; if (T && Date.now() - (T.at || 0) < 30 * 60000) return { ok: true };
    G.td = { id: rid(), turn: T ? T.turn : side, status: 'choose', kind: null, card: null, result: null, xp: 0, chickens: T ? T.chickens : { a: 0, b: 0 }, road: null, prop: null, at: Date.now() };
    return ok();
  }
  if (path === '/g/td/road') {
    const T = G.td, road = body.road; if (!T || !ROADS[road] || T.status === 'doing') return { ok: false };
    if (T.prop && T.prop.by === them && T.prop.road === road) {   // they suggested it, you agreed: go
      Object.assign(T, { id: rid(), road, prop: null, xp: 0, status: 'choose', kind: null, card: null, result: null, at: Date.now() });
      await notify(them, `🔥 ${name} said yes`, `Truth or dare is on. Mood: ${ROADS[road].name}.`);
    } else {
      T.prop = { by: side, road }; T.at = Date.now();
      await notify(them, `🎭 ${name} suggested a ${ROADS[road].name.toLowerCase()} mood`, 'Say yes, or turn the heat down. No reason needed.');
    }
    return ok();
  }
  if (path === '/g/td/unprop') { const T = G.td; if (T && T.prop && T.prop.by === side) { T.prop = null; return ok(); } return { ok: true }; }
  if (path === '/g/td/custom') {   // write your own card for your partner
    const kind = body.kind, text = String(body.text || '').replace(/[<>]/g, '').trim().slice(0, 200);
    pair.customTD = pair.customTD || [];
    if (body.del) { pair.customTD = pair.customTD.filter(x => !(x.id === body.del && x.by === side)); return ok(); }
    if (!['truth', 'dare'].includes(kind) || text.length < 4) return { ok: false };
    if (pair.customTD.filter(x => x.by === side).length >= 60) return { ok: false, error: 'full' };
    pair.customTD.push({ id: rid(), by: side, kind, text, used: false });
    return ok();
  }
  if (path === '/g/td/choose') {
    const T = G.td, kind = body.kind; if (!T || T.turn !== side || T.status !== 'choose' || !['truth', 'dare'].includes(kind)) return { ok: false };
    if (!T.road) return { ok: false };
    T.xp = T.xp || 0; const lv = Math.min(4, Math.floor(T.xp / 2)); T.at = Date.now();
    pair.tdUsed = pair.tdUsed || []; const list = ROADS[T.road].c[lv][kind]; T.lv = lv;
    const theirs = (pair.customTD || []).filter(x => x.by === them && x.kind === kind && !x.used);
    let card, custom = false;
    if (theirs.length && Math.random() < .35) { const x = pick(theirs); x.used = true; card = x.text; custom = true; }
    else { const pool = list.filter(x => !pair.tdUsed.includes(x)); card = pick(pool.length ? pool : list); pair.tdUsed = [...pair.tdUsed, card].slice(-150); }
    Object.assign(T, { kind, card, custom, status: 'doing', result: null, delta: null });
    await notify(them, `${kind === 'truth' ? '🫣' : '😈'} ${name} picked ${kind}`, kind === 'truth' ? 'Listen closely 👀' : 'Your turn to watch. Make sure they commit 👀');
    return ok();
  }
  if (path === '/g/td/judge') {
    const T = G.td; if (!T || T.turn === side || T.status !== 'doing') return { ok: false };
    T.result = body.ok ? 'done' : 'chicken'; T.status = 'done'; T.xp = T.xp || 0; T.chickens = T.chickens || { a: 0, b: 0 };
    const lv = T.lv || 0; T.at = Date.now();
    if (body.ok) { T.delta = award(T.turn, HEAT_PTS[lv], `${T.kind === 'truth' ? 'Told the truth' : 'Did the dare'} (${ROADS[T.road || 'mix'].lv[lv]})`); T.xp++; }
    else {   // chickening out costs half of what it was worth
      T.chickens[T.turn] = (T.chickens[T.turn] || 0) + 1; T.xp = Math.max(0, T.xp - 2);
      T.delta = award(T.turn, -Math.ceil(HEAT_PTS[lv] / 2), 'Chickened out 🐔');
    }
    played(); return ok();
  }
  if (path === '/g/td/pass') {   // on the Horny road you can always say no, for free
    const T = G.td; if (!T || T.turn !== side || T.status !== 'doing' || T.road !== 'horny') return { ok: false };
    Object.assign(T, { result: 'pass', status: 'done', delta: 0, at: Date.now() });
    await notify(them, `💛 ${name} passed`, 'Fair. Next card, no questions asked.');
    return ok();
  }
  if (path === '/g/td/next') {
    const T = G.td; if (!T || T.status !== 'done') return { ok: true };
    Object.assign(T, { id: rid(), turn: other(T.turn), status: 'choose', kind: null, card: null, result: null, at: Date.now() });
    if (T.turn !== side) await notify(T.turn, '😏 Truth or dare?', `Your turn. ${name} is waiting with a look.`);
    return ok();
  }
  // ----- who's more likely to -----
  if (path === '/g/mlt/next') {
    const Q = G.mlt; if (Q && !(Q.picks.a && Q.picks.b) && !body.force) return { ok: true };
    G.mlt = { id: rid(), q: MLT[pickFresh(pair, 'mltUsed', MLT.length)], picks: { a: null, b: null } }; return ok();
  }
  if (path === '/g/mlt/pick') {   // pick 'me' or 'them'; stored as the side you pointed at
    const Q = G.mlt; if (!Q || Q.picks[side] || !['me', 'them'].includes(body.who)) return { ok: false };
    Q.picks[side] = body.who === 'me' ? side : them;
    if (Q.picks[them]) {
      pair.mltStats = pair.mltStats || { match: 0, total: 0 }; pair.mltStats.total++;
      if (Q.picks[them] === Q.picks[side]) { pair.mltStats.match++; award(side, 3, 'Agreed on who\'s more likely 👉'); award(them, 3, 'Agreed on who\'s more likely 👉'); }
      played();
    } else await notify(them, "Who's more likely… 👉", `${name} pointed. Your turn.`);
    return ok();
  }
  // ----- never have I ever -----
  if (path === '/g/nhie/next') {
    const Q = G.nhie; if (Q && !(Q.ans.a != null && Q.ans.b != null) && !body.force) return { ok: true };
    const i = pickFresh(pair, 'nhieUsed', NHIE.length); G.nhie = { id: rid(), lv: NHIE[i][0], q: NHIE[i][1], ans: { a: null, b: null } }; return ok();
  }
  if (path === '/g/nhie/answer') {
    const Q = G.nhie; if (!Q || Q.ans[side] != null) return { ok: false };
    Q.ans[side] = !!body.have;
    if (Q.ans[them] != null) {
      if (Q.ans.a && Q.ans.b) { award(side, 2, 'Partners in crime 🙈'); award(them, 2, 'Partners in crime 🙈'); }
      else for (const s2 of [side, them]) if (Q.ans[s2]) award(s2, 1, 'Owned it 🙈 thanks for being honest');
      played();
    } else await notify(them, 'Never have I ever… 🙈', `${name} answered. Your turn.`);
    return ok();
  }
  // ----- two truths and a lie -----
  if (path === '/g/ttl/start') { if (!G.ttl) { G.ttl = { id: rid(), writer: side, st: null, lie: null, guess: null, status: 'write' }; return ok(); } return { ok: true }; }
  if (path === '/g/ttl/write') {
    const Q = G.ttl, st = (body.st || []).map(x => String(x || '').trim().slice(0, 120)), lie = +body.lie;
    if (!Q || Q.writer !== side || Q.status !== 'write' || st.length !== 3 || st.some(x => !x) || !(lie >= 0 && lie < 3)) return { ok: false };
    Object.assign(Q, { st, lie, status: 'guess' }); await notify(them, 'Two truths and a lie 🤥', `${name} wrote theirs. Spot the lie.`); return ok();
  }
  if (path === '/g/ttl/guess') {
    const Q = G.ttl, g = +body.i; if (!Q || Q.writer === side || Q.status !== 'guess' || !(g >= 0 && g < 3)) return { ok: false };
    Q.guess = g; Q.status = 'done';
    const d = {};
    if (g === Q.lie) { d[side] = award(side, 5, 'Caught the lie 🕵️'); d[them] = award(them, -2, 'Got caught lying 🤥'); }
    else { d[them] = award(them, 5, 'Fooled them 😈'); d[side] = award(side, -2, 'Fell for the lie 🤥'); }
    Q.delta = d; played(); return ok();
  }
  if (path === '/g/ttl/next') { const Q = G.ttl; if (!Q || Q.status !== 'done') return { ok: true }; G.ttl = { id: rid(), writer: other(Q.writer), st: null, lie: null, guess: null, status: 'write' }; return ok(); }
  // ----- daily spark -----
  if (path === '/g/spark/answer') {
    const day = body.day, text = String(body.text || '').trim().slice(0, 300); if (!validDay(day) || !text) return { ok: false };
    const S = sparkFor(pair, day, true); if (S.ans[side]) return { ok: true };
    S.ans[side] = text;
    if (S.ans[them]) {
      touchDay(pair, day); const n = pair.couple.n, pts = 5 + Math.min(n, 10);
      S.bonus = pts; bonus(side, pts, `Daily spark ✨ (${n}-day streak)`); bonus(them, pts, `Daily spark ✨ (${n}-day streak)`);
      pair.memories = pair.memories || []; pair.memories.push({ day, q: sparkText(S), sk: S.sk || null, a: { ...S.ans } }); pair.memories = pair.memories.slice(-400);
      if (S.season != null) {   // season progress: answer 10 of the 14 days together to complete it
        const L = pair.seasonLog = pair.seasonLog || {}, E = L[S.season] = L[S.season] || { k: S.sk, n: 0, done: false };
        E.n++;
        if (!E.done && E.n >= SEASON_GOAL) {
          E.done = true; const nm = (SEASONS.find(x => x.k === E.k) || {}).name || 'the season';
          bonus(side, 50, `Completed ${nm} 🏆`); bonus(them, 50, `Completed ${nm} 🏆`);
          await notify(them, `🏆 Season complete: ${nm}`, '+50 each. Your recap is ready, and it\'s very you two.');
        }
        for (const k of Object.keys(L).map(Number).sort((a, b) => a - b).slice(0, -30)) delete L[k];
      }
      pair.stats = pair.stats || {}; pair.stats.sparks = (pair.stats.sparks || 0) + 1; played('spark');
      await notify(them, `✨ ${name} answered today's question`, 'Both in! Open the app to see their answer.');
    } else await notify(them, `✨ ${name} answered today's question`, 'Their answer is sealed until you write yours.');
    return ok();
  }
  return null;
}
const other = s => s === 'a' ? 'b' : 'a';

export function gamesView(pair, side, day) {
  const G = pair.games || {}, them = other(side), rel = s => s === side ? 'me' : s === them ? 'them' : s;
  const out = {};
  qgamesView(pair, side, out);
  if (G.mlt) { const Q = G.mlt, both = !!(Q.picks.a && Q.picks.b);
    out.mlt = { id: Q.id, q: Q.q, mine: rel(Q.picks[side]), theirsIn: !!Q.picks[them], theirs: both ? rel(Q.picks[them]) : null, both, stats: pair.mltStats || { match: 0, total: 0 } }; }
  if (G.nhie) { const Q = G.nhie, both = Q.ans.a != null && Q.ans.b != null;
    out.nhie = { id: Q.id, q: Q.q, lv: Q.lv, mine: Q.ans[side], theirsIn: Q.ans[them] != null, theirs: both ? Q.ans[them] : null, both }; }
  if (G.ttl) { const Q = G.ttl;
    out.ttl = { id: Q.id, role: Q.writer === side ? 'writer' : 'guesser', status: Q.status, st: Q.status === 'write' && Q.writer !== side ? null : Q.st,
      lie: Q.writer === side || Q.status === 'done' ? Q.lie : null, guess: Q.guess, delta: Q.delta ? { me: Q.delta[side] || 0, them: Q.delta[them] || 0 } : null }; }
  const C = pair.couple || { n: 0, last: null, best: 0 }, live = validDay(day) && (C.last === day || C.last === prevDay(day));
  const graceLive = validDay(day) && C.last === prevDay(prevDay(day)) && (!C.graceAt || dayDiff(C.graceAt, day) >= 7);
  out.streak = { n: live || graceLive ? C.n : 0, grace: graceLive, best: C.best || 0, today: C.last === day, atRisk: validDay(day) && (C.last === prevDay(day) || graceLive) };
  if (validDay(day)) {
    const S = sparkFor(pair, day, false);
    const SN = seasonFor(day), E = (pair.seasonLog || {})[SN.idx] || { n: 0, done: false };
    out.season = { k: SN.S.k, name: SN.S.name, e: SN.S.e, blurb: SN.S.blurb, dayIn: SN.dayIn, left: SN.left, n: E.n, goal: SEASON_GOAL, done: E.done,
      next: (() => { const N = seasonFor(new Date(Date.parse(day + 'T12:00:00Z') + SN.left * 86400000).toISOString().slice(0, 10)).S; return { name: N.name, e: N.e }; })(),
      past: Object.entries(pair.seasonLog || {}).filter(([i, x]) => x.done && +i !== SN.idx).map(([i, x]) => { const P = SEASONS.find(y => y.k === x.k) || {}; return { idx: +i, name: P.name, e: P.e }; }) };
    out.spark = { q: sparkText(S), sk: S.sk || null, mine: S.ans[side] || null, theirsIn: !!S.ans[them], theirs: S.ans[side] && S.ans[them] ? S.ans[them] : null, bonus: S.bonus || null };
  }
  if (G.ws) {
    const W = G.ws;
    out.ws = { id: W.id, grid: W.grid, done: W.done, winner: rel(W.winner), solo: !!W.solo, theme: W.theme || 'love',
      themes: Object.entries(WS_THEMES).map(([k, t]) => ({ k, name: t.name, e: t.e })),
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
  if (G.td) {
    const T = G.td, xp = T.xp || 0, next = Math.min(4, Math.floor(xp / 2)), lv = T.status === 'choose' ? next : (T.lv || 0), ch = T.chickens || {};
    const R = ROADS[T.road || 'mix'];
    out.td = { id: T.id, turn: rel(T.turn), status: T.status, kind: T.kind, card: T.card, result: T.result, road: T.road || null,
      roadName: `${R.name} ${R.e}`, roads: ROAD_ORDER.map(k => ({ k, name: ROADS[k].name, e: ROADS[k].e, d: ROADS[k].d })),
      heat: lv, heatName: R.lv[lv], pts: HEAT_PTS[lv], fine: Math.ceil(HEAT_PTS[lv] / 2), toNext: next < 4 ? 2 - xp % 2 : 0, chickens: { me: ch[side] || 0, them: ch[them] || 0 },
      prop: T.prop ? { by: rel(T.prop.by), road: T.prop.road, name: `${ROADS[T.prop.road].name} ${ROADS[T.prop.road].e}` } : null, custom: !!T.custom, delta: T.delta == null ? null : T.delta,
      mine: (pair.customTD || []).filter(x => x.by === side).map(x => ({ id: x.id, kind: x.kind, text: x.text, used: x.used })) };
  }
  return out;
}
