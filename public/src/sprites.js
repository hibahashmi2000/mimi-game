// Characters and items. Characters stand on one 32 px tile: sprites are 48 x 56, tile spans x 8-40, feet at y 50.
// Heads are pixel maps of the left half, mirrored. Faces are drawn on top so they can turn with the body.
import { Pix, memo } from './pix.js';
import { INK, C } from './tiles.js';

const M = { k: '#1f141b', L: '#d6d2d8', G: '#aeaab4', S: '#8b8794', D: '#66616f', C: '#fbe3c0', c: '#dfb78c', P: '#f2a3a4', N: '#e0707a', E: '#d8e85c', e: '#94b83c', w: '#ffffff' };
const MIMI_HEAD = [
  '..kk.........',
  '.kLLk........',
  '.kLPLk.......',
  '.kLPPLk......',
  '.kLPPGLkkkkkk',
  '.kLPGGGDLLLLD',
  '.kLGGGGDGGGGD',
  'kLGGGGGDGGGGD',
  'kLGGCCCGGGGGD',
  'kGGGGGGGGGGGL',
  'kGGGGGGGGGGLL',
  'kGGGGGGGGGGLL',
  'kDDGGGGGGGGLL',
  'kGGGGGGGCCCCC',
  '.kGPPGGCCCCCC',
  '.kSGGGCCCCCCC',
  '..kSSGCCCCCCC',
  '...kkSScccccc',
  '.....kkkkkkkk'];
const MIMI_BACK = [...MIMI_HEAD.slice(0, 2), '.kLGLk.......', '.kGGGLk......', '.kGGGGLkkkkkk', '.kLGGGGDLLLLD', '.kLGGGGDGGGGD', 'kLGGGGGDGGDGD', 'kLGGDGGGGGDGD', 'kGGGDGGGGGDGD', 'kDDGDGGGGGGGD', 'kGGGGGGGGGGGG', 'kDDDGGGGGDDGG', 'kGGGGGGGGGGDD', '.kGGGGGGGGGGG', '.kSGGGGGGGDDD', '..kSSGGGGGGGG', '...kkSSSSSSSS', '.....kkkkkkkk'];

// A tail is a thick line through points, with stripes and a pale fluffy tip.
function tail(r, pts, puff) {
  const n = pts.length - 1, at = []; for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) at.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k / 6, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k / 6]); at.push(pts[n]);
  const s = i => 2 + i / at.length * 1.5 + (puff ? 1.6 : 0);
  at.forEach(([x, y], i) => r.ell(x, y, s(i) + 1, s(i) + 1, M.k));
  at.forEach(([x, y], i) => r.ell(x, y, s(i), s(i), i > at.length - 5 ? M.L : i % 6 < 2 ? M.D : M.G));
}
function mimiFace(r, x, y, dx, mood) { // x, y: top left of the 26 px head
  for (const a of [x + 5 + dx, x + 17 + dx]) {
    if (mood === 'blink') { r.rect(a, y + 11, 4, 1, M.k); r.px(a - 1, y + 10, M.k); r.px(a + 4, y + 10, M.k); continue; }
    if (mood === 'puff') { r.rr(a - 1, y + 7, 6, 7, M.k); r.rr(a, y + 8, 4, 5, M.E); r.rect(a + 1, y + 10, 2, 2, M.k); continue; }
    r.rr(a - 1, y + 7, 6, 7, M.k); r.rr(a, y + 8, 4, 5, M.E); r.rect(a + 1, y + 12, 2, 1, M.e); r.rect(a + 1, y + 8, 2, 4, M.k); r.px(a + 1, y + 9, M.w);
  }
  const c = x + 12 + dx; r.rect(c - 1, y + 13, 4, 1, M.N); r.rect(c, y + 14, 2, 1, M.N);
  if (mood === 'puff') r.rect(c - 1, y + 15, 4, 2, M.k); else smile(r, c, y + 15, M.k);
}
const smile = (r, c, y, k) => { r.rect(c, y, 2, 1, k); r.px(c - 2, y, k); r.px(c + 3, y, k); r.px(c - 1, y + 1, k); r.px(c + 2, y + 1, k); };
const stubs = (r, x, y) => { for (const a of [x - 2, x + 26]) for (const b of [11, 14]) r.rect(a, y + b, 2, 1, M.k); };
const paw = (r, x, y, h, w = 6, c = M.G) => { r.rect(x, y, w, h, M.k); r.rect(x + 1, y, w - 2, h - 1, c); r.rect(x + 1, y + h - 4, w - 2, 3, M.C); r.px(x + (w >> 1), y + h - 2, M.c); };

function mimi(dir, f, sway, mood) {
  const r = new Pix(48, 56), puff = mood === 'puff', s = [0, 1, 0, -1][f], bob = f % 2, sw = sway - 1, y = 22 - bob;
  if (dir === 'side') {
    tail(r, puff ? [[12, 39], [8, 34], [7, 27], [8, 20]] : [[12, 39], [7, 36], [5, 30], [7 + sw, 24]], puff);
    for (const [x, o, c] of [[14, -s, M.S], [27, s, M.S], [10, s, M.G], [23, -s, M.G]]) paw(r, x + o * 2, 42, 8, 6, c);
    r.rr(9, 34 - bob, 24, 12, M.k); r.rect(10, 35 - bob, 22, 10, M.G); r.rect(11, 35 - bob, 20, 2, M.L); r.rect(10, 43 - bob, 22, 2, M.S); r.rect(17, 42 - bob, 9, 3, M.C); for (const x of [12, 16, 20]) r.rect(x, 35 - bob, 2, 5, M.D); r.rect(10, 45 - bob, 22, 1, M.k);
    for (const [x, o] of [[10, s], [23, -s]]) r.rect(x + 1 + o * 2, 43 - bob, 4, 3, M.G);
    r.half(17, y - 2, MIMI_HEAD, M); mimiFace(r, 17, y - 2, 2, mood); stubs(r, 17, y - 2);
    return r;
  }
  const back = dir === 'up';
  if (!back) tail(r, puff ? [[31, 45], [37, 42], [39, 35], [38, 27]] : [[31, 46], [37, 45], [40, 40], [39 + sw, 34]], puff);
  for (const [x, o] of [[15, s], [26, -s]]) paw(r, x, 42, 8 + Math.min(0, o) * 2, 7);
  r.rr(13, 37 - bob, 22, 10, M.k); r.rect(14, 37 - bob, 20, 9, M.G); r.rect(14, 44 - bob, 20, 2, M.S); for (const a of [39, 42]) { r.rect(14, a - bob, 3, 1, M.D); r.rect(31, a - bob, 3, 1, M.D); }
  if (back) for (const a of [40, 43]) r.rect(19, a - bob, 10, 1, M.D); else { r.rect(19, 37 - bob, 10, 7, M.C); r.rect(20, 44 - bob, 8, 1, M.C); r.rect(19, 41 - bob, 1, 3, M.c); r.rect(28, 41 - bob, 1, 3, M.c); }
  for (const x of [15, 26]) r.rect(x + 1, 43 - bob, 5, 3, M.G);
  r.half(11, y, back ? MIMI_BACK : MIMI_HEAD, M);
  if (back) tail(r, puff ? [[26, 44], [33, 43], [39, 38], [39, 29]] : [[26, 45], [33, 45], [38, 41], [39 + sw, 35]], puff); else mimiFace(r, 11, y, 0, mood);
  stubs(r, 11, y);
  return r;
}
export const mimiSprite = (dir, f, sway, mood) => memo(`m${dir}${f}${sway}${mood}`, () => mimi(dir === 'left' || dir === 'right' ? 'side' : dir, f, sway, mood).canvas(dir === 'left'));

// Dogs. A coat, B ears, W light muzzle; capitals are lit, small letters are shade.
const DOGS = {
  bulldog: { pal: { k: '#2a1414', H: '#f8c884', A: '#e59f55', a: '#b8702f', B: '#a85a30', b: '#7a3a20', W: '#fff4e4', w: '#dfc3a8' }, collar: C.red, head: [
    '..kkkkk.........', '.kBBBBBkkkkkkkkk', '.kBBBBbkHHHHHHWW', '.kBBBbkHAAAAAAWW', '..kkkkHAAAAAAAWW', '..kHHAAAAAAAAAWW', '..kHAAAAAAAAAAWW', '.kHAAAAAAAAAAAWW', '.kHAAAAAAAAAAAWW', '.kHAAAAAAAAAAWWW', '.kAAAAAAAWWWWWWW', 'kHAAAAAWWWWWWWWW', 'kAAAAAWWWWWWWWWW', 'kAAAAWWWWWWWWWWW', 'kaAAAWWWWWWWWWWW', 'kaaAAwWWWWWWWWWW', '.kaaawwWWWWWWWWw', '..kkaaawwwwwwwwk', '....kkkkkkkkkkk.'] },
  dachshund: { pal: { k: '#22100e', H: '#c07a4a', A: '#955230', a: '#6d351d', B: '#6d351d', b: '#4c2214', W: '#efb873', w: '#c4864a' }, collar: C.teal, head: [
    '.......kkkkkkkkk', '.....kkHHHHHHHHH', '..kkkHHAAAAAAAAA', '.kBBkHAAAAAAAAAA', 'kBBBkHAAAAAAAAAA', 'kBBBkAAAAAAAAAAA', 'kBBBkAAAAAAAAAAA', 'kBBBkAAAAAAAAAAA', 'kBBBkAAAAAAAWWWW', 'kBBBkAAAAAAWWWWW', 'kBBBbkAAAAWWWWWW', 'kBBBbkaAAAWWWWWW', 'kBBBbkaaAAWWWWWW', 'kBBBbkkaaAwWWWWW', 'kbBbbk.kkaawwWWW', '.kbbk....kkkwwww', '..kk........kkkk'] },
  puppy: { pal: { k: '#2a1a1c', H: '#ffffff', A: '#fbeee2', a: '#dcc0b0', B: '#eab04e', b: '#b97a2c', W: '#ffffff', w: '#ecd6c8' }, collar: C.navy, head: [
    '......kkkkkkkkkk', '....kkHHHHHHHHHH', '..kkkHHAAAAAAAAA', '.kBBBkAAAAAAAAAA', 'kBBBBBkAAAAAAAAA', 'kBBBBBkAAAAAAAAA', 'kBBBBBkAAAAAAAAA', 'kBBBBBkAAAAAAAAA', 'kBBBBbkAAAAAAAAA', 'kBBBBbkAAAAWWWWW', 'kBBBbbkAAAWWWWWW', '.kbbbkAAAAWWWWWW', '..kkkkAAAAWWWWWW', '....kaAAAAWWWWWW', '....kaaAAAwWWWWW', '.....kkaaaawwwww', '.......kkkkkkkkk'] },
};
function dogFace(r, kind, p, x, y, dx, out, pant) { // x, y: top left of the 32 px head
  const bull = kind === 'bulldog', c = x + 15 + dx, ny = y + (bull ? 10 : 9), k = p.k;
  if (kind === 'puppy') { r.paint(() => { r.ell(x + 21 + dx, y + 6, 4, 4.4, p.B); }); }
  if (kind === 'dachshund') for (const a of [c - 7, c + 6]) r.rect(a, y + 3, 3, 2, p.W);
  for (const [i, a] of [c - 7 - bull, c + 6 + bull].entries()) {
    if (out) { for (let q = 0; q < 4; q++) { r.px(a + q, y + 6 + q, k); r.px(a + 3 - q, y + 6 + q, k); } continue; }
    r.rect(a, y + 6, 3, 4, k); r.px(a, y + 6, '#fff');
    if (bull) for (let q = 0; q < 5; q++) r.rect(a - 1 + q, y + 4 + Math.round((i ? 4 - q : q) / 2) - 1, 1, 2, k); // cross eyebrows
  }
  r.rr(c - 2, ny, 6, 4, k); r.rect(c - 1, ny + 1, 2, 1, '#8d7b80');
  if (bull) { r.rect(c, ny + 4, 2, 1, k); r.rect(c - 5, ny + 5, 12, 1, k); r.px(c - 6, ny + 6, k); r.px(c + 7, ny + 6, k); for (const a of [c - 4, c + 4]) { r.rect(a, ny + 4, 2, 2, '#fff'); r.px(a, ny + 3, k); r.px(a + 1, ny + 3, k); } } else smile(r, c, ny + 4, k);
  if (pant) { r.rect(c - 1, ny + 5, 4, 6, k); r.rect(c, ny + 5, 2, 5, '#f08a8a'); r.px(c + 1, ny + 6, '#c95866'); }
}
function dog(kind, dir, f, mood) {
  const { pal: p, collar: q, head } = DOGS[kind], r = new Pix(48, 56), s = [0, 1, 0, -1][f], bob = f % 2, bull = kind === 'bulldog', long = kind === 'dachshund', out = mood === 'out', pant = mood === 'pant', white = kind === 'puppy';
  const leg = (x, h, w, c) => { r.rect(x, 42, w, h, p.k); r.rect(x + 1, 42, w - 2, h - 1, c); r.rect(x + 1, 38 + h, w - 2, 3, p.W); };
  const band = (x, y, w) => { r.rect(x, y, w, 4, p.k); r.rect(x + 1, y, w - 2, 3, q[1]); r.rect(x + 1, y, w - 2, 1, q[0]); if (bull) for (let i = x + 3; i < x + w - 2; i += 4) r.rect(i, y + 1, 2, 1, C.honey[0]); };
  const wag = [0, 2, 0, -2][f];
  if (dir === 'side') {
    const x0 = long ? 4 : 7, y = (bull ? 19 : 21) - bob, by = bull ? 32 : long ? 36 : 34;
    if (bull) { r.rr(x0 - 3, by, 6, 6, p.k); r.rect(x0 - 2, by + 1, 4, 4, p.A); } else { r.line(x0 + 2, by + 4, x0 - 2 + wag / 2, by - 6, p.k, 5); r.line(x0 + 2, by + 4, x0 - 2 + wag / 2, by - 6, white ? p.B : p.A, 3); }
    for (const [x, o] of [[x0 + 5, -s], [27, s]]) leg(x + o * 2, 8, 7, p.a); for (const [x, o] of [[x0 + 1, s], [23, -s]]) leg(x + o * 2, 8, 7, p.A);
    r.rr(x0, by - bob, 33 - x0, 47 - by, p.k); r.rect(x0 + 1, by + 1 - bob, 31 - x0, 45 - by, p.A); r.rect(x0 + 2, by + 1 - bob, 28 - x0, 2, p.H); r.rect(x0 + 1, 43 - bob, 31 - x0, 3, p.W); r.rect(x0 + 1, 45 - bob, 31 - x0, 1, p.w);
    if (white) r.paint(() => { r.ell(x0 + 8, by + 4 - bob, 5, 3.4, p.B); }); if (bull) r.rect(x0 + 1, by + 2 - bob, 6, 7, p.a);
    r.half(14, y, head, p); band(19, y + head.length - 1, 19); dogFace(r, kind, p, 14, y, 2, out, pant);
    return r;
  }
  const back = dir === 'up', y = (bull ? 18 : 20) - bob, w = bull ? 28 : 24, x = 24 - w / 2;
  for (const [a, o] of [[x + 1, s], [x + w - 10, -s]]) leg(a, 8 + Math.min(0, o) * 2, 9, p.A);
  r.rr(x, 34 - bob, w, 13, p.k); r.rect(x + 1, 34 - bob, w - 2, 12, p.A); r.rect(x + 1, 43 - bob, w - 2, 3, p.a);
  if (!back) { r.rect(18, 36 - bob, 12, 9, p.W); r.rect(18, 44 - bob, 12, 1, p.w); } else if (white) r.paint(() => r.ell(20, 41, 5, 3, p.B));
  r.half(8, y, back ? head.map(q => q.replace(/[Ww]/g, 'A')) : head, p);
  if (back) { if (white) r.paint(() => r.ell(29, y + 7, 5, 4, p.B)); r.paint(() => { r.rect(12, y + head.length - 3, 24, 2, p.a); }); band(15, y + head.length - 1, 18); r.line(24, 45, 24 + wag, bull ? 41 : 36, p.k, 6); r.line(24, 45, 24 + wag, bull ? 41 : 36, white ? p.B : p.H, 4); return r; }
  band(15, y + head.length - 1, 18); if (!bull) { r.rr(21, y + head.length + 1, 6, 6, p.k); r.rect(22, y + head.length + 2, 4, 4, C.honey[1]); r.rect(22, y + head.length + 2, 2, 2, C.honey[0]); }
  dogFace(r, kind, p, 8, y, 0, out, pant);
  return r;
}
export const dogSprite = (kind, dir, f, mood) => memo(`d${kind}${dir}${f}${mood}`, () => dog(kind, dir === 'left' || dir === 'right' ? 'side' : dir, f, mood).canvas(dir === 'left'));

// Critters and items are drawn on 32 x 32, centred on their tile.
export const mouseSprite = (flip, f, tired) => memo(`mouse${flip}${f}${tired}`, () => {
  const r = new Pix(32, 32), A = ['#fff8f0', '#eed9cc', '#c9a698'], P = '#f0a0a4', k = INK;
  r.line(8, 23, 3, 23, P); r.line(3, 22, 2, 18 - f, P); r.px(3, 17 - f, P);
  for (const x of [9 + f * 2, 18 - f * 2]) r.rect(x, 26, 4, 2, P);
  r.orb(13, 21, 7.4, 5.4, A); r.orb(20, 20, 6, 5.4, A); r.rect(24, 20, 4, 4, A[1]); r.rect(24, 24, 3, 1, A[2]);
  r.outline(k);
  r.ell(22, 12, 4, 4, k); r.ell(22, 12, 3, 3, A[2]); r.ell(15.5, 12, 5, 5, k); r.ell(15.5, 12, 4, 4, A[1]); r.ell(15.5, 12.5, 2.6, 2.6, P);
  if (tired) { r.rect(21, 20, 4, 1, k); r.rect(27, 10, 3, 5, k); r.rect(28, 11, 1, 3, C.sky[0]); } else { r.rect(22, 18, 2, 4, k); r.px(22, 18, '#fff'); }
  r.rect(27, 20, 2, 2, '#e0707a'); r.rect(19, 22, 2, 1, P);
  return r.canvas(flip);
});
export const flySprite = (hue, f) => memo(`fly${hue}${f}`, () => {
  const A = [['#ffe08a', '#f3a13a', '#cf6a24'], ['#c8ecf6', '#5cb3d9', '#2a7cb0'], ['#ffd3e0', '#ea86ac', '#b9507e']][hue], r = new Pix(32, 32);
  const wing = f ? ['..mmm..', '.mmlmm.', '.mllmm.', '.mllmmm', '.mmmmmm', '..mmmmm', '..ddddd', '..dmmdd', '..dmmd.', '...ddd.'] : ['..mmmm.....', '.mmllmmm...', 'mmlwllmmm..', 'mmllllmmmm.', 'mmmllmmmmmm', '.mmmmmmmmmm', '..ddddddddd', '.dmmmmddddd', '.dmwmmmddd.', '.ddmmmddd..', '..ddddd....'];
  const w = wing[0].length; r.half(16 - w, 9, wing, { m: A[1], l: A[0], d: A[2], w: '#fff' }); r.outline(INK);
  r.rect(15, 9, 2, 13, INK); r.rect(15, 11, 1, 5, '#7a4a4a'); r.px(14, 8, INK); r.px(13, 7, INK); r.px(13, 6, INK); r.px(17, 8, INK); r.px(18, 7, INK); r.px(18, 6, INK);
  return r.canvas();
});

const FISH = ['.........mmmm.........', 'm......llllllll.......', 'mm...llmmmmmmmmmm.....', '.mm.lmmmmlmmmdmmmmm...', '.mmmmmmlmmmmmmdmkwmm..', '.dmmmmmmmlmmmmdmkkmmm.', '.dd.mmmmmmmmmmdmmmmm..', 'dd...bbbbbbbbdbbbbb...', 'd......bbbbbbbbbb.....', '.........ddd..........'];
const leafy = (r, x, y, s = 4) => { r.ell(x, y, s + 1, s * .8 + 1, INK); r.orb(x, y, s, s * .8, [C.leaf[0], C.leaf[1], C.leaf[2]]); };
const rose = (r, x, y, [l, m, d]) => { r.ell(x, y, 5, 4.6, INK); r.orb(x, y, 4, 3.6, [l, m, d]); r.rect(x - 1, y - 1, 3, 1, d); r.px(x + 1, y, d); r.px(x - 1, y + 1, d); };
const ITEMS = {
  fish: r => { r.art(5, 14, FISH, { l: '#d2f0f6', m: '#6cb8d6', d: '#357fa8', b: '#eef8f6', k: INK, w: '#fff' }); r.outline(INK); },
  gold: r => { r.art(5, 11, FISH, { l: '#fff3b8', m: '#f6b843', d: '#cf7f2a', b: '#ffe08a', k: INK, w: '#fff' }); r.outline(INK); },
  nip: r => { r.rect(15, 14, 3, 13, INK); leafy(r, 9, 20, 5); leafy(r, 23, 20, 5); leafy(r, 10, 13); leafy(r, 22, 13); leafy(r, 16, 17, 4); r.rect(16, 18, 1, 9, C.leaf[2]); r.ell(16, 7.5, 4, 5, INK); r.ell(16, 7.5, 3, 4, '#a678c8'); for (const [x, y] of [[15, 4], [17, 6], [14, 8], [16, 10]]) r.rect(x, y, 2, 1, '#dcb8f0'); },
  box: r => { r.rr(3, 12, 26, 18, INK); r.rect(4, 13, 24, 16, '#d9a45e'); r.rect(4, 13, 24, 1, '#f0cb8e'); r.rect(4, 26, 24, 3, '#b67c3e'); r.poly([[5, 13], [8, 6], [24, 6], [27, 13]], INK); r.poly([[7, 12], [9, 7], [23, 7], [25, 12]], '#5c3320'); r.poly([[0, 14], [6, 6], [9, 7], [5, 15]], INK); r.poly([[2, 13], [6, 8], [7, 8], [4, 13]], '#f0cb8e'); r.poly([[31, 14], [26, 6], [23, 7], [27, 15]], INK); r.poly([[30, 13], [26, 8], [25, 8], [28, 13]], '#c98f4a'); r.rect(14, 13, 5, 7, '#fbe8c4'); r.rect(17, 13, 2, 7, '#e0c08c'); r.art(6, 21, ['x.x', '.x.', 'xxx', 'xxx'], { x: '#8a5426' }); r.rect(21, 23, 5, 1, '#8a5426'); r.rect(21, 25, 5, 1, '#8a5426'); },
  roses: r => { for (const [x, y] of [[7, 16], [25, 16]]) leafy(r, x, y, 3); for (const [x, y, k] of [[16, 5, 1], [8, 9, 0], [24, 9, 1], [16, 13, 0]]) rose(r, x, y, k ? C.red : ['#fff0ea', '#f7b9b4', '#dc7f80']); r.rr(11, 17, 11, 13, INK); r.rect(12, 18, 9, 11, '#a8d8dc'); r.rect(12, 18, 2, 11, '#e4f8f8'); r.rect(12, 22, 9, 1, '#e4f8f8'); r.rect(19, 23, 2, 6, '#6fa9b4'); },
  coffee: r => { r.rr(5, 3, 22, 27, INK); r.rect(6, 4, 20, 25, C.steel[1]); r.rect(6, 4, 20, 2, C.steel[0]); r.rect(6, 4, 2, 25, C.steel[0]); r.rect(24, 6, 2, 23, C.steel[2]); r.rect(9, 7, 6, 3, C.teal[1]); r.rect(9, 7, 6, 1, C.teal[0]); r.rect(19, 7, 3, 3, C.red[1]); r.rect(10, 12, 14, 13, INK); r.rect(15, 12, 4, 3, C.steel[2]); r.rect(16, 15, 2, 3, '#8a5426'); r.rect(13, 18, 8, 7, C.cream[0]); r.rect(13, 23, 8, 2, C.cream[2]); r.rect(13, 20, 8, 1, C.red[1]); r.rect(21, 19, 2, 4, C.cream[1]); r.rect(6, 26, 20, 1, INK); },
  books: r => { for (const [x, y, w, c] of [[3, 22, 26, C.red], [6, 15, 21, C.navy], [4, 8, 22, C.teal]]) { r.rr(x, y, w, 8, INK); r.rect(x + 1, y + 1, w - 2, 6, c[1]); r.rect(x + 1, y + 1, w - 2, 1, c[0]); r.rect(x + 1, y + 6, w - 2, 1, c[2]); r.rect(x + w - 6, y + 2, 5, 4, '#fbeed2'); r.rect(x + w - 6, y + 4, 5, 1, '#d8c39c'); r.rect(x + 4, y + 1, 2, 6, C.honey[0]); } },
  tissue: r => { r.poly([[9, 16], [7, 4], [13, 7], [17, 1], [20, 7], [25, 5], [23, 16]], INK); r.poly([[10, 15], [9, 6], [13, 9], [17, 3], [19, 9], [23, 7], [22, 15]], '#fffaf4'); r.line(13, 10, 14, 14, '#dcd3dc'); r.line(19, 9, 18, 14, '#dcd3dc'); r.rr(3, 14, 26, 16, INK); r.rect(4, 15, 24, 14, '#6d5aa0'); r.rect(4, 15, 24, 3, C.leaf[0]); r.rect(4, 18, 24, 1, C.leaf[2]); r.rect(4, 27, 24, 2, '#4c3d78'); for (const x of [9, 16, 23]) { r.rect(x - 2, 21, 4, 4, '#dbe87a'); r.rect(x - 1, 20, 2, 6, '#dbe87a'); r.rect(x - 1, 22, 2, 2, C.honey[2]); } },
  soap: r => { r.rr(10, 1, 11, 5, INK); r.rect(11, 2, 9, 3, C.pine[2]); r.rect(11, 2, 9, 1, C.pine[0]); r.rect(14, 5, 5, 5, INK); r.rect(15, 5, 3, 4, C.pine[2]); r.rr(11, 8, 11, 5, INK); r.rect(12, 9, 9, 3, C.pine[1]); r.rr(7, 12, 18, 18, INK); r.rect(8, 13, 16, 16, '#e2f1ee'); r.rect(8, 13, 2, 16, '#ffffff'); r.rect(21, 14, 3, 15, '#acd0cf'); for (const [x, y, c] of [[13, 18, C.red[0]], [18, 21, C.honey[1]], [13, 25, C.sky[1]]]) { r.rect(x - 1, y, 3, 1, c); r.rect(x, y - 1, 1, 3, c); r.px(x, y, '#fff'); r.px(x + 2, y + 1, C.leaf[1]); } },
  bottle: r => { r.rr(9, 2, 14, 9, INK); r.rect(10, 3, 12, 7, C.honey[1]); r.rect(10, 3, 12, 2, C.honey[0]); r.rr(7, 10, 18, 20, INK); r.rect(8, 11, 16, 18, '#fbdc86'); r.rect(8, 11, 2, 18, '#fff3c4'); r.rect(21, 12, 3, 17, '#dba546'); r.rect(11, 15, 9, 9, '#fffaf0'); r.rect(13, 18, 5, 3, C.leaf[1]); r.rect(11, 23, 9, 1, '#e5cbb9'); },
  yarn: r => { r.line(23, 26, 30, 27, INK, 3); r.rect(24, 26, 6, 1, C.yarn[1]); r.ell(16, 17, 11, 11, INK); r.orb(16, 17, 10, 10, C.yarn, 1.4); r.paint(() => { for (const k of [0, 4, 8]) { r.line(7 + k, 20 + k / 2, 15 + k, 10 + k / 2, C.yarn[0]); r.line(8 + k, 21 + k / 2, 16 + k, 11 + k / 2, C.yarn[2]); } }); },
  heart: r => { r.half(4, 5, ['...kkkkk....', '..kmmmmmkk..', '.kmllmmmmmk.', 'kmllmmmmmmmk', 'kmlmmmmmmmmm', 'kmmmmmmmmmmm', 'kmmmmmmmmmmm', '.kmmmmmmmmmm', '..kmmmmmmmmm', '...kmmmmmmmm', '....kmmmmmmm', '.....kmmmmmm', '......kmmmmm', '.......kmmmm', '........kmmm', '.........kmm', '..........kk'], { k: INK, m: C.red[1], l: '#ffd0c4' }); r.paint(() => { for (let y = 8; y < 22; y++) for (let x = 16; x < 28; x++) if (r.d[y * 32 + x] === C.red[1] && x + y > 35) r.px(x, y, C.red[2]); r.rect(21, 7, 3, 1, C.red[1]); r.rect(20, 7, 5, 3, C.red[1]); }); },
  clock: r => { for (const x of [8, 24]) { r.ell(x, 7, 4, 4, INK); r.ell(x, 7, 3, 3, C.honey[1]); } r.ell(16, 18, 12, 12, INK); r.orb(16, 18, 11, 11, C.honey); r.ell(16, 18, 8.4, 8.4, INK); r.ell(16, 18, 7.4, 7.4, '#fffaf0'); r.rect(15, 12, 2, 7, INK); r.rect(16, 17, 5, 2, INK); },
};
export const item = k => memo('i' + k, () => { const r = new Pix(32, 32); ITEMS[k](r); return r.canvas(); });

// Title picture: Mimi sitting, looking at you. sw: tail tip 0-3, look: open | blink
export const mimiSitting = (sw, look) => memo(`sit${sw}${look}`, () => {
  const r = new Pix(100, 100), k = [0, 2, 3, 2][sw], T = [[62, 90], [74, 92], [84, 88], [88, 79], [86 + k, 69], [89 + k * 2, 61]], at = [];
  for (let i = 0; i < 5; i++) for (let q = 0; q < 8; q++) at.push([T[i][0] + (T[i + 1][0] - T[i][0]) * q / 8, T[i][1] + (T[i + 1][1] - T[i][1]) * q / 8]);
  const s = i => 5 + Math.sin(i / 40 * 3) * 2;
  at.forEach(([x, y], i) => r.ell(x, y, s(i) + 1.2, s(i) + 1.2, M.k)); at.forEach(([x, y], i) => r.orb(x, y, s(i), s(i), i > 33 ? [M.w, M.L, M.G] : i % 9 < 3 ? [M.S, M.D, M.D] : [M.L, M.G, M.S]));
  // body
  const B = [[24, 48], [60, 48], [66, 62], [70, 78], [70, 92], [66, 97], [18, 97], [14, 92], [14, 78], [18, 62]];
  r.poly(B, M.k); r.poly(B.map(([x, y]) => [x < 42 ? x + 1.5 : x - 1.5, y > 90 ? y - 1.5 : y]), M.G);
  r.paint(() => {
    for (const [x, d] of [[15, 1], [69, -1]]) for (const [y, w] of [[66, 7], [73, 9], [80, 8]]) { r.rect(d > 0 ? x : x - w + 1, y, w, 2, M.D); r.rect(d > 0 ? x + 1 : x - w, y + 2, w - 2, 1, M.D); }
    r.rect(15, 91, 55, 5, M.S); r.ell(42, 62, 13, 17, M.C); r.ell(42, 63, 9, 14, '#fff3df'); for (const [x, y] of [[31, 72], [36, 78], [48, 78], [53, 72]]) r.line(x, y, x + (x < 42 ? 2 : -2), y + 4, M.c);
  });
  for (const x of [27, 44]) { r.rr(x, 74, 14, 24, M.k); r.rect(x + 1, 75, 12, 14, M.G); r.rect(x + 1, 75, 3, 14, M.L); r.rect(x + 3, 80, 8, 2, M.D); r.rect(x + 1, 88, 12, 9, M.C); r.rect(x + 1, 87, 12, 1, M.c); r.rect(x + 4, 92, 1, 5, M.c); r.rect(x + 9, 92, 1, 5, M.c); r.rect(x + 1, 74, 12, 1, M.G); }
  // head
  const ear = (a, b, c, i) => { r.poly([a, b, c], M.k); r.poly(i.slice(0, 3), M.G); r.poly(i.slice(3), M.P); };
  ear([13, 28], [14, 1], [36, 14], [[15, 26], [16, 4], [33, 14], [19, 21], [19, 9], [30, 15]]); ear([71, 28], [70, 1], [48, 14], [[69, 26], [68, 4], [51, 14], [65, 21], [65, 9], [54, 15]]);
  const H = [[24, 10], [60, 10], [70, 17], [75, 28], [75, 38], [70, 47], [60, 54], [24, 54], [14, 47], [9, 38], [9, 28], [14, 17]];
  r.poly(H, M.k); r.poly(H.map(([x, y]) => [x < 42 ? x + 1.4 : x - 1.4, y < 30 ? y + 1.4 : y - 1.4]), M.G);
  r.paint(() => {
    r.rect(24, 12, 36, 2, M.L); r.poly([[14, 45], [24, 51], [60, 51], [70, 45], [62, 54], [22, 54]], M.S);
    for (const [x, h] of [[32, 8], [41, 12], [50, 8]]) { r.rect(x, 12, 3, h, M.D); r.rect(x + 1, 12 + h, 1, 2, M.D); }
    for (const y of [30, 37]) { r.rect(10, y, 7, 2, M.D); r.rect(68, y, 7, 2, M.D); }
    r.rect(41, 24, 3, 9, M.L); r.ell(42, 44, 13, 8.4, M.C); r.ell(42, 43, 9, 5, '#fff3df'); for (const x of [26, 58]) r.ell(x, 20, 4, 1.4, M.C); for (const x of [20, 64]) r.ell(x, 43, 3.4, 1.8, M.P);
  });
  for (const x of [27, 57]) if (look === 'blink') { r.line(x - 6, 32, x, 35, M.k, 2); r.line(x, 35, x + 6, 32, M.k, 2); } else { r.ell(x, 32, 7.4, 7.4, M.k); r.ell(x, 32.4, 6, 6, M.e); r.ell(x, 31, 5.6, 5.4, M.E); r.ell(x, 32, 3.4, 5, M.k); r.rect(x - 3, 28, 3, 3, M.w); r.rect(x + 2, 34, 1, 2, M.w); }
  r.rect(38, 39, 8, 2, M.N); r.rect(39, 41, 6, 1, M.N); r.rect(41, 42, 2, 1, M.N); r.rect(39, 39, 2, 1, '#ffc9c9'); r.rect(41, 43, 2, 3, M.k); r.rect(37, 46, 4, 1, M.k); r.px(36, 45, M.k); r.rect(43, 46, 4, 1, M.k); r.px(47, 45, M.k);
  for (const [a, b, y, z] of [[8, 1, 38, 36], [8, 1, 42, 43], [76, 83, 38, 36], [76, 83, 42, 43]]) r.line(a, y, b, z, M.k);
  return r.canvas();
});
