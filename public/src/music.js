// The tunes, written as text, and band(), which turns one into timed notes. Nothing here makes a sound, so it can be tested without a browser.
//   A bar is one word per step: 1 to 7 is a note of the scale, ' an octave up, # or b half a tone up or down, - holds the note, . is silence, 5+6 is two quick notes.
//   A chord is the scale step it stands on, # makes it major and b minor. Two chords in one bar are written 4/5.
//   The band's patterns fill one bar, with as many steps as the melody or twice that. bass: 1 root, 5 fifth, 8 octave.
//   chords: 1 to 3, the chord's notes from low to high, * all at once. Drums: x is a hit. Tunes with a snare get a crash at the start of each part and a roll at its end.
// The room tunes are fast and drive hard, for the chase. Only the menus are calm.
// Every tune opens with Mimi's own call, 5 3 5 1', in its own rhythm, so they all sound like one family.
const SCALE = [0, 2, 4, 5, 7, 9, 11];
export const TUNES = {
  menu: { root: 67, bpm: 98, beats: 4, bass: '1...5...', chords: '1.2.3.2.', hat: '..x...x.', form: 'a b c d', parts: {
    a: ['1 | 6 | 4 | 5', "5 - 3 5 1' - - . | 6 - 5 3 5 - - . | 4 - 4 5 6 - 4 . | 5 - - 3 2 - - ."],
    b: ['1 | 3 | 4/4b | 1', "5 - 3 5 1' - - . | 7 - 5 7 2' - - . | 1' - 6 4 6b - 1' . | 1' - 5 3 1 - - ."],
    c: ['4 | 1 | 2 | 5', "6 - 1' 6 4 - - . | 5 - 1' 5 3 - - . | 4 - 6 4 2 - 4 . | 5 - 6 7 2' - - ."],
    d: ['4 | 3 | 2/5 | 1', "1' - 6 1' 4' - - . | 3' - 2' . 7 - - . | 2' 1' 6 4 5 - 7 . | 1' - - - . . . ."] } },
  // Disco: the bass bounces in octaves over a steady kick.
  kitchen: { root: 71, bpm: 164, beats: 4, bass: '18181818', chords: '1232123212321232', kick: 'x.x.x.x.', snare: '..x...x.', hat: 'x.xxx.xxx.xxx.xx', form: 'a b c d a b', parts: {
    a: ['1 | 5 | 6 | 4', "5 3 5 1' . 1' 5 1' | 2' . 7 5 . 5 7 2' | 1' . 6 3 . 6 1' 3' | 4' 3' 1' 6 . 4 5 6"],
    b: ['1 | 5 | 4/5 | 1', "5 3 5 1' . 1' 5 1' | 2' . 7 5 . 5 7 2' | 1' 1' 6 1' 2' 2' 7 2' | 1' . 1' . 1' . . ."],
    c: ['4 | 5 | 3 | 6', "6 . 1' . 6 1' . 4' | 2' . 7 . 5 7 . 2' | 3' . 7 . 5 7 . 3' | 3' 1' 6 1' . 6 5 3"],
    d: ['4 | 5 | 1/6 | 2/5', "6 . 1' . 6 1' . 4' | 2' . 7 . 5 7 . 2' | 3' 2' 1' 5 1' 7 6 3 | 4 5 6 2' 7 5 7 ."] } },
  // A cartoon chase: a swinging oom-pah.
  living: { root: 67, bpm: 154, beats: 4, swing: .28, bass: '1.5.1.5.', chords: '.*.*.*.*', kick: 'x.x.x.x.', snare: '.x.x.x.x', hat: 'xxxxxxxx', form: 'a b c d a b', parts: {
    a: ['1 | 6# | 2# | 5', "5 3 5 1' . 5 3 5 | 6 3 6 1#' . 6 3 6 | 2' 6 4# 6 . 2' 1' 6 | 7 . 2' . 5 . . ."],
    b: ['1 | 6# | 2#/5 | 1', "5 3 5 1' . 5 3 5 | 6 3 6 1#' . 6 1#' 3' | 2' 1' 6 4# 5 6 7 2' | 1' . 5 . 1' . . ."],
    c: ['4 | 4b | 1 | 6#', "6 4 6 1' . 6 . 4 | 6b 4 6b 1' . 6b . 4 | 5 3 5 1' . 3' . 1' | 1#' . 6 . 3 . 5 6"],
    d: ['2# | 2# | 5 | 5', "2' . 1' 2' . 6 . 4# | 6 . 5 6 . 4# . 2 | 5 5 . 7 7 . 2' 2' | 2' 4' . 3' 2' 7 6 5"] } },
  // Sneaking about at top speed: a bass that trips over the beat, and a dash of minor.
  bedroom: { root: 65, bpm: 160, beats: 4, bass: '1.81.818', chords: '1231231231231232', kick: 'x..x..x.', snare: '..x...x.', hat: 'x.xxx.xxx.xxx.xx', form: 'a b c d a b', parts: {
    a: ['1 | 3# | 6 | 4', "5 3 5 1' . 1' 2' 1' | 7 . 5# . 3 . 5# 7 | 1' . 6 . 3 . 6 1' | 1' 7 6 4 . 4 5 6"],
    b: ['1 | 3# | 6/4 | 5', "5 3 5 1' . 1' 2' 1' | 7 . 5# 7 . 3' . 7 | 1' 7 6 3 4 5 6 1' | 7 . 5 . 2' . . ."],
    c: ['6 | 2 | 5 | 1', "3' 3' . 1' 6 . 1' . | 2' 2' . 6 4 . 6 . | 2' 2' . 7 5 . 7 . | 1' 1' . 5 3 . 5 ."],
    d: ['4 | 4b | 5 | 5', "4 6 1' 6 4' . 1' . | 4 6b 1' 6b 4' . 1' . | 2' . 7 2' . 7 5 . | 5 6 7 . 2' . . ."] } },
  // A gallop round the hedges.
  garden: { root: 69, bpm: 168, beats: 4, bass: '1.111.111.555.55', chords: '.*.*.*.*', kick: 'x.x.x.x.', snare: '..x...x.', hat: 'x.xxx.xxx.xxx.xx', form: 'a b c d a b', parts: {
    a: ['1 | 1 | 4 | 5', "5 3 5 1' . 5 1' 3' | 3' . 2' 1' . 5 3 5 | 4 6 1' 4' . 1' 6 1' | 2' . 7+1' 2' . 7 5 ."],
    b: ['1 | 6 | 2/5 | 1', "5 3 5 1' . 5 1' 3' | 3' . 2' 1' . 6 5 3 | 4 . 4+5 6 7 . 7+1' 2' | 1' 5 3 5 1' . . ."],
    c: ['6 | 3 | 4 | 1', "6 . 6+7 1' . 7 6 . | 5 . 5+6 7 . 6 5 . | 4 . 4+5 6 . 1' 6 4 | 5 . 3 5 . 1' . ."],
    d: ['6 | 3 | 2# | 5', "6 . 6+7 1' . 7 6 . | 7 . 7+1' 2' . 1' 7 . | 2' 1' 6 4# . 6 1' 2' | 7 . 2' . 4' . 2' ."] } },
  // The fastest and fullest of them all.
  party: { root: 70, bpm: 180, beats: 4, bass: '18181818', chords: '1323132313231323', kick: 'x.x.x.x.', snare: '..x...x.', hat: 'xxxxxxxxxxxxxxxx', form: 'a b c d a b c d', parts: {
    a: ['1 | 2# | 4 | 5', "5 3 5 1' . 1' 2' 3' | 2' . 6 4# . 6 2' . | 1' . 6 1' . 4' 3' 1' | 2' . 2' 2' . 7 5 7"],
    b: ['1 | 2# | 4/5 | 1', "5 3 5 1' . 1' 2' 3' | 2' . 6 4# . 6 2' . | 1' 6 4 6 7 5 7 2' | 1' . 1' 1' 1' . . ."],
    c: ['6 | 4 | 1 | 5', "6+6 6 3 6 1' . 6 . | 6+6 6 4 6 1' . 6 . | 5+5 5 3 5 1' . 3' . | 2'+2' 2' 7 5 2' . 7 ."],
    d: ['6 | 4 | 2 | 5', "3'+3' 3' 1' 6 3' . 1' . | 4'+4' 4' 1' 6 4' . 1' . | 2'+2' 2' 6 4 2' . 6 . | 7 . 2' . 5+6 7 2' ."] } },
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
  const { root, bpm, beats, swing = 0, form, parts } = tune, size = bars(parts.a[1])[0].split(/\s+/).length, step = 60 / bpm * beats / size, out = [];
  const late = i => (i + (i % 2 ? swing : 0)) * step, when = i => { const k = Math.floor(i); return late(k) + (late(k + 1) - late(k)) * (i - k); }; // swing plays every other step late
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
      const last = b === tuneful.length - 1, play = (v, pattern, hit) => { // each pattern has its own number of steps
        for (let i = 0; i < pattern.length; i++) if (pattern[i] !== '.') { const at = i * size / pattern.length; hit(pattern[i], { v, t: when(from + at), len: step * size / pattern.length }, now(at)); }
      };
      play('bass', tune.bass, (w, e, c) => out.push({ ...e, n: within(root + c[w === '5' ? 2 : 0], 41) + (w === '8' ? 12 : 0) }));
      play('chords', tune.chords, (w, e, c) => { const ns = c.map(n => within(root + n, 58)).sort((a, z) => a - z); for (const n of w === '*' ? ns : [ns[w - 1]]) out.push({ ...e, n }); });
      for (const v of ['kick', 'snare', 'hat']) if (tune[v]) play(v, v === 'snare' && last ? '....x.......xxxx' : tune[v], (w, e) => out.push(e));
      if (tune.snare && !b) out.push({ v: 'crash', t: when(from), len: step });
    });
  }
  return { notes: out.sort((a, z) => a.t - z.t), bar: size * step, length: bar * size * step };
}
