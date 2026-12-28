// Every room is a 13 x 11 grid, and everything in it takes up whole tiles.
//   #  block        H  centrepiece (one 3 x 3 square)    f  bagged fish    B  cardboard box
//   M  Mimi         1 to 9, a, b  a dog, by its key in DOGS          space  open floor
//   o  a ball of yarn that is there from the start, just like one Mimi rolled out
// Difficulty comes from two sides. Inside a room, each wave holds one kind of catch and starts when the last is cleared.
// Kinds come in the order of KINDS, easiest first, at most three a room. From room to room PACE makes the prey sharper.
// The dogs do it by breed: each place has two rooms, the first with one new dog, the second with one dog more.
// max: critters out at once. par: seconds for the speed star.
export const W = 13, H = 11;
export const KINDS = ['fish', 'mouse', 'pigeon', 'frog', 'dot'];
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
// Speeds are tiles a second, distances are tiles, the rest is seconds.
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
const BREED = Object.fromEntries(Object.entries(DOGS).map(([kind, d]) => [d.key, kind]));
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
    if (BREED[c]) L.dogs.push([BREED[c], x, y]);
  }));
  L.waves = r.waves.map(w => ({ n: L.treats.length, ...w })); // a fish wave uses every fish on the map
  const [x, y] = h[0], [a, b] = h.at(-1);
  L.hero = { kind: r.hero, x, y, w: a - x + 1, h: b - y + 1 };
  return L;
});
// The same room with other dogs, to try a breed out: they start where its own dogs do, then on the other side of the room.
export const swapDogs = (L, kinds) => {
  const spots = L.dogs.flatMap(([, x, y]) => [[x, y], [W - 1 - x, y]]).filter(([x, y], i, l) => l.findIndex(q => q[0] === x && q[1] === y) === i);
  return { ...L, dogs: kinds.map((kind, i) => [kind, ...spots[i % spots.length]]) };
};
