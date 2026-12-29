import { TUNES, band } from './music.js';

// Everything is made here from simple waves. Music and sounds each have their own volume, and a soft limiter keeps them from distorting together.
const VOLUME = { music: .42, sound: 1.3 }, on = { music: true, sound: true };
const AHEAD = .15; // seconds of music queued in advance, so a busy moment on screen never makes it stumble
let ac, out = {}, hiss, wave;
const hz = n => 440 * 2 ** ((n - 69) / 12);

// Browsers allow sound only after a click or a key, so this is called on each of those until it works.
export function unlock() {
  try {
    if (!ac) {
      ac = new AudioContext();
      const limit = ac.createDynamicsCompressor(); limit.threshold.value = -8; limit.ratio.value = 12; limit.attack.value = .003; limit.release.value = .15; limit.connect(ac.destination);
      for (const k in VOLUME) { out[k] = ac.createGain(); out[k].gain.value = on[k] ? VOLUME[k] : 0; out[k].connect(limit); }
      const b = hiss = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      // the lead: the pulse wave of an old game console, with its sharpest overtones taken off
      const over = Array.from({ length: 14 }, (_, n) => (n ? 2 / (n * Math.PI) * Math.sin(n * Math.PI * .25) * Math.exp(-n / 8) : 0));
      wave = ac.createPeriodicWave(new Float32Array(over), new Float32Array(14));
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
    if (song.name && !song.gain && !song.still) start();
  } catch { ac = null; }
}
export function turn(k, v) { on[k] = v; if (ac) out[k].gain.setTargetAtTime(v ? VOLUME[k] : 0, ac.currentTime, .02); }

// One note: it slides from f to `to` if that is given, starts softly enough not to click, and dies away.
function tone(f, at, len, vol, type = 'square', to, into = out.sound) {
  const o = ac.createOscillator(), g = ac.createGain();
  if (type === 'lead') o.setPeriodicWave(wave); else o.type = type;
  o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .004); g.gain.exponentialRampToValueAtTime(.001, at + len);
  o.connect(g).connect(into); o.start(at); o.stop(at + len);
  return o;
}
// A puff of noise around one pitch: drums, crunches.
function puff(f, at, len, vol, kind = 'bandpass', into = out.sound) {
  const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = hiss; q.type = kind; q.frequency.value = f; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len);
  s.connect(q).connect(g).connect(into); s.start(at, Math.random() * .2); s.stop(at + len);
}

// Music. A song waits (name set, no gain) until sound is allowed. After a pause it goes on from the start of the bar it was in.
const song = { name: '', last: '', gain: null, still: false, notes: [], next: 0, from: 0, at: 0, timer: 0 }, ready = {};
const BAND = {
  lead(n, at, len, to) { // holds its note, and long notes tremble a little
    const o = ac.createOscillator(), g = ac.createGain(), end = at + Math.max(.09, len * .92), vol = .13;
    o.setPeriodicWave(wave); o.frequency.value = hz(n);
    if (len > .4) { const wob = ac.createOscillator(), deep = ac.createGain(); wob.frequency.value = 5.5; deep.gain.setValueAtTime(0, at + .18); deep.gain.linearRampToValueAtTime(12, at + .4); wob.connect(deep).connect(o.detune); wob.start(at); wob.stop(end); }
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .008); g.gain.exponentialRampToValueAtTime(vol * .55, at + .12); g.gain.setValueAtTime(vol * .55, Math.max(at + .12, end - .04)); g.gain.linearRampToValueAtTime(0, Math.max(at + .16, end));
    o.connect(g).connect(to); o.start(at); o.stop(Math.max(at + .16, end));
  },
  chords: (n, at, len, to) => tone(hz(n), at, Math.max(.07, Math.min(.22, len * 1.1)), .04, 'lead', 0, to),
  bass: (n, at, len, to) => tone(hz(n), at, Math.max(.09, Math.min(.4, len * 1.1)), .22, 'triangle', 0, to),
  kick: (n, at, len, to) => tone(170, at, .12, .34, 'sine', 48, to),
  snare: (n, at, len, to) => { puff(1900, at, .1, .16, 'bandpass', to); tone(240, at, .06, .09, 'triangle', 130, to); },
  hat: (n, at, len, to) => puff(8000, at, .035, .035, 'highpass', to), crash: (n, at, len, to) => puff(6000, at, .4, .04, 'highpass', to),
};
function queue() {
  const { tune, gain, notes } = song, until = ac.currentTime + AHEAD;
  if (ac.state !== 'running') return;
  for (;;) {
    if (song.next === notes.length) { song.next = 0; song.from += tune.length; }
    const e = notes[song.next], at = song.from + e.t;
    if (at > until) return;
    song.next++;
    if (at > ac.currentTime - .05) BAND[e.v](e.n, Math.max(at, ac.currentTime), e.len, gain); // whatever a sleeping page missed is left out
  }
}
function start() {
  song.tune = ready[song.name] ??= band(TUNES[song.name]);
  song.notes = song.tune.notes; song.next = song.notes.findIndex(e => e.t >= song.at - .001); song.from = ac.currentTime + .06 - song.at;
  song.gain = ac.createGain(); song.gain.connect(out.music); queue();
  song.timer = setInterval(queue, 25);
}
function stop() {
  if (!song.gain) return;
  const { gain, tune } = song, played = ac.currentTime - song.from; // up to a bar is heard again
  clearInterval(song.timer); song.at = Math.max(0, Math.floor(played / tune.bar) * tune.bar) % tune.length; song.gain = null;
  gain.gain.setTargetAtTime(0, ac.currentTime, .025); setTimeout(() => gain.disconnect(), 400);
}
// Plays a tune from TUNES, or nothing. The tune that is already playing just goes on, unless it should start over.
export function music(name, over = false) {
  if (name !== song.name || over) stop();
  if (name && (name !== song.last || over)) { song.at = 0; song.still = false; song.last = name; }
  song.name = name || '';
  if (name && ac && !song.gain && !song.still) start();
}
// While a lost life plays out the music is still, even if the room is paused in between.
function still(v) { song.still = v; if (v) stop(); else if (song.name && !song.gain) start(); }

// Mimi's catches. Each kind has a voice of its own and ends in a chime. The chime is always the same, in the key of the tune.
const STEPS = [0, 2, 4, 7, 9, 12, 14];
const step = k => { const r = TUNES[song.last]?.root ?? 72; return hz(r + (r < 70 ? 12 : 0) + STEPS[k]); };
const bell = (f, at, len, vol) => { tone(f, at, len, vol, 'triangle'); tone(f * 2, at, len * .6, vol * .35, 'sine'); };
const chime = at => { bell(step(0), at, .16, .16); bell(step(2), at + .075, .32, .16); };
export const CATCH = {
  fish: at => { tone(280, at, .07, .2, 'sine', 640); tone(420, at + .05, .07, .16, 'sine', 980); bell(step(0), at + .09, .18, .18); }, // bloop, out of the water
  bell: at => { for (const [t, f] of [[0, 2960], [.045, 3520], [.09, 2960]]) tone(f, at + t, .05, .07, 'sine'); bell(step(0), at + .11, .18, .18); }, // a jingle inside the ball
  chick: at => { for (let i = 0; i < 3; i++) puff(2600, at + i * .04, .02, .22); tone(1150, at + .12, .08, .12, 'triangle', 1650); chime(at + .2); }, // three ticks of clockwork and a peep
  pigeon: at => { // coo-coo, with a roll in the throat
    for (const [t, f, to, len] of [[0, 430, 560, .12], [.13, 540, 390, .2]]) { const o = tone(f, at + t, len, .24, 'triangle', to), wob = ac.createOscillator(), deep = ac.createGain(); wob.frequency.value = 26; deep.gain.value = 22; wob.connect(deep).connect(o.frequency); wob.start(at + t); wob.stop(at + t + len); }
    chime(at + .29);
  },
  frog: at => { for (const [t, n, f] of [[0, 4, 190], [.11, 5, 260]]) for (let i = 0; i < n; i++) tone(f + i * 14, at + t + i * .021, .03, .2, 'lead', f * 1.5); chime(at + .24); }, // rib-bit: two quick rattles
  dot: at => { for (let i = 0; i < 5; i++) tone(step(i + 2) * 2, at + i * .032, .11, .055, 'sine'); chime(at + .15); },
  mouse: at => { tone(1500, at, .06, .09, 'triangle', 2500); tone(1900, at + .07, .07, .09, 'triangle', 2700); chime(at + .15); },
};
// A cat's yowl, shaped after recordings: the pitch arches up and sags, while two resonances rise as the mouth opens and sink as it shuts.
function yowl() {
  const at = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), wob = ac.createOscillator(), depth = ac.createGain();
  const glide = (p, points) => points.forEach(([t, v], i) => (i ? p.linearRampToValueAtTime(v, at + t) : p.setValueAtTime(v, at)));
  o.type = 'sawtooth'; glide(o.frequency, [[0, 410], [.06, 530], [.17, 620], [.3, 585], [.45, 480], [.6, 360]]);
  wob.frequency.value = 9; glide(depth.gain, [[0, 0], [.18, 6], [.48, 14]]); wob.connect(depth).connect(o.frequency);
  glide(g.gain, [[0, 0], [.04, .1], [.14, .2], [.32, .18], [.48, .09], [.6, 0]]);
  for (const [q, vol, points] of [[4, .5, [[0, 700], [.12, 1250], [.33, 1200], [.6, 700]]], [5, 1.5, [[0, 1100], [.12, 2100], [.3, 1900], [.6, 950]]]]) {
    const f = ac.createBiquadFilter(), v = ac.createGain();
    f.type = 'bandpass'; f.Q.value = q; glide(f.frequency, points); v.gain.value = vol; o.connect(f).connect(v).connect(g);
  }
  g.connect(out.sound); for (const n of [o, wob]) { n.start(at); n.stop(at + .6); }
}
const seq = (notes, gap, len, vol, type, wait = 0) => notes.forEach((n, i) => tone(hz(n), ac.currentTime + wait + i * gap, len, vol, type));
const torn = n => { for (let i = 0; i < n; i++) puff(1500 - i * 130, ac.currentTime + i * .03, .035, .24); }; // cardboard ripping
const AFTER = .3; // jingles let the chime of the last catch ring first
const FX = {
  treat: e => CATCH[e.kind](ac.currentTime), pounce: e => CATCH[e.kind](ac.currentTime),
  // the bowl: three crunches, then a happy run. A heart that comes back adds a warm bell.
  bowl: () => { for (let i = 0; i < 3; i++) puff(1300 + i * 250, ac.currentTime + i * .085, .06, .4); seq([76, 79, 84, 88], .06, .2, .14, 'lead', .27); },
  heal: () => [72, 76, 79].forEach(n => bell(hz(n), ac.currentTime + .56, .8, .08)),
  nip: () => [72, 76, 74, 79, 76, 84, 79, 88, 84, 91].forEach((n, i) => tone(hz(n), ac.currentTime + i * .045, .13, .12, 'lead', hz(n + 1))), // giddy: every note slides up a little
  swish: () => tone(260, ac.currentTime, .2, .09, 'triangle', 1300), ghost: () => seq([76, 81, 86], .13, .5, .035, 'sine'),
  hit: yowl,
  // boxes: a soft thump on the floor, each one of a row a little higher than the one before. Taken back, the flaps fold in: flap-flap
  lay: e => { tone(hz(57 + e.n * 2), ac.currentTime, .07, .12, 'triangle', hz(50 + e.n * 2)); puff(620 + e.n * 45, ac.currentTime, .035, .14); },
  wind: () => { for (const [t, f] of [[0, 1100], [.055, 800]]) puff(f, ac.currentTime + t, .045, .26); tone(420, ac.currentTime, .13, .07, 'triangle', 210); }, dud: () => tone(150, ac.currentTime, .06, .07, 'triangle'),
  // dogs and boxes: a low growl first, then one box torn open, a whole row, or everything around
  warn: () => tone(95, ac.currentTime, .35, .12, 'triangle', 130), burst: () => { torn(3); seq([50, 57], .05, .1, .09); }, rip: () => { torn(7); seq([62, 58, 54, 50], .04, .09, .08); },
  smash: () => { for (const t of [0, .13]) { tone(330, ac.currentTime + t, .09, .16, 'triangle', 150); puff(900, ac.currentTime + t, .07, .3); } tone(140, ac.currentTime + .13, .3, .13, 'triangle', 45); }, // the shepherd's woof-woof
  scratch: () => { for (const t of [0, .06]) puff(1700, ac.currentTime + t, .04, .22); }, thud: () => tone(120, ac.currentTime, .12, .13, 'triangle', 55),
  // the terrier: quick digging, a rumble where it is about to come up, and out it pops
  dig: () => { for (let i = 0; i < 5; i++) puff(700 + i % 2 * 300, ac.currentTime + i * .1, .06, .25); }, rumble: () => { for (let i = 0; i < 5; i++) tone(80 + i * 6, ac.currentTime + i * .14, .1, .13, 'triangle', 60); }, pop: () => tone(240, ac.currentTime, .1, .13, 'triangle', 620),
  // the campfire: a box puts it out with a hiss, it crackles among the embers, flares up again, and burns the box on it. The vent: a blast of air, then the flap of the box as it falls flat
  hiss: () => { puff(5200, ac.currentTime, .3, .2); puff(3600, ac.currentTime + .08, .3, .12); }, crackle: () => { for (const [t, f] of [[0, 2600], [.09, 1900], [.14, 3000], [.27, 2200], [.4, 2700]]) puff(f, ac.currentTime + t, .02, .24); },
  flare: () => { puff(620, ac.currentTime, .28, .26); tone(110, ac.currentTime, .26, .1, 'triangle', 240); }, scorch: () => torn(6),
  blast: () => { puff(1500, ac.currentTime, .12, .3); puff(850, ac.currentTime + .05, .3, .32); tone(170, ac.currentTime, .2, .1, 'triangle', 520); for (const [t, f] of [[.5, 1000], [.57, 620]]) puff(f, ac.currentTime + t, .05, .26); },
  bonk: () => tone(180, ac.currentTime, .18, .12, 'square', 70),
  spot: () => seq([57, 62], .09, .12, .07), scent: () => seq([55, 60], .14, .3, .05), // the greyhound's yip, and the beagle's howl
  wave: e => { if (e.n) seq([67, 72, 76, 79], .075, .18, .13, 'lead', AFTER); },
  win: () => { seq([67, 64, 67, 72, 76, 74, 76, 79], .11, .24, .16, 'lead', AFTER); seq([48, 52, 55, 60], .22, .3, .16, 'triangle', AFTER); for (const n of [72, 76, 79, 84]) bell(hz(n), ac.currentTime + AFTER + .9, .9, .06); }, // Mimi's call, all the way up
  lose: () => { seq([67, 64, 67, 60], .2, .4, .13, 'lead'); seq([48, 43], .4, .5, .16, 'triangle'); }, // her call again, but it sinks
  tick: () => tone(660, ac.currentTime, .05, .1, 'triangle', 880),
};
export function play(e) {
  if (!ac) return;
  if (e.type === 'hit') still(true); else if (e.type === 'back') still(false);
  if (on.sound) FX[e.type]?.(e);
}
