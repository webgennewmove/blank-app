// Stop, Drop & Love · Spa room. Classic script: shares globals ($, api, state, route, play, haptic, toast, confetti, esc, setT, setH, audio, soundOn, store, addRoom, roomDot) with index.html.
// Breathe together: a shared session is only a server start time. Each phone computes the phase locally from it (+ server clock skew),
// so there is no polling: one request to start, one to say "done".
(() => {
  const css = `
#scSpa { text-align: center; }
#scSpa h2.spah { font: 700 30px/1.1 'Inter', sans-serif; letter-spacing: -.03em; margin: 6px 0 2px; }
#scSpa .spasub { color: var(--muted); font-size: 14px; margin: 0 0 16px; }
#scSpa .glass { text-align: left; }
#scSpa h3 { font: 700 19px/1.2 'Inter', sans-serif; letter-spacing: -.02em; margin: 0 0 4px; display: flex; align-items: center; gap: 8px; }
#scSpa .spap { color: var(--muted); font-size: 13.5px; line-height: 1.5; margin: 0 0 12px; }
#scSpa .spamins { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
#scSpa .spamins button, #scSpa .spasoft { min-height: 52px; border: 0; border-radius: 18px; cursor: pointer; color: var(--ink); font: 600 15px 'Inter', sans-serif;
  background: linear-gradient(170deg, rgba(255,143,184,.12), rgba(199,125,255,.1)); box-shadow: inset 0 0 0 1px rgba(255,143,184,.24); transition: transform .3s; }
#scSpa .spamins button small { display: block; font: 400 11px 'Inter', sans-serif; color: var(--muted); }
#scSpa .spamins button:active, #scSpa .spasoft:active { transform: scale(.96); }
#scSpa .spasoft { width: 100%; margin-top: 10px; }
#scSpa .spaopt { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; font-size: 13px; color: var(--muted); min-height: 44px; }
#scSpa .spaopt input { width: 22px; height: 22px; accent-color: #ff8fb8; }
#spaStage { position: relative; margin: 4px 0 0; padding: 18px 0 8px; text-align: center; }
#spaStage .orbw { position: relative; width: 240px; height: 240px; margin: 0 auto; display: grid; place-items: center; }
#spaStage .orb { position: absolute; inset: 0; border-radius: 50%; will-change: transform, opacity;
  background: radial-gradient(circle at 42% 38%, rgba(255,255,255,.85), rgba(255,143,184,.5) 22%, rgba(199,125,255,.34) 52%, rgba(199,125,255,0) 72%);
  filter: blur(2px); transform: scale(.45); }
#spaStage .halo { position: absolute; inset: -20px; border-radius: 50%; will-change: transform, opacity;
  background: radial-gradient(circle, rgba(255,143,184,.2), rgba(199,125,255,.1) 55%, transparent 70%); transform: scale(.5); }
#spaStage .ring { position: absolute; inset: 6px; border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
#spaStage .word { position: relative; font: 600 26px/1 'Inter', sans-serif; letter-spacing: -.02em; text-shadow: 0 2px 18px rgba(0,0,0,.6); transition: opacity .6s; }
#spaStage .count { position: relative; display: block; font: 300 13px 'Inter', sans-serif; color: var(--muted); margin-top: 6px; font-variant-numeric: tabular-nums; }
#spaStage .prompt { min-height: 96px; margin: 16px 8px 6px; font: italic 500 22px/1.35 'Cormorant Garamond', serif; transition: opacity .8s; }
#spaStage .meta { font-size: 12.5px; color: var(--muted); margin-top: 8px; display: flex; justify-content: center; gap: 14px; flex-wrap: wrap; }
#spaStage .meta i { display: inline-block; width: 9px; height: 9px; border-radius: 9px; background: rgba(255,255,255,.2); margin-right: 5px; vertical-align: -1px; }
#spaStage .meta i.on { background: #ff8fb8; box-shadow: 0 0 10px rgba(255,143,184,.9); }
#spaStage .bar2 { height: 4px; border-radius: 4px; background: rgba(255,255,255,.08); margin: 14px 24px 0; overflow: hidden; }
#spaStage .bar2 b { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #ff8fb8, #c77dff); }
#spaStage .spadone { margin: 14px auto 0; padding: 14px; border-radius: 18px; max-width: 320px; color: #10302f; background: linear-gradient(180deg, #d9fff1, #e4dcff); font-size: 14px; }
#spaStage .spadone b { display: block; font: 700 18px/1.3 'Inter', sans-serif; }
#spaInvite { margin: 0 0 14px; padding: 14px 16px; border-radius: 22px; text-align: left; display: flex; gap: 12px; align-items: center;
  background: linear-gradient(160deg, rgba(255,143,184,.14), rgba(199,125,255,.12)); box-shadow: inset 0 0 0 1px rgba(255,143,184,.32); animation: spaGlow 4s ease-in-out infinite; }
#spaInvite span { flex: 1; font-size: 14px; line-height: 1.4; } #spaInvite .em { flex: 0 0 auto; font-size: 28px; }
@keyframes spaGlow { 50% { box-shadow: inset 0 0 0 1px rgba(255,143,184,.55), 0 0 28px rgba(255,143,184,.25); } }
#scSpa .jarw { display: flex; align-items: center; gap: 14px; margin: 18px 0 12px; }
#scSpa .jar { position: relative; flex: 0 0 auto; width: 78px; height: 92px; border-radius: 22px 22px 28px 28px; background: linear-gradient(180deg, rgba(255,255,255,.14), rgba(255,255,255,.04));
  box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.28), inset 0 -18px 24px rgba(255,170,210,.12); display: grid; place-items: center; font-size: 13px; }
#scSpa .jar::before { content: ''; position: absolute; top: -9px; left: 14px; right: 14px; height: 12px; border-radius: 6px; background: linear-gradient(180deg, #f3d3a8, #b98a58); }
#scSpa .jar b { font: 300 30px/1 'Inter', sans-serif; color: var(--gold); display: block; text-align: center; } #scSpa .jar small { color: var(--muted); font-size: 10px; }
#scSpa .jar.shake { animation: spaShake .6s; }
@keyframes spaShake { 20% { transform: rotate(-6deg); } 40% { transform: rotate(5deg); } 60% { transform: rotate(-3deg); } 80% { transform: rotate(2deg); } }
#spaNote { margin: 12px 0 4px; padding: 18px 16px; border-radius: 22px; background: linear-gradient(170deg, #fff3e3, #ffd9e8); color: #3b0d22; font: italic 500 21px/1.35 'Cormorant Garamond', serif;
  box-shadow: 0 10px 30px rgba(0,0,0,.35); animation: spaUnfold .7s cubic-bezier(.3,1.4,.5,1); transform-origin: top; }
#spaNote small { display: block; font: 500 11px 'Inter', sans-serif; letter-spacing: .12em; text-transform: uppercase; color: #a0466f; margin-bottom: 6px; font-style: normal; }
@keyframes spaUnfold { from { transform: scaleY(.2) rotate(-2deg); opacity: 0; } }
#spaText { width: 100%; min-height: 84px; resize: vertical; margin-bottom: 8px; }
#scSpa .ideas { margin: 10px 0 2px; max-height: 128px; overflow-y: auto; }
#scSpa .ideas button { text-align: left; min-height: 36px; }
#spaHist { margin-top: 10px; display: grid; gap: 6px; } #spaHist div { font-size: 13.5px; line-height: 1.45; padding: 9px 12px; border-radius: 14px; background: rgba(0,0,0,.2); }
#scSpa .spaw { font-size: 12.5px; color: var(--muted); margin-top: 8px; }
@media (prefers-reduced-motion: reduce) { #spaInvite { animation: none; } #spaStage .orb, #spaStage .halo { transition: none; } }
`;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- content ----
  const SUGGEST = [
    'The way you hum when you think nobody is listening.', 'You make ordinary Tuesdays feel like a small holiday.', 'Your laugh when something catches you off guard is my favourite sound.',
    'You notice when I go quiet, and you never make it a big deal.', 'The face you make when food is really good.', 'You are the calmest place I know.',
    'I love how you say my name when you are half asleep.', 'You are brave in ways you never give yourself credit for.', 'The way you look at me across a room still gets me.',
    'You remember the tiny things I mention once.', 'Your hands. Just your hands. That is the compliment.', 'You make me want to be gentler with myself.',
    'You are ridiculously good at making me laugh when I am annoyed.', 'The way you care for people you love is so quietly fierce.', 'You smell like home.',
    'When you are excited about something, your whole face lights up.', 'You make hard days lighter just by being in them.', 'I trust you with the soft parts of me.',
    'You look unfairly good first thing in the morning.', 'You never make me feel silly for my feelings.', 'Your voice notes are the best part of my day.',
    'You are my favourite person to do nothing with.', 'The way you hold my hand like it is obvious.', 'You have the kindest eyes I have ever seen.',
    'You keep your promises, even the small ones.', 'I love watching you be good at something.', 'Your hugs fix things words cannot.',
    'You make me feel chosen, every single day.', 'You turn a messy kitchen into a date.', 'You are so much stronger than you think you are.',
    'I am proud of you. Not for anything. Just you.', 'You make me curious about the future.', 'The little dance you do when you win at anything.',
    'You are the reason I check my phone and smile.', 'I still get nervous-good when you text first.', 'You make kindness look effortless.',
  ];
  const WIND = [
    'Drop your shoulders away from your ears. Unclench your jaw.', 'Name one small thing from today you are glad happened.', 'Think of one moment today you wanted to tell them about.',
    'Feel the weight of your body sinking into the bed.', 'Picture their face when they laugh properly.', 'Breathe in for four. Let it go slowly, through your mouth.',
    'Let one worry go for tonight. It can wait until morning.', 'Say quietly: I am safe, I am loved, I am done for today.', 'Soften your forehead. Soften the space between your eyes.',
    'Remember the last time you held hands without thinking about it.', 'Thank your body for carrying you through today.', 'Imagine the two of you somewhere warm, with nowhere to be.',
    'Notice three sounds around you, then let them fade.', 'Send them one tiny wish for tomorrow, in your head.', 'Let your hands go heavy and open.',
    'Think of something they did this week that you never thanked them for.', 'Picture a slow morning together. Coffee, light, no alarms.', 'Breathe out longer than you breathe in. Twice more.',
    'Let today be finished. You did enough.', 'Remember how it felt the first time they made you laugh.', 'Wrap the blanket a little tighter. You are allowed to rest.',
    'Imagine their hand on your back, slow and warm.', 'Think of one thing you are looking forward to, together.', 'Let your tongue rest. Let your breath slow down by itself.',
    'Picture the light going soft in every room you love.', 'Forgive yourself for one thing from today.', 'Whisper goodnight to them, even if they are far away.',
    'Feel your heartbeat slow, a little more with each breath.', 'Remember a place where you both felt completely at ease.', 'Close your eyes. You can drift now. Goodnight. 🌙',
  ];
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const windFor = day => {   // 6 prompts for tonight, the same on both phones, closing with "drift" on the last
    let h = hash('wind' + day), pool = WIND.slice(0, -1), out = [];
    for (let i = 0; i < 5; i++) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; out.push(pool.splice(h % pool.length, 1)[0]); }
    return out.concat(WIND[WIND.length - 1]);
  };
  // breathing: inhale 4s, hold 2s, exhale 6s (5 calm breaths a minute)
  const PH = [['Breathe in', 4000], ['Hold', 2000], ['Breathe out', 6000]], CYC = 12000;
  const phaseAt = t => { let m = ((t % CYC) + CYC) % CYC; for (let i = 0; i < PH.length; i++) { if (m < PH[i][1]) return { i, p: m / PH[i][1], left: PH[i][1] - m }; m -= PH[i][1]; } return { i: 0, p: 0, left: 0 }; };
  const ease = x => .5 - Math.cos(Math.PI * x) / 2;

  // ---- clock ----
  let skew = 0, lastState = null;
  const sNow = () => Date.now() + skew;
  const syncClock = (serverNow, sentAt) => { if (!serverNow) return; const local = sentAt ? (sentAt + Date.now()) / 2 : Date.now(); skew = serverNow - local; };

  // ---- sound ----
  let toneOn = store.get('spaTone', '1') === '1';
  const tone = (f0, f1, dur) => {
    if (!soundOn || !toneOn) return; const a = audio(); if (!a || a.state !== 'running') return;
    try {
      const o = a.createOscillator(), g = a.createGain(), o2 = a.createOscillator(), t = a.currentTime;
      o.type = 'sine'; o2.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + dur); o2.frequency.setValueAtTime(f0 * 1.5, t); o2.frequency.linearRampToValueAtTime(f1 * 1.5, t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + Math.min(1.2, dur / 3)); g.gain.linearRampToValueAtTime(.035, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur);
      const g2 = a.createGain(); g2.gain.value = .3; o.connect(g); o2.connect(g2); g2.connect(g); g.connect(a.destination);
      o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + dur + .05);
    } catch (e) {}
  };
  const chime = () => tone(528, 528, 1.6);

  // ---- room ----
  const html = `
<h2 class="spah">Spa <span style="color:#ff8fb8">🧖</span></h2><p class="spasub">Slow down. Same breath, same pace, wherever you both are.</p>
<div id="spaInvite" hidden><span class="em">🫧</span><span id="spaInvT"></span><button class="btn small" id="spaJoin">Join</button></div>
<div class="glass" id="spaBreathe">
  <h3>🫧 Breathe together</h3>
  <div id="spaPick"><p class="spap">Start a session and both phones breathe in sync: in for four, hold for two, out for six.</p>
    <div class="spamins"><button data-m="1">1 min<small>a reset</small></button><button data-m="3">3 min<small>unwind</small></button><button data-m="5">5 min<small>melt</small></button></div>
    <label class="spaopt">Soft tone with each breath <input type="checkbox" id="spaTone"></label></div>
  <div id="spaStage" hidden>
    <div class="orbw"><div class="halo" id="spaHalo"></div><div class="orb" id="spaOrb"></div><div class="ring"></div><div><span class="word" id="spaWord">Settle in</span><span class="count" id="spaCount"></span></div></div>
    <div class="prompt" id="spaPrompt" hidden></div>
    <div class="bar2"><b id="spaBar"></b></div>
    <div class="meta" id="spaMeta"></div>
    <div id="spaEnd"></div>
    <button class="link" id="spaStop">End session</button>
  </div>
</div>
<div class="glass" id="spaJar">
  <h3>🫙 Compliment jar</h3>
  <div class="jarw"><div class="jar" id="spaJarV"><div><b id="spaUnread">0</b><small>for you</small></div></div>
    <div><p class="spap" id="spaJarP" style="margin:0 0 8px"></p><button class="btn small" id="spaDraw">Draw one</button></div></div>
  <div id="spaNoteW"></div>
  <textarea class="field" id="spaText" maxlength="240" placeholder="Something true and specific about them…"></textarea>
  <button class="btn wide" id="spaDrop">Drop it in their jar</button>
  <div class="spaw" id="spaWait"></div>
  <div class="ideas" id="spaIdeas"></div>
  <div id="spaHist"></div>
</div>
<div class="glass" id="spaWind">
  <h3>🌙 Wind-down</h3>
  <p class="spap">Sixty seconds of bedtime prompts, the same six for you both tonight. Lie down, start it together, let the day go.</p>
  <button class="spasoft" id="spaWindGo">Start tonight's wind-down together</button>
</div>`;

  let raf = 0, cur = null, lastPh = -1, lastPr = -1, posted = null, invitedFor = null, nav = 0;
  const S = () => (state && state.rooms && state.rooms.spa) || null;
  const pname = () => (state && state.partner && state.partner.name) || 'Your partner';

  function frame() {
    raf = 0; if (!cur || !ROOMS.spa.isOpen || document.hidden) return;
    const t = sNow(), X = cur, el = t - X.start, tot = X.end - X.start;
    const word = $('spaWord'), cnt = $('spaCount'), orb = $('spaOrb'), halo = $('spaHalo');
    $('spaBar').style.width = Math.max(0, Math.min(100, el / tot * 100)).toFixed(2) + '%';
    if (el < 0) { setT(word, 'Settle in'); setT(cnt, 'starting in ' + Math.ceil(-el / 1000)); orb.style.transform = 'scale(.45)'; orb.style.opacity = .7; halo.style.opacity = .4; }
    else if (el >= tot) { finish(); return; }
    else if (X.kind === 'wind') {
      const k = Math.min(5, Math.floor(el / 10000)), P = $('spaPrompt'), breathe = phaseAt(el);
      if (k !== lastPr) { lastPr = k; P.style.opacity = 0; setTimeout(() => { setT(P, windFor(today())[k]); P.style.opacity = 1; }, lastPr === 0 ? 0 : 500); if (k) { haptic(12); chime(); } }
      setT(word, k === 5 ? 'Goodnight' : 'Rest'); setT(cnt, Math.ceil((tot - el) / 1000) + 's');
      const s = breathe.i === 0 ? .55 + .2 * ease(breathe.p) : breathe.i === 1 ? .75 : .75 - .2 * ease(breathe.p);
      orb.style.transform = still() ? 'scale(.65)' : `scale(${s.toFixed(4)})`; orb.style.opacity = .55;
    } else {
      const ph = phaseAt(el), s = ph.i === 0 ? .45 + .55 * ease(ph.p) : ph.i === 1 ? 1 : 1 - .55 * ease(ph.p);
      if (ph.i !== lastPh) {
        lastPh = ph.i; document.body.dataset.spaPhase = ph.i + ':' + Math.floor(el / CYC);
        haptic(ph.i === 1 ? 8 : 16);
        if (ph.i === 0) tone(174, 262, 4); else if (ph.i === 2) tone(262, 174, 6);
      }
      setT(word, PH[ph.i][0]); setT(cnt, Math.ceil(ph.left / 1000) + '');
      if (still()) { orb.style.transform = 'scale(.75)'; orb.style.opacity = (.45 + .55 * (s - .45) / .55).toFixed(3); halo.style.opacity = .5; }
      else { orb.style.transform = `scale(${s.toFixed(4)})`; orb.style.opacity = 1; halo.style.transform = `scale(${(.5 + .6 * s).toFixed(4)})`; halo.style.opacity = (.3 + .6 * s).toFixed(3); }
    }
    raf = requestAnimationFrame(frame);
  }
  const loop = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const stopLoop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };

  async function finish() {
    const X = cur; if (!X) return;
    setT($('spaWord'), X.kind === 'wind' ? 'Goodnight' : 'Well done'); setT($('spaCount'), ''); $('spaOrb').style.transform = 'scale(.7)'; $('spaBar').style.width = '100%';
    if (posted === X.id) return; posted = X.id; chime(); haptic([10, 60, 10]);
    const r = await api('/r/spa/done', { id: X.id });
    if (r.ok && r.reward) { play('win'); confetti(40); toast('🌱 Breathed together: the garden grew and you both earned 10 points'); }
    route();
  }

  function drawStage(s) {
    const X = s && s.sess, live = X && sNow() < X.end + 60000, stage = $('spaStage');
    if (!live || !ROOMS.spa.isOpen) { cur = null; stopLoop(); stage.hidden = true; $('spaPick').hidden = false; delete document.body.dataset.spaPhase; return; }
    if (!cur || cur.id !== X.id) { lastPh = -1; lastPr = -1; }
    cur = X; stage.hidden = false; $('spaPick').hidden = true;
    // a running wind-down sits in the breathe card's stage too, so both rituals share one synced view
    $('spaPrompt').hidden = X.kind !== 'wind';
    const nm = pname();
    setH($('spaMeta'), `<span><i class="${X.done.me || sNow() >= X.start ? 'on' : ''}"></i>You</span><span><i class="${X.done.them ? 'on' : ''}"></i>${esc(nm)}${X.done.them ? ' finished' : ''}</span>
      <span>${X.kind === 'wind' ? 'wind-down' : X.mins + ' min'}</span>`);
    const done = sNow() >= X.end;
    setH($('spaEnd'), done ? (X.done.me && X.done.them ? `<div class="spadone"><b>${X.rewarded ? 'You breathed as one 🌱' : 'Together, again 🤍'}</b>${X.rewarded ? 'The garden grew and you each got 10 points.' : 'Today’s spa reward is already in the garden. The calm is the prize.'}</div>`
      : `<div class="spadone"><b>Done 🤍</b>${X.done.them ? '' : 'Waiting for ' + esc(nm) + ' to finish theirs.'}</div>`) : '');
    $('spaStop').textContent = done ? 'Back to the spa' : 'End session';
    if (done && !raf) finish(); else loop();
  }

  function drawJar(s) {
    const J = (s && s.jar) || { unread: 0, waiting: 0, drawn: [], sent: 0 }, nm = pname();
    setT($('spaUnread'), J.unread);
    setT($('spaJarP'), J.unread ? `${nm} left ${J.unread === 1 ? 'a compliment' : J.unread + ' compliments'} for you. Draw one at a time; save some for a grey day.` : `Your jar is empty for now. Fill theirs: they draw one whenever they need it.`);
    $('spaDraw').disabled = !J.unread;
    setT($('spaWait'), J.waiting ? `${J.waiting} of yours still waiting in ${nm}’s jar.` : J.sent ? `${nm} has read everything you dropped. 💗` : '');
    setH($('spaHist'), J.drawn.length ? `<p class="spap" style="margin:4px 0 2px">Drawn before</p>` + J.drawn.slice(0, 8).map(x => `<div>${esc(x.text)}</div>`).join('') : '');
  }

  function home(s) {
    const R = s.rooms && s.rooms.spa; if (!R) { roomDot('spa', false); return; }
    syncLocal(s);
    const X = R.sess, inviting = X && !X.mine && !X.done.me && sNow() < X.end;
    roomDot('spa', !!(R.jar && R.jar.unread) || !!inviting);
    const inv = $('spaInvite');
    inv.hidden = !(inviting && !(cur && cur.id === X.id));
    if (inviting) {
      setT($('spaInvT'), X.kind === 'wind' ? `${pname()} is winding down for bed. Lie down with them?` : `${pname()} started ${X.mins} minute${X.mins > 1 ? 's' : ''} of breathing. Join in, in sync.`);
      if (invitedFor !== X.id && !ROOMS.spa.isOpen) { invitedFor = X.id; toast(X.kind === 'wind' ? `🌙 ${pname()} invites you to wind down. Open the Spa.` : `🫧 ${pname()} invites you to breathe together. Open the Spa.`); }
    }
  }
  function syncLocal(s) { if (s !== lastState) { lastState = s; if (s.now) syncClock(s.now, s.__sentAt); } }

  let joined = null, dismissed = null;
  function draw(s) {
    syncLocal(s);
    const R = s.rooms && s.rooms.spa; if (!R) return;
    const X = R.sess;
    // my own session, or one I joined, plays; a partner's running session waits behind the invite until I tap Join
    const showS = X && dismissed !== X.id && (X.mine || joined === X.id || X.done.me || sNow() >= X.end) ? R : { ...R, sess: null };
    drawStage(showS); drawJar(R);
    $('spaInvite').hidden = !(X && !X.mine && dismissed !== X.id && joined !== X.id && !X.done.me && sNow() < X.end);
  }

  addRoom({ key: 'spa', name: 'Spa', sub: 'Breathe & unwind', emoji: '🧖', hue: 185, html,
    onOpen() { $('spaTone').checked = toneOn; },
    onClose() { stopLoop(); cur = null; delete document.body.dataset.spaPhase; },
    draw, home });

  $('spaIdeas').innerHTML = SUGGEST.map((x, i) => `<button data-i="${i}">${esc(x)}</button>`).join('');
  $('spaIdeas').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; play('tap', .5); $('spaText').value = SUGGEST[+b.dataset.i]; $('spaText').focus(); });
  $('spaTone').addEventListener('change', () => { toneOn = $('spaTone').checked; store.set('spaTone', toneOn ? '1' : '0'); if (toneOn) { audio(); tone(262, 262, 1.2); } });

  async function start(kind, mins) {
    audio(); const sent = Date.now();
    const r = await api('/r/spa/start', { kind, mins });
    if (r.error === 'busy') { toast('A session is already running. Join that one 🫧'); if (r.sess) joined = r.sess.id; return route(); }
    if (!r.ok) return toast('Could not start just now. Try again in a moment.');
    syncClock(r.now, sent); joined = r.sess.id; play('reveal', .4);
    if (kind === 'wind') $('scSpa').scrollTop = 0;
    $('over').scrollTop = 0; route();
  }
  $('spaPick').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) start('breathe', +b.dataset.m); });
  $('spaWindGo').addEventListener('click', () => start('wind', 1));
  $('spaJoin').addEventListener('click', () => { const R = S(); if (!R || !R.sess) return; audio(); joined = R.sess.id; play('reveal', .4); $('over').scrollTop = 0; draw(state); });
  $('spaStop').addEventListener('click', async () => {
    const X = cur; if (!X) return; stopLoop(); cur = null;
    if (sNow() < X.end && X.mine) await api('/r/spa/stop', { id: X.id });
    joined = null; dismissed = X.id; if (sNow() >= X.end) posted = X.id; if (state && state.rooms && state.rooms.spa) state.rooms.spa.sess = null; draw(state); route();
  });
  $('spaDrop').addEventListener('click', async () => {
    const t = $('spaText').value.trim(); if (t.length < 3) { toast('Say a little more 💗'); return; }
    $('spaDrop').disabled = true; const r = await api('/r/spa/jar/drop', { text: t }); $('spaDrop').disabled = false;
    if (!r.ok) return toast(r.error === 'full' ? 'Their jar is overflowing. Let them catch up 🫙' : 'Could not drop it in. Try again.');
    $('spaText').value = ''; play('coin', .5); haptic(12); const j = $('spaJarV'); j.classList.remove('shake'); void j.offsetWidth; if (!still()) j.classList.add('shake');
    toast(`Dropped in ${pname()}’s jar 🫙`); route();
  });
  $('spaDraw').addEventListener('click', async () => {
    $('spaDraw').disabled = true; const r = await api('/r/spa/jar/draw', {});
    if (!r.ok) { toast('The jar is empty right now.'); return route(); }
    play('reveal', .6); haptic([8, 40, 8]);
    $('spaNoteW').innerHTML = `<div id="spaNote"><small>From ${esc(pname())}</small>${esc(r.text)}</div>`;
    route();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && cur) loop(); });
})();
