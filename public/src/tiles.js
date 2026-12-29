// Blocks, walls, floors and centrepieces, drawn at half size and shown at double, so they share the animals' chunky pixel.
// House style: one near-black outline, three tones per material, flat surfaces, and one feature that says what it is.
import { Pix, memo, big } from './pix.js';
export const T = 32, UP = 12;
export const INK = '#2a1418';

// Materials: light, middle, dark
export const C = {
  gold: ['#a9783a', '#825523', '#5b3815'], walnut: ['#8e593b', '#6c3d28', '#4b2718'], pine: ['#fbd9a8', '#eab77c', '#cb8c55'], oak: ['#b96c40', '#914a2a', '#69301a'],
  sage: ['#b4c396', '#8fa178', '#647859'], cream: ['#fffaf0', '#fbe9d9', '#e5cbb9'], red: ['#f5a28d', '#dc5f4e', '#ab3530'],
  leaf: ['#8cc63e', '#539524', '#37771d', '#235c18'], navy: ['#7f9bd6', '#4c69b4', '#354a8c'], teal: ['#46c79a', '#259a75', '#1c7363'],
  stone: ['#ece3d3', '#c9bdac', '#96897b'], sky: ['#bfe6f2', '#5cb3d9', '#2a7cb0'], card: ['#e8b878', '#c98f4e', '#935e2d', '#54301f'], tape: ['#f5dcb0', '#deba85'], side: ['#b07a3e', '#cda671', '#3a2a25'], // card: a box's top, front, fold and outline. tape: beige packing tape, and where it folds down. side: the low side of the boxes in the rooms, the tape on it, and its muted outline
  honey: ['#ffe08a', '#f6b843', '#cf7f2a'],
};
const DARK = '#3a1a12';

// ---- Blocks: 16 x 22 maps, 12 rows of top above 10 rows of front ----
// A run of blocks reads as one piece of furniture: edges are only drawn where there is no neighbour.
// m: { n, e, s, w } neighbours. top: rows or a flat colour. front: eight rows. rim: [lit, shaded] edges of the top.
function joined(m, { top, front, pal, rim }) {
  const r = new Pix(16, 22), end = m.s ? 22 : 12;
  if (Array.isArray(top)) for (let y = 0; y < 22; y += 16) r.art(0, y, top, pal); else r.rect(0, 0, 16, 22, top);
  if (rim) {
    if (!m.n) r.rect(0, 1, 16, 1, rim[0]); if (!m.w) r.rect(1, m.n ? 0 : 1, 1, end, rim[0]);
    if (!m.s) r.rect(0, 11, 16, 1, rim[1]);
  }
  if (!m.s) { r.rect(0, 12, 16, 10, INK); r.art(0, 13, front, pal); if (m.full) r.rect(0, 12, 16, 1, pal.s); }
  if (!m.n) r.rect(0, 0, 16, 1, INK);
  if (!m.w) r.rect(0, 0, 1, 22, INK);
  if (!m.e) r.rect(15, 0, 1, 22, INK);
  if (!m.full) { // inside corners
    if (m.s && m.e) r.rect(15, 12, 1, 10, INK); if (m.s && m.w) r.rect(0, 12, 1, 10, INK);
    if (m.n && m.e) r.px(15, 0, INK); if (m.n && m.w) r.px(0, 0, INK);
  }
  for (const [x, y, k] of [[0, 0, !m.n && !m.w], [15, 0, !m.n && !m.e], [0, 21, !m.s && !m.w], [15, 21, !m.s && !m.e]]) if (k) r.px(x, y, null);
  return r;
}
const tones = ([l, m, s]) => ({ '#': INK, l, m, s, k: DARK, y: C.honey[1] });
const DOORS = ['ssssssssssssssss', 'sllllllsslllllls', 'smmmmmmssmmmmmms', 'smmmmmyssymmmmms', 'smmmmmyssymmmmms', 'smmmmmmssmmmmmms', 'ssssssssssssssss', 'kkkkkkkkkkkkkkkk'];
const DRAWERS = ['ssssssssssssssss', 'slllllllllllllls', 'smmmmmmmmmmmmmms', 'smmmmkkkkkkmmmms', 'smmmmmmmmmmmmmms', 'smmmmmmmmmmmmmms', 'ssssssssssssssss', 'kkkkkkkkkkkkkkkk'];
const BOOKS = ['mmmmmmmmmmmmmmmm', 'mkkkkkkkkkkkkkkm', 'mkrrkkbbkkrrkkkm', 'mkrrhhbbtkrrhhkm', 'mkrrhhbbttrrhhkm', 'mkrrhhbbttrrhhkm', 'mmmmmmmmmmmmmmmm', 'ssssssssssssssss'];
const HEDGE = ['mmmmmmmmmmmmmmmm', 'mmmmmmmmmmmmmmmm', 'mmmllmmmmmmmmmmm', 'mmlmmmmmmmmmmmmm', 'mmmmmmmmmmmllmmm', 'mmmmmmmmmmlmmmmm', 'mmmmmmmmmmmmmmmm', 'mmmmmllmmmmmmmmm', 'mmmmlmmmmmmmmmmm', 'mmmmmmmmmmmmmmmm', 'mmmmmmmmmmmmllmm', 'mmmmmmmmmmmlmmmm', 'mmllmmmmmmmmmmmm', 'mlmmmmmmmmmmmmmm', 'mmmmmmmmllmmmmmm', 'mmmmmmmlmmmmmmmm'];
const HEDGE_FRONT = ['ssssssssssssssss', 'sssddsssssssssss', 'ssdssssssssddsss', 'ssssssssssdsssss', 'ssssssddssssssss', 'sssssdssssssssss', 'dddddddddddddddd', 'dddddddddddddddd'];
const row = s => s.repeat(4);
const CHECK = [...Array(4).fill('wwwwppppwwwwpppp'), ...Array(4).fill('pppprrrrpppprrrr')]; // gingham in big squares
const CLOTH_FRONT = [...Array(4).fill('ppppRRRRppppRRRR'), row('wwww'), row('w##w'), 'kkkkkkkkkkkkkkkk', 'kkkkkkkkkkkkkkkk'];

const BLOCK = {
  kitchen: m => joined(m, { top: C.oak[1], rim: [C.oak[0], C.oak[2]], front: DOORS, pal: tones(C.sage) }),
  living: (m, v) => m.n || m.e || m.s || m.w
    ? joined(m, { top: C.walnut[1], rim: [C.walnut[0], C.walnut[2]], front: BOOKS, pal: { ...tones(C.walnut), r: C.red[1], b: C.navy[0], h: C.honey[0], t: C.teal[1] } })
    : v % 2 ? armchair() : joined(m, { top: C.walnut[1], rim: [C.walnut[0], C.walnut[2]], front: DRAWERS, pal: tones(C.walnut) }),
  bedroom: m => joined(m, { top: C.gold[1], rim: [C.gold[0], C.gold[2]], front: DRAWERS, pal: tones(C.gold) }),
  garden: m => joined(m, { top: HEDGE, rim: m.full ? null : [C.leaf[0], C.leaf[1]], front: HEDGE_FRONT, pal: { l: m.full ? '#468a20' : C.leaf[0], m: m.full ? C.leaf[2] : C.leaf[1], s: C.leaf[2], d: C.leaf[3] } }),
  party: m => joined(m, { top: [...CHECK, ...CHECK], front: CLOTH_FRONT, pal: { '#': INK, w: '#fff4ea', p: '#f2ab9b', r: '#dc6a5a', R: '#c4574c', k: DARK } }),
};
function armchair() { // the couch's little brother: arched back, rolled arms, one deep seat
  const r = new Pix(16, 22), W = C.navy;
  for (const x of [1, 11]) { r.rect(x, 18, 4, 4, INK); r.rect(x + 1, 18, 2, 3, C.gold[1]); r.rect(x + 2, 18, 1, 3, C.gold[2]); }
  r.box(2, 16, 12, 4, C.gold, INK);
  r.soft(1, 0, 14, 15, 5, W, INK); r.soft(3, 3, 10, 9, 3, W, INK);
  r.soft(3, 9, 10, 9, 2, W, INK); r.rect(4, 14, 8, 1, INK); r.rect(4, 15, 8, 2, W[2]);
  for (const x of [0, 12]) r.soft(x, 7, 4, 12, 2, W, INK);
  return r;
}
export const block = (theme, m, v) => memo(`b${theme}${+!!m.n}${+!!m.e}${+!!m.s}${+!!m.w}${+!!m.full}${v % 2}`, () => big(BLOCK[theme](m, v)));

// The ring round the room, kept plain so the board stands out: [ring, its dark edge, back wall, skirting]
const WALL = {
  kitchen: ['#667d6b', '#4c6054', '#dfe6d4', '#f1f3e4'], living: ['#4f7f75', '#3a635b', '#8ab5a6', '#b98055'], bedroom: ['#dba79b', '#b87a76', '#f6d9cc', '#fff6ec'],
  garden: null, party: ['#eaa76f', '#c57f4e', '#fbdcb8', '#fff6ec'],
};
// Draws the whole ring on a canvas context, under the floor. w and h are the room size in tiles.
export function walls(g, theme, w, h) {
  const col = WALL[theme], R = (w + 1) * T, B = (h + 1) * T, box = (x, y, a, d, c) => { g.fillStyle = c; g.fillRect(x, y, a, d); };
  if (!col) {
    const at = (x, y) => x <= 0 || y <= 0 || x >= w + 1 || y >= h + 1;
    for (let y = 0; y < h + 2; y++) for (let x = 0; x < w + 2; x++) if (at(x, y)) g.drawImage(block(theme, { n: at(x, y - 1), e: at(x + 1, y), s: at(x, y + 1), w: at(x - 1, y), full: true }, 0), 0, 12, 32, 32, x * T, y * T, 32, 32);
    box(T - 2, B, w * T + 4, 2, INK); return;
  }
  const [ring, dark, wall, base] = col;
  box(0, 0, R + T, B + T, INK); box(2, 2, R + T - 4, B + T - 4, ring); box(2, B + T - 6, R + T - 4, 4, dark);
  box(T - 2, 0, w * T + 4, B + 2, INK); box(T, 2, w * T, T - 4, wall); box(T, T - 8, w * T, 6, base);
}

// Floor: a plain two-tone check, so the grid is always readable and nothing competes with the characters
const FLOOR = { kitchen: ['#f6ead0', '#efdfbe'], living: ['#efcb98', '#e7be86'], bedroom: ['#b3cfc7', '#a7c5bd'], garden: ['#94cf52', '#8ac549'], party: ['#c6d0a6', '#bbc698'] };
export const floor = (theme, x, y) => FLOOR[theme][(x + y) % 2];

// ---- Centrepieces: 48 x 54 maps (the couch is 52 wide) standing on 3 x 3 tiles, built from outlined panels ----
// Soft things (cushions, pillows, quilts) have round corners, and wooden ones have curved tops and turned legs, so none looks like a crate.
const arch = (x, y, steps) => { const d = Math.abs(x - 23.5), i = steps.findIndex(n => d < n); return y + (i < 0 ? steps.length : i); }; // a gently curved top edge: how far from the middle each step down comes
const leg = (r, x, y, W) => r.art(x, y, ['#######', '#lmmms#', '#lmmms#', '.#sss#.', '.#lms#.', '.#lms#.', '.#lms#.', '.#lms#.', '..###..'], tones(W)); // turned wooden foot
const pillow = (r, cx, cy, a, ramp) => r.form((x, y) => { // a square cushion, turned a little, with its corners drawn out
  const p = x - cx, q = y - cy, u = Math.abs(p * Math.cos(a) + q * Math.sin(a)), v = Math.abs(q * Math.cos(a) - p * Math.sin(a));
  return u <= 5.4 + v * v / 50 && v <= 5.4 + u * u / 50 && u + v < 10.6;
}, ramp, INK);
const CLOTH = [['#fffaf0', '#f2ab9b', '#dc6a5a'], ['#e5cbb9', '#d98d7e', '#b9493f']]; // gingham: the top of the table, then the side that hangs down
const basin = (x, y, k = 0) => Math.abs((x - 23.5) / (24 - k)) ** 2.5 + Math.abs((y - 30) / (17.6 - k)) ** 2.5 <= 1; // the fountain's rim, or k pixels inside it
const HERO = {
  table(r) { // gingham cloth with a wavy hem, and four chairs tucked in
    const W = C.oak, O = C.oak, rail = (x, y) => r.form((i, j) => i >= x && i < x + 15 && j < y + 8 && j >= y + [2, 1, 1, 0, 0, 0, 0, 0][Math.min(i - x, x + 14 - i)] && (j < y + 7 || (i > x && i < x + 14)), O, INK);
    const bar = (x, y, w, h) => { r.rect(x, y, w, h, INK); r.rect(x + 1, y, w - 2, h - 1, O[1]); r.rect(x + 1, y, 1, h - 1, O[0]); };
    for (const x of [7, 26]) { for (const i of [1, 4, 7, 10]) bar(x + i, 6, 4, 7); rail(x, 0); } // the far chairs, only their backs in sight
    leg(r, 1, 43, W); leg(r, 40, 43, W);
    r.form((x, y) => y >= 11 + Math.max(0, 2 - x, x - 45) && y <= 42 + [0, 0, 1, 1, 1, 1, 0, 0][x % 8], ['c', 'c', 'c'], INK);
    for (let y = 12; y < 44; y++) for (let x = 1; x < 47; x++) if (r.d[y * 48 + x] === 'c') r.px(x, y, CLOTH[+(y > 33)][Math.floor(x / 4) % 2 + Math.floor((y + 2) / 4) % 2]);
    for (const x of [7, 26]) { // the near chairs, seen from behind
      r.box(x + 1, 42, 13, 6, O, INK);
      for (const i of [4, 7]) bar(x + i, 34, 4, 9);
      for (const i of [1, 10]) bar(x + i, 34, 4, 20);
      rail(x, 28);
    }
  },
  chair(r) { // blue two-seat couch: arched back, plump cushions, rolled arms. A little wider than its three tiles, so the seats have room
    const N = C.navy, W = C.gold, deep = [N[1], N[2], N[2]];
    leg(r, 1, 45, W); leg(r, 44, 45, W); r.box(4, 42, 44, 7, W, INK);
    r.form((x, y) => x > 1 && x < 50 && y >= arch(x - 2, 3, [11, 17, 19, 20, 21, 21, 22, 22, 22]) && y < 32, N, INK);
    r.rect(6, 12, 40, 31, N[2]);
    r.soft(6, 8, 21, 21, 5, N, INK); r.soft(25, 8, 21, 21, 5, N, INK);
    r.soft(5, 25, 22, 19, 4, deep, INK); r.soft(25, 25, 22, 19, 4, deep, INK);
    r.soft(5, 25, 22, 13, 4, N, INK); r.soft(25, 25, 22, 13, 4, N, INK);
    r.rect(24, 42, 4, 2, INK);
    pillow(r, 13, 20, -.25, C.cream); pillow(r, 38, 20, .25, C.cream);
    for (const x of [0, 44]) { r.soft(x, 17, 8, 30, 4, N, INK); r.rect(x + 1, 31, 6, 1, N[2]); r.rect(x + 2, 32, 4, 1, N[0]); }
  },
  bed(r) { // arched wooden ends, two plump pillows and a quilt
    const W = C.gold, Q = C.red, B = C.cream, ARCH = [7, 11, 14, 17];
    const post = (x, y, h) => { r.soft(x, y + 4, 7, h - 4, 1, W, INK); r.soft(x, y, 7, 6, 3, W, INK); };
    r.form((x, y) => x > 3 && x < 44 && y >= arch(x, 0, ARCH) && y < 20, W, INK); post(0, 0, 24); post(41, 0, 24);
    r.soft(3, 12, 42, 38, 3, [B[1], B[2], B[2]], INK);
    for (const x of [5, 23]) { r.soft(x, 9, 20, 16, 6, B, INK); r.rect(x + 3, 21, 4, 1, B[2]); r.rect(x + 13, 21, 4, 1, B[2]); }
    r.soft(1, 24, 46, 28, 5, Q, INK);
    for (const y of [34, 41]) r.rect(2, y, 43, 1, Q[2]);
    for (const x of [9, 16, 23, 30, 37]) r.rect(x, 28, 1, 20, Q[2]);
    for (const y of [28, 35, 42]) for (const x of [3, 10, 17, 24, 31, 38]) { r.rect(x, y, 4, 2, Q[0]); r.rect(x + 1, y + 1, 3, 1, Q[1]); } // each stitched square is a little puffed up
    r.soft(1, 21, 46, 8, 4, B, INK);
    r.form((x, y) => x > 3 && x < 44 && y >= arch(x, 42, ARCH) && y < 53, W, INK); post(0, 38, 16); post(41, 38, 16);
  },
  fountain(r, f) { // round stone fountain: water wells up in a small bowl and falls into the wide basin. f: 0 to 2, how far the water has moved on
    const S = C.stone, [foam, w, deep] = C.sky, flat = c => [c, c, c];
    r.form((x, y) => basin(x, y) || basin(x, y - 6), S, INK); // the wall, with its joints
    r.paint(() => { for (let y = 32; y < 53; y++) for (let x = 1; x < 47; x++) if (!basin(x, y) && basin(x, y - 5)) r.px(x, y, x % 8 === 3 ? S[2] : S[1]); });
    r.form(basin, S, INK); r.form((x, y) => basin(x, y, 4), flat(w), INK);
    for (let y = 16; y < 30; y++) for (let x = 5; x < 43; x++) if (basin(x, y, 5) && !basin(x, y - 3, 5)) r.px(x, y, deep); // the far wall's shade on the water
    for (const [x, y, n] of [[8, 27, 5], [35, 25, 5], [11, 37, 6], [30, 38, 6], [20, 41, 7]]) r.rect(x + f, y, n - f % 2, 1, foam);
    r.soft(17, 30, 14, 8, 3, S, INK); r.box(20, 16, 8, 17, S, INK); // foot and column
    for (const x of [10, 35]) { r.rect(x, 12, 3, 19, foam); for (let y = 12 + f; y < 31; y += 3) r.px(x + 1 + (y % 2), y, w); r.rect(x - 2, 31, 7, 1, foam); r.rect(x - 1, 32, 5, 1, '#fff'); }
    r.form((x, y) => y > 9 && Math.hypot((x - 23.5) / 16, (y - 10) / 10) <= 1 || Math.hypot((x - 23.5) / 16, (y - 10) / 4.6) <= 1, S, INK); // the bowl
    r.form((x, y) => Math.hypot((x - 23.5) / 13.4, (y - 10) / 2.8) <= 1, flat(w), INK);
    r.half(17, 0, ['....###', '..##fff', '.#ffFFF', '#ff##FF', '#f#..#F', ['#w#..#F', '#f#..#F', '#w#..#F'][f], ['.#...#f', '#w#..#f', '.#...#f'][f], ['.....#f', '.#...#f', '.....#f'][f], '.....#f', '.....#f', '.....#w', '......w'], { '#': INK, F: '#fff', f: foam, w }); // the jet
  },
  tower(r) { // cat tree: a rope post up to a round perch, and a cubby with a cushion on top
    const F = C.cream, G = C.teal, rope = (x, y, h) => { r.rect(x, y, 9, h, INK); for (let j = 0; j < h; j++) for (let i = 0; i < 7; i++) r.px(x + 1 + i, y + j, C.pine[(j + [0, 1, 1, 1, 1, 1, 0][i]) % 4 === 0 ? 2 : i < 2 ? 0 : 1]); };
    r.soft(0, 41, 48, 13, 5, F, INK); rope(7, 12, 33);
    r.soft(0, 5, 23, 11, 5, G, INK); r.soft(1, 3, 21, 8, 4, F, INK);
    r.soft(21, 21, 25, 26, 7, G, INK);
    r.form((x, y) => Math.hypot(x - 33, Math.min(0, y - 36)) <= 7.4 && y < 46, [G[0], G[0], G[0]], INK); r.form((x, y) => Math.hypot(x - 33, Math.min(0, y - 36)) <= 5.4 && y < 46, [DARK, DARK, DARK], INK);
    r.soft(19, 17, 29, 9, 4, F, INK);
  },
};
const FRAMES = { fountain: 3 }; // only its water moves
export const hero = (kind, now = 0) => { const f = Math.floor(now * 3) % (FRAMES[kind] || 1); return memo('h' + kind + f, () => { const r = new Pix(kind === 'chair' ? 52 : 48, 54); HERO[kind](r, f); return big(r); }); };
export const roundShade = c => memo('hs', () => { const r = new Pix(48, 54); r.form((x, y) => basin(x, y) || basin(x, y - 6), [c, c, c], c); return big(r); });

// ---- Interface: dusty blue and cocoa ----
// Every interface colour is here, so a new theme is one new line. line: outlines and text. frame: panel borders. edge, btn: plain buttons.
// go: the main button. hole: hollows and padlock pictures. paper: panels. page: background and its pattern. floor: the title room. soft: quiet text. pale: text on dark.
export const UI = { line: '#33282a', frame: ['#a98775', '#7b5a4b', '#573c31'], edge: ['#eef4f8', '#bfd2df', '#8aa7ba'], btn: ['#dbe7ef', '#c6d8e4'], go: ['#6c4d40', '#5e4135'], hole: '#46312a', paper: '#f8fafb', page: ['#c6d8e3', '#d3e1ea'], floor: ['#bf9c86', '#b38f79'], soft: '#6d5b55', pale: '#dbe7ef' };
// 9-slice frames. panel: a frame round paper. btn: a plain button. go: the main one. shut: a locked room.
export const frame = kind => {
  const [fl, fm, fd] = UI.frame, r = new Pix(24, 24);
  const [l, m, d, edge, fill, lo] = { panel: [fl, fm, fd, UI.line, UI.paper, UI.paper], btn: [...UI.edge, UI.edge[2], ...UI.btn], go: [fl, fm, fd, fd, ...UI.go], shut: [fl, fm, fd, fd, UI.frame[2], UI.frame[2]] }[kind];
  r.rect(0, 0, 24, 24, UI.line); r.rect(1, 1, 22, 22, m); r.rect(1, 1, 22, 1, l); r.rect(1, 1, 1, 22, l); r.rect(1, 22, 22, 1, d); r.rect(22, 1, 1, 22, d); r.rect(3, 3, 18, 18, edge); r.rect(4, 4, 16, 16, fill); r.rect(4, 18, 16, 2, lo); if (kind !== 'go' && kind !== 'shut') r.rect(4, 4, 16, 1, kind === 'panel' ? '#fff' : l);
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [23, 0], [22, 0], [23, 1], [0, 23], [1, 23], [0, 22], [23, 23], [22, 23], [23, 22]]) r.d[y * 24 + x] = null;
  for (const [x, y] of [[1, 1], [22, 1], [1, 22], [22, 22]]) r.d[y * 24 + x] = UI.line;
  return r.canvas().toDataURL();
};
// Page background: paw prints
export const paws = () => {
  const r = new Pix(56, 56), paw = (x, y, c) => { r.art(x, y, ['...cc.cc...', '...cc.cc...', '.cc.....cc.', '.cc.ccc.cc.', '...ccccc...', '..ccccccc..', '..ccccccc..', '...cc.cc...'], { c }); };
  r.rect(0, 0, 56, 56, UI.page[0]); paw(8, 9, UI.page[1]); paw(36, 37, UI.page[1]);
  return r.canvas().toDataURL();
};
// Small signs: Mimi's face in few pixels marks the chosen line of the pause menu, plus stars and a padlock
const FACE = { '#': UI.line, m: '#b9b6bd', d: '#8a8790', w: '#fff5e4', p: '#e9a3a2', b: '#f3c3bd', t: '#5b9fd0' }; // Mimi's face after a room, won or lost
const SIGN = {
  cat: [13, 11, r => r.art(0, 0, ['.##.......##.', '.#m#.....#m#.', '.#mm#####mm#.', '.#mmmmmmmmm#.', '##mm#mmm#mm##', '.#mm#mmm#mm#.', '##mwwwpwwwm##', '.#wwwwwwwww#.', '..#wwwwwww#..', '...#######...'], { '#': UI.line, m: '#b9b6bd', w: '#fff5ea', p: '#e58ba0' })],
  happy: [17, 13, r => r.art(0, 0, ['..###.......###..', '..#m##.....##m#..', '..#pm#######mp#..', '..#mmmmdmdmmmm#..', '.#mmmmmdmdmmmmm#.', '.#mmmmmmmmmmmmm#.', '.#mmm#mmmmm#mmm#.', '##mm#m#mmm#m#mm##', '.#mwwwwwpwwwwwm#.', '##bbww#www#wwbb##', '.#wwwww###wwwww#.', '..#wwwwwwwwwww#..', '...###########...'], FACE)],
  sad: [17, 13, r => r.art(0, 0, ['..###.......###..', '..#m##.....##m#..', '..#pm#######mp#..', '..#mmmmdmdmmmm#..', '.#mmmm#mmm#mmmm#.', '.#mm##mmmmm##mm#.', '.#mmmmmmmmmmmmm#.', '##mm##mmmmm##mm##', '.#mm##wwpww##mm#.', '##wwwwwwwwwwtww##', '.#wwwww###wtttw#.', '..#www#www#ttt#..', '...###########...'], FACE)],
  star: [14, 13, r => star(r, ['#ffe9a3', '#f8c95a', '#dd9a3a'])], nostar: [14, 13, r => star(r, [UI.btn[0], UI.btn[1], UI.btn[1]], UI.edge[2])],
  lock: [14, 16, r => { r.rr(3, 0, 8, 10, UI.line); r.rr(4, 1, 6, 9, '#fff'); r.rect(6, 3, 2, 5, UI.line); r.rr(0, 6, 14, 10, UI.line); r.rect(1, 7, 12, 8, UI.edge[0]); r.rect(1, 14, 12, 1, UI.edge[1]); r.rect(6, 9, 2, 4, UI.line); }],
};
function star(r, [l, m, d], line = UI.line) { r.half(0, 0, ['......#', '.....#l', '.....#l', '######l', '#llllll', '.#mmmmm', '..#mmmm', '..#mmmm', '..#mmmm', '.#mmmdd', '.#mdd##', '.###...'], { '#': line, l, m, d }); }
export const sign = k => { const [w, h, f] = SIGN[k], r = new Pix(w, h); f(r); return r.canvas().toDataURL(); };
