// Every room is a 13 x 11 grid, and everything in it takes up whole tiles.
//   #  block        H  centrepiece (one rectangle)    f  bagged fish    B  cardboard box
//   M  Mimi         1 bulldog   2 dachshund   3 puppy                  space  open floor
// Difficulty is layered twice. Inside a room, each wave holds one kind of catch and starts when the last is cleared.
// Kinds come in the order of KINDS, easiest first, and dogs sleep until the wave that wakes them.
// A room has at most three kinds. From room to room, harder kinds take the place of easy ones and PACE makes prey and dogs sharper.
// max: critters out at once. par: seconds for the speed star.
export const W = 13, H = 11;
export const KINDS = ['fish', 'mouse', 'pigeon', 'frog', 'dot'];
// Speeds are tiles a second (Mimi runs at 5.4), distances are tiles, the rest is seconds.
// mouse: walk and run speed, how near Mimi must be to scare it, how long it can run, how long it then rests.
// pigeon: flying speed and how long it stays down between flights. frog: leap speed, how near Mimi must be to scare it, pause after a leap.
// dot: speed and how long it holds still. dog: speed multiplier, how far it notices Mimi, chase and rest times.
const PACE = [
  { mouse: { walk: 1.1, run: 2.6, sense: 1.6, breath: .6, rest: 2.2 }, pigeon: { speed: 1.4, rest: 2 }, dog: { speed: .7, sight: 4, chase: 4, rest: 4 } },
  { mouse: { walk: 1.4, run: 3.8, sense: 2.4, breath: .8, rest: 1.8 }, pigeon: { speed: 1.6, rest: 1.6 }, dog: { speed: .8, sight: 6, chase: 5, rest: 3.4 } },
  { mouse: { walk: 1.7, run: 4.6, sense: 3, breath: 1, rest: 1.5 }, pigeon: { speed: 1.9, rest: 1.4 }, dot: { speed: 8, rest: .5 }, dog: { speed: .9, sight: 9, chase: 6, rest: 2.8 } },
  { mouse: { walk: 2, run: 5.2, sense: 3.4, breath: 1.2, rest: 1.3 }, pigeon: { speed: 2.3, rest: 1.2 }, frog: { speed: 7, sense: 2.7, rest: .5 }, dog: { speed: 1, sight: 14, chase: 6.5, rest: 2.4 } },
  { mouse: { walk: 2.2, run: 5.7, sense: 3.8, breath: 1.4, rest: 1.1 }, pigeon: { speed: 2.6, rest: 1 }, frog: { speed: 7.5, sense: 3, rest: .42 }, dot: { speed: 9, rest: .38 }, dog: { speed: 1.04, sight: 20, chase: 7, rest: 2.2 } },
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
      { kind: 'pigeon', n: 2, tip: 'New: pigeons! Loop them with yarn in the air, or grab them once they land.' }],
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
  { name: 'The bedroom', theme: 'bedroom', hero: 'bed', max: 4, par: 80, nip: true,
    waves: [
      { kind: 'fish', wake: ['bulldog'], tip: 'The bulldog is already up. Let the dachshund sleep.' },
      { kind: 'mouse', n: 4, wake: ['dachshund'], tip: 'Quicker mice! The dachshund runs ahead to cut you off. Double back!' },
      { kind: 'dot', n: 3, tip: 'New: laser dots! Too fast to chase. Pounce when they stop.' }],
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
  { name: 'The garden', theme: 'garden', hero: 'stall', max: 4, par: 90, nip: true,
    waves: [
      { kind: 'mouse', n: 4, wake: ['bulldog'], tip: 'Quick mice! They tire if you keep after them. Watch for the bulldog.' },
      { kind: 'pigeon', n: 3, wake: ['puppy'], tip: 'Pigeons! The puppy loves yarn and will bite straight through your trail.' },
      { kind: 'frog', n: 3, tip: 'New: frogs! They leap over yarn and hedges. Get them as they land.' }],
    map: ['   1     3   ',
          '  ###   ###  ',
          '  #       #  ',
          '             ',
          '  #  HHH  #  ',
          '  #B HHH B#  ',
          '  #  HHH  #  ',
          '             ',
          '  #       #  ',
          '  ###   ###  ',
          '      M      '] },
  { name: 'Everyone is home', theme: 'party', hero: 'tower', max: 5, par: 110, nip: true,
    waves: [
      { kind: 'pigeon', n: 4, wake: ['bulldog'], tip: 'Pigeons first. One dog up, two asleep: make the most of it.' },
      { kind: 'frog', n: 4, wake: ['dachshund'], tip: 'The frogs followed you in! Two dogs up: swish if they corner you.' },
      { kind: 'dot', n: 4, wake: ['puppy'], tip: 'Laser dots, and all three dogs! Tangle them in a big loop.' }],
    map: ['2     1     3',
          ' ## ## ## ## ',
          ' #         # ',
          '             ',
          ' B   HHH   B ',
          '#    HHH    #',
          '  #  HHH  #  ',
          '             ',
          ' #         # ',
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
