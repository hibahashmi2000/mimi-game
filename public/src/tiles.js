// Blocks, walls, floors and set pieces, drawn at half size and shown at double, so they share the animals' chunky pixel.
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
// m: { n, e, s, w } neighbours, and the ones between, { ne, se, sw, nw }. top: rows or a flat colour. front: eight rows. rim: [lit, shaded] edges of the top.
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
    if (m.s && m.e && !m.se) r.rect(15, 12, 1, 10, INK); if (m.s && m.w && !m.sw) r.rect(0, 12, 1, 10, INK);
    if (m.n && m.e && !m.ne) r.px(15, 0, INK); if (m.n && m.w && !m.nw) r.px(0, 0, INK);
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
const sides = m => ['n', 'e', 's', 'w', 'ne', 'se', 'sw', 'nw', 'full'].map(k => +!!m[k]).join('');
export const block = (theme, m, v) => memo(`b${theme}${sides(m)}${v % 2}`, () => big(BLOCK[theme](m, v)));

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

// ---- Set pieces: w x h tiles are a map of 16 w by 16 h + 6 pixels, built from outlined panels ----
// Soft things (cushions, pillows, quilts) have round corners, and wooden ones have curved tops and turned legs, so none looks like a crate.
const arch = (mid, x, y, steps) => { const d = Math.abs(x - mid), i = steps.findIndex(n => d < n); return y + (i < 0 ? steps.length : i); }; // a gently curved top edge: how far from the middle each step down comes
const leg = (r, x, y, W) => r.art(x, y, ['#######', '#lmmms#', '#lmmms#', '.#sss#.', '.#lms#.', '.#lms#.', '.#lms#.', '.#lms#.', '..###..'], tones(W)); // turned wooden foot
const pillow = (r, cx, cy, a, ramp) => r.form((x, y) => { // a square cushion, turned a little, with its corners drawn out
  const p = x - cx, q = y - cy, u = Math.abs(p * Math.cos(a) + q * Math.sin(a)), v = Math.abs(q * Math.cos(a) - p * Math.sin(a));
  return u <= 5.4 + v * v / 50 && v <= 5.4 + u * u / 50 && u + v < 10.6;
}, ramp, INK);
const CLOTH = [['#fffaf0', '#f2ab9b', '#dc6a5a'], ['#e5cbb9', '#d98d7e', '#b9493f']]; // gingham: the top of the table, then the side that hangs down
const flat = c => [c, c, c];
// Round stone rims, a little squared off so they fill their tiles: k pixels inside the rim of the fountain or the well
const rim = { fountain: (x, y, k = 0) => Math.abs((x - 31.5) / (32 - k)) ** 2.6 + Math.abs((y - 38) / (25.6 - k)) ** 2.6 <= 1, well: (x, y, k = 0) => Math.abs((x - 15.5) / (16 - k)) ** 2.8 + Math.abs((y - 14) / (14.6 - k)) ** 2.8 <= 1 };
const DROP = { fountain: 6, well: 9 }; // how high their walls are
function ring(r, kind) { // the wall, with its joints, and the rim on top
  const S = C.stone, on = rim[kind], h = DROP[kind];
  r.form((x, y) => on(x, y) || on(x, y - h), S, INK);
  r.paint(() => { for (let y = 0; y < r.h; y++) for (let x = 1; x < r.w - 1; x++) if (!on(x, y) && on(x, y - h + 1)) r.px(x, y, x % 8 === 3 ? S[2] : S[1]); });
  r.form(on, S, INK);
}
const PIECE = {
  table(r) { // gingham cloth with a wavy hem, and four chairs tucked in
    const W = C.oak, O = C.oak, rail = (x, y) => r.form((i, j) => i >= x && i < x + 17 && j < y + 8 && j >= y + [2, 1, 1, 0, 0, 0, 0, 0, 0][Math.min(i - x, x + 16 - i)] && (j < y + 7 || (i > x && i < x + 16)), O, INK);
    const bar = (x, y, w, h) => { r.rect(x, y, w, h, INK); r.rect(x + 1, y, w - 2, h - 1, O[1]); r.rect(x + 1, y, 1, h - 1, O[0]); };
    for (const x of [10, 37]) { for (const i of [1, 6, 12]) bar(x + i, 6, i === 6 ? 5 : 4, 7); rail(x, 0); } // the far chairs, only their backs in sight
    leg(r, 1, 59, W); leg(r, 56, 59, W);
    r.form((x, y) => y >= 11 + Math.max(0, 2 - x, x - 61) && y <= 58 + [0, 0, 1, 1, 1, 1, 0, 0][x % 8], ['c', 'c', 'c'], INK);
    for (let y = 12; y < 60; y++) for (let x = 1; x < 63; x++) if (r.d[y * 64 + x] === 'c') r.px(x, y, CLOTH[+(y > 49)][Math.floor(x / 4) % 2 + Math.floor((y + 2) / 4) % 2]);
    for (const x of [10, 37]) { // the near chairs, seen from behind
      r.box(x + 1, 58, 15, 6, O, INK);
      r.rect(x + 6, 50, 5, 9, INK); r.rect(x + 7, 50, 3, 8, O[1]); r.rect(x + 7, 50, 1, 8, O[0]);
      for (const i of [1, 12]) bar(x + i, 50, 4, 20);
      rail(x, 44);
    }
  },
  couch(r) { // blue three-seat couch: arched back, plump cushions, rolled arms
    const N = C.navy, W = C.gold, deep = [N[1], N[2], N[2]];
    leg(r, 1, 29, W); leg(r, 56, 29, W); r.box(4, 28, 56, 6, W, INK);
    r.form((x, y) => x > 1 && x < 62 && y >= arch(31.5, x, 0, [14, 21, 25, 27, 28, 29, 30]) && y < 24, N, INK);
    r.rect(6, 8, 52, 20, N[2]);
    for (const x of [6, 23, 40]) r.soft(x, 4, 18, 15, 4, N, INK);
    for (const x of [6, 23, 40]) { r.soft(x, 16, 18, 15, 4, deep, INK); r.soft(x, 16, 18, 10, 4, N, INK); }
    pillow(r, 13, 12, -.25, C.cream); pillow(r, 50, 12, .25, C.cream);
    for (const x of [0, 56]) { r.soft(x, 9, 8, 24, 4, N, INK); r.rect(x + 1, 20, 6, 1, N[2]); r.rect(x + 2, 21, 4, 1, N[0]); }
  },
  bed(r) { // arched wooden ends, two plump pillows and a quilt
    const W = C.gold, Q = C.red, B = C.cream, ARCH = [9, 15, 20, 24];
    const post = (x, y, h) => { r.soft(x, y + 4, 7, h - 4, 1, W, INK); r.soft(x, y, 7, 6, 3, W, INK); };
    r.form((x, y) => x > 3 && x < 60 && y >= arch(31.5, x, 0, ARCH) && y < 20, W, INK); post(0, 0, 24); post(57, 0, 24);
    r.soft(3, 12, 58, 54, 3, [B[1], B[2], B[2]], INK);
    for (const x of [6, 32]) { r.soft(x, 9, 26, 18, 7, B, INK); r.rect(x + 3, 23, 5, 1, B[2]); r.rect(x + 18, 23, 5, 1, B[2]); }
    r.soft(1, 27, 62, 41, 5, Q, INK);
    for (const y of [38, 46, 54]) r.rect(2, y, 60, 1, Q[2]);
    for (const x of [7, 15, 23, 31, 39, 47, 55]) r.rect(x, 31, 1, 34, Q[2]);
    for (const y of [32, 40, 48, 56]) for (const x of [9, 17, 25, 33, 41, 49]) { r.rect(x, y, 5, 2, Q[0]); r.rect(x + 1, y + 1, 4, 1, Q[1]); } // each stitched square is a little puffed up
    r.soft(1, 23, 62, 10, 4, B, INK);
    r.form((x, y) => x > 3 && x < 60 && y >= arch(31.5, x, 58, ARCH) && y < 69, W, INK); post(0, 54, 16); post(57, 54, 16);
  },
  fountain(r, f) { // round stone fountain: water wells up in a small bowl and falls into the wide basin. f: 0 to 2, how far the water has moved on
    const S = C.stone, [foam, w, deep] = C.sky, on = rim.fountain;
    ring(r, 'fountain'); r.form((x, y) => on(x, y, 5), flat(w), INK);
    for (let y = 16; y < 40; y++) for (let x = 5; x < 59; x++) if (on(x, y, 6) && !on(x, y - 3, 6)) r.px(x, y, deep); // the far wall's shade on the water
    for (const [x, y, n] of [[10, 32, 6], [47, 30, 6], [12, 46, 7], [44, 48, 7], [27, 55, 8]]) r.rect(x + f, y, n - f % 2, 1, foam);
    r.soft(22, 40, 20, 10, 4, S, INK); r.box(27, 20, 10, 24, S, INK); // foot and column
    for (const x of [15, 46]) { r.rect(x, 15, 3, 25, foam); for (let y = 15 + f; y < 40; y += 3) r.px(x + 1 + (y % 2), y, w); r.rect(x - 2, 40, 7, 1, foam); r.rect(x - 1, 41, 5, 1, '#fff'); }
    r.form((x, y) => y > 12 && Math.hypot((x - 31.5) / 20, (y - 13) / 12) <= 1 || Math.hypot((x - 31.5) / 20, (y - 13) / 5.6) <= 1, S, INK); // the bowl
    r.form((x, y) => Math.hypot((x - 31.5) / 17, (y - 13) / 3.6) <= 1, flat(w), INK);
    r.half(25, 2, ['....###', '..##fff', '.#ffFFF', '#ff##FF', '#f#..#F', ['#w#..#F', '#f#..#F', '#w#..#F'][f], ['.#...#f', '#w#..#f', '.#...#f'][f], ['.....#f', '.#...#f', '.....#f'][f], '.....#f', '.....#f', '.....#w', '......w'], { '#': INK, F: '#fff', f: foam, w }); // the jet
  },
  tower(r) { // cat tree: a cubby at the foot, a cushion on top of it, and a rope post up to a round perch
    const F = C.cream, G = C.teal, hole = k => (x, y) => Math.hypot(x - 15.5, Math.min(0, y - 38)) <= k && y < 47;
    r.soft(0, 43, 32, 11, 4, F, INK); r.soft(3, 25, 26, 24, 6, G, INK); r.form(hole(8), flat(G[0]), INK); r.form(hole(6), flat(DARK), INK);
    r.soft(0, 22, 32, 9, 4, F, INK);
    r.rect(11, 10, 10, 16, INK); for (let j = 0; j < 15; j++) for (let i = 0; i < 8; i++) r.px(12 + i, 10 + j, C.pine[(j + (i % 7 ? 1 : 0)) % 4 === 0 ? 2 : i < 2 ? 0 : 1]);
    r.soft(3, 2, 26, 12, 5, G, INK); r.soft(4, 0, 24, 9, 4, F, INK);
  },
  well(r) { // a thick ring of stones with dark water deep inside
    const S = C.stone, on = rim.well, W = ['#5a87a8', '#33597c', '#213c58'];
    ring(r, 'well');
    r.paint(() => { for (const [x, y] of [[7, 1], [15, 0], [24, 1], [0, 9], [27, 9], [0, 18], [27, 18], [7, 24], [15, 24], [24, 24]]) r.rect(x, y, x % 27 ? 1 : 5, x % 27 ? 5 : 1, S[2]); }); // joints between the stones
    r.form((x, y) => on(x, y, 5), flat(S[2]), INK); r.form((x, y) => on(x, y, 5) && on(x, y - 5, 5), flat(W[1]), INK);
    r.rect(10, 16, 6, 1, W[0]); r.rect(17, 19, 4, 1, W[0]);
    r.rect(1, 28, 30, 1, S[1]); r.paint(() => { for (let x = 1; x < 31; x++) if (r.d[30 * 32 + x] !== INK) r.px(x, 30, S[2]); });
  },
  washer(r) { // one big washing machine with a round window
    const B = ['#fffaf0', '#f0e6da', '#cdbfb2'], N = C.navy;
    r.rr(0, 0, 32, 38, INK); r.rect(1, 1, 30, 9, B[0]); r.rect(1, 9, 30, 1, B[2]); r.rect(1, 10, 30, 27, B[1]); r.rect(1, 10, 1, 27, B[0]); r.rect(30, 10, 1, 27, B[2]); r.rect(1, 36, 30, 1, B[2]);
    r.rect(1, 15, 30, 1, B[2]); r.rect(4, 12, 9, 2, N[1]); r.rect(24, 11, 4, 4, INK); r.rect(25, 12, 2, 2, C.honey[1]); // panel and knob
    const disc = k => (x, y) => Math.hypot(x - 15.5, y - 25.5) <= k;
    r.form(disc(9.6), [B[0], B[2], '#a3958a'], INK); r.form(disc(7), [C.sky[1], C.sky[2], '#1f5f8c'], INK); r.rect(11, 22, 3, 1, C.sky[0]); r.rect(10, 23, 2, 2, C.sky[0]);
  },
  log(r) { // a thick standing log that fills its tile: rings on top, and Mimi's claw marks in the bark
    const O = C.pine, W = C.walnut;
    r.rr(0, 0, 16, 22, INK); r.rect(1, 11, 14, 10, W[1]); r.rect(1, 11, 1, 10, W[0]); r.rect(13, 11, 2, 10, W[2]);
    r.rr(1, 1, 14, 12, W[2]); r.rr(2, 2, 12, 10, O[0]); r.rr(4, 4, 8, 6, O[2]); r.rr(5, 5, 6, 4, O[0]); r.rect(7, 6, 2, 2, O[2]);
    r.rect(1, 13, 14, 1, INK); for (const x of [5, 7, 9]) r.rect(x, 15, 1, 4, O[1]); r.rect(3, 17, 1, 4, W[2]); r.rect(11, 14, 1, 4, W[2]);
  },
};
function studs(r, [l, m, d]) { // a giant toy brick: four round studs on top and a plain front
  r.rect(0, 0, 16, 22, INK); r.rect(1, 1, 14, 12, m); r.rect(1, 1, 14, 1, l); r.rect(1, 1, 1, 12, l);
  r.rect(1, 13, 14, 8, d); r.rect(1, 13, 14, 1, l);
  for (const y of [2, 7]) for (const x of [2, 9]) { r.rr(x, y + 1, 5, 4, d); r.rr(x, y, 5, 4, l); }
}
for (const [kind, ramp] of Object.entries({ brickRed: C.red, brickBlue: C.navy, brickYellow: C.honey })) PIECE[kind] = r => studs(r, ramp);
// Tiled stoves: heavy masonry with large glazed tiles. A row of them is one wall.
const GLAZE = ['dddddddddddddddd', ...Array(6).fill('mmmmmmmdmmmmmmmd'), 'mmmmmmmdmmmmmmmd'];
const GLAZE_TOP = [...GLAZE, ...GLAZE].map((q, y) => y % 8 === 1 ? 'llllllldllllllld' : y % 8 ? 'lmmmmmmdlmmmmmmd' : q);
const GLAZE_FRONT = ['ssssssssssssssss', 'lllkllllllllklll', 'mmmkmmmmmmmkmmmm', 'mmmkmmmmmmmkmmmm', 'kkkkkkkkkkkkkkkk', 'lllllllkllllllll', 'mmmmmmmkmmmmmmmm', 'kkkkkkkkkkkkkkkk'];
const STOVE = { stoveBlue: ['#a9c3da', '#7d9fc0', '#58799c', '#3b5775'], stoveBrown: ['#dfa27c', '#c27a52', '#96553a', '#6d3a28'] };
const stove = (kind, m) => { const [l, c, s, k] = STOVE[kind]; return joined(m, { top: GLAZE_TOP, front: GLAZE_FRONT, pal: { l, m: c, d: s, s, k } }); };

const FRAMES = { fountain: 3 }; // only its water moves
const ALONE = {};
// A standing set piece. m: which neighbours it joins up with, for tiled stoves
export const piece = (kind, w, h, now = 0, m = ALONE) => {
  if (STOVE[kind]) return memo(`p${kind}${sides(m)}`, () => big(stove(kind, m)));
  const f = Math.floor(now * 3) % (FRAMES[kind] || 1); return memo(`p${kind}${f}`, () => { const r = new Pix(w * 16, h * 16 + 6); PIECE[kind](r, f); return big(r); });
};
export const joins = kind => !!STOVE[kind];
// The shadow of a round piece, or null if it stands square on its tiles
export const roundShade = (kind, w, h, c) => rim[kind] ? memo('hs' + kind, () => { const r = new Pix(w * 16, h * 16 + 6); r.form((x, y) => rim[kind](x, y) || rim[kind](x, y - DROP[kind]), flat(c), c); return big(r); }) : null;

// The campfire: two crossed logs and a flame that is taller than its tile, on a map of 22 x 32 with its tile in the middle at the bottom.
// f: 0 to 3, how the flame sways. size: 1 burning, less while it is still catching, 0 only embers
export const FIRE = { w: 22, h: 32 };
const ROCK = ['#c2bcc0', '#948c95', '#6a626d'], CHAR = ['#6b5a55', '#4a3c3b', '#33282a'];
export const fire = (f, size = 1) => memo(`fire${f}${size}`, () => {
  const r = new Pix(FIRE.w, FIRE.h), W = size === 1 ? C.walnut : CHAR, foot = 25.5, sway = [-1.6, 0, 1.6, 0][f], up = [0, 1.5, 0, -1][f];
  const log = (x0, y0, x1, y1) => { for (const [w, c] of [[4, INK], [2, W[1]]]) for (let i = 0; i <= 24; i++) r.rect(Math.round(x0 + (x1 - x0) * i / 24) - (w >> 1) + 1, Math.round(y0 + (y1 - y0) * i / 24) - (w >> 1) + 1, w, w, c); for (const [x, y] of [[x0, y0], [x1, y1]]) r.rect(x, y, 2, 2, W[0]); };
  log(3, 27, 17, 30); log(17, 27, 3, 30);
  for (const [x, y, w] of size === 1 ? [[9, 28, 4]] : [[5, 27, 2], [9, 28, 4], [14, 27, 2], [6, 30, 1], [14, 30, 2]]) { r.rect(x, y, w, 1, C.red[1]); if ((x + f) % 2) r.px(x, y, C.honey[1]); }
  if (size) { // three tongues, one tall and two short, round at the bottom like drops: a single drop while it is still catching. They hang in the air just above the logs. Each colour is the same shape, only smaller and a little higher, and the palest is only in the tall one
    const tongues = [[10.5, 7.4, 22.5 + up, sway, 0], [5.8, 3.6, 13.5 - up, -sway * .4 - .4, 2.5], [15.2, 3.6, 15.5 - up, sway * .4 + .4, 2.5]];
    const inside = (k, lift) => (x, y) => tongues.slice(0, size < 1 || k < .5 ? 1 : 3).some(([m, w, h, s, o]) => { const t = (foot - (lift + o) * size - y - .5) / (h * size * k); return t >= 0 && t <= 1 && Math.abs(x - m - s * t * t) <= (w * (.4 + .6 * size) * (k * .8 + .2) - (k < 1 ? .7 : 0)) * (t < .32 ? Math.sqrt(1 - ((.32 - t) / .32) ** 2) : ((1 - t) / .68) ** (o ? .55 : .75)); });
    for (const [k, lift, c] of [[1, 0, C.red[1]], [.7, 2, C.honey[1]], [.42, 4, C.cream[0]]]) r.form(inside(k, lift), [c, c, c], k === 1 ? INK : c);
  }
  return big(r);
});
// The ring of stones round it, two tiles wide, with ash in the middle. It is flat on the floor, and harmless
export const RING = { w: 34, h: 28 };
export const stones = () => memo('stones', () => {
  const r = new Pix(RING.w, RING.h), n = 11; r.ell(16.5, 13.5, 12, 9, CHAR[0]); r.ell(16.5, 13.5, 9, 6.5, CHAR[1]);
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2, x = 16.5 + Math.cos(a) * 13, y = 13.5 + Math.sin(a) * 9.6, w = 3.6 - i % 3 * .3; r.ell(x, y, w, 3, INK); r.ell(x, y, w - 1, 2, ROCK[2]); r.ell(x, y - .5, w - 1, 1.5, ROCK[1]); r.rect(Math.round(x) - 1, Math.round(y) - 2, 2, 1, ROCK[0]); }
  return big(r);
});
// A puff of smoke. n: 0 to 2, small to large
export const smoke = n => memo('smoke' + n, () => { const d = 3 + n, r = new Pix(d, d); r.rr(0, 0, d, d, '#a39ca2'); r.rect(1, 1, d - 2, d - 2, '#cfc9cc'); return big(r); });
// The bottom edge of a box on a campfire, charred n rows high, with a glowing rim. n: 1 to 7
export const charred = n => memo('char' + n, () => {
  const r = new Pix(16, 9); for (let x = 0; x < 16; x++) { const h = n + [0, 1, 0, 2, 1, 0, 1, 1, 0, 2, 1, 0, 0, 1, 2, 0][x] - 1; if (h > 0) { r.rect(x, 9 - h, 1, h, CHAR[2]); r.px(x, 9 - h, n > 3 && x % 3 ? C.honey[1] : C.red[1]); } }
  return big(r);
});

// ---- Flat things, part of the floor ----
const WATER = { rim: 'rgba(42,124,176,.75)', deep: 'rgba(38,140,215,.6)', clear: 'rgba(64,176,240,.46)', shine: 'rgba(255,255,255,.6)' };
const ARROW = ['#4d6173', '#6f8799', '#33404d', C.honey[1]]; // face, lit edge, border, arrows
const FLAT = {
  vent(r) { // a floor grate, with warm air underneath
    r.rr(1, 1, 14, 14, INK); r.rect(2, 2, 12, 12, C.stone[1]); r.rect(2, 2, 12, 1, C.stone[0]); r.rect(2, 13, 12, 1, C.stone[2]);
    for (const y of [4, 7, 10]) { r.rect(3, y, 10, 2, INK); r.rect(4, y + 1, 8, 1, C.honey[2]); }
  },
  puddle(r, m) { // clear water, so the floor shows through. Neighbouring puddles run together
    const alone = !(m.n || m.e || m.s || m.w), w = i => alone ? 0 : [0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0][(i + 32) % 16], far = 99; // an uneven edge, the same on every tile, so that joined edges meet
    const wet = (x, y) => { const a = Math.max(m.w ? -far : 6 + w(y) - x, x - (m.e ? far : 9 - w(y + 6)), 0), b = Math.max(m.n ? -far : 6 + w(x + 6) - y, y - (m.s ? far : 9 - w(x)), 0); return Math.hypot(a, b) <= 5.6; };
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (wet(x, y))
      r.px(x, y, !wet(x + 1, y) || !wet(x, y + 1) ? WATER.shine : !wet(x - 1, y) || !wet(x, y - 1) ? WATER.rim : !wet(x - 2, y) || !wet(x, y - 2) ? WATER.deep : WATER.clear);
  },
  arrow(r, m, dir) { // a floor tile with two bold arrows, the same on every tile, so a row of them reads as one path
    const [face, lit, edge, mark] = ARROW;
    r.rect(0, 0, 16, 16, edge); r.rect(1, 1, 14, 14, face); r.rect(1, 1, 14, 1, lit);
    for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) {
      const [on, side] = { up: [y, x], down: [15 - y, x], left: [x, y], right: [15 - x, y] }[dir]; // how far from the edge it points to, and from the side
      const k = on - 2 - Math.floor(Math.abs(side - 7.5)); if ((k >= 0 && k < 3) || (k >= 6 && k < 9)) r.px(x, y, mark);
    }
  },
};
// The light on a puddle: two glints that drift slowly to and fro. f: 0 to 3
export const glint = f => memo('glint' + f, () => { const r = new Pix(16, 16), k = [0, 1, 2, 1][f]; r.rect(4 + k, 5, 4, 1, 'rgba(255,255,255,.85)'); r.rect(5 + k, 6, 1, 1, 'rgba(255,255,255,.5)'); r.rect(8 - k, 10, 4, 1, 'rgba(255,255,255,.55)'); return big(r); });
export const flatPiece = (rule, m, dir) => memo(`f${rule}${dir}${JSON.stringify(m)}`, () => { const r = new Pix(16, 16); FLAT[rule](r, m, dir); return big(r); });

// ---- Interface: dusty blue and cocoa ----
// Every interface colour is here, so a new theme is one new line. line: outlines and text. frame: panel borders. edge, btn: plain buttons.
// go: the main button. hole: hollows and padlock pictures. paper: panels. page: background and its pattern. floor: the title room. soft: quiet text.
export const UI = { line: '#33282a', frame: ['#a98775', '#7b5a4b', '#573c31'], edge: ['#eef4f8', '#bfd2df', '#8aa7ba'], btn: ['#dbe7ef', '#c6d8e4'], mark: ['#b9e2f2', '#6db4d6', '#4688b0'], go: ['#6c4d40', '#5e4135'], hole: '#46312a', paper: '#f8fafb', page: ['#c6d8e3', '#d3e1ea'], floor: ['#bf9c86', '#b38f79'], soft: '#6d5b55',
  // name, shadow, dim: the title screen's letters, Mimi's shadow on the wall and how the evening darkens the room, from the middle outwards. The last two are multiplied with what is behind them
  name: '#fff7dc', shadow: '#5b5a6e', dim: ['#efe6da', '#d3cac6', '#97929f'] };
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
// Small signs: Mimi's face in few pixels marks the chosen line of the pause menu, plus a padlock
const FACE = { '#': UI.line, m: '#b9b6bd', d: '#8a8790', w: '#fff5e4', p: '#e9a3a2', b: '#f3c3bd', t: '#5b9fd0' }; // Mimi's face after a room, won or lost
const SIGN = {
  // The glossy arrow and frame that mark the wave being played. The frame is a round cushion with a window cut out
  point: [13, 9, r => r.art(0, 0, ['..#########..', '.#lllllllll#.', '#lwwwwmmmmmd#', '#lwwmmmmmmdd#', '.#lmmmmmmdd#.', '..#mmmmmdd#..', '...#mmmdd#...', '....#mdd#....', '.....###.....'], { '#': UI.line, w: '#fff', l: UI.mark[0], m: UI.mark[1], d: UI.mark[2] })],
  mark: [24, 24, r => {
    r.soft(0, 0, 24, 24, 5, UI.mark, UI.line);
    for (let y = 4; y < 20; y++) for (let x = 4; x < 20; x++) { const a = Math.min(x, 23 - x) - 4, b = Math.min(y, 23 - y) - 4; if (a + b) r.px(x, y, a && b && a + b > 2 ? null : UI.line); }
    for (const [x, y] of [[2, 4], [2, 5], [2, 6], [3, 3], [3, 4], [4, 2], [4, 3], [5, 2], [6, 2], [2, 18], [18, 2], [20, 19], [19, 20]]) r.px(x, y, '#fff');
  }],
  cat: [13, 11, r => r.art(0, 0, ['.##.......##.', '.#m#.....#m#.', '.#mm#####mm#.', '.#mmmmmmmmm#.', '##mm#mmm#mm##', '.#mm#mmm#mm#.', '##mwwwpwwwm##', '.#wwwwwwwww#.', '..#wwwwwww#..', '...#######...'], { '#': UI.line, m: '#b9b6bd', w: '#fff5ea', p: '#e58ba0' })],
  happy: [17, 13, r => r.art(0, 0, ['..###.......###..', '..#m##.....##m#..', '..#pm#######mp#..', '..#mmmmdmdmmmm#..', '.#mmmmmdmdmmmmm#.', '.#mmmmmmmmmmmmm#.', '.#mmm#mmmmm#mmm#.', '##mm#m#mmm#m#mm##', '.#mwwwwwpwwwwwm#.', '##bbww#www#wwbb##', '.#wwwww###wwwww#.', '..#wwwwwwwwwww#..', '...###########...'], FACE)],
  sad: [17, 13, r => r.art(0, 0, ['..###.......###..', '..#m##.....##m#..', '..#pm#######mp#..', '..#mmmmdmdmmmm#..', '.#mmmm#mmm#mmmm#.', '.#mm##mmmmm##mm#.', '.#mmmmmmmmmmmmm#.', '##mm##mmmmm##mm##', '.#mm##wwpww##mm#.', '##wwwwwwwwwwtww##', '.#wwwww###wtttw#.', '..#www#www#ttt#..', '...###########...'], FACE)],
  lock: [14, 16, r => { r.rr(3, 0, 8, 10, UI.line); r.rr(4, 1, 6, 9, '#fff'); r.rect(6, 3, 2, 5, UI.line); r.rr(0, 6, 14, 10, UI.line); r.rect(1, 7, 12, 8, UI.edge[0]); r.rect(1, 14, 12, 1, UI.edge[1]); r.rect(6, 9, 2, 4, UI.line); }],
};
export const sign = k => { const [w, h, f] = SIGN[k], r = new Pix(w, h); f(r); return r.canvas().toDataURL(); };
// The browser tab's icon: the face of the pause menu, in the middle of 16 x 16 pixels, the size of a tab icon. Four times as large, so it stays sharp on every screen
export const tabIcon = () => {
  const [w, h, f] = SIGN.cat, r = new Pix(w, h), c = document.createElement('canvas'); f(r); c.width = c.height = 64;
  c.getContext('2d').drawImage(big(r, false, 4), 4, 12); return c.toDataURL();
};
// Stars alone are smooth, not pixel art: in the level menu they are small, and pixels made them hard to see.
// All are the very same shape with the same line, in a tone of its own colour, never the dark outline: only the colours differ. nostar: not won, on paper. unlit: not won, on the dim floor
const STAR = 'M' + Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, r = i % 2 ? 5.2 : 9.6; return `${(12 + r * Math.sin(a)).toFixed(2)} ${(12.4 - r * Math.cos(a)).toFixed(2)}`; }).join('L') + 'Z';
export const star = kind => {
  const [fill, line] = { star: ['#fccf5e', '#dd9a3a'], nostar: [UI.btn[1], UI.edge[2]], unlit: [UI.hole, UI.floor[0]] }[kind];
  return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${STAR}" fill="${fill}" stroke="${line}" stroke-width="2.2" stroke-linejoin="round"/></svg>`);
};
