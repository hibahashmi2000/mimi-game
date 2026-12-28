// The tunes, written as text, and band(), which turns one into timed notes. Nothing here makes a sound, so it can be tested without a browser.
//   A bar is one word per step: 1 to 7 is a note of the scale, ' an octave up, # or b half a tone up or down, - holds the note, . is silence, 5+6 is two quick notes.
//   A chord is the scale step it stands on, # makes it major and b minor. Two chords in one bar are written 4/5.
//   bass: 1 root, 5 fifth, 8 octave. chords: 1 to 3, the chord's notes from low to high. Drums: x is a hit.
// Every tune opens with Mimi's own call, 5 3 5 1', in its own rhythm, so they all sound like one family.
const SCALE = [0, 2, 4, 5, 7, 9, 11];
export const TUNES = {
  menu: { root: 67, bpm: 98, beats: 4, bass: '1...5...', chords: '1.2.3.2.', hat: '..x...x.', form: 'a b c d', parts: {
    a: ['1 | 6 | 4 | 5', "5 - 3 5 1' - - . | 6 - 5 3 5 - - . | 4 - 4 5 6 - 4 . | 5 - - 3 2 - - ."],
    b: ['1 | 3 | 4/4b | 1', "5 - 3 5 1' - - . | 7 - 5 7 2' - - . | 1' - 6 4 6b - 1' . | 1' - 5 3 1 - - ."],
    c: ['4 | 1 | 2 | 5', "6 - 1' 6 4 - - . | 5 - 1' 5 3 - - . | 4 - 6 4 2 - 4 . | 5 - 6 7 2' - - ."],
    d: ['4 | 3 | 2/5 | 1', "1' - 6 1' 4' - - . | 3' - 2' . 7 - - . | 2' 1' 6 4 5 - 7 . | 1' - - - . . . ."] } },
  kitchen: { root: 72, bpm: 138, beats: 4, bass: '1.5.1.5.', chords: '.2.3.2.3', kick: 'x...x...', snare: '..x...x.', hat: '.x.x.x.x', form: 'a b c d', parts: {
    a: ['1 | 6 | 4 | 5', "5 . 3 5 1' - 5 . | 6 . 5 3 1 - . 3 | 4 . 4 5 6 - 1' . | 5 - 2 3 2 - . ."],
    b: ['1 | 6 | 4/5 | 1', "5 . 3 5 1' - 5 . | 6 . 1' 7 6 - 5 . | 4 5 6 1' 7 . 2' . | 1' . 5 . 1' - . ."],
    c: ['4 | 3 | 2 | 5', "6 - 4 6 1' - 6 . | 5 - 3 5 7 - 5 . | 4 3 2 4 6 - 4 . | 5 . 5+6 7 2' - . ."],
    d: ['4 | 4b | 1/6 | 2/5', "1' . 6 . 4 . 6 . | 1' . 6b . 4 . 6b . | 5 . 3 5 1' . 3' . | 2' 1' 6 4 5 - . ."] } },
  living: { root: 67, bpm: 126, beats: 4, swing: .3, bass: '1.5.8.5.', chords: '..23..23', kick: 'x...x...', snare: '..x...x.', hat: 'x.xxx.xx', form: 'a b c d', parts: {
    a: ['1 | 4 | 1 | 5', "5 3 5 1' . 5 . 3 | 4 6 1' 6 . 4 . . | 5 3 5 1' . 3' . 1' | 2' . 7 . 5 - . ."],
    b: ['1 | 4 | 2#/5 | 1', "5 3 5 1' . 5 . 3 | 4 6 1' 6 . 1' . . | 2' 1' 6 4# 5 . 7 . | 1' . 5+6 5 1' - . ."],
    c: ['6 | 3 | 4 | 1', "6 . 6 . 1' 6 . 3 | 5 . 5 . 7 5 . 3 | 4 . 4 5 6 4 . 6 | 5 3 . 5 3 - . ."],
    d: ['6 | 2# | 5 | 5', "6 . 6 . 1' 6 . 1' | 2' . 1' . 6 4# . 6 | 5 . 7 . 2' . 7 . | 2' 2' . 4' 2' 7 5 ."] } },
  bedroom: { root: 65, bpm: 136, beats: 3, bass: '1.....', chords: '..2.3.', kick: 'x.....', hat: '..x.x.', form: 'a b c', parts: {
    a: ['1 | 3 | 4 | 1 | 4 | 1 | 2 | 5', "5 - 3 5 1' - | 7 - 5 . 3 . | 6 - 4 6 1' - | 5 - - . 3 . | 4 - 4 5 6 - | 5 - 3 . 1 . | 2 - 3 4 6 - | 5 - - . . ."],
    b: ['1 | 3 | 4 | 1 | 4 | 4b | 5 | 1', "5 - 3 5 1' - | 7 - 5 . 7 . | 1' - 6 . 4 . | 5 - 3 . 1' . | 6 - 1' 6 4 - | 6b - 1' 6b 4 - | 5 - 7 . 2' . | 1' - - . . ."],
    c: ['6 | 6 | 3 | 3 | 4 | 1 | 2# | 5', "3' - 1' . 6 . | 1' - 3' - 1' - | 7 - 3' - 5 . | 7 - - . 5 . | 1' - 6 . 4 . | 5 - 1' . 3' . | 2' - 6 . 4# . | 5 - 6 . 7 ."] } },
  // a skipping tune: two beats of three steps
  garden: { root: 69, bpm: 106, beats: 2, bass: '1..5..', chords: '.23.23', kick: 'x..x..', snare: '...x..', hat: 'x.xx.x', form: 'a b c b', parts: {
    a: ['1 | 1 | 4 | 4 | 5 | 5 | 1 | 5', "5 - 3 5 - 1' | 5 - 3 1 2 3 | 4 - 6 4 - 6 | 1' - 6 4 - . | 5 - 5 5 6 7 | 2' - 7 5 - . | 3' - 1' 5 3 5 | 2 3 4 5 - ."],
    b: ['1 | 1 | 4 | 4 | 5 | 5 | 1 | 1', "5 - 3 5 - 1' | 3' - 1' 5 - . | 4 5 6 1' - 6 | 4 - 6 4 - . | 5 6 7 2' - 7 | 2' - 4' 2' 7 5 | 1' - 3' 1' 5 3 | 1' - - . . ."],
    c: ['6 | 6 | 3 | 3 | 4 | 1 | 2# | 5', "6 - 1' 6 - 3 | 6 7 1' 6 - . | 5 - 7 5 - 3 | 5 6 7 5 - . | 4 - 6 1' - 6 | 5 - 3 5 - 1' | 2' 1' 6 4# - 6 | 5 - 6 7 - ."] } },
  party: { root: 70, bpm: 158, beats: 4, bass: '1.8.1.8.', chords: '1232.323', kick: 'x..xx...', snare: '..x...xx', hat: 'xxxxxxxx', form: 'a b c d a b', parts: {
    a: ['1 | 5 | 6 | 4', "5 3 5 1' . 1' 2' 3' | 2' . 7 . 5 . 5 . | 1' . 6 1' . 1' 2' 3' | 1' . 6 . 4 . 4+5 6"],
    b: ['1 | 5 | 4/5 | 1', "5 3 5 1' . 1' 2' 3' | 2' . 7 . 5 6 7 2' | 1' 6 4 6 7 5 7 2' | 1' . 1' 1' 1' - . ."],
    c: ['4 | 3 | 2 | 5', "6 6 . 4 6 . 1' . | 5 5 . 3 5 . 7 . | 4 4 . 2 4 . 6 . | 5 . 5+6 7 2' . . ."],
    d: ['4 | 4b | 3/6 | 2/5', "1' 1' . 6 1' . 4' . | 1' 1' . 6b 1' . 4' . | 3' . 7 5 1' . 6 3 | 4 6 2' 6 7 5 2' ."] } },
};
const bars = s => s.split('|').map(b => b.trim());
const pitch = s => { // half tones above the root
  const [, step, bend, up] = /^([1-7])([#b]?)('?)$/.exec(s);
  return SCALE[step - 1] + ({ '#': 1, b: -1 }[bend] || 0) + (up ? 12 : 0);
};
export function chord(s) { // root, third, fifth
  const i = s[0] - 1, at = k => SCALE[(i + k) % 7] + (i + k > 6 ? 12 : 0), third = { '#': at(0) + 4, b: at(0) + 3 }[s[1]] ?? at(2);
  return [at(0), third, at(4)];
}
const within = (n, low) => low + ((n - low) % 12 + 12) % 12; // the same note, in the octave that starts at low
// All notes of a tune in order of time: who plays (v), when (t) and how long (len) in seconds, and which (n, as a MIDI number; drums have none).
export function band(tune) {
  const { root, bpm, beats, swing = 0, form, parts } = tune, size = tune.bass.length, step = 60 / bpm * beats / size, out = [];
  const when = i => (i + (i % 2 ? swing : 0)) * step; // swing plays every other step late
  let bar = 0;
  for (const name of form.split(' ')) {
    const [chords, tuneful] = parts[name].map(bars);
    tuneful.forEach((line, b) => {
      const from = bar++ * size, words = line.split(/\s+/), both = chords[b].split('/').map(chord), now = i => both[Math.floor(i * both.length / size)];
      let long = null;
      words.forEach((w, i) => {
        const t = when(from + i), end = when(from + i + 1);
        if (w === '-') { long.len = end - long.t; return; }
        if (w === '.') return;
        const quick = w.split('+'), len = (end - t) / quick.length;
        quick.forEach((q, k) => out.push(long = { v: 'lead', t: t + k * len, len, n: root + pitch(q) }));
      });
      for (let i = 0; i < size; i++) {
        const t = when(from + i), c = now(i), low = tune.bass[i], mid = tune.chords[i];
        if (low !== '.') out.push({ v: 'bass', t, len: step * 1.5, n: within(root + c[low === '5' ? 2 : 0], 41) + (low === '8' ? 12 : 0) });
        if (mid !== '.') out.push({ v: 'chords', t, len: step, n: c.map(n => within(root + n, 58)).sort((a, z) => a - z)[mid - 1] });
        for (const v of ['kick', 'snare', 'hat']) if (tune[v]?.[i] === 'x') out.push({ v, t, len: .05 });
      }
    });
  }
  return { notes: out.sort((a, z) => a.t - z.t), bar: size * step, length: bar * size * step };
}
