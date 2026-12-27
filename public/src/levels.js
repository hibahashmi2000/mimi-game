// Every room is a 13 x 11 grid, and everything in it takes up whole tiles.
//   #  block        H  centrepiece (one rectangle)    f, g  bagged fish, first and second wave    B  cardboard box
//   M  Mimi         1 bulldog   2 dachshund   3 puppy                  space  open floor
// Difficulty is layered twice. Inside a room, each wave starts when the last is cleared: still treats come first,
// then prey, and dogs sleep until the wave that wakes them. From room to room, PACE makes prey and dogs sharper.
// max: critters out at once. par: seconds for the speed star.
export const W = 13, H = 11;
// Speeds are tiles a second (Mimi runs at 5.4), distances are tiles, the rest is seconds.
// mouse: walk and run speed, how near Mimi must be to scare it, how long it can run, how long it then rests.
// fly: speed and pause between hops. dog: speed multiplier, how far it notices Mimi, chase and rest times.
const PACE = [
  { mouse: { walk: 1.1, run: 2.6, sense: 1.6, breath: .6, rest: 2.2 }, fly: { speed: 1.4, rest: 1.2 }, dog: { speed: .7, sight: 4, chase: 4, rest: 4 } },
  { mouse: { walk: 1.4, run: 3.8, sense: 2.4, breath: .8, rest: 1.8 }, fly: { speed: 1.6, rest: .9 }, dog: { speed: .8, sight: 6, chase: 5, rest: 3.4 } },
  { mouse: { walk: 1.7, run: 4.6, sense: 3, breath: 1, rest: 1.5 }, fly: { speed: 1.9, rest: .6 }, dog: { speed: .9, sight: 9, chase: 6, rest: 2.8 } },
  { mouse: { walk: 2, run: 5.2, sense: 3.4, breath: 1.2, rest: 1.3 }, fly: { speed: 2.3, rest: .4 }, dog: { speed: 1, sight: 14, chase: 6.5, rest: 2.4 } },
  { mouse: { walk: 2.2, run: 5.7, sense: 3.8, breath: 1.4, rest: 1.1 }, fly: { speed: 2.6, rest: .25 }, dog: { speed: 1.04, sight: 20, chase: 7, rest: 2.2 } },
];
const ROOMS = [
  { name: 'The kitchen', theme: 'kitchen', hero: 'table', max: 2, par: 60, nip: false,
    waves: [
      { tip: 'Grab every bagged fish. Shh, the bulldog is asleep.' },
      { wake: ['bulldog'], tip: 'The bulldog is up! It is slow, so keep your distance.' },
      { mice: 3, tip: 'Mice! Walk into one, or hold Space to lay yarn and close a loop round it.' }],
    map: ['gg    1    gg',
          'g ##     ## g',
          '  #  g g  #  ',
          '     HHH     ',
          ' #f  HHH  f# ',
          ' #f       f# ',
          '    f   f    ',
          '  #  ###  #  ',
          'f ##     ## f',
          'fff   f   fff',
          '      M      '] },
  { name: 'The living room', theme: 'living', hero: 'chair', max: 3, par: 75, nip: false,
    waves: [
      { tip: 'Grab the fish while the bulldog sleeps. You can hide in the boxes later.' },
      { mice: 3, wake: ['bulldog'], tip: 'The bulldog is awake, and these mice run when you come close.' },
      { mice: 1, flies: 2, tip: 'Butterflies! Only a yarn loop can catch them. Hold Space.' }],
    map: ['g  g  1  g  g',
          ' ##  # #  ## ',
          ' #  g   g  # ',
          'f   fHHHf   f',
          'f B  HHH  B f',
          '    fHHHf    ',
          ' #  g   g  # ',
          ' ##  # #  ## ',
          '      f      ',
          ' ff #   # ff ',
          '      M      '] },
  { name: 'The bedroom', theme: 'bedroom', hero: 'bed', max: 4, par: 90, nip: true,
    waves: [
      { mice: 2, wake: ['bulldog'], tip: 'The bulldog is already up. Let the dachshund sleep.' },
      { mice: 3, flies: 1, wake: ['dachshund'], tip: 'The dachshund runs ahead to cut you off. Double back!' },
      { mice: 2, flies: 2, tip: 'Last ones! Catch several in one loop for more points.' }],
    map: ['1  gg   gg  2',
          '  #  HHH  #  ',
          ' ##  HHH  ## ',
          '  g  HHH  g  ',
          'f    f f    f',
          'f ##  B  ## f',
          '  #       #  ',
          '    ## ##    ',
          ' ## g   g ## ',
          'ff         ff',
          '      M      '] },
  { name: 'The garden', theme: 'garden', hero: 'stall', max: 4, par: 100, nip: true,
    waves: [
      { mice: 2, flies: 1, wake: ['bulldog'], tip: 'The bulldog sees further out here. Use the hedges.' },
      { mice: 2, flies: 2, wake: ['puppy'], tip: 'The puppy loves yarn and will bite straight through your trail.' },
      { mice: 3, flies: 2, tip: 'Quick mice! They tire if you keep after them.' }],
    map: ['g  1     3  g',
          '  ###   ###  ',
          '  #  g g  #  ',
          'g   g   g   g',
          'f #  HHH  # f',
          '  #B HHH B#  ',
          'f #  HHH  # f',
          'f   f   f   f',
          '  #  f f  #  ',
          '  ###   ###  ',
          '      M      '] },
  { name: 'Everyone is home', theme: 'party', hero: 'tower', max: 5, par: 120, nip: true,
    waves: [
      { mice: 3, flies: 1, wake: ['bulldog'], tip: 'One dog up, two asleep. Make the most of it.' },
      { mice: 3, flies: 2, wake: ['dachshund'], tip: 'Two dogs up! Swish your tail when they corner you.' },
      { mice: 4, flies: 3, wake: ['puppy'], tip: 'All three dogs! Tangle them in a big loop.' }],
    map: ['2  g  1  g  3',
          ' ## ## ## ## ',
          ' #    g    # ',
          '   g     g   ',
          ' B   HHH   B ',
          '#  f HHH f  #',
          '  #  HHH  #  ',
          '   f     f   ',
          ' #    f    # ',
          ' ## ## ## ## ',
          '      M      '] },
];
const DOG = { 1: 'bulldog', 2: 'dachshund', 3: 'puppy' };
export const LEVELS = ROOMS.map((r, i) => {
  const L = { ...r, pace: PACE[i], blocks: [], treats: r.waves.map(() => []), boxes: [], dogs: [], hero: null };
  L.waves = r.waves.map(w => ({ mice: 0, flies: 0, wake: [], ...w }));
  const h = [];
  r.map.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '#') L.blocks.push([x, y]);
    if (c === 'H') h.push([x, y]);
    if (c === 'f' || c === 'g') L.treats[c === 'f' ? 0 : 1].push([x, y]);
    if (c === 'B') L.boxes.push([x, y]);
    if (c === 'M') L.mimi = [x, y];
    if (DOG[c]) L.dogs.push([DOG[c], x, y]);
  }));
  const [x, y] = h[0], [a, b] = h.at(-1);
  L.hero = { kind: r.hero, x, y, w: a - x + 1, h: b - y + 1 };
  return L;
});
