// Every room is a 13 x 11 grid, and everything in it takes up whole tiles.
//   #  block        H  centrepiece (one rectangle)    f  fish treat    B  cardboard box
//   M  Mimi         1 bulldog   2 dachshund   3 puppy                  space  open floor
// knocks: [x, y] of blocks with a flowerpot Mimi can push off. max: critters out at once. par: seconds for the speed star.
export const W = 13, H = 11;
const ROOMS = [
  { name: 'The kitchen', theme: 'kitchen', hero: 'table', mice: 6, flies: 0, max: 3, par: 50, nip: false,
    tip: 'Hold Space to lay yarn, then walk back onto your own trail to close the loop.',
    map: ['fff   1   fff',
          'f ##     ## f',
          '  #  f f  #  ',
          '     HHH     ',
          ' #f  HHH  f# ',
          ' #f       f# ',
          '    f   f    ',
          '  #  ###  #  ',
          'f ##     ## f',
          'fff   f   fff',
          '      M      '],
    knocks: [[3, 1], [9, 1], [6, 7]] },
  { name: 'The living room', theme: 'living', hero: 'chair', mice: 5, flies: 3, max: 4, par: 65, nip: false,
    tip: 'Butterflies fly over furniture. Only a yarn loop can catch them.',
    map: ['  ff  1  ff  ',
          ' ##  # #  ## ',
          ' #  f   f  # ',
          'f   fHHHf   f',
          'f B  HHH  B f',
          '    fHHHf    ',
          ' #  f   f  # ',
          ' ##  # #  ## ',
          '      f      ',
          ' ff #   # ff ',
          '      M      '],
    knocks: [[2, 1], [10, 1], [2, 7], [10, 7]] },
  { name: 'The bedroom', theme: 'bedroom', hero: 'bed', mice: 7, flies: 3, max: 4, par: 80, nip: true,
    tip: 'The dachshund runs ahead to cut you off. Double back!',
    map: ['1 ff     ff 2',
          '  #  HHH  #  ',
          ' ##  HHH  ## ',
          '  f  HHH  f  ',
          'f    f f    f',
          'f ##  B  ## f',
          '  #       #  ',
          '    ## ##    ',
          ' ## f   f ## ',
          'ff         ff',
          '      M      '],
    knocks: [[2, 1], [10, 1], [4, 7], [8, 7]] },
  { name: 'The garden', theme: 'garden', hero: 'stall', mice: 6, flies: 4, max: 4, par: 90, nip: true,
    tip: 'The puppy loves yarn and will bite straight through your trail.',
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
          '      M      '],
    knocks: [[4, 1], [8, 1], [2, 9], [10, 9]] },
  { name: 'Everyone is home', theme: 'party', hero: 'tower', mice: 8, flies: 4, max: 5, par: 110, nip: true,
    tip: 'All three dogs. Swish your tail when they corner you.',
    map: ['2  f  1  f  3',
          ' ## ## ## ## ',
          ' #    f    # ',
          '   f     f   ',
          ' B   HHH   B ',
          '# f  HHH  f #',
          '  #  HHH  #  ',
          '   f     f   ',
          ' #    f    # ',
          ' ## ## ## ## ',
          '      M      '],
    knocks: [[4, 1], [8, 1], [4, 9], [8, 9]] },
];
const DOG = { 1: 'bulldog', 2: 'dachshund', 3: 'puppy' };
export const LEVELS = ROOMS.map(r => {
  const L = { ...r, blocks: [], fish: [], boxes: [], dogs: [], hero: null };
  const h = [];
  r.map.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '#') L.blocks.push([x, y]);
    if (c === 'H') h.push([x, y]);
    if (c === 'f') L.fish.push([x, y]);
    if (c === 'B') L.boxes.push([x, y]);
    if (c === 'M') L.mimi = [x, y];
    if (DOG[c]) L.dogs.push([DOG[c], x, y]);
  }));
  const [x, y] = h[0], [a, b] = h.at(-1);
  L.hero = { kind: r.hero, x, y, w: a - x + 1, h: b - y + 1 };
  return L;
});
