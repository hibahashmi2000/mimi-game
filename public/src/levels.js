// Every room is a 13 x 11 grid, and everything in it takes up whole tiles.
//   #  block        H  centrepiece (one 3 x 3 square)    f  bagged fish    B  cardboard box
//   M  Mimi         1 to 5  a dog, in the order of DOGS               space  open floor
//   o  a ball of yarn that is there from the start, just like one Mimi rolled out
// Difficulty comes from two sides. Inside a room, each wave holds one kind of catch and starts when the last is cleared.
// Kinds come in the order of KINDS, easiest first, at most three a room. From room to room PACE makes the prey sharper.
// The dogs do it by breed: each place has two rooms, the first with one new, cleverer dog, the second with one dog more.
// max: critters out at once. par: seconds for the speed star.
export const W = 13, H = 11;
export const KINDS = ['fish', 'mouse', 'pigeon', 'frog', 'dot'];
// The dogs, from the simplest brain to the cleverest. What each brain does is in game.js.
// Speeds are tiles a second (Mimi runs at 5.4), sight is tiles, the rest is seconds. To make a dog easier, lengthen its rest first, if it has one.
// tear: how long yarn holds it up, and tears: how much goes at once, if more than the ball in front. The bulldog can't break yarn, so yarn is a wall to it.
export const DOGS = {
  bulldog: { brain: 'wander', speed: 2.4 },
  puppy: { brain: 'spot', speed: 2.4, charge: 4.6, sight: 7, alert: .4, tear: .4, chew: 1.5 },
  dachshund: { brain: 'sniff', speed: 3.3, tear: .5 },
  shepherd: { brain: 'chase', speed: 3.4, sight: 14, chase: 6, rest: 2, tear: .8, tears: 'row' },
  collie: { brain: 'herd', speed: 3.5, sight: 20, chase: 5, rest: 2, hops: true, tear: .6, tears: 'around' },
};
// Speeds and seconds as above, distances are tiles.
// mouse: walk and run speed, how near Mimi must be to scare it, how long it can run, how long it then rests.
// pigeon: flying speed and how long it stays down between flights. frog: leap speed, how near Mimi must be to scare it, pause after a leap.
// dot: speed and how long it holds still.
const PACE = [
  { mouse: { walk: 1.1, run: 2.6, sense: 1.6, breath: .6, rest: 2.2 }, pigeon: { speed: 1.4, rest: 2 } },
  { mouse: { walk: 1.25, run: 3.2, sense: 2, breath: .7, rest: 2 }, pigeon: { speed: 1.5, rest: 1.8 } },
  { mouse: { walk: 1.4, run: 3.8, sense: 2.4, breath: .8, rest: 1.8 }, pigeon: { speed: 1.6, rest: 1.6 } },
  { mouse: { walk: 1.55, run: 4.2, sense: 2.7, breath: .9, rest: 1.65 }, pigeon: { speed: 1.75, rest: 1.5 } },
  { mouse: { walk: 1.7, run: 4.6, sense: 3, breath: 1, rest: 1.5 }, pigeon: { speed: 1.9, rest: 1.4 }, dot: { speed: 8, rest: .5 } },
  { mouse: { walk: 1.85, run: 4.9, sense: 3.2, breath: 1.1, rest: 1.4 }, pigeon: { speed: 2.1, rest: 1.3 }, dot: { speed: 8.3, rest: .46 } },
  { mouse: { walk: 2, run: 5.2, sense: 3.4, breath: 1.2, rest: 1.3 }, pigeon: { speed: 2.3, rest: 1.2 }, frog: { speed: 7, sense: 2.7, rest: .5 } },
  { mouse: { walk: 2.07, run: 5.4, sense: 3.55, breath: 1.27, rest: 1.23 }, pigeon: { speed: 2.4, rest: 1.13 }, frog: { speed: 7.2, sense: 2.8, rest: .47 } },
  { mouse: { walk: 2.14, run: 5.55, sense: 3.7, breath: 1.34, rest: 1.16 }, pigeon: { speed: 2.5, rest: 1.06 }, frog: { speed: 7.35, sense: 2.9, rest: .44 }, dot: { speed: 8.7, rest: .42 } },
  { mouse: { walk: 2.2, run: 5.7, sense: 3.8, breath: 1.4, rest: 1.1 }, pigeon: { speed: 2.6, rest: 1 }, frog: { speed: 7.5, sense: 3, rest: .42 }, dot: { speed: 9, rest: .38 } },
];
const ROOMS = [
  { name: 'Kitchen 1', theme: 'kitchen', hero: 'table', max: 2, par: 60, nip: false,
    waves: [
      { kind: 'fish' },
      { kind: 'mouse', n: 3 }],
    map: ['ff    1    ff',
          'f o##   ##o f',
          '  o       o  ',
          '     HHH     ',
          '#  f HHH f  #',
          '     HHH     ',
          '    f   f    ',
          '   oo   oo   ',
          'f           f',
          'fff   f   fff',
          '    # M #    '] },
  { name: 'Kitchen 2', theme: 'kitchen', hero: 'table', max: 3, par: 65, nip: false,
    waves: [
      { kind: 'fish' },
      { kind: 'mouse', n: 4 }],
    map: ['1    ###    1',
          '             ',
          ' ff       ff ',
          '     HHH     ',
          '#    HHH    #',
          '     HHH     ',
          ' f         f ',
          '  oo  f  oo  ',
          '#  f     f  #',
          '      o      ',
          'f   # M #   f'] },
  { name: 'Living room 1', theme: 'living', hero: 'chair', max: 3, par: 75, nip: false,
    waves: [
      { kind: 'fish' },
      { kind: 'mouse', n: 4 },
      { kind: 'pigeon', n: 2 }],
    map: ['f  f  2  f  f',
          ' ##       ## ',
          '    f   f    ',
          'f   fHHHf   f',
          'f B  HHH  B f',
          '    fHHHf    ',
          '    f   f    ',
          ' ooo     ooo ',
          '      f      ',
          ' ff #   # ff ',
          '      M      '] },
  { name: 'Living room 2', theme: 'living', hero: 'chair', max: 3, par: 80, nip: false,
    waves: [
      { kind: 'fish' },
      { kind: 'mouse', n: 4 },
      { kind: 'pigeon', n: 3 }],
    map: ['2     f     2',
          '   ##   ##   ',
          ' o         o ',
          ' o f HHH f o ',
          ' o   HHH   o ',
          'f    HHH    f',
          ' B         B ',
          '   o  f  o   ',
          '             ',
          ' ##f     f## ',
          'f     M     f'] },
  { name: 'Bedroom 1', theme: 'bedroom', hero: 'bed', max: 4, par: 85, nip: true,
    waves: [
      { kind: 'fish' },
      { kind: 'mouse', n: 5 },
      { kind: 'dot', n: 3 }],
    map: ['   ff 3 ff   ',
          '  o  HHH  o  ',
          ' oo  HHH  oo ',
          '  f  HHH  f  ',
          'f    f f    f',
          'f ##  B  ## f',
          '             ',
          '    oo oo    ',
          ' oo f   f oo ',
          'ff         ff',
          '      M      '] },
  { name: 'Bedroom 2', theme: 'bedroom', hero: 'bed', max: 4, par: 90, nip: true,
    waves: [
      { kind: 'fish' },
      { kind: 'mouse', n: 5 },
      { kind: 'dot', n: 4 }],
    map: ['3  fo   of  3',
          '  oooo oooo  ',
          ' of  ooo  fo ',
          'oooo     oooo',
          'f   oHHHo   f',
          'o  ooHHHoo  o',
          ' ##oBHHHBo## ',
          'ooo       ooo',
          'f oo ofo oo f',
          'ooo #ooo# ooo',
          ' f   oMo   f '] },
  { name: 'Garden 1', theme: 'garden', hero: 'fountain', max: 4, par: 95, nip: true,
    waves: [
      { kind: 'mouse', n: 4 },
      { kind: 'pigeon', n: 3 },
      { kind: 'frog', n: 3 }],
    map: ['      4      ',
          '  ooo   ooo  ',
          '             ',
          '             ',
          '  o  HHH  o  ',
          '  oB HHH Bo  ',
          '  o  HHH  o  ',
          '             ',
          '             ',
          '  ##o   o##  ',
          '      M      '] },
  { name: 'Garden 2', theme: 'garden', hero: 'fountain', max: 4, par: 100, nip: true,
    waves: [
      { kind: 'mouse', n: 4 },
      { kind: 'pigeon', n: 4 },
      { kind: 'frog', n: 3 }],
    map: [' 4   o#o   1 ',
          '  oo#ooo#oo  ',
          ' # oBoooBo # ',
          'oo#oo   oo#oo',
          ' ooooHHHoooo ',
          '#ooo HHH ooo#',
          'ooo oHHHo ooo',
          'oooo     oooo',
          'ooo oo oo ooo',
          ' oo#ooooo#oo ',
          '     oMo     '] },
  { name: 'Party 1', theme: 'party', hero: 'tower', max: 5, par: 110, nip: true,
    waves: [
      { kind: 'pigeon', n: 4 },
      { kind: 'frog', n: 4 },
      { kind: 'dot', n: 4 }],
    map: ['      5      ',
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
  { name: 'Party 2', theme: 'party', hero: 'tower', max: 5, par: 120, nip: true,
    waves: [
      { kind: 'pigeon', n: 5 },
      { kind: 'frog', n: 4 },
      { kind: 'dot', n: 4 }],
    map: ['5     #     2',
          '  ##     ##  ',
          '     ###     ',
          ' #         # ',
          ' #   HHH   # ',
          '   B HHH B   ',
          '#    HHH    #',
          '  #       #  ',
          ' ##  # #  ## ',
          '     # #     ',
          '      M      '] },
];
export const LEVELS = ROOMS.map((r, i) => {
  const L = { ...r, pace: PACE[i], blocks: [], yarn: [], treats: [], boxes: [], dogs: [], hero: null };
  const h = [];
  r.map.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '#') L.blocks.push([x, y]);
    if (c === 'o') L.yarn.push([x, y]);
    if (c === 'H') h.push([x, y]);
    if (c === 'f') L.treats.push([x, y]);
    if (c === 'B') L.boxes.push([x, y]);
    if (c === 'M') L.mimi = [x, y];
    if (c > 0) L.dogs.push([Object.keys(DOGS)[c - 1], x, y]);
  }));
  L.waves = r.waves.map(w => ({ n: L.treats.length, ...w })); // a fish wave uses every fish on the map
  const [x, y] = h[0], [a, b] = h.at(-1);
  L.hero = { kind: r.hero, x, y, w: a - x + 1, h: b - y + 1 };
  return L;
});
