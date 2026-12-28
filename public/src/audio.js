let ac, out, timer, step = 0, muted = false, hush = 0;
const LEAD = [76, 0, 79, 0, 81, 79, 76, 0, 74, 0, 76, 79, 76, 0, 0, 0, 72, 0, 76, 0, 79, 76, 74, 0, 71, 0, 74, 76, 74, 0, 0, 0];
const BASS = [48, 55, 52, 55, 45, 52, 48, 52, 53, 60, 57, 60, 43, 50, 47, 50];
const hz = n => 440 * 2 ** ((n - 69) / 12);
function tone(f, at, len, vol, type = 'square', to) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len);
  o.connect(g).connect(out); o.start(at); o.stop(at + len);
}
export function unlock() { try { ac ??= new AudioContext(); if (!out) { out = ac.createGain(); out.connect(ac.destination); out.gain.value = muted ? 0 : 1; } ac.resume().catch(() => {}); } catch { ac = null; } }
export function mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 1; }
export function music(on) {
  clearInterval(timer); if (!on || !ac) return;
  timer = setInterval(() => { if (ac.currentTime < hush) return; const t = ac.currentTime + .03, n = LEAD[step % 32]; if (n) tone(hz(n), t, .13, .022); if (step % 2 === 0) tone(hz(BASS[(step / 2) % 16]), t, .2, .05, 'triangle'); step++; }, 150);
}
// A cat's yowl, shaped after recordings: the pitch arches up and sags, while two resonances rise as the mouth opens and sink as it shuts.
function yowl() {
  const at = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), wob = ac.createOscillator(), depth = ac.createGain();
  const glide = (p, points) => points.forEach(([t, v], i) => (i ? p.linearRampToValueAtTime(v, at + t) : p.setValueAtTime(v, at)));
  hush = at + 1.8; // the music holds its breath until Mimi is back
  o.type = 'sawtooth'; glide(o.frequency, [[0, 410], [.06, 530], [.17, 620], [.3, 585], [.45, 480], [.6, 360]]);
  wob.frequency.value = 9; glide(depth.gain, [[0, 0], [.18, 6], [.48, 14]]); wob.connect(depth).connect(o.frequency);
  glide(g.gain, [[0, 0], [.04, .1], [.14, .2], [.32, .18], [.48, .09], [.6, 0]]);
  for (const [q, vol, points] of [[4, .5, [[0, 700], [.12, 1250], [.33, 1200], [.6, 700]]], [5, 1.5, [[0, 1100], [.12, 2100], [.3, 1900], [.6, 950]]]]) {
    const f = ac.createBiquadFilter(), v = ac.createGain();
    f.type = 'bandpass'; f.Q.value = q; glide(f.frequency, points); v.gain.value = vol; o.connect(f).connect(v).connect(g);
  }
  g.connect(out); for (const n of [o, wob]) { n.start(at); n.stop(at + .6); }
}
const seq = (notes, gap, len, vol, type) => notes.forEach((n, i) => tone(hz(n), ac.currentTime + i * gap, len, vol, type));
const FX = {
  pounce: () => tone(900, ac.currentTime, .12, .08, 'square', 1500), treat: () => tone(760, ac.currentTime, .07, .05, 'square', 1100), bowl: () => seq([76, 81, 88], .06, .14, .07),
  swish: () => tone(260, ac.currentTime, .2, .09, 'triangle', 1300), hit: yowl, ghost: () => seq([76, 81, 86], .13, .5, .035, 'sine'),
  // each ball of a row pops a little higher than the one before
  ball: e => tone(hz(62 + e.n * 2), ac.currentTime, .06, .07, 'triangle', hz(69 + e.n * 2)), wind: () => tone(700, ac.currentTime, .16, .07, 'triangle', 260), dud: () => tone(150, ac.currentTime, .06, .05, 'triangle'),
  // dogs and yarn: a low growl first, then one ball gone, a whole row, or everything around
  warn: () => tone(95, ac.currentTime, .35, .09, 'triangle', 130), burst: () => seq([50, 57], .05, .1, .09), rip: () => seq([62, 58, 54, 50], .04, .09, .08), smash: () => tone(140, ac.currentTime, .3, .13, 'triangle', 45),
  bite: () => seq([50, 45], .07, .1, .09), nip: () => seq([72, 74, 76, 79, 81, 84, 88], .045, .12, .07),
  bonk: () => tone(180, ac.currentTime, .18, .12, 'square', 70), hide: () => tone(420, ac.currentTime, .1, .05, 'triangle', 240), box: () => tone(160, ac.currentTime, .12, .07, 'sawtooth', 80),
  wave: e => { if (e.n) seq([72, 79, 84], .07, .14, .07); },
  spot: () => seq([57, 62], .09, .12, .07), // the puppy's yip
  win: () => seq([72, 76, 79, 84, 79, 84, 88], .1, .25, .08), lose: () => seq([67, 64, 60, 55], .16, .3, .08),
};
export function play(e) { if (ac && !muted) FX[e.type]?.(e); }
