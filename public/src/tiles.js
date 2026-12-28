// Blocks, walls, floors and centrepieces, drawn at half size and shown at double, so they share the animals' chunky pixel.
// House style: one near-black outline, three tones per material, flat surfaces, and one feature that says what it is.
import { Pix, memo, big } from './pix.js';
export const T = 32, UP = 12;
export const INK = '#2a1418';

// Materials: light, middle, dark
export const C = {
  gold: ['#ecca80', '#c99f50', '#96702f'], walnut: ['#c98a58', '#9c5f36', '#74401f'], pine: ['#fbd9a8', '#eab77c', '#cb8c55'], oak: ['#f9c48a', '#e59a55', '#bd6a33'],
  sage: ['#b4c396', '#8fa178', '#647859'], cream: ['#fffaf0', '#fbe9d9', '#e5cbb9'], red: ['#f5a28d', '#dc5f4e', '#ab3530'],
  leaf: ['#8cc63e', '#539524', '#37771d', '#235c18'], navy: ['#7f9bd6', '#4c69b4', '#354a8c'], teal: ['#46c79a', '#259a75', '#1c7363'],
  sky: ['#bfe6f2', '#5cb3d9', '#2a7cb0'], yarn: ['#fab6bb', '#e0506a', '#a92b4a', '#611a2e'], honey: ['#ffe08a', '#f6b843', '#cf7f2a'],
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
function armchair() {
  const r = new Pix(16, 22);
  r.half(0, 0, ['...#####', '..#lllll', '..#mmmmm', '..#mmmmm', '..#mmmmm', '..#mmmmm', '..#mmmmm', '..#mmmmm', '.##sssss', '#ll#ssss', '#mm#####', '#mm#llll', '#mm#mmmm', '#mm#mmmm', '#mm#ssss', '#mm#####', '#mm#ssss', '#mm#ssss', '#mm#ssss', '#ss#ssss', '########', '.##.....'], tones(C.walnut));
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

// ---- Centrepieces: 48 x 54 maps standing on 3 x 3 tiles, built from a few outlined panels ----
const HERO = {
  table(r) { // dining table with a runner
    const p = (...a) => r.box(...a, INK);
    r.rect(5, 42, 38, 11, DARK); p(3, 40, 7, 14, C.pine); p(38, 40, 7, 14, C.pine);
    p(0, 3, 48, 34, C.pine); p(0, 36, 48, 8, C.pine.slice(1).concat(C.pine[2]));
    r.rect(15, 4, 18, 42, INK); r.rect(16, 4, 16, 41, C.cream[1]); r.rect(18, 4, 1, 41, C.red[1]); r.rect(29, 4, 1, 41, C.red[1]);
    r.rect(16, 36, 16, 1, C.cream[2]); r.rect(16, 43, 16, 2, C.red[1]);
  },
  chair(r) { // blue two-seat couch
    const N = C.navy, p = (...a) => r.box(...a, INK);
    p(3, 47, 6, 7, C.gold); p(39, 47, 6, 7, C.gold);
    p(4, 1, 40, 34, N); p(7, 5, 17, 24, N); p(23, 5, 18, 24, N);
    p(7, 25, 17, 16, N); p(23, 25, 18, 16, N); p(7, 40, 34, 10, [N[2], N[2], N[2]]);
    p(0, 17, 9, 33, N); p(39, 17, 9, 33, N);
  },
  bed(r) { // two pillows and a red blanket
    const p = (...a) => r.box(...a, INK);
    p(1, 1, 46, 18, C.gold); p(3, 11, 42, 36, C.cream); p(6, 13, 17, 10, C.cream); p(25, 13, 17, 10, C.cream);
    p(3, 26, 42, 22, C.red); p(3, 24, 42, 7, C.cream); p(1, 43, 46, 11, C.gold);
  },
  stall(r) { // market stall: striped awning over a wooden counter
    const p = (...a) => r.box(...a, INK), W = C.gold;
    r.rect(5, 20, 38, 16, DARK); p(3, 18, 6, 18, W); p(39, 18, 6, 18, W);
    p(3, 38, 42, 16, W); for (const x of [13, 23, 33]) r.rect(x, 40, 1, 12, W[2]); p(0, 33, 48, 7, W);
    r.rr(0, 2, 48, 18, INK); for (let i = 0; i < 6; i++) { const x = i ? 1 + i * 8 - (i > 5) : 1, w = i === 5 ? 6 : 8, c = i % 2 ? C.cream : C.red; r.rect(x, 3, w, 16, c[1]); r.rect(x, 3, w, 1, c[0]); r.rect(x, 15, w, 1, c[2]); r.rect(x, 19, w, 1, INK); }
  },
  tower(r) { // cat tree: one tall post, one cubby
    const p = (...a) => r.box(...a, INK), F = C.cream, rope = (x, y, h) => { r.rect(x, y, 8, h, INK); for (let j = 0; j < h; j++) r.rect(x + 1, y + j, 6, 1, C.pine[j % 3 ? 1 : 2]); };
    p(1, 43, 46, 11, F); rope(8, 12, 33); p(2, 7, 20, 8, F);
    p(22, 24, 22, 21, C.teal); r.ell(32.5, 36, 6, 6, DARK); r.rect(27, 36, 12, 8, DARK); p(20, 18, 26, 8, F);
  },
};
export const hero = kind => memo('h' + kind, () => { const r = new Pix(48, 54); HERO[kind](r); return big(r); });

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
