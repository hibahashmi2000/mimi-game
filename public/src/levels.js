// A room is a grid, 13 x 11 unless its map is larger or smaller (see SIZE), and everything in it takes up whole tiles.
//   #  block        f  a still catch
//   M  Mimi         1 to 9, a, b  a dog, by its key in DOGS          space  open floor
//   o  a cardboard box that is there from the start, just like one Mimi laid down
//   any other character: a set piece, by its key in PIECES. A large one is written on every tile it covers.
// Difficulty comes from two sides. Inside a room, each wave holds one kind of catch and starts when the last is cleared.
// Kinds come in the order of KINDS, easiest first, at most three a room (levels 1 to 5 have only fish or only bell balls, in another colour each wave). From room to room there is more prey, and harder kinds.
// The dogs do it by breed: every two rooms bring a new one, first alone and then with one dog more. Levels 1 to 5 are the user's own layouts and go their own way.
// max: critters out at once. par: seconds for the speed star.
// at: on a wave, the tiles its catches start on, as [x, y]. They are all there when the wave starts. Without it, still catches fill every f,
// and n of a moving kind turn up at random places, at most max at once. Rooms are easiest to lay out in the level studio, studio.html.
// colour: on a wave of still catches, the one colour they all have, from COLOURS. Without it the three are mixed.
// bowl: true and nip: true make food bowls and catnip turn up now and then. No room has them for now.
// hidden: true keeps a room out of the game, for instance until it has been redesigned. It stays in this list, as stars are saved by a room's place in it, and in the level studio.
export const W = 13, H = 11; // the usual size of a room
export const SIZE = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16]; // how many tiles a room can have, across and down. Larger, and they get too small on a phone. An even width has no middle column
export const ROW = 32; // tiles are numbered y * ROW + x, whatever the size of the room
export const KINDS = ['fish', 'bell', 'chick', 'pigeon', 'frog', 'dot', 'mouse'];
export const STILL = ['fish', 'bell']; // these never move: a wave of them fills every f on the map
export const COLOURS = { fish: ['orange', 'red', 'violet'], bell: ['blue', 'pink', 'purple'] }; // in the order the art has them
export const hueOf = w => w.colour ? COLOURS[w.kind].indexOf(w.colour) : null; // the number of a wave's colour, null when they are mixed
export const MIMI = 5; // tiles a second
// The dogs, after the enemies of Bad Ice Cream. What each brain does is in game.js. key: its letter on a room's map.
// speed, charge, chase, jump and tunnel are shares of Mimi's speed, the rest is seconds.
// tear: how long a box holds it up, digs: in how many goes, tears: how much goes at once, if more than the box in front.
// A dog without tear can't break boxes. pause: how long it stands still after breaking one, or after running into something.
export const DOGS = {
  bulldog: { key: '1', brain: 'patrol', speed: .85 },
  puppy: { key: '2', brain: 'wander', speed: .6 },
  pug: { key: '6', brain: 'chase', speed: .65 },
  dalmatian: { key: '7', brain: 'chase', speed: .9 },
  dachshund: { key: '3', brain: 'barge', speed: .6, tear: 1.5, digs: 3 },
  shepherd: { key: '4', brain: 'chase', speed: .7, tear: 1, tears: 'around', pause: 1 },
  collie: { key: '5', brain: 'barge', speed: .85, tear: 1.5, tears: 'row', pause: .5 },
  beagle: { key: '8', brain: 'moods', speed: .6, chase: .9, mood: 6, howl: .6 }, // mood: how long it wanders, and then how long it chases, howl: how long it stops to howl before a chase
  greyhound: { key: '9', brain: 'spot', speed: .7, charge: 1.5, alert: .4, pause: .45 },
  poodle: { key: 'a', brain: 'leap', speed: .5, jump: 1.25 },
  // down: digging in, up: the warning before it comes out, again: until it can dig once more, sat: Mimi still for this long is found right where she is
  terrier: { key: 'b', brain: 'burrow', speed: .65, tunnel: .7, down: .6, up: .8, again: 2, sat: 1.5 },
};
// The set pieces, after those of Bad Ice Cream. key: its character on a room's map. w, h: its size in tiles.
// rule: what it does. block: nothing gets through it, and nothing breaks it. The rest is in game.js:
// fire: hurts Mimi, but a box puts it out for a while, until it is burned. vent: blows away a box that stands on it. wet: stops Mimi and her boxes, no one else. arrow: carries everyone one tile along dir.
export const PIECES = {
  table: { key: 'T', w: 4, h: 4, rule: 'block' }, // igloo
  fountain: { key: 'W', w: 4, h: 4, rule: 'block' },
  bed: { key: 'D', w: 4, h: 4, rule: 'block' },
  couch: { key: 'C', w: 4, h: 2, rule: 'block' }, // cabin
  tower: { key: 'K', w: 2, h: 3, rule: 'block' }, // snowman
  well: { key: 'U', w: 2, h: 2, rule: 'block' }, // stone well
  washer: { key: 'L', w: 2, h: 2, rule: 'block' }, // cinder block
  stoveBlue: { key: 't', w: 1, h: 1, rule: 'block' }, // bricks
  stoveBrown: { key: 'n', w: 1, h: 1, rule: 'block' },
  brickRed: { key: 'r', w: 1, h: 1, rule: 'block' }, // striped block
  brickBlue: { key: 'l', w: 1, h: 1, rule: 'block' },
  brickYellow: { key: 'y', w: 1, h: 1, rule: 'block' },
  log: { key: 'g', w: 1, h: 1, rule: 'block' }, // cut tree trunk
  campfire: { key: '*', w: 1, h: 1, rule: 'fire' },
  vent: { key: '=', w: 1, h: 1, rule: 'vent' }, // hot tile
  puddle: { key: '~', w: 1, h: 1, rule: 'wet' }, // invisible block
  arrowUp: { key: '^', w: 1, h: 1, rule: 'arrow', dir: 'up' },
  arrowDown: { key: 'v', w: 1, h: 1, rule: 'arrow', dir: 'down' },
  arrowLeft: { key: '<', w: 1, h: 1, rule: 'arrow', dir: 'left' },
  arrowRight: { key: '>', w: 1, h: 1, rule: 'arrow', dir: 'right' },
};
// Speeds are tiles a second, distances are tiles, the rest is seconds. Each kind of prey is as hard as one of the fruits in Bad Ice Cream, and the same in every room.
export const PACE = {
  chick: { speed: 1.5 }, // strawberry
  pigeon: { speed: 1.8, rest: 4.5 }, // pineapple. rest: how long until it wants to flutter over something again
  frog: { speed: 7, rest: .14, sense: 2.8 }, // kiwi. speed of a hop, pause after each hop of its flight, how near Mimi must be to scare it
  dot: { rest: 2.4 }, // cherry. rest: how long it holds still
  mouse: { speed: 1.9, sense: 3.1 }, // pear. This is its walk: it always runs exactly as fast as Mimi, so only a box or a corner stops it
};
// A room is called by its place in this list, never by its setting, which can change.
export const ROOMS = [
  { name: 'Level 1', theme: 'kitchen', max: 2, par: 60,
    waves: [
      { kind: 'fish', colour: 'orange' },
      { kind: 'fish', colour: 'red', at: [[7, 3], [8, 3], [3, 7], [12, 7], [3, 8], [12, 8], [7, 12], [8, 12]] }],
    map: ['oooooooooooooooo',
          'off          ffo',
          'of            fo',
          'o  ooo    ooo  o',
          'o  off    ffo  o',
          'o  o        o  o',
          'o     TTTT     o',
          'o     TTTT     o',
          'o     TTTT    1o',
          'o     TTTT     o',
          'o  o   M    o  o',
          'o  off    ffo  o',
          'o  ooo    ooo  o',
          'of            fo',
          'off          ffo',
          'oooooooooooooooo'] },
  { name: 'Level 2', theme: 'kitchen', max: 3, par: 65,
    waves: [
      { kind: 'fish', colour: 'orange' },
      { kind: 'fish', colour: 'violet', at: [[1, 2], [6, 2], [10, 2], [1, 4], [14, 7], [14, 9], [3, 13], [4, 13], [7, 13], [8, 13]] }],
    map: ['foooooooooooooof',
          'oooooooooooooooo',
          'o1oooo  M  ooooo',
          'o oooooooooooooo',
          'o ooooooooooofoo',
          'oooooooooooooooo',
          'ooooooTTTToooooo',
          'ooooooTTTToooo1o',
          'ooooooTTTToooo o',
          'oofoooTTTToooo o',
          'oooooooooooooooo',
          'oooooooooooooooo',
          'oooooooooooooofo',
          'ooo1     ooooooo',
          'oooooooooooooooo',
          'fooooooofooooooo'] },
  { name: 'Level 3', theme: 'kitchen', max: 3, par: 75,
    waves: [
      { kind: 'bell', colour: 'blue' },
      { kind: 'bell', colour: 'purple', at: [[6, 1], [7, 1], [1, 3], [3, 3], [6, 3], [7, 3], [10, 3], [12, 3], [1, 5], [3, 5], [10, 5], [12, 5], [1, 7], [3, 7], [10, 7], [12, 7], [1, 9], [3, 9], [6, 9], [7, 9], [10, 9], [12, 9], [6, 11], [7, 11]] }],
    map: ['oooooooooooooo',
          'o2          2o',
          'o oMo ff o o o',
          'o f        f o',
          'ofof TTTT fofo',
          'o f  TTTT  f o',
          'ofof TTTT fofo',
          'o f  TTTT  f o',
          'ofof      fofo',
          'o f        f o',
          'o o o ff o o o',
          'o2          2o',
          'oooooooooooooo'] },
  { name: 'Level 4', theme: 'garden', max: 3, par: 80,
    waves: [
      { kind: 'fish', colour: 'red' },
      { kind: 'fish', colour: 'violet', at: [[1, 0], [3, 0], [5, 0], [0, 1], [2, 1], [4, 1], [1, 2], [0, 3], [2, 3], [1, 4], [0, 5], [2, 5], [10, 7], [12, 7], [11, 8], [10, 9], [12, 9], [11, 10], [8, 11], [10, 11], [12, 11], [7, 12], [9, 12], [11, 12]] }],
    map: ['  M   g f f f',
          '      gf f f ',
          '      g f f f',
          '   ooooooo f ',
          '   ooooooof f',
          '   ooooooo   ',
          'gggooo3oooggg',
          ' f ooooooo   ',
          'f fooooooo   ',
          ' f ooooooo   ',
          'f f f g      ',
          ' f f fg      ',
          'f f f g      '] },
  { name: 'Level 5', theme: 'bedroom', max: 4, par: 100,
    waves: [
      { kind: 'fish', colour: 'red' },
      { kind: 'fish', colour: 'violet', at: [[3, 1], [10, 1], [1, 3], [5, 3], [8, 3], [12, 3], [3, 5], [10, 5], [3, 6], [10, 6], [1, 8], [5, 8], [8, 8], [12, 8], [3, 10], [10, 10]] },
      { kind: 'fish', colour: 'orange', at: [[3, 3], [10, 3], [3, 8], [10, 8]] }],
    map: ['ff    M     ff',
          'ff          ff',
          '  ooo    ooo  ',
          '  o o    o o  ',
          '  ooo    ooo  ',
          '      LL      ',
          '      LL      ',
          '  ooo    ooo  ',
          '  o o    o o  ',
          '  ooo   8ooo  ',
          'ff          ff',
          'ff          ff'] },
  { name: 'Level 6', theme: 'bedroom', max: 4, par: 105, hidden: true,
    waves: [
      { kind: 'fish' },
      { kind: 'dot', n: 5 },
      { kind: 'mouse', n: 3 }],
    map: ['3  fo   of  3',
          '  oooo oooo  ',
          ' of  ooo  fo ',
          'oooo     oooo',
          'f    DDDD   f',
          'o  o DDDDo  o',
          ' ##o DDDDo## ',
          'oooo DDDDoooo',
          'f oo ofo oo f',
          'ooo #ooo# ooo',
          ' f   oMo   f '] },
  { name: 'Level 7', theme: 'garden', max: 4, par: 110, hidden: true,
    waves: [
      { kind: 'pigeon', n: 3 },
      { kind: 'frog', n: 3 },
      { kind: 'mouse', n: 3 }],
    map: ['      4      ',
          '  ooo   ooo  ',
          '             ',
          '             ',
          '  o  WWWW o  ',
          '  o  WWWW o  ',
          '  o  WWWW o  ',
          '     WWWW    ',
          '             ',
          '  ##o   o##  ',
          '      M      '] },
  { name: 'Level 8', theme: 'garden', max: 4, par: 115, hidden: true,
    waves: [
      { kind: 'pigeon', n: 4 },
      { kind: 'frog', n: 3 },
      { kind: 'mouse', n: 3 }],
    map: [' 4   o#o   1 ',
          '  oo#ooo#oo  ',
          ' # o ooo o # ',
          'oo#o     o#oo',
          ' ooo WWWWooo ',
          '#ooo WWWWooo#',
          'oooo WWWWoooo',
          'oooo WWWWoooo',
          'ooo oo oo ooo',
          ' oo#ooooo#oo ',
          '     oMo     '] },
  { name: 'Level 9', theme: 'party', max: 5, par: 125, hidden: true,
    waves: [
      { kind: 'frog', n: 4 },
      { kind: 'dot', n: 4 },
      { kind: 'mouse', n: 3 }],
    map: ['      5      ',
          ' ## ## ## ## ',
          ' #         # ',
          '             ',
          '      KK     ',
          '#     KK    #',
          '  #   KK  #  ',
          '             ',
          ' #         # ',
          ' ## ## ## ## ',
          '      M      '] },
  { name: 'Level 10', theme: 'party', max: 5, par: 135, hidden: true,
    waves: [
      { kind: 'frog', n: 4 },
      { kind: 'dot', n: 4 },
      { kind: 'mouse', n: 4 }],
    map: ['5     #     2',
          '  ##     ##  ',
          '     ###     ',
          ' #         # ',
          ' #    KK   # ',
          '      KK     ',
          '#     KK    #',
          '  #       #  ',
          ' ##  # #  ## ',
          '     # #     ',
          '      M      '] },
];
// Three rooms with every set piece, to look at them and try them out: ?pieces in the address.
const SHOWROOM = [
  { name: 'Large pieces', theme: 'living', max: 3, par: 99, waves: [{ kind: 'chick', n: 3 }, { kind: 'mouse', n: 3 }],
    map: ['TTTT  2  WWWW',
          'TTTT  KK WWWW',
          'TTTT  KK WWWW',
          'TTTT  KK WWWW',
          '             ',
          '             ',
          ' DDDD UU CCCC',
          ' DDDD UU CCCC',
          ' DDDD        ',
          ' DDDD    LL  ',
          '      M  LL  '] },
  { name: 'Small pieces', theme: 'garden', max: 3, par: 99, waves: [{ kind: 'pigeon', n: 3 }, { kind: 'mouse', n: 3 }],
    map: ['6            ',
          ' ttt nnn ### ',
          ' ttt n   ### ',
          '             ',
          ' rrr lll yyy ',
          '             ',
          ' gggggg r l y',
          '             ',
          ' tn  UU  LL  ',
          ' nt  UU  LL  ',
          '      M      '] },
  { name: 'Special tiles', theme: 'kitchen', max: 3, par: 99, waves: [{ kind: 'chick', n: 3 }, { kind: 'mouse', n: 3 }],
    map: ['      7      ',
          '  >>>>>>>>v  ',
          '  ^       v  ',
          '  ^ ~~ ~~ v  ',
          '  ^ ~   ~ v  ',
          '  ^  ===  v  ',
          '             ',
          ' ###*###*### ',
          '             ',
          '   *  =  ~   ',
          '      M      '] },
];
const BREED = Object.fromEntries(Object.entries(DOGS).map(([kind, d]) => [d.key, kind]));
const PIECE = Object.fromEntries(Object.entries(PIECES).map(([kind, p]) => [p.key, kind]));
// Reads a room's map. A set piece must have its full size on it, or this fails and says where.
export function build(r) {
  const L = { ...r, w: r.map[0].length, h: r.map.length, blocks: [], pieces: [], boxes: [], treats: [], dogs: [] }, taken = new Set();
  r.map.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '#') L.blocks.push([x, y]);
    else if (c === 'o') L.boxes.push([x, y]);
    else if (c === 'f') L.treats.push([x, y]);
    else if (c === 'M') L.mimi = [x, y];
    else if (BREED[c]) L.dogs.push([BREED[c], x, y]);
    else if (PIECE[c]) {
      if (taken.has(`${x},${y}`)) return;
      const kind = PIECE[c], { w, h } = PIECES[kind];
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
        if (r.map[j]?.[i] !== c || taken.has(`${i},${j}`)) throw new Error(`${r.name}: the ${kind} at ${x},${y} must be ${w} x ${h} tiles`);
        taken.add(`${i},${j}`);
      }
      L.pieces.push({ kind, x, y, w, h });
    } else if (c !== ' ') throw new Error(`${r.name}: nothing has the key ${c}, at ${x},${y}`);
  }));
  for (const w of r.waves) if (w.colour && !COLOURS[w.kind]?.includes(w.colour)) throw new Error(`${r.name}: no ${w.kind} is ${w.colour}`);
  L.waves = r.waves.map(w => w.at ? { ...w, n: w.at.length } : { n: L.treats.length, ...w }); // a still wave uses every f on the map
  return L;
}
export const LEVELS = ROOMS.map(build), SAMPLES = SHOWROOM.map(build);
// The same room with other dogs, to try a breed out: they start where its own dogs do, then on the other side of the room, if there is open floor there.
export const swapDogs = (L, kinds) => {
  const spots = L.dogs.flatMap(([, x, y]) => [[x, y], [L.w - 1 - x, y]]).filter(([x, y], i, l) => (' f'.includes(L.map[y][x]) || BREED[L.map[y][x]]) && l.findIndex(q => q[0] === x && q[1] === y) === i);
  return { ...L, dogs: kinds.map((kind, i) => [kind, ...spots[i % spots.length]]) };
};
