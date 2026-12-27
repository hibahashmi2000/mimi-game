// Every room is a 13 x 11 grid, and everything in it takes up whole tiles.
//   #  block        H  centrepiece (one rectangle)    f  bagged fish    B  cardboard box
//   M  Mimi         1 bulldog   2 dachshund   3 puppy                  space  open floor
// Difficulty is layered twice. Inside a room, each wave holds one kind of catch and starts when the last is cleared.
// Kinds come in the order of KINDS, easiest first, and dogs sleep until the wave that wakes them.
// From room to room, new kinds join in and PACE makes prey and dogs sharper.
// max: critters out at once. par: seconds for the speed star.
export const W = 13, H = 11;
export const KINDS = ['fish', 'mouse', 'fly', 'frog', 'dot'];
// Speeds are tiles a second (Mimi runs at 5.4), distances are tiles, the rest is seconds.
// mouse: walk and run speed, how near Mimi must be to scare it, how long it can run, how long it then rests.
// fly: speed and pause between hops. frog: leap speed, how near Mimi must be to scare it, pause after a leap.
// dot: speed and how long it holds still. dog: speed multiplier, how far it notices Mimi, chase and rest times.
const PACE = [
  { mouse: { walk: 1.1, run: 2.6, sense: 1.6, breath: .6, rest: 2.2 }, fly: { speed: 1.4, rest: 1.2 }, dog: { speed: .7, sight: 4, chase: 4, rest: 4 } },
  { mouse: { walk: 1.4, run: 3.8, sense: 2.4, breath: .8, rest: 1.8 }, fly: { speed: 1.6, rest: .9 }, dog: { speed: .8, sight: 6, chase: 5, rest: 3.4 } },
  { mouse: { walk: 1.7, run: 4.6, sense: 3, breath: 1, rest: 1.5 }, fly: { speed: 1.9, rest: .6 }, dot: { speed: 8, rest: .5 }, dog: { speed: .9, sight: 9, chase: 6, rest: 2.8 } },
  { mouse: { walk: 2, run: 5.2, sense: 3.4, breath: 1.2, rest: 1.3 }, fly: { speed: 2.3, rest: .4 }, frog: { speed: 7, sense: 2.7, rest: .5 }, dog: { speed: 1, sight: 14, chase: 6.5, rest: 2.4 } },
  { mouse: { walk: 2.2, run: 5.7, sense: 3.8, breath: 1.4, rest: 1.1 }, fly: { speed: 2.6, rest: .25 }, frog: { speed: 7.5, sense: 3, rest: .42 }, dot: { speed: 9, rest: .38 }, dog: { speed: 1.04, sight: 20, chase: 7, rest: 2.2 } },
];
const ROOMS = [
  { name: 'The kitchen', theme: 'kitchen', hero: 'table', max: 2, par: 60, nip: false,
    waves: [
      { kind: 'fish', tip: 'Grab every bagged fish. Shh, the bulldog is asleep.' },
      { kind: 'mouse', n: 3, wake: ['bulldog'], tip: 'Mice! Walk into one, or hold Space to ring it. The bulldog is up, but slow.' }],
    map: ['ff    1    ff',
          'f ##     ## f',
          '  #  f f  #  ',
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
      { kind: 'fish', tip: 'Grab the fish while the bulldog sleeps. You can hide in the boxes later.' },
      { kind: 'mouse', n: 4, wake: ['bulldog'], tip: 'The bulldog is awake, and these mice run when you come close.' },
      { kind: 'fly', n: 2, tip: 'New: butterflies! Only a yarn loop can catch them. Hold Space.' }],
    map: ['f  f  1  f  f',
          ' ##  # #  ## ',
          ' #  f   f  # ',
          'f   fHHHf   f',
          'f B  HHH  B f',
          '    fHHHf    ',
          ' #  f   f  # ',
          ' ##  # #  ## ',
          '      f      ',
          ' ff #   # ff ',
          '      M      '] },
  { name: 'The bedroom', theme: 'bedroom', hero: 'bed', max: 4, par: 90, nip: true,
    waves: [
      { kind: 'fish', wake: ['bulldog'], tip: 'The bulldog is already up. Let the dachshund sleep.' },
      { kind: 'mouse', n: 4, tip: 'Mice again, and quicker. Your yarn can fence them in.' },
      { kind: 'fly', n: 3, wake: ['dachshund'], tip: 'Butterflies! The dachshund runs ahead to cut you off. Double back!' },
      { kind: 'dot', n: 2, tip: 'New: laser dots! Too fast to chase. Pounce when they stop.' }],
    map: ['1  ff   ff  2',
          '  #  HHH  #  ',
          ' ##  HHH  ## ',
          '  f  HHH  f  ',
          'f    f f    f',
          'f ##  B  ## f',
          '  #       #  ',
          '    ## ##    ',
          ' ## f   f ## ',
          'ff         ff',
          '      M      '] },
  { name: 'The garden', theme: 'garden', hero: 'stall', max: 4, par: 110, nip: true,
    waves: [
      { kind: 'fish', wake: ['bulldog'], tip: 'The bulldog sees further out here. Use the hedges.' },
      { kind: 'mouse', n: 4, tip: 'Quick mice! They tire if you keep after them.' },
      { kind: 'fly', n: 3, wake: ['puppy'], tip: 'Butterflies! The puppy loves yarn and will bite straight through your trail.' },
      { kind: 'frog', n: 4, tip: 'New: frogs! They leap over yarn and hedges. Get them as they land.' }],
    map: ['f  1     3  f',
          '  ###   ###  ',
          '  #  f f  #  ',
          'f   f   f   f',
          'f #  HHH  # f',
          '  #B HHH B#  ',
          'f #  HHH  # f',
          'f   f   f   f',
          '  #  f f  #  ',
          '  ###   ###  ',
          '      M      '] },
  { name: 'Everyone is home', theme: 'party', hero: 'tower', max: 5, par: 150, nip: true,
    waves: [
      { kind: 'fish', wake: ['bulldog'], tip: 'One dog up, two asleep. Make the most of it.' },
      { kind: 'mouse', n: 4, tip: 'The fastest mice yet. Fence them in.' },
      { kind: 'fly', n: 3, wake: ['dachshund'], tip: 'Two dogs up! Swish your tail when they corner you.' },
      { kind: 'frog', n: 4, tip: 'The frogs followed you in from the garden!' },
      { kind: 'dot', n: 3, wake: ['puppy'], tip: 'Laser dots, and all three dogs! Tangle them in a big loop.' }],
    map: ['2  f  1  f  3',
          ' ## ## ## ## ',
          ' #    f    # ',
          '   f     f   ',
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
  const L = { ...r, pace: PACE[i], blocks: [], treats: [], boxes: [], dogs: [], hero: null };
  const h = [];
  r.map.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '#') L.blocks.push([x, y]);
    if (c === 'H') h.push([x, y]);
    if (c === 'f') L.treats.push([x, y]);
    if (c === 'B') L.boxes.push([x, y]);
    if (c === 'M') L.mimi = [x, y];
    if (DOG[c]) L.dogs.push([DOG[c], x, y]);
  }));
  L.waves = r.waves.map(w => ({ n: L.treats.length, wake: [], ...w })); // a fish wave uses every fish on the map
  const [x, y] = h[0], [a, b] = h.at(-1);
  L.hero = { kind: r.hero, x, y, w: a - x + 1, h: b - y + 1 };
  return L;
});
