// Every room is a 13 x 11 grid, and everything in it takes up whole tiles.
//   #  block        H  centrepiece (one 3 x 3 square)    f  bagged fish    B  cardboard box
//   M  Mimi         1 to 5  a dog, in the order of DOGS               space  open floor
// Difficulty comes from two sides. Inside a room, each wave holds one kind of catch and starts when the last is cleared.
// Kinds come in the order of KINDS, easiest first, at most three a room. From room to room PACE makes the prey sharper.
// The dogs do it by breed: each place has two rooms, the first with one new, cleverer dog, the second with one dog more.
// max: critters out at once. par: seconds for the speed star.
export const W = 13, H = 11;
export const KINDS = ['fish', 'mouse', 'pigeon', 'frog', 'dot'];
// The dogs, from the simplest brain to the cleverest. What each brain does is in game.js.
// Speeds are tiles a second (Mimi runs at 5.4), sight is tiles, the rest is seconds. To make a dog easier, lengthen its rest first, if it has one.
export const DOGS = {
  bulldog: { brain: 'wander', speed: 2.4 },
  puppy: { brain: 'spot', speed: 2.4, charge: 4.6, sight: 7, alert: .4 },
  dachshund: { brain: 'sniff', speed: 3.3 },
  shepherd: { brain: 'chase', speed: 3.4, sight: 14, chase: 6, rest: 2 },
  collie: { brain: 'herd', speed: 3.5, sight: 20, chase: 5, rest: 2, hops: true },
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
      { kind: 'fish', tip: 'Grab the fish! The bulldog only walks straight: stay out of its way.' },
      { kind: 'mouse', n: 3, tip: 'Mice! Walk into one, or hold Space to ring it.' }],
    map: ['ff    1    ff',
          'f ###   ### f',
          '  #       #  ',
          '     HHH     ',
          '## f HHH f ##',
          '     HHH     ',
          '    f   f    ',
          '  ## ### ##  ',
          'f           f',
          'fff   f   fff',
          '    # M #    '] },
  { name: 'Kitchen 2', theme: 'kitchen', hero: 'table', max: 3, par: 65, nip: false,
    waves: [
      { kind: 'fish', tip: 'Two bulldogs! They only turn when they bump into something.' },
      { kind: 'mouse', n: 4, tip: 'Mice! These run when you come close.' }],
    map: ['1    ###    1',
          '  #       #  ',
          ' ff#     #ff ',
          '     HHH     ',
          '# ## HHH ## #',
          '     HHH     ',
          ' f         f ',
          '  ##  f  ##  ',
          '#  f     f  #',
          '  #   #   #  ',
          'f   # M #   f'] },
  { name: 'Living room 1', theme: 'living', hero: 'chair', max: 3, par: 75, nip: false,
    waves: [
      { kind: 'fish', tip: 'New: the puppy! It charges if it sees you. Step round a corner.' },
      { kind: 'mouse', n: 4, tip: "More mice. The puppy can't resist yarn: trail some to distract it." },
      { kind: 'pigeon', n: 2, tip: 'New: pigeons! Loop them in the air, or grab them once they land.' }],
    map: ['f  f  2  f  f',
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
  { name: 'Living room 2', theme: 'living', hero: 'chair', max: 3, par: 80, nip: false,
    waves: [
      { kind: 'fish', tip: 'Two puppies! Stay out of long straight lines, or hide in a box.' },
      { kind: 'mouse', n: 4, tip: 'Mice! After a charge, a puppy looks for you again at once.' },
      { kind: 'pigeon', n: 3, tip: "Pigeons! Lay your loop where the puppies can't see it." }],
    map: ['2     f     2',
          ' # ##   ## # ',
          ' #         # ',
          '   f HHH f   ',
          ' ##  HHH  ## ',
          'f    HHH    f',
          ' B #     # B ',
          '   #  f  #   ',
          ' #   # #   # ',
          ' ##f     f## ',
          'f     M     f'] },
  { name: 'Bedroom 1', theme: 'bedroom', hero: 'bed', max: 4, par: 85, nip: true,
    waves: [
      { kind: 'fish', tip: 'New: the dachshund! It sniffs out your path. Swish to wipe the scent.' },
      { kind: 'mouse', n: 5, tip: "Quicker mice! Circling won't fool the dachshund: swish instead." },
      { kind: 'dot', n: 3, tip: 'New: laser dots! Too fast to chase. Pounce when they stop.' }],
    map: ['   ff 3 ff   ',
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
  { name: 'Bedroom 2', theme: 'bedroom', hero: 'bed', max: 4, par: 90, nip: true,
    waves: [
      { kind: 'fish', tip: 'Two dachshunds, two noses! Your scent fades, so keep moving.' },
      { kind: 'mouse', n: 5, tip: 'Mice! Hiding in a box wipes your scent too.' },
      { kind: 'dot', n: 4, tip: 'Laser dots! Pounce when they stop.' }],
    map: ['3  f     f  3',
          ' #   ###   # ',
          ' #f       f# ',
          '   ##   ##   ',
          'f    HHH    f',
          '  #  HHH  #  ',
          ' ## BHHHB ## ',
          '             ',
          'f ##  f  ## f',
          '    #   #    ',
          ' f    M    f '] },
  { name: 'Garden 1', theme: 'garden', hero: 'stall', max: 4, par: 95, nip: true,
    waves: [
      { kind: 'mouse', n: 4, tip: 'New: the German shepherd! It comes straight for you. Trip it with yarn.' },
      { kind: 'pigeon', n: 3, tip: 'Pigeons! Close your loop while the shepherd catches its breath.' },
      { kind: 'frog', n: 3, tip: 'New: frogs! They leap over yarn and hedges. Get them as they land.' }],
    map: ['      4      ',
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
  { name: 'Garden 2', theme: 'garden', hero: 'stall', max: 4, par: 100, nip: true,
    waves: [
      { kind: 'mouse', n: 4, tip: 'The bulldog is back, and the shepherd is still after you. Mind both!' },
      { kind: 'pigeon', n: 4, tip: 'Pigeons! One big loop can tangle both dogs.' },
      { kind: 'frog', n: 3, tip: 'Frogs! Get them as they land.' }],
    map: [' 4    #    1 ',
          '   ##   ##   ',
          ' #  B   B  # ',
          ' ##       ## ',
          '     HHH     ',
          '##   HHH   ##',
          '     HHH     ',
          ' ##       ## ',
          ' #   # #   # ',
          '   #     #   ',
          '      M      '] },
  { name: 'Party 1', theme: 'party', hero: 'tower', max: 5, par: 110, nip: true,
    waves: [
      { kind: 'pigeon', n: 4, tip: 'New: the border collie! It cuts you off and hops yarn. Double back!' },
      { kind: 'frog', n: 4, tip: 'The frogs followed you in! A closed loop still tangles the collie.' },
      { kind: 'dot', n: 4, tip: 'Laser dots! Swish if the collie corners you.' }],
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
      { kind: 'pigeon', n: 5, tip: 'The collie brought a puppy! Yarn distracts only the puppy.' },
      { kind: 'frog', n: 4, tip: 'Frogs! Hide in a box if they both come for you.' },
      { kind: 'dot', n: 4, tip: 'Last wave: laser dots! Tangle both dogs in a big loop.' }],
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
  const L = { ...r, pace: PACE[i], blocks: [], treats: [], boxes: [], dogs: [], hero: null };
  const h = [];
  r.map.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '#') L.blocks.push([x, y]);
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
