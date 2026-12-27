let ac, out, timer, step = 0, muted = false;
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
  timer = setInterval(() => { const t = ac.currentTime + .03, n = LEAD[step % 32]; if (n) tone(hz(n), t, .13, .022); if (step % 2 === 0) tone(hz(BASS[(step / 2) % 16]), t, .2, .05, 'triangle'); step++; }, 150);
}
const seq = (notes, gap, len, vol, type) => notes.forEach((n, i) => tone(hz(n), ac.currentTime + i * gap, len, vol, type));
const FX = {
  pounce: () => tone(900, ac.currentTime, .12, .08, 'square', 1500), fish: () => tone(760, ac.currentTime, .07, .05, 'square', 1100), gold: () => seq([76, 81, 88], .06, .14, .07),
  loop: e => e.n ? seq([72, 76, 79, 84, 88, 91].slice(0, 2 + e.n), .055, .16, .08) : tone(300, ac.currentTime, .15, .06, 'triangle', 420),
  crash: () => { for (let i = 0; i < 5; i++) tone(300 + Math.random() * 1400, ac.currentTime + i * .035, .09, .07, 'sawtooth', 90); },
  swish: () => tone(260, ac.currentTime, .2, .09, 'triangle', 1300), hit: () => tone(700, ac.currentTime, .4, .1, 'sawtooth', 160),
  trip: () => seq([57, 50, 43], .06, .1, .09), bite: () => seq([50, 45], .07, .1, .09), empty: () => seq([64, 59], .08, .12, .05), nip: () => seq([72, 74, 76, 79, 81, 84, 88], .045, .12, .07),
  bonk: () => tone(180, ac.currentTime, .18, .12, 'square', 70), hide: () => tone(420, ac.currentTime, .1, .05, 'triangle', 240), box: () => tone(160, ac.currentTime, .12, .07, 'sawtooth', 80),
  win: () => seq([72, 76, 79, 84, 79, 84, 88], .1, .25, .08), lose: () => seq([67, 64, 60, 55], .16, .3, .08),
};
export function play(e) { if (ac && !muted) FX[e.type]?.(e); }
