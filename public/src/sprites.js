// Characters and items, drawn as small pixel maps and shown at double size, so every animal shares one chunky pixel.
// '#' is the outline and '.' is empty. Characters: 24 x 28 maps, tile spans x 4-20, feet on row 25 (48 x 56 on screen).
import { Pix, memo, big } from './pix.js';
import { INK, C } from './tiles.js';

// ---- Mimi: grey tabby, cream face, chest and paws, green eyes ----
const M = { '#': '#140c12', l: '#c4c3c8', m: '#a8a7ad', s: '#8a8790', d: '#69656f', w: '#fff5e4', c: '#ecd2b4', p: '#e9a3a2', n: '#dd7f86', k: '#140c12', e: '#9cc43a' };
const EARS = ['..###.....###', '..#pl#####lp#', '..#plldldllp#', '..#mlmdmdmlm#'];
const SIT = [...EARS,
  '..#mmmmdmmmm#.',
  '.##mmkmmmkmm##',
  '..#dmemmmemd#.',
  '.##mwwwnwwwm##',
  '...#cwwwwwc#..',
  '...#lwwwwwl#..',
  '..#ddmwwwmdd#.',
  '..#mmwwwwwmm#.',
  '..#dmwwwwwmd#.',
  '..#m#ww#ww#m#.',
  '..#s#wc#cw#s#.',
  '...#########..'];
const BACK = ['..###.....###', '..#ml#####lm#', '..#mlldldllm#', '..#mlmdmdmlm#',
  '..#mmmdmdmmm#.',
  '.##dmmmdmmmd##',
  '..#mmmmmmmmm#.',
  '.##ddmmmmmdd##',
  '...#ssssssss#.'.replace('ssssssss#.', 'sssssss#..'),
  '...#lldddll#..',
  '..#mmmmmmmmm#.',
  '..#dmmdddmmd#.',
  '..#mmmmmmmmm#.',
  '..#dmmdddmmd#.',
  '..#ssmmmmmss#.',
  '...#########..'];
// Walking down or up she stands: the sitting head on a body narrower than it, legs side by side with a notch between the paws.
const STAND = [...SIT.slice(0, 9),
  '...#########..',
  '....#mwwwm#...',
  '....#mm#mm#...'];
const STAND_BACK = [...BACK.slice(0, 8),
  '...#sssssss#..',
  '....#lllll#...',
  '....#dmmmd#...',
  '....#mmmmm#...',
  '....#mm#mm#...'];
const SIDE = [
  '.......###.....###.',
  '.......#pl#####lp#.',
  '.......#plldldllp#.',
  '.......#mlmdmdmlm#.',
  '.......#mmmmdmmmm#.',
  '......##mmmkmmmkm##',
  '.......#dmmemmmem#.',
  '...#####mwwwwnwww##',
  '..#llmlml#cwwwwwc#.',
  '..#mdmdmdm#######..',
  '..#mdmdmdmmmwwl#...',
  '..#mmmmmmmmmmwm#...',
  '..#smmcwwwcmmmm#...'];
const TAIL = ['.##..', '#ll#.', '#mm#.', '#dd#.', '#mm#.', '#dd#.', '#mm#.'], PUFF = ['.####.', '#llll#', '#lmml#', '#dddd#', '#mmmm#', '#dddd#', '#mmmm#', '.#mm#.'];
// four short legs under a body, two lifted at a time
function legs(r, xs, y, w, f, coat, sock, pal) { xs.forEach((x, i) => { const up = (f === 1 && i % 2 === 0) || (f === 3 && i % 2 === 1); r.rect(x, y, w + 2, up ? 2 : 3, pal['#']); r.rect(x + 1, y - 1, w, 2, pal[coat]); r.rect(x + 1, y + (up ? 0 : 1), w, 1, pal[sock]); }); }
// two straight legs seen from the front or the back, from row y down to the floor, lifted one at a time
function stand(r, xs, y, w, f, coat, sock, pal) { xs.forEach((x, i) => { const end = f === 1 + i * 2 ? 23 : 25; r.rect(x, y, w + 2, end - y + 1, pal['#']); r.rect(x + 1, y, w, end - y, pal[coat]); r.rect(x + 1, end - 1, w, 1, pal[sock]); }); }

// Her paw as she lays a row of boxes ('push', then 'ease') or takes one back ('reach', then 'pull'), seen from the side, the front and behind. Each: x, y and the drawing.
// From the side and the front y counts from the top of her head, and from behind the paw shows between her ears.
const PAW = {
  side: { push: [16, 9, ['.######.', '#mmmmww#', '#mmmmwc#', '.######.']], ease: [15, 9, ['.####..', '#mmmm#.', '#dmmww#', '.##mwc#', '...###.']],
    reach: [16, 7, ['....###.', '..##www#', '.#mmmwc#', '#mmmm##.', '#dm##...', '.##.....']], pull: [14, 9, ['.####.', '#mmmm#', '#dmww#', '.#wwc#', '..###.']] },
  down: { push: [6, 8, ['.###.###.', '#www#www#', '#wcw#wcw#', '#www#www#', '.###.###.']], ease: [7, 9, ['.##.##.', '#ww#ww#', '#wc#cw#', '.##.##.']],
    reach: [5, 6, ['.###.', '#www#', '#wcw#', '#mmm#', '#dmm#', '.###.']], pull: [6, 9, ['.###.', '#www#', '#wcw#', '.###.']] },
  up: { push: [8, -4, ['.#####.', '#ww#ww#', '#wc#cw#', '#mm#mm#', '#mm#mm#']], ease: [8, -2, ['.#####.', '#ww#ww#', '#mm#mm#']],
    reach: [9, -5, ['.###.', '#www#', '#wcw#', '#mmm#', '#mmm#', '#dmd#']], pull: [9, -2, ['.###.', '#www#', '#mmm#']] },
};
function mimi(dir, step, sway, mood, paw) {
  const sit = step === 'sit', f = sit ? 0 : step, r = new Pix(24, 28), puff = mood === 'puff', bob = f % 2, sw = [0, 0, 1][sway];
  const reach = y => { if (paw) { const [a, b, art] = PAW[dir][paw]; r.art(a, y + b, art, M); } }; // y: the top of her head
  const face = (x, y) => { // x, y: left eye
    if (mood === 'blink') for (const a of [x, x + 4]) { r.px(a, y, M.m); r.rect(a - 1, y + 1, 2, 1, M.k); }
    if (puff) { for (const a of [x, x + 4]) { r.rect(a, y, 1, 2, M.e); r.px(a, y - 1, M.k); } r.px(x + 2, y + 3, M.k); r.px(x + 2, y + 2, M.n); }
  };
  if (dir === 'side') {
    const t = puff ? PUFF : TAIL;
    r.art(puff ? 1 : 2 + sw, 11 - bob, t, M); r.art(puff ? 2 : 3, 17 - bob, ['#mm#.', '.#dd#', '..#mm'], M);
    legs(r, paw ? [5, 8, 12] : [5, 8, 12, 15], 22, 2, f, 'm', 'w', M);
    r.art(3, 10 - bob, SIDE, M); face(14, 15 - bob); reach(10 - bob);
    return r;
  }
  if (!sit) {
    const up = dir === 'up', art = up ? STAND_BACK : STAND, y = 23 - art.length - bob;
    const tail = () => {
      if (up) { r.art(puff ? 14 : 15 + sw, y - 1, puff ? PUFF : TAIL, M); r.art(12, y + 6, ['...#dd#', '..#mmm#', '.#ddd#.', '.#mm#..', '..##...'], M); } // raised from her rump, up beside her head
      else { r.art(puff ? 7 : 8 + sw, y - 5, puff ? PUFF : TAIL, M); r.art(7, y - 1, ['.#mmm#.', '#mdmdm#'], M); } // raised behind her head, over the top of her back
    };
    if (up) reach(y); else tail();
    r.art(4, y, art, M);
    stand(r, [8, 11], y + art.length, 2, f, 'm', 'w', M); if (!bob) r.px(11, 25, null);
    if (up) tail(); else { face(9, y + 5); reach(y); }
    return r;
  }
  if (puff) r.art(16, 13, PUFF, M); else r.art(17 + sw, 17, TAIL.slice(0, 4), M);
  r.art(15, 20, ['..#dd#', '.#mm#.', '#mmm#.', '#ss#..', '##....'], M);
  if (dir === 'up') reach(10);
  r.art(4, 10, dir === 'up' ? BACK : SIT, M);
  if (dir !== 'up') { face(9, 15); reach(10); }
  return r;
}
// step: 0-3 while walking, 'sit' when still (facing left or right she stands still instead). paw: one of PAW, or nothing
export const mimiSprite = (dir, step, sway, mood, k = 2, paw = '') => memo(`m${dir}${step}${sway}${mood}${k}${paw}`, () => big(mimi(dir === 'left' || dir === 'right' ? 'side' : dir, step, sway, mood, paw), dir === 'left', k));

// Caught: back arched, fur and tail on end, ears flat, yowling. Her body stays smaller than her head. She faces right, or left when flipped.
const ARCH = [
  '...#..#......',
  '..#l##l#.....',
  '.#lllllm#....',
  '.mmdmdmmm#...',
  '.mmdmdmmmm#..',
  '#mmdmdmmmm#..',
  '#mmmmmmmmm#..',
  '#dmm##mmmm#..',
  '#mm#..#mmm#..',
  '#dd##.#mmm##.',
  '#mm#d##mm#mm#',
  '#ww#w##ww#ww#',
  '#############'], YOWL = [
  '...#######...',
  '###ldldldl###',
  '#pp#mdmdm#pp#',
  '.##mmmmmmm##.',
  '.#meemmmeem#.',
  '##mekmmmekm##',
  '.#mmwwnwwmm#.',
  '##mww###wwm##',
  '.#cw#pnp#wc#.',
  '..#c#ppp#c#..',
  '...#######...'], BRISTLE = ['..##..', '.#ll#.', '#lmml#', '.#dd#.', '#mmmm#', '.#dd#.', '.#mmm#', '..#ddd', '...#mm'];
export const scaredSprite = (flip, k = 2) => memo(`scared${flip}${k}`, () => { const r = new Pix(24, 28); r.art(1, 9, BRISTLE, M); r.art(5, 13, ARCH, M); r.art(11, 13, YOWL, M); return big(r, flip, k); });
// Her ghost: the sitting pose in pale tones, with a ragged hem for paws, closed eyes and a halo.
const PALE = { ...M, l: '#ffffff', m: '#e9f2fa', s: '#c3d5e6', d: '#c3d5e6', w: '#ffffff', c: '#dbe8f3', p: '#f3cdd6', n: '#e0a3b4' };
const HEM = [['..#mmmmmmmmm#', '..#mm#mmm#mm#', '...##.###.##.'], ['..#mmmmmmmmm#', '..#m#mmm#mmm#', '...#.###.###.']];
export const ghostSprite = (f, k = 2) => memo(`ghost${f}${k}`, () => {
  const r = new Pix(24, 28);
  r.art(5, 3, ['..#######..', '.#yyyyyyy#.', '#yy#####yy#', '.#yyyyyyy#.', '..#######..'], { '#': M['#'], y: '#ffd25e' });
  r.art(4, 9, SIT.slice(0, 13), PALE); r.art(4, 22, HEM[f], PALE);
  for (const a of [9, 13]) { r.px(a, 14, PALE.m); r.rect(a - 1, 15, 2, 1, M.k); }
  return big(r, false, k);
});

// ---- Dogs: left halves up to and including the middle column ----
// a coat, l lit coat, s shaded coat, b ears, w light fur, c shaded light fur, m muzzle, W eye white, r collar, y tag
// eye, ey: where the left eye is. neck: rows of head. collar: how wide it is from the side. cut: how much shorter than the longest dog it is from the side.
// tail: its colour, wag: its shape if not the usual one, and tip: how many rows of it are white (the bulldog has only a stub). slim: a tucked-up belly.
// side, face, rear: patches on the flank, on the head from the front and on the dog from behind, as [x, y, w, h, colour]. A face patch leaves eyes, nose and outline alone.
const whole = rows => rows.map(q => q + [...q.slice(0, -1)].reverse().join(''));
const DOGS = {
  bulldog: { eye: 5, ey: 6, neck: 12, collar: 7, cut: 2, side: [[1, 1, 3, 1, 's'], [1, 2, 4, 1, 's'], [2, 3, 2, 1, 's']], pal: { '#': '#1a0c0a', k: '#1a0c0a', W: '#ffffff', l: '#f2b569', a: '#dd9548', s: '#b56b2d', b: '#8f4f2a', w: '#fff5e6', c: '#e6ccb2', r: '#d2483f', y: '#f6c64a' }, art: whole([
    '..###....', '.#bb#####', '.#bs#llww', '..##laaww', '..#laaaww', '..#akkaww', '..#aWkaww', '.##aaawww', '.#aaawwkk', '.#aawwwwk', '.#sawwkkk', '..#scwwww', '..###ryry', '.#laarrrr', '.#laacwww', '.#asacwww', '.#s#aa#ww', '.#s#ww#cw', '..#######']) },
  dachshund: { eye: 6, ey: 5, neck: 12, collar: 5, cut: 0, tail: 'a', pal: { '#': '#160a0a', k: '#160a0a', l: '#b06c43', a: '#8d4e2e', s: '#673520', b: '#5a2c1a', w: '#ecba7c', c: '#c98d50', r: '#2fa08a', y: '#f6c64a' }, art: whole([
    '....#####', '..##lllll', '.#b#laaaa', '#bb#aaaaa', '#bb#awwaa', '#bb#aakaa', '#bb#aakaa', '#bb#aawww', '#bb#swwkk', '#bs#cwwwk', '.#s#scwww', '..###sccc', '....##rrr', '...#aarry', '...#aawww', '...#sacww', '...#s#aa#', '...#s#ww#', '....#####']) },
  puppy: { eye: 6, ey: 5, neck: 11, collar: 5, cut: 3, tail: 'b', side: [[2, 1, 4, 2, 'b']], face: [[9, 3, 4, 4, 'b']], rear: [[9, 3, 3, 3, 'b'], [5, 13, 2, 3, 'b']], pal: { '#': '#17101a', k: '#17101a', l: '#ffffff', a: '#fbf1e9', s: '#d8c5bf', b: '#e9a746', B: '#c57f2c', w: '#ffffff', c: '#e4d2ca', r: '#4a72c4', y: '#f6c64a' }, art: whole([
    '....#####', '..##lllll', '.#b#laaaa', '#bb#aaaaa', '#bb#aaaaa', '#bb#aakaa', '#bb#aakaa', '#bB#aaaaa', '.#B#aaakk', '..##saaak', '...#ssaaa', '...###rrr', '...#aarry', '...#aaaaa', '...#saaaa', '...#s#aa#', '...#s#ww#', '....#####']) },
  shepherd: { eye: 6, ey: 7, neck: 13, collar: 7, cut: 0, tail: 'b', back: 'b', side: [[1, 1, 13, 2, 'b'], [2, 3, 10, 1, 'b']], pal: { '#': '#150d0c', k: '#150d0c', l: '#e9b56f', a: '#d0954f', s: '#a06a34', b: '#4d3830', m: '#4d3830', w: '#f3d9a6', c: '#d9b67c', r: '#5b8f3c', y: '#f6c64a' }, art: whole([
    '..##.....', '..#b#....', '..#bb#...', '..#bcb###', '..#bcbbbb', '..#aabbbb', '..#aaaabb', '..#aaakaa', '..#aaakaa', '..#laaamm', '..##aamkk', '...#sammk', '....#smmm', '....##rrr', '...#aarry', '...#aawww', '...#sacww', '...#s#aa#', '...#s#aa#', '....#####']) },
  collie: { eye: 6, ey: 6, neck: 12, collar: 5, cut: 1, tail: 'a', tip: 2, cross: 'w', side: [[11, 1, 4, 3, 'w']], pal: { '#': '#120e16', k: '#120e16', l: '#6d6878', a: '#4c4756', s: '#37323f', b: '#37323f', w: '#ffffff', c: '#d9d3dc', e: '#e0a04a', r: '#e2703a', y: '#f6c64a' }, art: whole([
    '.####....', '.#bbb#...', '..##aa#..', '..#aaa###', '..#laaaww', '..#aaeeww', '..#aaakww', '..#aaakww', '..#sawwww', '..##wwwkk', '...#wwwwk', '....#cwww', '....##rrr', '...#wwrry', '...#wwwww', '...#acwww', '...#s#ww#', '...#s#ww#', '....#####']) },
  pug: { eye: 5, ey: 6, neck: 12, collar: 7, cut: 4, tail: 'a', wag: 'curl', pal: { '#': '#1a1210', k: '#1a1210', W: '#ffffff', l: '#f4dcb4', a: '#e3c193', s: '#bf9868', b: '#4b3d3c', m: '#5d4c4a', w: '#e3c193', c: '#bf9868', r: '#8a5fb0', y: '#f6c64a' }, art: whole([
    '....#####', '.###lllll', '#bbblaass', '#bbbaaaaa', '.#baaaass', '..#akkaam', '..#aWkamm', '..#aaammm', '..#aammkk', '..#sammmk', '...#smmkk', '....#smmm', '....##rrr', '...#aarry', '..#aaalll', '..#saaaaa', '..#s#aa#s', '..#s#mm#s', '...######']) },
  dalmatian: { eye: 6, ey: 5, neck: 12, collar: 5, cut: 0, tail: 'a', side: [[2, 2, 2, 2, 'b'], [6, 1, 2, 1, 'b'], [8, 3, 2, 2, 'b'], [12, 1, 2, 2, 'b'], [4, 4, 1, 1, 'b'], [12, 5, 1, 1, 'b']], face: [[10, 1, 3, 2, 'b'], [4, 7, 2, 2, 'b'], [11, 8, 2, 1, 'b']], rear: [[5, 2, 2, 2, 'b'], [10, 4, 3, 2, 'b'], [6, 7, 2, 2, 'b'], [6, 14, 2, 2, 'b'], [10, 13, 1, 2, 'b']],
    pal: { '#': '#17131a', k: '#17131a', l: '#ffffff', a: '#f4f1ee', s: '#cfc8cb', b: '#453d45', w: '#ffffff', c: '#dcd5d6', r: '#c9433f', y: '#f6c64a' }, art: whole([
    '....#####', '..##lllll', '.#b#laaaa', '#bb#aaaaa', '#bb#aaaaa', '#bb#aakaa', '#bb#aakaa', '#bb#aaaaa', '#bb#saakk', '.#b#saaak', '..###saaa', '....#sccc', '....##rrr', '...#aarry', '...#aaaaa', '...#sabaa', '...#s#aa#', '...#s#aa#', '....#####']) },
  beagle: { eye: 6, ey: 5, neck: 12, collar: 5, cut: 2, tail: 'd', wag: 'low', tip: 2, back: 'd', side: [[1, 1, 12, 2, 'd'], [3, 3, 7, 1, 'd'], [1, 5, 1, 1, 'w'], [4, 5, 2, 1, 'w'], [9, 5, 1, 1, 'w'], [12, 5, 1, 1, 'w']], pal: { '#': '#160e0c', k: '#160e0c', l: '#dda066', a: '#c98548', s: '#a0632f', b: '#94572c', d: '#4a3b38', w: '#fffaf2', c: '#e2d3c2', r: '#3f78b8', y: '#f6c64a' }, art: whole([
    '....#####', '..##lllaw', '.#b#laaaw', '#bb#aaaaw', '#bb#aaaaw', '#bb#aakaw', '#bb#aakaw', '#bb#aawww', '#bb#awwkk', '#bb#cwwwk', '.##.#cwww', '....##ccc', '....##rrr', '...#aarry', '...#awwww', '...#scwww', '...#s#ww#', '...#s#ww#', '....#####']) },
  greyhound: { eye: 6, ey: 5, neck: 13, collar: 5, cut: 2, tail: 'a', wag: 'low', slim: true, pal: { '#': '#15121a', k: '#15121a', l: '#c9c3d2', a: '#a49db3', s: '#7d7690', b: '#7d7690', w: '#efeaf1', c: '#cbc4d3', r: '#d0476f', y: '#f6c64a' }, art: whole([
    '....#####', '.###lllll', '#bbs#laaa', '.#bb#aaaa', '..##aaaaa', '...#aakaa', '...#aakaa', '...#saaaa', '....#aaww', '....#aaww', '....#swkk', '....#swwk', '.....#cww', '....##rrr', '....#arry', '....#awww', '....#acww', '....#a#a#', '....#w#w#', '....#####']) },
  poodle: { eye: 6, ey: 7, neck: 13, collar: 5, cut: 2, tail: 'l', wag: 'pom', pal: { '#': '#1c1214', k: '#1c1214', l: '#ffeedb', a: '#f3d3b4', s: '#d6a987', b: '#e3b896', w: '#ffeedb', c: '#e8c3a2', r: '#e0709c', y: '#f6c64a' }, art: whole([
    '.....####', '...##llll', '..#llllaa', '..#laaaaa', '..#aaaaaa', '.###ssaas', '#bb##ssss', '#bbb#akaa', '#bbb#akaa', '#bbb#aaaa', '#sbs#aakk', '.###.#aak', '.....##ss', '....##rrr', '...#aarry', '..#aallll', '..#saaaaa', '...#s#aa#', '...#s#ll#', '....#####']) },
  terrier: { eye: 6, ey: 5, neck: 11, collar: 5, cut: 4, tail: 'a', wag: 'stub', side: [[1, 1, 3, 2, 'b']], face: [[4, 3, 4, 4, 'b'], [12, 1, 4, 3, 'a', 'b']], rear: [[4, 1, 4, 4, 'b'], [5, 13, 3, 2, 'b']], pal: { '#': '#181014', k: '#181014', l: '#ffffff', a: '#faf5ee', s: '#d6cac3', b: '#c47a3c', w: '#ffffff', c: '#e2d8d0', r: '#3b9a6b', y: '#f6c64a' }, art: whole([
    '..##.....', '.#bb#####', '.#bb#llll', '.#bb#aaaa', '..##aaaaa', '..#aaakaa', '..#aaakaa', '..#aaaaaa', '..#saaakk', '...#saaak', '....#ssaa', '....##rrr', '...#aarry', '...#aaaaa', '...#saaaa', '...#s#aa#', '...#s#ww#', '....#####']) },
};
// Walking down or up: a body narrower than the head, and two straight legs close together (their width, and where the left one starts).
const DOG_STAND = {
  bulldog: { w: 3, at: 3, body: whole(['..###ryry', '...##rrrr', '...#acwww', '...#aacww', '...#saaa#']) },
  dachshund: { w: 2, at: 4, body: whole(['....##rrr', '....#arry', '....#awww', '....#aaww', '....#saa#']) },
  puppy: { w: 2, at: 4, body: whole(['...###rrr', '....#arry', '....#aaaa', '....#aaaa', '....#saa#']) },
  shepherd: { w: 3, at: 3, body: whole(['....##rrr', '...#aarry', '...#aawww', '...#aacww', '...#saaa#']) },
  collie: { w: 2, at: 4, body: whole(['....##rrr', '....#wrry', '....#wwww', '....#awww', '....#sww#']) },
  pug: { w: 2, at: 4, body: whole(['....##rrr', '...#aarry', '...#aalll', '...#aaaaa', '...#saaa#']) },
  dalmatian: { w: 2, at: 4, body: whole(['....##rrr', '....#arry', '....#aaaa', '....#abaa', '....#saa#']) },
  beagle: { w: 2, at: 4, body: whole(['....##rrr', '....#arry', '....#wwww', '....#awww', '....#sww#']) },
  greyhound: { w: 2, at: 4, body: whole(['....##rrr', '....#arry', '....#awww', '....#acww', '....#saa#']) },
  poodle: { w: 2, at: 4, body: whole(['....##rrr', '...#aarry', '...#allll', '...#aaaaa', '...#saaa#']) },
  terrier: { w: 2, at: 4, body: whole(['....##rrr', '....#arry', '....#aaaa', '....#aaaa', '....#saa#']) },
};
// Side view: a body behind the same head. Shorter dogs leave out some columns of the belly.
const DOG_BODY = ['.################.', '#laaaaaaaaaaaaaaa#', '#aaaaaaaaaaaaaaaa#', '#aaaaaaaaaaaaaaaa#', '#saaaawwwwwaaaaaa#', '#sa#aa#####sa#aa#.', '#ww#ww#...#ww#ww#.', '.#####.....#####..'];
const SLIM_BODY = ['.################.', '#laaaaaaaaaaaaaaa#', '#aaaaaaaaaaaaaaaa#', '#aaaaas##saaaaaaa#', '#saaa##..##saaaaa#', '#sa#aa#...#sa#aa#.', '#ww#ww#...#ww#ww#.', '.#####.....#####..'];
// Tails from the side, as [x, y, rows] from the top of the rump
const DOG_TAIL = {
  up: [0, -4, ['.#...', '#a#..', '#a#..', '#aa#.', '.#aa#']],
  low: [-2, 1, ['.##', '#a#', '#a#', '#a#', '#a#', '.#.']],
  curl: [0, -4, ['.###..', '#aaa#.', '#a##a#', '.##aa#', '..#a#.']],
  pom: [-1, -7, ['.###..', '#aaaa#', '#aaaa#', '#aaaa#', '.#aa#.', '..#a#.', '..#a#.', '..#aa#']],
  stub: [1, -2, ['.#..', '#a#.', '#aa#']],
  flag: [0, -8, ['.#...', '#a#..', '#a#..', '#a#..', '#a#..', '#a#..', '#a#..', '#aa#.', '.#aa#']], // the beagle's, once it has picked up a scent
};
// The beagle's own moods. Wandering, its nose is on the floor: a bowed head (BOWED), which is behind its back when seen from behind (RUMP).
const BOWED = whole(['....#####', '..##lllaw', '.#b#laaaw', '#bb#aaaaw', '#bb#aaaaw', '#bb#aaaaw', '#bb#aaaaw', '#bb#aakaw', '#bb#aakaw', '#bb#awwww', '#bb#cwwkk', '.##.#cwwk', '....#####']);
const RUMP = whole(['......###', '....##ddd', '...#ddddd', '...#ddddd', '...#ddddd', '...#ddddd', '...#ddddd', '...#adddd', '...#aaddd', '...#aaadd', '...#aaaaa', '...#saaaa']);
// Chasing, its ears fly: the near one from the side, and the left one from the front
const STREAM = ['.###...', '#bbb##.', '#bbbbb#', '.#bbbb#', '..##bb#', '....##.'], FLAP = ['.###...', '#bbb#..', '#bbbb#.', '.#bbbb#', '..#bbb#', '...###.'];
// Between the two it sits and howls, seen from the side
const HOWL = [
  '.............###....', '............#kkk#...', '............#wkw#...', '...........#www##...', '...........#wwRR##..', '..........#wwwR#w#..', '.......####wwwRww#..', '.....##lllaawwwww#..', '....#llaaa##aawww#..',
  '...##aaaaaaaaawwc#..', '..#bb##aaaaaaawc#...', '.#bbbb#aaaaaaac#....', '.#bbbb#saaaaaa#.....', '.#bbbb#ssaaas#......', '..#bb##rrrrrr#......', '...##.#rrrryr#......', '....##dddaaww#......', '...#dddddaawww#.....',
  '...#ddddaaawww#.....', '..#dddaaaaawww#.....', '..#dda###aawww#.....', '..#da#aaa#awww#.....', '..#aa#aaaa#waw#.....', '..#aa#wwww#www##....', '..##############....'];
function dog(kind, dir, step, mood) {
  const { pal, art: pose, eye, ey, neck, collar, cut, tail, tip = 0, wag = 'up', slim, back, cross = '#', side = [], face = [], rear = [] } = DOGS[kind], { w: wide, at, body } = DOG_STAND[kind], sit = step === 'sit', f = sit ? 0 : step, r = new Pix(24, 28), line = pal['#'];
  const flag = mood === 'scent', low = mood === 'sniff' && !sit, fly = flag && !sit, art = fly ? pose.map((q, i) => i < neck ? '...' + q.slice(3, 14) + '...' : q) : pose; // flying ears are drawn apart from the head
  const brush = (q, up = flag) => q.map((v, i) => v.replace(/a/g, tip && i && (up ? i < 5 : wag === 'low' ? i > tip : i <= tip) ? 'w' : tail)); // a tail that hangs has its tip at the bottom
  const rows = sit ? art : [...art.slice(0, neck), ...body], top = sit ? 26 - art.length : 23 - rows.length - f % 2, feet = sit ? art.length - 2 : rows.length;
  if (mood === 'howl') { const [, , q] = DOG_TAIL.flag; r.art(2, 13, brush(q, true), pal); r.art(4, 1, HOWL, { ...pal, R: '#b8453f' }); return r; }
  const patch = (x, y, list) => { for (const [i, j, w, h, c, on = 'a'] of list) for (let n = j; n < j + h; n++) for (let m = i; m < i + w; m++) { const v = r.d[(y + n) * 24 + x + m]; if (v === pal[on] || (on === 'a' && v === pal.l)) r.px(x + m, y + n, pal[c]); } };
  const head = (x, y) => {
    r.art(x, y, art.slice(0, neck), pal); patch(x, y, face);
    if (mood === 'out') for (const a of [eye, 16 - eye]) { const under = r.d[(y + ey - 1) * 24 + x + a]; r.rect(x + a - 1, y + ey - 1, 3, 3, under === line ? pal.a : under); for (const [i, j] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]) r.px(x + a + i, y + ey + j, pal[cross]); }
  };
  if (dir === 'side') {
    const x = cut, bob = f % 2, y = 18, hy = 19 - neck - bob;
    if (tail) { const [i, j, q] = DOG_TAIL[flag ? 'flag' : wag]; r.art(x + i + bob, y + j, brush(q), pal); } else r.art(x - 2, y + 1, ['###', '#aa', '###'], pal);
    r.art(x, y, (slim ? SLIM_BODY : DOG_BODY).map(q => q.slice(0, 7) + q.slice(7 + cut)), pal);
    for (const [i, j, w, h, c] of side) r.rect(x + i, y + j, w, h, pal[c]);
    if (f % 2) for (const a of f === 1 ? [1, 11 - cut] : [4, 14 - cut]) { r.rect(x + a, 25, 2, 1, null); r.rect(x + a, 24, 2, 1, line); } // alternate feet up
    if (low) { r.art(7 - bob, 13, BOWED, pal); return r; }
    head(7, hy);
    if (fly) { r.art(14, hy - 3 + bob, ['.##...', '#bb##.', '#bbbb#', '.##bb#'], pal); r.art(4, hy - bob, STREAM, pal); }
    for (let i = 8; i < 23; i++) if (r.d[(18 - bob) * 24 + i] !== line && /[^.#]/.test(art[neck - 1][i - 7])) r.px(i, 19 - bob, line); // the chin, where it is wider than the collar
    const c = 15 - (collar >> 1); r.rect(c - 1, 19 - bob, collar + 2, 3, line); r.rect(c, 19 - bob, collar, 2, pal.r); r.px(15, 20 - bob, pal.y); if (!tail) for (const a of [13, 17]) r.px(a, 20 - bob, pal.y);
    return r;
  }
  if (low) {
    const w = [0, 1, 0, -1][f];
    if (dir === 'up') { r.art(3, 11, BOWED.slice(0, 12).map(q => q.replace(/[kwc]/g, 'a')), pal); r.art(3, 11, RUMP, pal); }
    stand(r, [3 + at, 18 - at - wide], 22, wide, f, 'a', 'w', pal);
    if (dir === 'up') r.art(10 + w, 13, brush(['#a#', '#a#', '#a#', '#a#', '#a#', '#a#', '.#.']), pal); else r.art(3, 10 + f % 2, BOWED, pal); // the nose dips when the legs change
    return r;
  }
  if (dir === 'up') {
    r.art(3, top, rows.map((q, i) => (i < neck ? q.replace(/[kwcWme]/g, 'a') : (i > neck && i < feet ? q.replace(/[wc]/g, 'a').replace(/a/g, back || 'a') : q).replace(/y/g, 'r'))), pal);
    patch(3, top, rear);
    r.rect(8, top + neck - 2, 7, 1, pal.s); const w = [0, 1, 0, -1][f];
    if (!tail) r.art(10 + w, sit ? 20 : top + 13, ['###', '#a#', '###'], pal);
    else if (wag === 'pom') r.art(9 + w, sit ? 15 : top + neck - 3, brush(['.###.', '#aaa#', '#aaa#', '.#a#.', '.#a#.', '..#..']), pal);
    else if (wag === 'curl') r.art(9 + w, sit ? 20 : top + neck + 1, brush(['.###.', '#aaa#', '#a#a#', '.#a#.']), pal);
    else if (wag === 'stub') r.art(10 + w, sit ? 18 : top + neck, brush(['.#.', '#a#', '#a#', '.#.']), pal);
    else if (wag === 'low' && !flag) r.art(10 + w, sit ? 19 : top + neck + 2, brush(['#a#', '#a#', '#a#', '#a#', '.#.']), pal);
    else r.art(10 + w, (sit ? 16 : top + neck - 4) - (flag ? 4 : 0), brush(['.#.', ...Array((sit ? 5 : 7) + (flag ? 4 : 0)).fill('#a#'), '.#.']), pal);
  } else {
    if (flag) r.art(13 + [0, 1, 0, -1][f], top - 5, brush(['.#.', ...Array(7).fill('#a#')]), pal); // it shows over the head
    r.art(3, top, rows, pal); head(3, top);
  }
  if (fly) for (const x of [0, 1]) FLAP.forEach((q, j) => [...q].forEach((c, i) => { if (pal[c]) r.px(x ? 22 - i : i, top - 1 + f % 2 + j, pal[c]); }));
  if (!sit) stand(r, [3 + at, 18 - at - wide], top + rows.length, wide, f, 'a', 'w', pal);
  return r;
}
export const dogSprite = (kind, dir, step, mood, k = 2) => memo(`d${kind}${dir}${step}${mood}${k}`, () => big(dog(kind, dir === 'left' || dir === 'right' ? 'side' : dir, step, mood), dir === 'left', k));

// The terrier below ground: a bump of earth, with crumbs that move as it does.
export const moundSprite = f => memo('mound' + f, () => {
  const r = new Pix(16, 16), pal = { '#': '#2a1a14', l: '#b98a5c', m: '#95683f', d: '#6f4a2d' };
  r.art(0, 5, ['.....######.....', '...##llllmm##...', '..#llmmmmmmmd#..', '.#lmmdmmmmmmmd#.', '.#mmmmmmmdmmmd#.', '#mmmmmmmmmmmmdd#', '#dmmmddmmmmddd#.', '.##############.'], pal);
  for (const [x, y] of [[[3, 3], [12, 4]], [[2, 5], [13, 3]]][f]) r.rect(x, y, 2, 2, pal['#']);
  return big(r, false);
});

// ---- Critters and items: 16 x 16 maps, centred on their tile ----
export const mouseSprite = (flip, f, k = 2) => memo(`mouse${flip}${f}${k}`, () => {
  const r = new Pix(16, 16), p = { '#': '#1c1014', l: '#ffffff', m: '#f1e6de', s: '#cdb8ae', p: '#eda3a6', n: '#dd7f86', k: '#1c1014', t: '#c7656f' };
  r.art(0, 4, ['......###.##....', '.....#pp###p#...', '.....#pp#m#p#...', '.t..##lllmm##...', 't..#llmmmmkmm#..', 't.#lmmmmmmkmmn#.', '.t#smmmmmmmmm#..', '..#ssmmmpmmm#...', f ? '...#pp#s#pp#....' : '...##pp##pp#....', f ? '....##.#.##.....' : '.....##..##.....'], p);
  return big(r, flip, k);
});
// A clockwork chick: a round yellow toy with a key in its back. The key turns as it goes: f 0 seen flat, 1 edge on.
export const chickSprite = (flip, f, k = 2) => memo(`chick${flip}${f}${k}`, () => {
  const r = new Pix(16, 16), key = f ? ['..#.', '.#g#', '.#g#', '.#gs', '.#g#', '.#g#', '..#.'] : ['.##.', '#gs#', '#gs#', '.#gs', '#gs#', '#gs#', '.##.'];
  r.art(4, 1, ['....####....', '...#lmmm#...', '...#mmkm##..', '...#mmkmoo#.', '..##mmmm##..', '.#lmmmmmm#..', '#lmmmmmmmm#.', '#mmdddmmmm#.', '#mmmddmmmm#.', '.#mmmmmmm#..', '..#ddddd#...', '...#####....', f ? '..#oo#.#o#..' : '...#o##oo#..', f ? '...##...#...' : '....#..##...'],
    { '#': '#2a1a10', k: '#2a1a10', l: '#fff0a0', m: '#ffd84e', d: '#e0a02c', o: '#ee8238' });
  r.art(0, 5, key, { '#': '#2a1a10', g: '#c3cad6', s: '#7f8ba0' });
  return big(r, flip, k);
});
// A plump pigeon: h head, g and v the green and purple sheen on its neck, d wing bars and tail. pose: 'stand', 'peck', or wings 'up' or 'down' in flight.
const COATS = [{ l: '#c3cad6', m: '#97a1b3', d: '#59627a', h: '#6b7690' }, { l: '#ffffff', m: '#ebe4e0', d: '#b9a9a6', h: '#f7f1ee' }, { l: '#dcae8a', m: '#b57f5c', d: '#7a4b36', h: '#94604a' }];
const PIGEON = {
  stand: ['.........####...', '........#hhhh#..', '........#hhkh##.', '........#hhkhyy#', '........#gggg##.', '....#####vvvg#..', '..##lllllmvvm#..', '.#mlllllmmmmm#..', '#ddmdmmdmmmmm#..', '#d##mdmmdmmm#...', '.#..##mmmmm#....', '......#o#o#.....', '......#oo#oo#...', '.......##.##....'],
  peck: ['................', '................', '................', '................', '................', '....######......', '..##llllll##....', '.#mlllllmmmm#...', '#ddmdmmdmmmmv#..', '#d##mdmmdmmvvg#.', '.#..##mmmmmgghh#', '......#o#o#ghkh#', '......#oo##hhkh#', '.......##.##yy#.'],
  up: ['..###...........', '.#lld##.........', '.#lllmd#.####...', '..#llmmd#hhhh#..', '..#dllmm#hhkh##.', '...#dlmm#hhkhyy#', '....#dmmmgggg##.', '.####mmmmvvvg#..', '#ddmmmmmmmvm#...', '.#dd#mmmmmm#....', '..##.######.....'],
  down: ['................', '................', '.........####...', '........#hhhh#..', '........#hhkh##.', '...######hhkhyy#', '.##mmmmmmgggg##.', '#ddmlllmmmvvg#..', '#dd#lllmmmvm#...', '.##dllmmmmm#....', '..#dllmm###.....', '..#dlmm#........', '..#ddm#.........', '...###..........'],
};
export const pigeonSprite = (hue, flip, pose, k = 2) => memo(`pigeon${hue}${flip}${pose}${k}`, () => {
  const r = new Pix(16, 16);
  r.art(0, 1, PIGEON[pose], { '#': '#1c1420', k: '#1c1420', g: '#4fa58c', v: '#a07cb8', y: '#f0b85a', o: '#e0707a', ...COATS[hue] });
  return big(r, flip, k);
});
// A pond frog, teal so it stands out on grass. f: 0 sitting, 1 mid-leap.
export const frogSprite = (flip, f, k = 2) => memo(`frog${flip}${f}${k}`, () => {
  const r = new Pix(16, 16), p = { '#': '#10201c', l: C.teal[0], m: C.teal[1], s: C.teal[2], w: '#f4f0c8', c: '#d8d09a', e: '#ffffff', k: '#10201c' };
  r.art(0, f ? 3 : 4, f
    ? ['.........###....', '.......##eek#...', '.....##llmkk##..', '...##lllmmmmmm#.', '..#llmmmmmm####.', '.#mmmmmmmmwwww#.', '#mm#smmmmwwww#..', '#ms##ssmm#cc#...', '#s#..####mm#....', '#mm#....#mm#....', '.##......##.....']
    : ['.........###....', '........#eek#...', '.....###lmkk##..', '....#lllmmmmmm#.', '...#llmmmmm####.', '..#lmmmmmmwwww#.', '.#lm###mmmwwww#.', '.#m#lmm#mmwwc#..', '.#m#mmm#s#mm#...', '..##smm##smm##..', '..#mmmmm##mmm#..', '...#####..###...'], p);
  return big(r, flip, k);
});
// A laser dot: light lying on the floor, so it has a soft glow in place of an outline and casts no shadow
export const dotSprite = (f, k = 2) => memo(`dot${f}${k}`, () => {
  const r = new Pix(16, 16), p = { g: 'rgba(255,48,60,.38)', d: '#c8142c', r: '#ff3040', l: '#ff9c94', w: '#fff0ea' };
  r.half(2, 4, f ? ['...ggg', '.ggggg', '.gggdd', 'gggdrr', 'ggdrlw', 'ggdrww', 'ggdrlw', 'gggdrr', '.gggdd', '.ggggg', '...ggg'] : ['......', '...ggg', '..ggdd', '.ggdrr', '.gdrlw', '.gdrww', '.gdrlw', '.ggdrr', '..ggdd', '...ggg'], p);
  return big(r, false, k);
});
// A cat's hollow plastic ball: yellow with stripes of one more colour, blue, pink or purple. Slots are cut along the stripes, so it is dark inside and the bell shows through.
const STRIPES = [['#7cc0ea', '#4a92cc', '#2f689c'], ['#ffa8cc', '#f27cae', '#bf4f82'], ['#c49af0', '#9a68d4', '#6c429e']], SUN = ['#fff0a0', '#ffd84e', '#dca032'];
export const bellSprite = (hue, k = 2) => memo(`bell${hue}${k}`, () => {
  const r = new Pix(16, 16), far = (x, y, a, b) => Math.hypot(x + .5 - a, y + .5 - b);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const rim = far(x, y, 8, 8.5), u = x + y - 15, along = Math.abs(x - y + .5); // u: across the stripes, along: along them, from the middle
    if (rim > 7) continue;
    const tone = far(x, y, 5.5, 5.5) < 2.2 ? 0 : far(x, y, 6.4, 6.5) > 5.9 ? 2 : 1, slot = [-4, -3, 3, 4].includes(u) && along < 5;
    r.px(x, y, rim > 6 ? INK : slot ? (far(x, y, 10, 10) < 1.5 ? '#eef2f8' : '#3a2026') : Math.abs(u) < 2 || Math.abs(u) > 6 ? STRIPES[hue][tone] : SUN[tone]);
  }
  return big(r, false, k);
});
// A goldfish in a knotted plastic bag of water. It fills its whole tile and stands on the floor; only the tail flicks.
// h, o, d: three tones of its body, q its back, t its tail. hue: orange, red and white, violet.
const SCALES = [{ h: '#ffc46a', o: '#f08a3c', d: '#c4562a', q: '#f08a3c', t: '#f08a3c' }, { h: '#f07a68', o: '#ffffff', d: '#e2cfc8', q: '#dc4436', t: '#dc4436' }, { h: '#c9a2f2', o: '#8f5fd0', d: '#623a9c', q: '#8f5fd0', t: '#8f5fd0' }];
export const bagSprite = (f, hue = 0, k = 2) => memo(`bag${f}${hue}${k}`, () => {
  const r = new Pix(16, 16);
  r.art(0, 0, [
    '....###..###....',
    '....#gg##gg#....',
    '.....##rr##.....',
    '.....#gggg#.....',
    '...##gggggg##...',
    '..#hggggggggg#..',
    '.#hgssssssssgg#.',
    '.#hwwwwwwwwwwg#.',
    '#hwwwwwwwwwwwwb#',
    '#hwwwwwwwwwwwwb#',
    '#wwwwwwwwwwwwwb#',
    '#wwwwwwwwwwwwwb#',
    '#wwwwwwwwwwwwbb#',
    '.#wwwwwwwwwwbb#.',
    '..#bbbbbbbbbb#..',
    '...##########...'], { '#': INK, h: '#ffffff', g: '#e6f3f5', s: '#ffffff', w: '#9fdcee', b: C.sky[1], r: C.red[1] });
  r.art(3, 7, f ? ['....####..', '...#hhqq#.', '.##hqqqoo#', '#ttqqokoo#', '.##dooood#', '...#dddd#.', '....####..'] : ['....####..', '.#.#hhqq#.', '#t#hqqqoo#', '#ttqqokoo#', '#t#dooood#', '.#.#dddd#.', '....####..'], { '#': INK, k: INK, ...SCALES[hue] });
  return big(r, false, k);
});
const ITEMS = {
  bowl: r => r.art(1, 2, ['....######....', '..##olomoo##..', '.#oloomololo#.', '#wooloomoolow#', '#lwwwwwwwwwwd#', '#lmmmmmmmmmmd#', '#lmmmmwwmmmmd#', '.#lmmmwwmmmd#.', '.#lmmmmmmmmd#.', '..#dddddddd#..', '..##########..'], { '#': INK, o: C.oak[2], l: C.sky[0], m: C.sky[1], d: C.sky[2], w: '#fffaf0' }),
  nip: r => r.art(1, 1, ['......##......', '.....#vV#.....', '.....#Vv#.....', '..##.#vV#.##..', '.#ll##Vv##ll#.', '.#mll####lmm#.', '..#mm#ll#mm#..', '.##d#lmmm#d##.', '#ll##mmmm##ll#', '#mlml#mm#lmlm#', '.#mmmd##dmmm#.', '..##d#mm#d##..', '....##mm##....', '.....####.....'], { '#': '#0f2010', l: C.leaf[0], m: C.leaf[1], d: C.leaf[2], v: '#a678c8', V: '#d5b0ec' }),
  heart: r => r.art(1, 2, ['..###....###..', '.#llm#..#mmm#.', '#lwlmm##mmmmm#', '#llmmmmmmmmmd#', '#lmmmmmmmmmmd#', '#mmmmmmmmmmdd#', '.#mmmmmmmmdd#.', '..#mmmmmmdd#..', '...#mmmmdd#...', '....#mmdd#....', '.....#dd#.....', '......##......'], { '#': INK, l: '#ffb6c8', m: '#f0799a', d: '#c4517a', w: '#ffffff' }),
  clock: r => { r.art(1, 1, ['.##........##.', '#oo########oo#', '#o##......##o#'], { '#': INK, o: C.honey[1] }); r.ell(7.5, 8.5, 6.4, 6.4, INK); r.orb(7.5, 8.5, 5.4, 5.4, C.honey); r.ell(7.5, 8.5, 3.8, 3.8, '#fffaf0'); r.rect(7, 6, 1, 3, INK); r.rect(7, 8, 3, 1, INK); },
};
export const item = (k, n = 2) => memo(`i${k}${n}`, () => { const r = new Pix(16, 16); ITEMS[k](r); return big(r, false, n); });
// Mimi's cardboard box, closed with packing tape and seen from a little lower than straight above. Every top is the same drawing: exactly one tile
// with a dark outline and a light brown line along its bottom, so rows and columns always line up. SIDE_ROWS: the rows of its side that show below the top.
// more: another box stands right below it and hides its side, so only the lowest box of a column shows one.
export const SIDE_ROWS = 4;
export const boxSprite = more => memo('box' + !!more, () => {
  const r = new Pix(16, 16 + SIDE_ROWS), [l, m, , line] = C.card, [side, fold, rim] = C.side;
  r.rect(0, 0, 16, more ? 16 : 16 + SIDE_ROWS, line); r.rect(1, 1, 14, 14, l); r.rect(1, 15, 14, 1, m);
  r.rect(6, 1, 4, 15, C.tape[0]); // the tape lies over the light line
  if (!more) { r.rect(0, 16, 16, SIDE_ROWS, rim); r.rect(1, 16, 14, SIDE_ROWS - 1, side); r.rect(6, 16, 4, SIDE_ROWS - 2, fold); }
  return big(r);
});
// The same box with its flaps thrown open, in the air above a vent
export const openSprite = () => memo('open', () => {
  const r = new Pix(26, 18), [l, m, s, line] = C.card;
  for (const x of [0, 20]) { r.rect(x, 3, 6, 9, line); r.rect(x + 1, 4, 4, 7, l); r.rect(x + (x ? 1 : 4), 4, 1, 7, m); }
  r.rect(5, 0, 16, 18, line); r.rect(6, 1, 14, 9, s); r.rect(6, 1, 14, 2, line); r.rect(6, 10, 14, 7, C.side[0]); r.rect(6, 10, 14, 1, l); r.rect(11, 11, 4, 3, C.side[1]);
  return big(r);
});
// The same box folded flat, on its way back to Mimi
export const flatSprite = () => memo('flat', () => {
  const r = new Pix(16, 9), [l, , s, line] = C.card;
  r.rr(0, 0, 16, 9, line); r.rect(1, 1, 14, 6, l); r.rect(1, 7, 14, 1, s); r.rect(6, 1, 4, 6, C.tape[0]);
  return big(r);
});
