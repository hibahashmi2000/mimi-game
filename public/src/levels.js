// Every room is a 13 x 11 grid, and everything in it takes up whole tiles.
//   #  block        H  centrepiece (one 3 x 3 square)    f  a still catch  B  cardboard box
//   M  Mimi         1 to 5  a dog, in the order of DOGS               space  open floor
//   o  a ball of yarn that is there from the start, just like one Mimi rolled out
// Difficulty comes from two sides. Inside a room, each wave holds one kind of catch and starts when the last is cleared.
// Kinds come in the order of KINDS, easiest first, at most three a room. From room to room there is more prey, and harder kinds.
// The dogs do it by breed: each place has two rooms, the first with one new, cleverer dog, the second with one dog more.
// max: critters out at once. par: seconds for the speed star.
export const W = 13, H = 11;
export const KINDS = ['fish', 'bell', 'chick', 'pigeon', 'frog', 'dot', 'mouse'];
export const STILL = ['fish', 'bell']; // these never move: a wave of them fills every f on the map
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
// Speeds and seconds as above, distances are tiles. Each kind of prey is as hard as one of the fruits in Bad Ice Cream, and the same in every room.
export const PACE = {
  chick: { speed: 1.5 }, // strawberry
  pigeon: { speed: 1.8, rest: 4.5 }, // pineapple. rest: how long until it wants to flutter over something again
  frog: { speed: 7.2, rest: .12, sense: 2.8 }, // kiwi. speed of a hop, pause after each hop of its flight, how near Mimi must be to scare it
  dot: { rest: 2.4 }, // cherry. rest: how long it holds still
  mouse: { speed: 1.9, sense: 3.1 }, // pear. This is its walk: it always runs exactly as fast as Mimi, so only yarn or a corner stops it
};
const ROOMS = [
  { name: 'Kitchen 1', theme: 'kitchen', hero: 'table', max: 2, par: 60, nip: false,
    waves: [
      { kind: 'fish' },
      { kind: 'chick', n: 3 }],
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
      { kind: 'chick', n: 4 }],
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
      { kind: 'bell' },
      { kind: 'chick', n: 3 },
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
      { kind: 'bell' },
      { kind: 'chick', n: 3 },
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
  { name: 'Bedroom 1', theme: 'bedroom', hero: 'bed', max: 4, par: 100, nip: true,
    waves: [
      { kind: 'fish' },
      { kind: 'dot', n: 4 },
      { kind: 'mouse', n: 3 }],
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
  { name: 'Bedroom 2', theme: 'bedroom', hero: 'bed', max: 4, par: 105, nip: true,
    waves: [
      { kind: 'fish' },
      { kind: 'dot', n: 5 },
      { kind: 'mouse', n: 3 }],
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
  { name: 'Garden 1', theme: 'garden', hero: 'fountain', max: 4, par: 110, nip: true,
    waves: [
      { kind: 'pigeon', n: 3 },
      { kind: 'frog', n: 3 },
      { kind: 'mouse', n: 3 }],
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
  { name: 'Garden 2', theme: 'garden', hero: 'fountain', max: 4, par: 115, nip: true,
    waves: [
      { kind: 'pigeon', n: 4 },
      { kind: 'frog', n: 3 },
      { kind: 'mouse', n: 3 }],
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
  { name: 'Party 1', theme: 'party', hero: 'tower', max: 5, par: 125, nip: true,
    waves: [
      { kind: 'frog', n: 4 },
      { kind: 'dot', n: 4 },
      { kind: 'mouse', n: 3 }],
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
  { name: 'Party 2', theme: 'party', hero: 'tower', max: 5, par: 135, nip: true,
    waves: [
      { kind: 'frog', n: 4 },
      { kind: 'dot', n: 4 },
      { kind: 'mouse', n: 4 }],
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
export const LEVELS = ROOMS.map(r => {
  const L = { ...r, blocks: [], yarn: [], treats: [], boxes: [], dogs: [], hero: null };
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
  L.waves = r.waves.map(w => ({ n: L.treats.length, ...w })); // a still wave uses every f on the map
  const [x, y] = h[0], [a, b] = h.at(-1);
  L.hero = { kind: r.hero, x, y, w: a - x + 1, h: b - y + 1 };
  return L;
});
