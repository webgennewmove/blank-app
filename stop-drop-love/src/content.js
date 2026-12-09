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
  ['A massage', 'A long hug'], ['Get lost together in a new city', 'Know every corner of our city together'], ['Talk all night', 'Cuddle all night in silence']];

export const NHIE_DROP = new Set(["Never have I ever stalked my partner's ex online.", "Never have I ever lied about how many people I've dated.", "Never have I ever had a crush on a friend's partner.",
  "Never have I ever said 'I love you' and not meant it.", "Never have I ever kissed someone I shouldn't have.", "Never have I ever snooped through someone's phone.",
  'Never have I ever thought about texting an ex.', "Never have I ever faked laughing at my partner's joke.", "Never have I ever been told I'm a bad kisser."]);
export const NHIE_MORE = [[0, 'Never have I ever smelled a piece of clothing because it reminded me of someone.'], [0, 'Never have I ever replayed a voice note just to hear the voice.'],
  [0, 'Never have I ever made a playlist for someone.'], [0, 'Never have I ever practised what I\'d say on a first date.'], [1, 'Never have I ever planned what I\'d wear just for my partner.'],
  [1, 'Never have I ever stayed up way too late just to keep talking.'], [1, 'Never have I ever kept a ticket or receipt from a date.'], [1, 'Never have I ever told a friend every detail of a date.'],
  [2, 'Never have I ever thought about kissing my partner in the middle of a serious conversation.'], [2, 'Never have I ever sent a text and then stared at the screen waiting.'],
  [2, 'Never have I ever wanted to say "I love you" before I actually did.'], [2, 'Never have I ever daydreamed about my partner so hard I missed my stop.']];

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
