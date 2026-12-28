// A room is a grid, 13 x 11 unless its map is larger or smaller (see SIZE), and everything in it takes up whole tiles.
//   #  block        H  centrepiece (one 3 x 3 square)    f  a still catch  B  cardboard box
//   M  Mimi         1 to 9, a, b  a dog, by its key in DOGS          space  open floor
//   o  a ball of yarn that is there from the start, just like one Mimi rolled out
// Difficulty comes from two sides. Inside a room, each wave holds one kind of catch and starts when the last is cleared.
// Kinds come in the order of KINDS, easiest first, at most three a room. From room to room there is more prey, and harder kinds.
// The dogs do it by breed: each place has two rooms, the first with one new dog, the second with one dog more.
// max: critters out at once. par: seconds for the speed star.
// at: on a wave, the tiles its catches start on, as [x, y]. They are all there when the wave starts. Without it, still catches fill every f,
// and n of a moving kind turn up at random places, at most max at once. Rooms are easiest to lay out in the level studio, studio.html.
// bowl: true and nip: true make food bowls and catnip turn up now and then. No room has them, or boxes, for now.
export const W = 13, H = 11; // the usual size of a room
export const SIZE = { w: [7, 9, 11, 13, 15, 17, 19], h: [7, 8, 9, 10, 11, 12, 13, 14, 15] }; // the sizes a room can have. Always an odd width, so it has a middle; larger, and its tiles get too small on a phone
export const ROW = 32; // tiles are numbered y * ROW + x, whatever the size of the room
export const KINDS = ['fish', 'bell', 'chick', 'pigeon', 'frog', 'dot', 'mouse'];
export const STILL = ['fish', 'bell']; // these never move: a wave of them fills every f on the map
export const MIMI = 5; // tiles a second
// The dogs, after the enemies of Bad Ice Cream. What each brain does is in game.js. key: its letter on a room's map.
// speed, charge, chase, jump and tunnel are shares of Mimi's speed, the rest is seconds.
// tear: how long yarn holds it up, digs: in how many goes, tears: how much goes at once, if more than the ball in front.
// A dog without tear can't break yarn. pause: how long it stands still after breaking yarn, or after running into something.
export const DOGS = {
  bulldog: { key: '1', brain: 'patrol', speed: .85 },
  puppy: { key: '2', brain: 'wander', speed: .6 },
  pug: { key: '6', brain: 'chase', speed: .65 },
  dalmatian: { key: '7', brain: 'chase', speed: .9 },
  dachshund: { key: '3', brain: 'barge', speed: .6, tear: 1.5, digs: 3 },
  shepherd: { key: '4', brain: 'chase', speed: .7, tear: 1, tears: 'around', pause: 1 },
  collie: { key: '5', brain: 'barge', speed: .85, tear: 1.5, tears: 'row', pause: .5 },
  beagle: { key: '8', brain: 'moods', speed: .6, chase: .9, mood: 6 }, // mood: how long it wanders, and then how long it chases
  greyhound: { key: '9', brain: 'spot', speed: .7, charge: 1.5, alert: .4, pause: .45 },
  poodle: { key: 'a', brain: 'leap', speed: .5, jump: 1.25 },
  // down: digging in, up: the warning before it comes out, again: until it can dig once more, sat: Mimi still for this long is found right where she is
  terrier: { key: 'b', brain: 'burrow', speed: .65, tunnel: .7, down: .6, up: .8, again: 2, sat: 1.5 },
};
// Speeds are tiles a second, distances are tiles, the rest is seconds. Each kind of prey is as hard as one of the fruits in Bad Ice Cream, and the same in every room.
export const PACE = {
  chick: { speed: 1.5 }, // strawberry
  pigeon: { speed: 1.8, rest: 4.5 }, // pineapple. rest: how long until it wants to flutter over something again
  frog: { speed: 7, rest: .14, sense: 2.8 }, // kiwi. speed of a hop, pause after each hop of its flight, how near Mimi must be to scare it
  dot: { rest: 2.4 }, // cherry. rest: how long it holds still
  mouse: { speed: 1.9, sense: 3.1 }, // pear. This is its walk: it always runs exactly as fast as Mimi, so only yarn or a corner stops it
};
export const ROOMS = [
  { name: 'Kitchen 1', theme: 'kitchen', hero: 'table', max: 2, par: 60,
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
  { name: 'Kitchen 2', theme: 'kitchen', hero: 'table', max: 3, par: 65,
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
  { name: 'Living room 1', theme: 'living', hero: 'chair', max: 3, par: 75,
    waves: [
      { kind: 'bell' },
      { kind: 'chick', n: 3 },
      { kind: 'pigeon', n: 2 }],
    map: ['f  f  2  f  f',
          ' ##       ## ',
          '    f   f    ',
          'f   fHHHf   f',
          'f    HHH    f',
          '    fHHHf    ',
          '    f   f    ',
          ' ooo     ooo ',
          '      f      ',
          ' ff #   # ff ',
          '      M      '] },
  { name: 'Living room 2', theme: 'living', hero: 'chair', max: 3, par: 80,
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
          '             ',
          '   o  f  o   ',
          '             ',
          ' ##f     f## ',
          'f     M     f'] },
  { name: 'Bedroom 1', theme: 'bedroom', hero: 'bed', max: 4, par: 100,
    waves: [
      { kind: 'fish' },
      { kind: 'dot', n: 4 },
      { kind: 'mouse', n: 3 }],
    map: ['   ff 3 ff   ',
          '  o  HHH  o  ',
          ' oo  HHH  oo ',
          '  f  HHH  f  ',
          'f    f f    f',
          'f ##     ## f',
          '             ',
          '    oo oo    ',
          ' oo f   f oo ',
          'ff         ff',
          '      M      '] },
  { name: 'Bedroom 2', theme: 'bedroom', hero: 'bed', max: 4, par: 105,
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
          ' ##o HHH o## ',
          'ooo       ooo',
          'f oo ofo oo f',
          'ooo #ooo# ooo',
          ' f   oMo   f '] },
  { name: 'Garden 1', theme: 'garden', hero: 'fountain', max: 4, par: 110,
    waves: [
      { kind: 'pigeon', n: 3 },
      { kind: 'frog', n: 3 },
      { kind: 'mouse', n: 3 }],
    map: ['      4      ',
          '  ooo   ooo  ',
          '             ',
          '             ',
          '  o  HHH  o  ',
          '  o  HHH  o  ',
          '  o  HHH  o  ',
          '             ',
          '             ',
          '  ##o   o##  ',
          '      M      '] },
  { name: 'Garden 2', theme: 'garden', hero: 'fountain', max: 4, par: 115,
    waves: [
      { kind: 'pigeon', n: 4 },
      { kind: 'frog', n: 3 },
      { kind: 'mouse', n: 3 }],
    map: [' 4   o#o   1 ',
          '  oo#ooo#oo  ',
          ' # o ooo o # ',
          'oo#oo   oo#oo',
          ' ooooHHHoooo ',
          '#ooo HHH ooo#',
          'ooo oHHHo ooo',
          'oooo     oooo',
          'ooo oo oo ooo',
          ' oo#ooooo#oo ',
          '     oMo     '] },
  { name: 'Party 1', theme: 'party', hero: 'tower', max: 5, par: 125,
    waves: [
      { kind: 'frog', n: 4 },
      { kind: 'dot', n: 4 },
      { kind: 'mouse', n: 3 }],
    map: ['      5      ',
          ' ## ## ## ## ',
          ' #         # ',
          '             ',
          '     HHH     ',
          '#    HHH    #',
          '  #  HHH  #  ',
          '             ',
          ' #         # ',
          ' ## ## ## ## ',
          '      M      '] },
  { name: 'Party 2', theme: 'party', hero: 'tower', max: 5, par: 135,
    waves: [
      { kind: 'frog', n: 4 },
      { kind: 'dot', n: 4 },
      { kind: 'mouse', n: 4 }],
    map: ['5     #     2',
          '  ##     ##  ',
          '     ###     ',
          ' #         # ',
          ' #   HHH   # ',
          '     HHH     ',
          '#    HHH    #',
          '  #       #  ',
          ' ##  # #  ## ',
          '     # #     ',
          '      M      '] },
];
const BREED = Object.fromEntries(Object.entries(DOGS).map(([kind, d]) => [d.key, kind]));
// Turns a room as written above into what the game plays. The studio uses it too.
export const build = r => {
  const L = { ...r, w: r.map[0].length, h: r.map.length, blocks: [], yarn: [], treats: [], boxes: [], dogs: [], hero: null };
  const h = [];
  r.map.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '#') L.blocks.push([x, y]);
    if (c === 'o') L.yarn.push([x, y]);
    if (c === 'H') h.push([x, y]);
    if (c === 'f') L.treats.push([x, y]);
    if (c === 'B') L.boxes.push([x, y]);
    if (c === 'M') L.mimi = [x, y];
    if (BREED[c]) L.dogs.push([BREED[c], x, y]);
  }));
  L.waves = r.waves.map(w => w.at ? { ...w, n: w.at.length } : { n: L.treats.length, ...w }); // a still wave uses every f on the map
  const [x, y] = h[0], [a, b] = h.at(-1);
  L.hero = { kind: r.hero, x, y, w: a - x + 1, h: b - y + 1 };
  return L;
};
export const LEVELS = ROOMS.map(build);
// The same room with other dogs, to try a breed out: they start where its own dogs do, then on the other side of the room.
export const swapDogs = (L, kinds) => {
  const spots = L.dogs.flatMap(([, x, y]) => [[x, y], [L.w - 1 - x, y]]).filter(([x, y], i, l) => l.findIndex(q => q[0] === x && q[1] === y) === i);
  return { ...L, dogs: kinds.map((kind, i) => [kind, ...spots[i % spots.length]]) };
};
