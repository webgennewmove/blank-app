// Stop, Drop & Love: content edits after the expert review.
// DROP removes cards that drag in other people or override privacy; SWAP rewrites weak cards; MORE adds cards per road, level and kind.

export const DROP = new Set([
  "Text your group chat 'I'm completely in love' and show me the replies.", 'Post a photo of us on your story with a caption I choose.',
  'Let me write and send one text from your phone.', 'Call a family member and spend 1 minute telling them how amazing I am.',
  'Send your best friend a voice note saying how obsessed you are with me.', 'Let me post one story on your account.',
  "Let me send one text to anyone in your contacts (not your boss).", "Post 'I'm obsessed with my partner' on your story for an hour.",
  'Call your best friend and sing them a love song about me.', 'Let me pick a selfie of you and post it with any caption I want.',
  "Text your mum 'I've never been more in love' and show me the reply.", 'Let me scroll through your camera roll for 30 seconds.',
  'Show me the last 5 photos you deleted.', 'Read your notes app out loud, top note first.', 'Show me your search history from today. No deleting first.',
  'Let me pick any photo from 3 years ago in your camera roll, and explain it.', 'Send your best friend the cheesiest pickup line and show me the reply.',
  'Send your best friend a voice note saying how obsessed you are with me.', 'Post a photo of us on your story with a caption I choose.',
  'Call a family member and spend 1 minute telling them how amazing I am.', "Let me write and send one text from your phone (I'll be nice… probably).",
  'Text your group chat "I\'m completely in love" and show me the replies.', 'Show me your search history from today. No deleting first.',
  'Set your status to "Thinking about you know who 😏" for an hour.'
]);

export const SWAP = {
  "Tell me what you're wearing in the most seductive way possible.": "Tell me what you'd want me to take off first, and how slowly.",
  'Give me a slow, seductive tour of your room on camera, like a hotel advert.': 'Describe exactly where you\'d want me in that room right now, and what happens there.',
  'Run your hand through your hair slowly on camera, like a perfume advert.': 'Tell me where you\'d put your hands if I were sitting on your lap.',
  "Slow-dance with your pillow like it's me.": 'Describe the last time you wanted to kiss me and didn\'t. What stopped you?',
  "What's the worst thing you've ever thought about me? Be honest.": "What's something about me that annoyed you at first but you now love?"
};

export const MORE = {
  horny: [
    { truth: ["What's the first thing you'd do if I walked in right now?", 'Which of my features is totally underrated?', "What's a compliment about my looks you've never said out loud?", 'What do I smell like, in your memory?', 'How do you want me to greet you next time?'],
      dare: ['Tell me three things you find attractive about me, no pausing.', "Send me a voice note that just says 'come here'.", 'Describe my smile like you\'re writing a poem.', "Look at me like you haven't seen me in a month.", "Tell me what you'd whisper if I were right next to you."] },
    { truth: ["What's something small I do that you find really sexy?", 'Where would you want me to kiss you first?', "What's the flirtiest thought you've had about me today?", 'Which memory of us makes you blush when you replay it?', "What's one word for how I kiss?"],
      dare: ['Describe your favourite kiss of ours in three sentences.', 'Send me the flirtiest emoji combo you can, then explain it.', "Tell me what you'd want me to wear next time we're together.", "Say 'I want you' like you mean it.", 'Tell me the exact moment today you wished I was there.'] },
    { truth: ["What's something about me that turns you on that I'd never guess?", "What's your favourite place to kiss me?", "What's the hottest moment we've ever had, in your opinion?", "What's one thing you'd want me to do more of?", "When was the last time you couldn't stop thinking about me?"],
      dare: ["Tell me the next three things you'd do after kissing me.", "Write me a two-line text I'd have to hide from everyone else.", 'Describe how you want tonight to end, in a whisper.', 'Tell me, slowly, where your lips would go first.', 'Describe the outfit of mine you most want to see on the floor.'] },
    { truth: ["What's a fantasy about us you've never said out loud?", "What's the boldest thing you'd want me to do to you?", "What's something you've wanted to try but needed permission to ask?", "Where's the riskiest place you've wanted me?", 'What do you want me to say to you when we\'re alone?'],
      dare: ['Tell me exactly what you want next time we\'re alone, without blushing.', 'Describe the slowest kiss you can imagine, in detail.', "Tell me one thing I'm not allowed to do until next time, and why.", 'Plan our next night together out loud, minute by minute.', 'Tease me for 60 seconds without saying a single explicit word.'] },
    { truth: ['What do you want from me tonight? Be specific.', "What's one thing that would make you completely lose control?", "What's the hottest thing you've ever imagined us doing?", "What's something you're hoping I'll say yes to?", "What would you do if I said 'anything you want, right now'?"],
      dare: ['Tell me what you want me to do to you, slowly, start to finish.', 'Make me a promise about next time that will drive me crazy until then.', "Describe the next time we're alone like you're already there.", "Tell me your 'yes, please' list. At least three things.", "Say the one thing you've been too shy to ask for. I'll only smile."] }
  ],
  corny: [
    { truth: ["What's our most 'us' inside joke?", 'If I were a song, which one would I be?'], dare: ['Give me a cheesy nickname and use it for the rest of the game.', 'Say something sweet in a robot voice.'] },
    { truth: ['What would our romcom be called?', 'Which famous couple are we most like?'], dare: ['Narrate how we met like a nature documentary.', 'Write me a haiku about us, right now.'] },
    { truth: ["What's the cheesiest gift you'd love to get from me?", "What line from a film would you say to me?"], dare: ['Rewrite a nursery rhyme about us and perform it.', "Give me a rhyming 'reasons I love you' list, at least four lines."] },
    { truth: ['Describe our first dance at our imaginary wedding.', "What's our song, and why?"], dare: ["Perform the airport-run scene: you're stopping me from boarding.", 'Write and read a love letter to me from your pillow.'] },
    { truth: ["What's the cheesiest thing you'd want at our wedding?", 'What would you put in a time capsule about us?'], dare: ["Record a 'love you' jingle and make it your ringtone for a day.", 'Do the most dramatic romcom confession you can, kneeling and all.'] }
  ],
  brave: [
    { truth: ["What's a compliment you find hard to accept?", 'What do you pretend not to care about?'], dare: ['Say something nice about yourself, out loud, without a joke.', 'Do your most embarrassing dance move for 10 seconds.'] },
    { truth: ["What's something you've changed your mind about since meeting me?", "What's a time you were wrong and didn't admit it?"], dare: ['Tell me one thing you find hard to say to me.', 'Let me give you a new nickname. You have to answer to it all night.'] },
    { truth: ["What's the most embarrassing thing you've ever googled?", "What's a talent you're secretly proud of but embarrassed by?"], dare: ['Tell me the thing about yourself you\'re most embarrassed by, with a straight face.', 'Let me ask you any one question. You have to answer fully.', 'Show me the most embarrassing photo of you on your phone.'] },
    { truth: ["What's the most embarrassing thing you've done when no one was looking?", "What's something you're afraid I'd think less of you for?"], dare: ["Tell me something you've been too scared to ask me.", 'Act out the most embarrassing moment of your life.', 'Sing the chorus of a song I pick, with full commitment.', 'Tell me one honest, kind criticism of yourself, and one of me.'] },
    { truth: ["What's a photo on your phone you'd least want me to see? Describe it.", "What's something you want from us that you've never asked for?"],
      dare: ['Tell me the text you were too scared to send me early on, then send it now.', "Look me in the eye and say the thing you've been holding back.", 'Let me ask you three questions. No passing.', 'Tell me your most embarrassing story, acting out every part.', 'Show me your most cringe old photo and tell me the story behind it.'] }
  ],
  deep: [
    { truth: ["What's something you're looking forward to this month?", 'What small thing made you feel cared for lately?'], dare: ['Tell me one thing you appreciate about how I treat you.', 'Describe your perfect ordinary day with me.'] },
    { truth: ['What way I show love do you notice most?', "What's one thing you'd love us to do more of?"], dare: ['Tell me a moment you felt really seen by me.', "Thank me for something I didn't know you noticed."] },
    { truth: ["What do you need when you're upset that I might not know?", 'What did love look like in the home you grew up in?'], dare: ["Tell me one thing you're working on in yourself.", 'Gently tell me about a time I hurt you without realising.'] },
    { truth: ['What do you want us to get better at, together?', 'What makes you feel safest with me?'], dare: ["Tell me what you'd want me to remember on a hard day.", 'Describe the future you want with me: one year, five years, twenty.'] },
    { truth: ['What do you most want me to understand about your heart?', 'What would you want people to say about our love?'], dare: ["Tell me what I've given you that no one else has.", "Say three vows you'd keep even on our worst day."] }
  ]
};

// ---------- Second pass (head writer): more variety on every road, same shape as MORE ----------
const MORE2 = {
  horny: [
    { truth: ["What's a perfume or smell you'd want me to wear for you?", "Which of my expressions do you wish you could screenshot in real life?"],
      dare: ["Tell me your favourite thing about my hands.", "Send me a selfie that says 'I've been thinking about you'."] },
    { truth: ["What's the most innocent thing I do that you find dangerously attractive?", "Where would you want my hand to be right now?"],
      dare: ["Describe my neck as if it were a holiday destination.", "Tell me the last time I made you lose your train of thought."] },
    { truth: ["What's a slow detail of our last kiss you still remember?", "What's a sound I make that you think about later?"],
      dare: ["Tell me where you'd want to be kissed, without pointing.", "Tell me what our first ten minutes alone should feel like, not look like."] },
    { truth: ["What's something you'd want me to take the lead on?", "What's one boundary you'd like me to know, and one thing you'd like us to explore?"],
      dare: ["Ask me for one thing you want next time, then wait for my yes.", "Describe the most charged moment we've had with our clothes fully on."] },
    { truth: ["What's a fantasy you'd only share if you knew I'd still look at you the same?", "What would 'take your time' mean to you, tonight?"],
      dare: ["Tell me exactly how you like to be teased, then let me decide when.", "Give me a three-word preview of next time. I'm not allowed to ask more."] }
  ],
  corny: [
    { truth: ["What's our most 'us' snack?", "If we were a pair of socks, what pattern would we be?", "Which cartoon couple are we, honestly?"],
      dare: ["Give me a nickname based on a vegetable, then defend it.", "Make your cutest face for five seconds without laughing.", "Describe our relationship as a weather forecast."] },
    { truth: ["What would our matching couple T-shirts say?", "If our love was a pizza, what are the toppings?", "What's the cheesiest song you'd dedicate to me on the radio?"],
      dare: ["Read me a fake horoscope that says we're perfect together.", "Advertise me like I'm a luxury car.", "Pitch our love story to me like a Hollywood producer."] },
    { truth: ["What's the most romantic thing you've done that went completely wrong?", "Have you ever rehearsed saying 'I love you'? Where?", "Which of our photos would make the most cringe Christmas card?"],
      dare: ["Sing a jingle about my best feature.", "Give me a dramatic slow clap for simply existing.", "Act out your reaction if I turned up with flowers on a horse."] },
    { truth: ["What would your wedding speech about us include?", "What would the musical about us be called?", "What would be our first dance song, and the backup?"],
      dare: ["Commentate my morning routine like it's the World Cup final.", "Write a two-line poem where everything rhymes with my name.", "Do your best boy-band heart-on-chest move to the camera."] },
    { truth: ["What's the cheesiest thing you've said to me with a straight face?", "What would be on our couple's coat of arms?", "What would you name the perfume of us?"],
      dare: ["Perform a soap-opera reunion scene with me, table slam included.", "Sing our names to the tune of a national anthem.", "Kneel and read me the terms and conditions of loving you."] }
  ],
  brave: [
    { truth: ["What's something you're bad at but secretly love doing?", "What's a song you know every word to and would never admit?", "What's your most irrational fear?"],
      dare: ["Do your best runway walk to the kettle and back.", "Say a tongue twister three times fast.", "Show me your best dance move from when you were 15."] },
    { truth: ["What's the last thing you pretended to understand?", "What's a compliment you've fished for?", "What's the most dramatic you've been over something tiny?"],
      dare: ["Read me the last note you wrote yourself (skip anything private).", "Let me pick a voice you have to use for your next three answers.", "Show me your most-used emoji and explain why."] },
    { truth: ["What's a time you were jealous and hid it?", "What's a rumour about you that was actually true?", "What's the worst haircut you've ever had? Describe it fully."],
      dare: ["Do a 30-second stand-up routine about your own flaws.", "Tell me the cringiest thing you've ever said to a crush, in the same voice.", "Let me pick a word you have to slip into your next three conversations."] },
    { truth: ["What's something you've judged others for and then done yourself?", "What's the most elaborate excuse you've used to get out of plans?", "What's something you're scared I'll find out about you over time?"],
      dare: ["Do an impression of yourself when you're hungry and cross.", "Tell me something you think I get wrong about you, without softening it.", "Sing your most embarrassing song choice at full volume."] },
    { truth: ["What's a part of your past you've edited when telling me?", "What's the most reckless thing you've ever done for love?", "What's the most unfair thing you've thought during a fight with me?"],
      dare: ["Ask me the question you're most nervous to hear my answer to.", "Tell me one thing I do that you've never complained about but could have.", "Tell me the full story of your worst date, with impressions.", "Let me set you a dare for next time we meet. You get one veto."] }
  ],
  deep: [
    { truth: ["What's a small thing you're looking forward to this week?", "When did you last feel completely at ease?", "What's something you've learnt about yourself recently?"],
      dare: ["Tell me about a moment today you wanted to share with me.", "Tell me one thing that made your childhood bedroom yours.", "Name three people who shaped you, and one thing each taught you."] },
    { truth: ["What do I do that makes you feel chosen?", "When do you feel most proud to be with me?", "What's a part of your day you wish I knew more about?"],
      dare: ["Tell me about a time I surprised you, in a good way.", "Tell me one thing you've learnt from loving me.", "Describe the version of me you fell for, and the version you love now."] },
    { truth: ["What's something you've never felt safe enough to ask anyone for?", "What part of growing up do you still carry with you?", "When do you feel like you're not enough?"],
      dare: ["Tell me about a time you wish someone had stood up for you.", "Tell me what you need on a day you're too proud to ask.", "Tell me about a version of yourself you had to let go of."] },
    { truth: ["What does it feel like when we're out of sync?", "What would you want to hear from me in a hospital waiting room?", "What's a dream you've quietly given up on? Should you have?"],
      dare: ["Tell me something you love about me that has nothing to do with how I treat you.", "Tell me the hardest thing about loving me, kindly.", "Describe the home you want us to build, one room at a time."] },
    { truth: ["What do you hope I'll say about you when we're very old?", "What would you want me to do if you ever forgot who I was?", "What's a truth about yourself you're still learning to love?"],
      dare: ["Tell me what I've healed in you, even a little.", "Write the last line of our story, then read it aloud.", "Tell me what you'd want me to keep if you could only leave me one thing."] }
  ]
};
for (const [k, lv] of Object.entries(MORE2)) lv.forEach((x, i) => { const m = MORE[k][i]; m.truth.push(...x.truth); m.dare.push(...x.dare); });

export const WYR_SWAP = {
  'Pizza forever': ['Recreate our first date exactly', 'Redo it the way you wish it had gone'],
  'Fight a goose': ['Slow dance in the kitchen', 'Karaoke duet in public'],
  'Never have to sleep': ['Fall asleep in my arms', 'Wake up in my arms'],
  'Know every language': ['I write you a song', 'I write you a letter'],
  'A private chef': ['A weekend away, no phones', 'A week away, with phones'],
  'Unlimited flights': ['Unlimited dates', 'Unlimited cuddles'],
  'Always be 10 minutes early': ['Kiss in the rain', 'Kiss under fireworks'],
  'Sweet': ['Be serenaded', 'Be written a poem'], 'A cat': ['Hold hands everywhere', 'Steal kisses everywhere']
};
export const WYR_MORE = [['Relive our first kiss', 'Skip to our next one'], ['A love note in your pocket', 'A love note on the mirror'], ['A surprise visit', 'A surprise gift'],
  ['Slow morning together', 'Late night together'], ['Plan our dream trip', 'Go somewhere random tomorrow'], ['Cook me dinner', 'Be cooked for'], ['Hear "I love you" every hour', 'Feel it every hour without words'],
  ['Matching pyjamas', 'Matching rings'], ['Watch the sunrise together', 'Watch the stars together'], ['A bath for two', 'A blanket fort for two'], ['Be kissed on the forehead', 'Be kissed on the neck'],
  ['A playlist made for you', 'A letter written for you'], ['Re-read all our old messages', 'Look through all our photos'], ['Dance at a wedding', 'Dance alone in the living room'],
  ['A day of yes (within reason)', 'A day of surprises'], ['Always know what I\'m thinking', 'Always know what I\'m feeling'], ['Holding hands in public', 'Secret glances across a room'],
  ['A massage', 'A long hug'], ['Get lost together in a new city', 'Know every corner of our city together'], ['Talk all night', 'Cuddle all night in silence'],
  ['Know my first thought when I wake up', 'Know my last thought before I sleep'], ['Me whispering in your ear all night', 'Me writing secret words on your back with a finger'],
  ['Read my diary from when I was 15', 'Have me read yours'], ['One kiss that lasts a minute', 'Sixty tiny kisses'], ['Share one toothbrush forever', 'Share one phone forever'],
  ['Gatecrash a fancy hotel lobby in our best clothes', "Gatecrash a stranger's barbecue in matching aprons"], ['Lose the ability to lie to me', 'Lose the ability to keep a surprise'],
  ['A handwritten letter every month for a year', 'One ten-page letter, once'], ['Strangers cheer every time we hold hands', 'Our song plays every time we kiss'],
  ['Spend a day as me', 'Have me spend a day as you'], ['Be teased all day by text', 'Be ignored all day, then ambushed with kisses'], ['A cabin with a log fire', 'A hotel with a roll-top bath'],
  ['Find out every crush I ever had', 'Never know a single one'], ['Slow kisses on the sofa', 'Stolen kisses in a lift'], ["Always know when I'm missing you", "Always know when I'm proud of you"],
  ['Hear what I said about you after our first date', 'Hear what I say about you now'], ['Pick my outfit every day for a week', 'Pick my dinner every night for a week'],
  ['Cry at a film together', 'Laugh until it hurts together'], ['A love song about our worst date', 'A love song about our best kiss'], ['Breakfast in Paris', 'Midnight pizza in Naples'],
  ['A voice note from me every morning', 'A photo from me every night']];

export const NHIE_DROP = new Set(["Never have I ever stalked my partner's ex online.", "Never have I ever lied about how many people I've dated.", "Never have I ever had a crush on a friend's partner.",
  "Never have I ever said 'I love you' and not meant it.", "Never have I ever kissed someone I shouldn't have.", "Never have I ever snooped through someone's phone.",
  'Never have I ever thought about texting an ex.', "Never have I ever faked laughing at my partner's joke.", "Never have I ever been told I'm a bad kisser."]);
export const NHIE_MORE = [[0, 'Never have I ever smelled a piece of clothing because it reminded me of someone.'], [0, 'Never have I ever replayed a voice note just to hear the voice.'],
  [0, 'Never have I ever made a playlist for someone.'], [0, 'Never have I ever practised what I\'d say on a first date.'], [1, 'Never have I ever planned what I\'d wear just for my partner.'],
  [1, 'Never have I ever stayed up way too late just to keep talking.'], [1, 'Never have I ever kept a ticket or receipt from a date.'], [1, 'Never have I ever told a friend every detail of a date.'],
  [2, 'Never have I ever thought about kissing my partner in the middle of a serious conversation.'], [2, 'Never have I ever sent a text and then stared at the screen waiting.'],
  [2, 'Never have I ever wanted to say "I love you" before I actually did.'], [2, 'Never have I ever daydreamed about my partner so hard I missed my stop.'],
  [0, "Never have I ever talked to my partner's photo when I missed them."], [0, 'Never have I ever laughed out loud at a message in a silent room.'], [0, 'Never have I ever saved a meme for my partner and forgotten to send it.'],
  [0, 'Never have I ever sung our song badly on purpose.'], [0, 'Never have I ever cried at an advert.'], [0, 'Never have I ever learnt something just because my partner loves it.'],
  [1, 'Never have I ever reread their messages right before sleep.'], [1, 'Never have I ever chosen a seat just so I could look at my partner.'], [1, 'Never have I ever kept a hoodie on purpose because it smelled like them.'],
  [1, 'Never have I ever planned a whole date in my head and never mentioned it.'], [1, 'Never have I ever blushed reading a text in public.'], [1, 'Never have I ever rehearsed a compliment before giving it.'],
  [2, "Never have I ever picked an outfit thinking only about my partner's face when they saw it."], [2, 'Never have I ever written a text, deleted it, and written a bolder one.'],
  [2, 'Never have I ever wanted to kiss my partner in the middle of an argument.'], [2, 'Never have I ever flirted with my partner by accident in front of family.'],
  [2, 'Never have I ever fallen asleep replaying one specific kiss.'], [2, "Never have I ever played it cool while my partner's message made my heart race."]];

export const SPARK_SWAP = { "What's a place you want to visit with me before we're 30?": "What's a place you want to visit with me someday soon?",
  "What's your love language today?": "What's one thing I could do in the next 24 hours that would make you feel completely loved?" };
export const SPARK_MORE = ["What's something I said once that you still think about?", 'What would you want to do on our next free day?', "What's a small win from today I should know about?",
  "What's one thing about me you'd tell a stranger?", 'When did you last laugh because of me?', "What's a question you've always wanted to ask me?", 'Which of our photos should be framed?',
  "What's a habit we should start together?", "What's the best thing about being us?", 'What would a perfect Sunday morning look like?', "What's something you've never thanked me for?",
  "What's a song you want to slow dance to with me?", "What's a dish we should learn to cook together?", "What does 'home' mean to you right now?", 'Which moment did you feel most proud to be with me?',
  'What would you write on a note for me to find tomorrow?', "What's one fear I could help you carry?", "What's a tradition you want us to have?", 'What are you craving right now: food, place or feeling?',
  "What's a tiny thing that would make tomorrow better?", 'If we had a free weekend and no budget, what are we doing?', "What's a memory of us you'd want to relive in slow motion?",
  "What's one thing you love about how we fight fair?", "What's something you want to hear me say more?", "What's a goal of yours I can cheer on this week?", "Where did your mind wander to today?",
  'What would our ten-years-from-now selves thank us for?', 'Which of my quirks would you miss most?', "What's the most 'us' thing we've ever done?", 'What should our next adventure be?'];

// ---------- Seasons: a fresh two-week arc, one question a day, so it never goes stale ----------
// Questions are written to be answered in a sentence or two, but they pull at something real.
export const SEASONS = [
  { k: 'firsts', name: 'Season of Firsts', e: '🌱', blurb: 'Back to the beginning: how you found each other.', q: [
    "What's the first thing you remember noticing about me? Be specific.",
    "What did you think I'd be like, before you really knew me? How wrong were you?",
    "What's the first moment you remember feeling nervous around me?",
    "What were you secretly hoping would happen the first time we were alone?",
    "When did you first catch yourself telling someone else about me?",
    "What's a tiny detail from our early days that you've never told me you remember?",
    "What's the first thing I did that made you think, oh no, I like them?",
    "What was the first sign you could really be yourself with me?",
    "What's the first fight or awkward moment we had, and what did it teach you about me?",
    "When did my name stop being just a name to you?",
    "What did you almost say to me early on, but held back?",
    "What first did we have that you'd love to relive tonight?",
    "What 'first' do you still want to have with me?",
    "If you could whisper one thing to the version of you who just met me, what would it be?" ] },
  { k: 'unspoken', name: 'The Unspoken', e: '🤫', blurb: 'The things that live just under the surface.', q: [
    "What's something I do that I don't know you notice?",
    "Tell me about a time you nearly said something to me and didn't.",
    "What's a compliment you've thought about me but never said out loud?",
    "What's something you need from me that you find hard to ask for?",
    "When do you feel most understood by me, without me saying anything?",
    "What's a worry about us you've never said out loud? (Soft answers welcome.)",
    "What do you think I'm secretly proud of, that I'd never brag about?",
    "Which of my habits do you pretend to find annoying but actually love?",
    "What do you wish I'd ask you about more often?",
    "When did you last miss me while I was right next to you?",
    "What's a thought about me that makes you smile when you're alone?",
    "What's one thing you'd want me to know if you couldn't talk for a week?",
    "What's something you forgive me for that I might not know about?",
    "Say the sentence you've been saving. You know the one." ] },
  { k: 'senses', name: 'Five Senses', e: '🌹', blurb: 'Notice each other with everything you have.', q: [
    "What do I smell like to you, and where does it take you?",
    "What's the sound of me you'd recognise anywhere?",
    "Describe the way I look at you when I think you're not watching.",
    "Where's your favourite place to be touched by me, that isn't the obvious one?",
    "What does my voice do to you when I'm tired?",
    "What taste will always remind you of us?",
    "What's the softest moment you remember between us?",
    "If you painted me from memory, what detail would you get exactly right?",
    "Which song makes you feel my hand on your back?",
    "What's the most beautiful you've ever seen me look? Where were we?",
    "If you could feel one hug of mine again right now, which one?",
    "What do you notice first when I walk into a room?",
    "What's a texture, a jumper, a blanket, a place, that feels like me?",
    "Close your eyes. What's the first image of me that appears?" ] },
  { k: 'future', name: 'Daydreams', e: '🌙', blurb: 'Build the future together, one small dream at a time.', q: [
    "Describe a perfectly ordinary Tuesday with me, five years from now.",
    "What's a ritual you want us to keep every winter, however old we get?",
    "Where's a place you can picture us growing old?",
    "What's something you want us to be brave about together?",
    "What would our home smell like?",
    "What's a version of us you're excited to meet?",
    "What's one thing you'd love us to learn side by side?",
    "If we had a whole free year, how would you want to spend it with me?",
    "What do you hope people say about us when we're not in the room?",
    "What's a small promise about the future you want to make me now?",
    "Which friends do you picture at our table in ten years?",
    "What adventure would you regret never having with me?",
    "What's one thing you never want us to stop doing?",
    "Write the first line of the story of us at eighty." ] },
  { k: 'tease', name: 'Slow Burn', e: '🔥', blurb: 'Anticipation, tension, and a little mischief.', q: [
    "What's something I wore that you still think about?",
    "Describe the moment you most wanted to kiss me and couldn't.",
    "What's a look I give you that undoes you?",
    "Tell me about a daydream you had about me this week. Leave out just enough.",
    "What would you do with me if we had one hour and no phones?",
    "What's a word or a phrase from me that gets to you?",
    "What's the most attractive thing about me that has nothing to do with looks?",
    "What's a compliment you'd only dare give me with the lights off?",
    "What's something you'd like me to whisper to you?",
    "What's the best almost-moment we've ever had?",
    "What's something new you'd like us to try, hinted at in exactly five words?",
    "Where's the most unexpected place you've ever wanted me?",
    "Describe our next date night in three words. Make me wait for the rest.",
    "What's the one thing you'd want me to do the next time I see you?" ] },
  { k: 'roots', name: 'Roots', e: '🌳', blurb: 'Where you come from shapes how you love.', q: [
    "What did love sound like in the home you grew up in: loud, quiet, somewhere between?",
    "What's a childhood memory that explains something about you now?",
    "Who taught you how to be kind? What did they do?",
    "What's something you're still learning to unlearn?",
    "What did little you want to be when you grew up, and is any of that still there?",
    "What's a smell or food that takes you straight back home?",
    "What's a family habit you want to keep, and one you want to leave behind?",
    "When did you first realise your parents were just people?",
    "What did you need more of as a kid that I can give you now?",
    "Who in your life would you most want to really know me?",
    "What's a story about you that your family always tells?",
    "What part of you are you proudest of having built yourself?",
    "What's something about where you come from that you've never fully explained to me?",
    "What would you want our someday-family to feel like?" ] },
  { k: 'gratitude', name: 'Little Things', e: '🕯️', blurb: 'The small, daily ways you love each other.', q: [
    "What's a tiny thing I did this week that you didn't mention but noticed?",
    "What do I do that makes your day easier without you having to ask?",
    "When did you last feel really looked after by me?",
    "What's a small habit of mine you'd miss most if it disappeared?",
    "What's one way I've changed that you love?",
    "What did I teach you without realising it?",
    "What's something I'm good at that I don't give myself credit for?",
    "What's a moment from today you'd want to save?",
    "What's an everyday chore that's better because it's with me?",
    "When do you feel most at home with me?",
    "What's a hard day I helped you through, maybe without knowing?",
    "What do you want to thank me for that feels too small to say?",
    "What would you put in a jar of reasons you love me? Give me three.",
    "If this fortnight had a thank-you note, what would yours say?" ] },
];
const SEASON_EPOCH = Date.UTC(2026, 0, 5);   // a Monday
export function seasonFor(day) {   // day = 'YYYY-MM-DD' (the user's local day)
  const d = Math.floor((Date.parse(day + 'T12:00:00Z') - SEASON_EPOCH) / 86400000), idx = Math.floor(d / 14), i = ((d % 14) + 14) % 14;
  const S = SEASONS[((idx % SEASONS.length) + SEASONS.length) % SEASONS.length];
  return { S, idx, dayIn: i + 1, left: 14 - i, q: S.q[i] };
}

// ---------- Human deck: extra everyday questions for when a season card has already been answered ----------
SPARK_MORE.push(
  "Finish this: the moment I knew I was in trouble with you was…",
  "Which version of me do you miss, and which one do you hope I become?",
  "What's something you've been carrying today that I could help with?",
  "What did you dream about last night? Even the weird bits.",
  "What's something you used to believe about love that I've changed?",
  "What do you love about how I love you?",
  "What's the silliest thing that's ever set us both off laughing?",
  "What do you think I need to hear today?",
  "Which of our inside jokes would confuse everyone else the most?",
  "What's something you want me to be gentle with?",
  "What's a fear you'd only tell me?",
  "What would you write on a postcard to me from today?",
  "What does feeling safe with me feel like, physically?",
  "What do you hope I never stop doing?",
  "What's your favourite way I say your name?",
  "What did I do recently that you'd like more of, exactly as it was?",
  "What's a moment from your day you'd like to hand me, like a little gift?",
  "If you could pause us in one moment this month, which one?",
  "Which of my words or phrases have you started saying?",
  "What can you read in my body language better than anyone?",
  "What should our kitchen smell like on a Sunday?",
  "What's a place you walk past that reminds you of me?",
  "What's something brave you did this week, however small?",
  "Which of my moods do you secretly like most?",
  "What do you want us to be doing exactly a year from tonight?",
  "What did you want to tell me today but forgot?",
  "What was the best bit of your day, in slow motion?",
  "What would you want to hear me say before you fall asleep tonight?",
  "What do you love about my hands?",
  "What's something we used to do that we should bring back?",
  "If today were a film, what would the final shot be?",
  "What's a promise I've kept that meant more than I know?",
  "If you could text me from a year ago, what would you tell me?",
  "What's a compliment you'd give me if I couldn't hear it?",
  "What's one thing you want to try before the year is out, with me beside you?",
  "What makes a hug from me different from anyone else's?",
  "Which part of our story do you tell people most?",
  "What's a tiny luxury you'd love me to give you this week?",
  "What did today teach you about yourself?",
  "What do you want more of tomorrow than you had today?");
