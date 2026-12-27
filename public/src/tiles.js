// Blocks, walls, floors and centrepieces. One tile is 32 x 32; a block is 32 x 44 and shows its top and its front.
// House style: one warm near-black outline, three or four tones per material, clean areas instead of speckle.
import { Pix, memo } from './pix.js';
export const T = 32, UP = 12;
export const INK = '#2a1418';
const rnd = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// Materials, light to dark
export const C = {
  gold: ['#e3bf72', '#c39a4c', '#96702f', '#64451c'], walnut: ['#c98a58', '#9c5f36', '#74401f', '#4a2413'], pine: ['#fbd9a8', '#eab77c', '#cb8c55', '#96603c'],
  sage: ['#c3cfa4', '#94a57c', '#6c7f5f', '#46574a'], cream: ['#fffaf0', '#fbe9d9', '#e5cbb9', '#bd9c90'], red: ['#f5a28d', '#dc5f4e', '#ab3530', '#6e1c24'],
  leaf: ['#8cc63e', '#539524', '#37771d', '#235c18', '#123c14'], navy: ['#7f9bd6', '#4c69b4', '#354a8c', '#232f60'], steel: ['#f2f5f3', '#c4ced2', '#8f9ca8', '#59667a'],
  teal: ['#46c79a', '#259a75', '#1c7363', '#164d4c'], sky: ['#bfe6f2', '#5cb3d9', '#2a7cb0', '#174b78'], yarn: ['#fab6bb', '#e0506a', '#a92b4a', '#611a2e'], honey: ['#ffe08a', '#f6b843', '#cf7f2a', '#8a4a1c'],
};
const HANDLE = '#ffe3a0';

const flower = (r, x, y, c = '#fff8ea', eye = '#f6b843') => { r.rect(x - 1, y - 2, 2, 5, c); r.rect(x - 2, y - 1, 5, 2, c); r.rect(x - 1, y - 1, 2, 2, eye); };
const daisy = (r, x, y, c = '#fff8ea') => { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) r.px(x + a, y + b, c); r.px(x, y, '#f6b843'); };
const sprig = (r, x, y, c) => { r.px(x, y, c); r.px(x + 1, y - 1, c); r.px(x + 2, y - 1, c); r.px(x + 3, y, c); };
const gingham = (r, x, y, w, h, [a, b, c], ox = 0, oy = 0, s = 4) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = Math.floor((i + ox) / s) % 2, q = Math.floor((j + oy) / s) % 2; r.px(x + i, y + j, p && q ? c : p || q ? b : a); } };
export const CLOTH = ['#fff4ea', '#f2ab9b', '#dc6a5a'], CLOTH_DIM = ['#e0b8ac', '#cd7f73', '#a8443f'];
const carving = (r, x, y, c) => { r.art(x - 4, y - 1, ['.x.xxx.x.', 'x.xx.xx.x', '.x.xxx.x.'], { x: c }); };

// A run of blocks reads as one piece of furniture: edges are only drawn where there is no neighbour.
// m: { n, e, s, w } neighbours. o: { top, trim, F: height of the front, front(r, x, w, y) }
function joined(m, o) {
  const r = new Pix(32, 44), x0 = m.w ? 0 : 1, x1 = m.e ? 32 : 31, w = x1 - x0, y0 = m.n ? 0 : 1, F = o.F, yb = m.s ? 44 : 44 - F;
  r.rect(0, 0, 32, 44, INK);
  r.rect(x0, y0, w, yb - y0, o.top[1]);
  if (!m.n) r.rect(x0, y0, w, 2, o.top[0]);
  if (!m.w) r.rect(1, y0, 2, yb - y0, o.top[0]);
  if (!m.e) r.rect(29, y0 + (m.n ? 0 : 2), 2, yb - y0, o.top[2]);
  if (!m.s) { r.rect(x0, yb - 2, w, 2, o.top[2]); o.front(r, x0, w, yb); }
  o.over?.(r, x0, y0, w, yb);
  if (m.s && m.e && !m.full) r.rect(31, 44 - F, 1, F, INK); // inside corners
  if (m.s && m.w && !m.full) r.rect(0, 44 - F, 1, F, INK);
  if (m.n && m.e && !m.full) r.px(31, 0, INK);
  if (m.n && m.w && !m.full) r.px(0, 0, INK);
  for (const [x, y, k] of [[0, 0, !m.n && !m.w], [31, 0, !m.n && !m.e], [0, 43, !m.s && !m.w], [31, 43, !m.s && !m.e]]) if (k) { r.d[y * 32 + x] = null; r.px(x ? 30 : 1, y ? 42 : 1, INK); }
  return r;
}
const drawer = (r, x, y, w, h, c, knob = HANDLE) => { r.rect(x, y, w, h, c[3]); r.rect(x + 1, y + 1, w - 2, h - 2, c[1]); r.rect(x + 1, y + 1, w - 2, 1, c[0]); r.rect(x + 1, y + h - 2, w - 2, 1, c[2]); if (knob) { const k = x + (w >> 1) - 2; r.rect(k, y + (h >> 1) - 1, 5, 2, knob); r.rect(k, y + (h >> 1) + 1, 5, 1, c[3]); } };
const door = (r, x, y, w, h, c, right) => { r.rect(x, y, w, h, c[3]); r.rect(x + 1, y + 1, w - 2, h - 2, c[1]); r.rect(x + 1, y + 1, w - 2, 1, c[0]); r.rect(x + 1, y + 1, 1, h - 2, c[0]); r.rect(x + 3, y + 3, w - 6, h - 6, c[2]); r.rect(x + 4, y + 4, w - 7, h - 7, c[1]); const k = right ? x + 2 : x + w - 4; r.rect(k, y + (h >> 1) - 2, 2, 4, HANDLE); r.px(k + 1, y + (h >> 1) + 1, '#a8702e'); };

const BLOCK = {
  kitchen: (m, v) => joined(m, { F: 20, top: ['#f7b877', '#e2924c', '#b9652f'],
    front(r, x, w, y) {
      const c = C.sage; r.rect(x, y, w, 1, INK); r.rect(x, y + 1, w, 2, c[3]); r.rect(x, y + 3, w, 16, c[2]);
      if (v % 3 === 1) { drawer(r, 3, y + 4, 26, 6, c); drawer(r, 3, y + 11, 26, 6, c); } else { door(r, 2, y + 4, 14, 13, c); door(r, 16, y + 4, 14, 13, c, true); }
      r.rect(x, y + 18, w, 1, c[3]);
    },
    over(r, x, y, w, yb) { for (let b = 8; b < yb - 3; b += 8) { r.rect(x + (m.w ? 0 : 2), b, w - (m.w ? 0 : 2) - (m.e ? 0 : 2), 1, '#cf7f3e'); r.rect(b % 16 ? 9 : 22, b - 7, 1, 7, '#cf7f3e'); } } }),
  living: (m, v) => m.n || m.e || m.s || m.w ? joined(m, { F: 23, top: C.walnut,
    front(r, x, w, y) { // bookcase
      const c = C.walnut, books = [C.red, C.teal, C.honey, C.navy, C.cream, C.sage]; r.rect(x, y, w, 1, INK); r.rect(x, y + 1, w, 2, c[0]); r.rect(x, y + 3, w, 19, c[1]); r.rect(3, y + 5, 26, 13, '#2f1510');
      let i = 0; for (let a = 4; a < 27; i++) { const k = books[Math.floor(rnd(i, v, 5) * 6)], b = 3 + Math.floor(rnd(i, v, 2) * 2), h = 8 + Math.floor(rnd(v, i, 3) * 4); if (a + b > 28) break; r.rect(a, y + 18 - h, b, h, k[1]); r.rect(a, y + 18 - h, 1, h, k[0]); r.rect(a + b - 1, y + 18 - h, 1, h, k[2]); r.rect(a, y + 20 - h, b, 1, k[2]); a += b + (rnd(i, v, 9) < .18 ? 2 : 0); }
      r.rect(3, y + 18, 26, 1, c[0]); r.rect(x, y + 21, w, 1, c[2]);
    },
    over(r) { for (const [a, b, l] of [[6, 7, 10], [18, 11, 7], [8, 16, 6]]) r.rect(a, b, l, 1, C.walnut[2]); } }) : v % 2 ? armchair() : nightstand(C.walnut),
  bedroom: (m, v) => joined(m, { F: 23, top: C.gold,
    front(r, x, w, y) {
      const c = C.gold; r.rect(x, y, w, 1, INK); r.rect(x, y + 1, w, 2, c[0]); r.rect(x, y + 3, w, 17, c[2]);
      drawer(r, 3, y + 3, 26, 8, c); drawer(r, 3, y + 12, 26, 8, c); r.rect(x, y + 20, w, 2, c[1]); r.rect(10, y + 21, 12, 2, INK);
    },
    over(r, x, y, w, yb) { if (!m.n && !m.s) { r.rect(x, 5, w, 11, CLOTH[0]); gingham(r, x, 6, w, 9, CLOTH, x, 0, 3); } else for (const [a, b, l] of [[7, 8, 9], [17, 15, 7], [8, 25, 6]]) if (b < yb - 4) r.rect(a, b, l, 1, C.gold[2]); } }),
  garden: (m, v) => {
    const g = C.leaf, r = joined(m, { F: 18, top: [g[1], g[1], g[2]], front(r, x, w, y) { r.rect(x, y - 2, w, 19, g[3]); for (let i = 0; i < 32; i += 1) { const d = [0, 1, 1, 2, 2, 1, 1, 0][(i + v * 3) % 8]; if (i >= x && i < x + w) r.rect(i, y - 3, 1, 2 + d, g[1]), r.px(i, y - 1 + d, g[2]); } for (let i = 0; i < 5; i++) sprig(r, 3 + Math.floor(rnd(i, v, 4) * 24), y + 5 + Math.floor(rnd(v, i, 8) * 9), i % 2 ? g[4] : g[2]); r.rect(x, y + 15, w, 2, g[4]); } });
    const top = m.s ? 40 : 21;
    r.paint(() => { for (let i = 0; i < 7; i++) { const x = 3 + Math.floor(rnd(i, v, 1) * 23), y = 4 + Math.floor(rnd(v, i, 6) * (top - 6)); sprig(r, x, y, i % 3 ? g[2] : g[0]); } if (!m.n) for (let x = 3; x < 29; x += 5 + (x + v) % 3) r.rect(x, 1, 3, 1, g[0]); });
    if (v % 3 === 0) flower(r, 9, 11); if (v % 3 === 1) { flower(r, 21, 15, '#f7a9b0'); daisy(r, 9, 8); } if (v % 3 === 2) { daisy(r, 22, 8); daisy(r, 12, 16, '#ffd9dc'); }
    return r;
  },
  party: (m, v) => joined(m, { F: 19, top: [CLOTH[0], CLOTH[0], CLOTH[0]],
    front(r, x, w, y) {
      r.rect(x, y + 11, w, 8, '#4a2413'); if (!m.w) { r.rect(3, y + 11, 5, 8, C.gold[1]); r.rect(3, y + 11, 2, 8, C.gold[0]); r.rect(8, y + 11, 1, 8, INK); } if (!m.e) { r.rect(24, y + 11, 5, 8, C.gold[1]); r.rect(24, y + 11, 2, 8, C.gold[0]); r.rect(23, y + 11, 1, 8, INK); }
      r.rect(x, y + 11, w, 1, INK); gingham(r, x, y, w, 10, CLOTH_DIM, x); r.rect(x, y + 9, w, 2, '#fff4ea'); for (let i = x + 1; i < x + w; i += 4) r.px(i, y + 10, INK);
    },
    over(r, x, y, w, yb) { gingham(r, x, y, w, yb - y, CLOTH, x, y); if (!m.n) r.rect(x, y, w, 1, '#fff'); if (!m.w) r.rect(1, y, 1, yb - y, '#fff'); } }),
};
function armchair() {
  const r = new Pix(32, 44), L = C.walnut; // brown leather, cow-print cushion
  r.rr(4, 39, 5, 5, INK); r.rr(23, 39, 5, 5, INK); r.rect(5, 39, 3, 4, C.gold[1]); r.rect(24, 39, 3, 4, C.gold[1]);
  r.rr(4, 0, 24, 30, INK); r.rect(5, 1, 22, 28, L[1]); r.rect(6, 1, 20, 2, L[0]); r.rect(7, 5, 18, 20, L[2]); r.px(5, 1, INK); r.px(26, 1, INK);
  r.rr(9, 9, 14, 13, INK); r.rect(10, 10, 12, 11, '#fbeee2'); r.rect(10, 10, 4, 3, L[1]); r.rect(17, 11, 5, 4, L[1]); r.rect(16, 12, 2, 2, L[1]); r.rect(11, 17, 5, 4, L[1]); r.rect(19, 18, 3, 3, L[1]); r.rect(10, 20, 12, 1, '#dcbfae');
  r.rect(5, 22, 22, 8, L[1]); r.rect(5, 22, 22, 2, L[0]); r.rect(5, 29, 22, 1, INK); r.rect(5, 30, 22, 8, L[2]); r.rect(5, 30, 22, 1, L[1]); r.rect(4, 38, 24, 1, INK); r.rect(5, 37, 22, 1, C.gold[1]);
  for (const x of [0, 24]) { r.rr(x, 14, 8, 26, INK); r.rect(x + 1, 15, 6, 24, L[1]); r.rect(x + 1, 15, 6, 3, L[0]); r.rect(x + 1, 21, 6, 1, L[2]); r.rect(x + 1, 36, 6, 3, L[2]); r.rect(x + 6, 18, 1, 20, L[2]); }
  return r;
}
function nightstand(c) {
  const r = new Pix(32, 44); r.box(1, 1, 30, 18, c, INK); r.rect(4, 4, 24, 11, c[0]); r.rect(5, 5, 22, 9, c[1]);
  r.rect(2, 18, 28, 23, INK); r.rect(3, 19, 26, 21, c[2]); drawer(r, 5, 20, 22, 9, c); drawer(r, 5, 30, 22, 9, c); r.rect(2, 40, 6, 4, INK); r.rect(24, 40, 6, 4, INK); r.rect(3, 40, 4, 3, c[1]); r.rect(25, 40, 4, 3, c[1]);
  plant(r, 16, 12); return r;
}
function plant(r, x, y) { for (const [a, b] of [[-7, -7], [-4, -11], [0, -12], [4, -10], [7, -6], [-2, -8], [3, -7]]) { r.line(x, y - 2, x + a, y + b + 2, INK, 4); } for (const [a, b, k] of [[-7, -7, 2], [-4, -11, 1], [0, -12, 1], [4, -10, 2], [7, -6, 2], [-2, -8, 0], [3, -7, 1]]) r.line(x, y - 2, x + a, y + b + 2, C.leaf[k], 2); r.rr(x - 5, y - 3, 11, 9, INK); r.rect(x - 4, y - 2, 9, 7, C.cream[1]); r.rect(x - 4, y - 2, 9, 2, C.cream[0]); r.rect(x - 4, y + 3, 9, 2, C.cream[2]); }

// Things that belong on a block and never fall off: the sink, the hob, plates of food
const DECOR = {
  sink(r) { r.rr(3, 3, 26, 17, INK); r.rect(4, 4, 24, 15, C.steel[1]); r.rect(4, 4, 24, 1, C.steel[0]); r.rect(6, 6, 13, 11, C.steel[3]); r.rect(7, 9, 11, 7, C.steel[2]); r.rect(8, 13, 9, 2, C.sky[0]); for (let y = 7; y < 17; y += 3) r.rect(21, y, 6, 1, C.steel[3]); r.line(12, 7, 12, 0, INK, 3); r.line(12, 0, 16, 0, INK, 3); r.rect(11, 0, 2, 7, C.steel[0]); r.rect(11, 0, 6, 2, C.steel[0]); r.rect(15, 1, 2, 3, C.steel[1]); },
  hob(r) { r.rect(1, 1, 30, 24, '#4c4a5c'); r.rect(1, 1, 30, 1, '#7d7a8f'); for (const [x, y] of [[9, 7], [23, 7], [9, 17], [23, 17]]) { r.ell(x, y, 5, 3.6, INK); r.ell(x, y, 3.6, 2.4, y > 10 && x < 12 ? '#f28a3c' : '#6b687e'); r.ell(x, y, 1.6, 1, INK); } r.rect(1, 25, 30, 18, C.cream[1]); r.rect(1, 25, 30, 1, INK); r.rect(1, 26, 30, 1, C.cream[0]); for (const x of [5, 10, 19, 24]) { r.rect(x, 28, 3, 2, C.red[1]); } r.rect(4, 32, 24, 1, C.steel[3]); r.rect(5, 34, 22, 7, INK); r.rect(6, 35, 20, 5, '#8a3a22'); r.rect(6, 38, 20, 2, '#f28a3c'); r.rect(1, 42, 30, 1, C.cream[2]); },
  bread(r) { r.box(4, 5, 24, 15, C.pine, INK); r.rr(7, 3, 13, 12, INK); r.rect(8, 4, 11, 10, C.honey[2]); r.rect(8, 4, 11, 3, '#f0a860'); r.rect(9, 9, 9, 5, '#ffe6bd'); r.rr(21, 8, 6, 8, INK); r.rect(22, 9, 4, 6, '#ffe6bd'); r.rect(22, 9, 4, 1, C.honey[2]); },
  fruit(r) { for (const [x, y, c] of [[11, 6, C.red], [20, 6, C.honey], [15, 4, C.leaf]]) { r.ell(x, y, 5, 5, INK); r.ell(x, y, 4, 4, c[1]); r.rect(x - 2, y - 2, 2, 2, c[0]); } r.poly([[4, 8], [27, 8], [23, 20], [8, 20]], INK); r.poly([[6, 9], [25, 9], [22, 18], [9, 18]], C.sky[1]); r.rect(6, 9, 20, 2, C.sky[0]); r.rect(9, 17, 13, 2, C.sky[2]); },
  buns(r) { plate(r); for (const [x, y] of [[11, 9], [20, 9], [15, 13]]) { r.ell(x, y, 4.6, 3.8, INK); r.ell(x, y, 3.6, 2.8, C.honey[2]); r.rect(x - 2, y - 2, 3, 2, '#f7b56a'); } },
  cake(r) { plate(r); r.rr(7, 3, 18, 13, INK); r.rect(8, 4, 16, 11, '#fbe9d9'); r.rect(8, 10, 16, 2, C.red[1]); r.rect(8, 13, 16, 2, '#e5cbb9'); r.rect(8, 4, 16, 3, '#fff'); for (const x of [10, 15, 20]) { r.rect(x, 2, 3, 3, C.red[1]); r.px(x, 2, C.red[0]); } },
  cheese(r) { r.box(4, 7, 24, 13, C.pine, INK); r.poly([[7, 14], [18, 5], [20, 14]], INK); r.rr(7, 9, 14, 8, INK); r.rect(8, 10, 12, 6, C.honey[1]); r.rect(8, 10, 12, 2, C.honey[0]); r.px(11, 13, C.honey[2]); r.rect(15, 13, 2, 2, C.honey[2]); for (const [x, y] of [[22, 9], [25, 10], [23, 12], [26, 13], [24, 15]]) { r.ell(x, y, 2, 2, INK); } for (const [x, y] of [[22, 9], [25, 10], [23, 12], [26, 13], [24, 15]]) { r.rect(x - 1, y - 1, 2, 2, '#b04a8e'); r.px(x - 1, y - 1, '#e58cc4'); } },
};
function plate(r) { r.ell(16, 12, 12.5, 8, INK); r.ell(16, 11.6, 11.4, 7, '#f6dfe0'); r.ell(16, 11.4, 9.4, 5.2, '#fffaf4'); }

export const block = (theme, m, v, decor) => memo(`b${theme}${+!!m.n}${+!!m.e}${+!!m.s}${+!!m.w}${+!!m.full}${v}${decor || ''}`, () => {
  const r = BLOCK[theme](m, v); if (decor) DECOR[decor](r); return r.canvas();
});

// The ring round the room: a back wall you look at, and wall tops along the other three sides
const pane = (r, x, y, w, h, sky, hill, frame) => { r.rr(x, y, w, h, INK); r.rect(x + 1, y + 1, w - 2, h - 2, frame[1]); r.rect(x + 1, y + 1, w - 2, 1, frame[0]); r.rect(x + 3, y + 3, w - 6, h - 6, sky[0]); r.rect(x + 3, y + h - 9, w - 6, 3, sky[1]); r.paint(() => { for (let i = x + 3; i < x + w - 3; i++) { const t = 3 + Math.round(1.6 * Math.sin(i * .45) + Math.sin(i * .19)); r.rect(i, y + h - 3 - t, 1, t, hill); } }); r.rect(x + 3, y + 3, 5, 1, '#fff'); for (let i = 1; i < Math.round(w / 18); i++) r.rect(x + Math.round(i * w / Math.round(w / 18)) - 1, y + 2, 2, h - 4, frame[1]); r.rect(x + 2, y + (h >> 1) - 1, w - 4, 1, frame[1]); r.rect(x - 1, y + h - 2, w + 2, 3, INK); r.rect(x, y + h - 2, w, 1, frame[0]); r.rect(x, y + h - 1, w, 1, frame[2]); };
const picture = (r, x, y, w, h, bg, f, art) => { r.rr(x, y, w, h, INK); r.rect(x + 1, y + 1, w - 2, h - 2, f[1]); r.rect(x + 1, y + 1, w - 2, 1, f[0]); r.rect(x + 3, y + 3, w - 6, h - 6, bg); art(x + 3, y + 3); };
const cabinet = (r, x, w, c) => { r.rect(x - 1, 0, w + 2, 21, INK); r.rect(x, 0, w, 20, c[2]); const n = Math.round(w / 16), k = w / n; for (let i = 0; i < n; i++) door(r, x + Math.round(i * k) + 1, 2, Math.floor(k) - 1, 17, c, i % 2 === 1); r.rect(x, 0, w, 2, c[0]); };
const pennants = (r, w) => { for (let x = 0; x < w; x += 12) { const k = x / 12, y = 2 + Math.round(2 * Math.sin((x % 72) / 72 * Math.PI)), c = [C.red, C.honey, C.teal, C.sky][k % 4]; r.poly([[x + 1, y], [x + 11, y], [x + 6, y + 11]], INK); r.poly([[x + 2, y], [x + 10, y], [x + 6, y + 9]], c[1]); r.rect(x + 3, y + 1, 6, 1, c[0]); r.rect(x, y - 1, 12, 2, INK); } };
const WALL = {
  kitchen: { cap: ['#7d927c', '#5d7364', '#465a50'], back(r, w) {
    r.rect(0, 0, w, 32, '#a9b89c'); r.rect(0, 5, w, 27, '#dbe5dc'); for (let y = 5; y < 32; y += 8) for (let x = 0; x < w; x += 8) { r.rect(x, y, 7, 7, '#eef3ea'); r.rect(x, y + 6, 7, 1, '#cfdccd'); r.px(x, y, '#cfdccd'); r.px(x + 6, y, '#cfdccd'); }
    cabinet(r, 14, 62, C.sage); cabinet(r, w - 76, 62, C.sage); pane(r, 176, 3, 64, 25, ['#f4f6e4', '#e6e9b4'], '#c4c255', C.pine);
    for (const x of [100, 268]) { r.rect(x, 19, 48, 4, INK); r.rect(x + 1, 20, 46, 2, C.pine[1]); r.rect(x + 1, 20, 46, 1, C.pine[0]); [[4, C.red], [15, C.sky], [26, C.honey], [37, C.teal]].forEach(([a, c], i) => { r.rr(x + a, i % 2 ? 9 : 11, 8, i % 2 ? 11 : 9, INK); r.rect(x + a + 1, i % 2 ? 10 : 12, 6, i % 2 ? 9 : 7, c[1]); r.rect(x + a + 1, i % 2 ? 10 : 12, 2, i % 2 ? 9 : 7, c[0]); }); }
  } },
  living: { cap: ['#5f968a', '#447468', '#335a52'], back(r, w) {
    r.rect(0, 0, w, 32, '#4f8478'); for (let x = 0; x < w; x += 16) for (let y = 3; y < 22; y += 8) r.art(x + (y % 16 === 3 ? 2 : 10), y, ['.x.', 'xxx', '.x.'], { x: '#6ba092' }); r.rect(0, 0, w, 2, '#39655e');
    r.rect(0, 23, w, 9, C.walnut[1]); r.rect(0, 22, w, 1, INK); r.rect(0, 23, w, 1, C.walnut[0]); for (let x = 7; x < w; x += 16) r.rect(x, 25, 1, 7, C.walnut[2]);
    pane(r, 32, 2, 60, 20, ['#bfe6f2', '#dff3ee'], '#6fae3c', C.gold); pane(r, w - 92, 2, 60, 20, ['#bfe6f2', '#dff3ee'], '#6fae3c', C.gold);
    picture(r, 192, 1, 32, 21, '#9fd0e6', C.gold, (x, y) => { r.rect(x, y + 11, 26, 4, C.leaf[1]); r.rect(x + 6, y + 4, 14, 6, '#fbeee2'); r.rect(x + 9, y + 4, 4, 3, C.walnut[1]); r.rect(x + 16, y + 6, 4, 4, C.walnut[1]); r.rect(x + 3, y + 3, 5, 5, '#fbeee2'); r.rect(x + 3, y + 6, 4, 2, '#f7a9b0'); r.px(x + 4, y + 4, INK); for (const a of [7, 10, 16, 18]) r.rect(x + a, y + 10, 1, 3, INK); });
    for (const x of [126, 270]) picture(r, x, 3, 20, 17, '#fff4ea', C.walnut, (a, b) => { daisy(r, a + 7, b + 4, '#f2ab9b'); r.rect(a + 7, b + 6, 1, 4, C.leaf[2]); });
  } },
  bedroom: { cap: ['#eec2b4', '#d99e94', '#b87a76'], back(r, w) {
    r.rect(0, 0, w, 32, '#f8dccf'); for (let x = 0; x < w; x += 16) { r.rect(x, 0, 8, 32, '#f2cbbf'); if (x % 32) daisy(r, x + 12, 8, '#fff8f0'); else daisy(r, x + 12, 17, '#fff8f0'); } r.rect(0, 0, w, 2, '#d79f97'); r.rect(0, 26, w, 6, C.cream[0]); r.rect(0, 25, w, 1, '#b98078'); r.rect(0, 30, w, 2, C.cream[2]);
    for (const x of [66, w - 126]) { pane(r, x, 2, 60, 22, ['#394a86', '#6f6fae'], '#2a3260', C.cream); r.ell(x + 44, 8, 3, 3, '#fff3c0'); for (const [a, b] of [[8, 6], [15, 10], [24, 7]]) r.px(x + a, b, '#fff3c0'); for (const s of [0, 1]) { const q = s ? x + 53 : x - 5; r.poly([[q, 1], [q + 12, 1], [q + (s ? 12 : 8), 24], [q + (s ? 4 : 0), 24]], INK); r.poly([[q + 1, 1], [q + 11, 1], [q + (s ? 11 : 7), 23], [q + (s ? 5 : 1), 23]], C.red[1]); r.line(q + 4, 2, q + (s ? 7 : 3), 22, C.red[0]); } }
    for (const [x, c] of [[20, C.sky], [w - 44, C.sage]]) picture(r, x, 4, 24, 17, '#fff4ea', C.gold, (a, b) => { r.ell(a + 9, b + 6, 4, 3.4, c[1]); r.rect(a + 5, b + 1, 2, 3, c[1]); r.rect(a + 11, b + 1, 2, 3, c[1]); r.px(a + 7, b + 5, INK); r.px(a + 11, b + 5, INK); });
  } },
  garden: { hedge: true },
  party: { cap: ['#f8c795', '#eaa76f', '#c57f4e'], back(r, w) {
    r.rect(0, 0, w, 32, '#fbd9b4'); for (let x = 4; x < w; x += 16) r.rect(x, 0, 6, 32, '#f8cba0'); r.rect(0, 25, w, 7, C.cream[0]); r.rect(0, 24, w, 1, '#c07f58'); r.rect(0, 30, w, 2, C.cream[2]);
    pane(r, 176, 4, 64, 22, ['#bfe6f2', '#e4f5ee'], '#6fae3c', C.gold); for (const x of [96, 296]) picture(r, x, 12, 24, 14, '#fff4ea', C.gold, (a, b) => { r.ell(a + 9, b + 4, 5, 3, C.sky[1]); r.poly([[a + 5, b + 4], [a + 1, b + 1], [a + 1, b + 7]], C.sky[1]); r.px(a + 12, b + 3, INK); }); pennants(r, w);
  } },
};
// Birds and flowers that sit on the garden hedge
const scenery = k => memo('y' + k, () => {
  const r = new Pix(20, 24), b = C.sky;
  if (k.startsWith('bird')) { r.art(1, 4, ['.........mmm....', '........mmmmm...', '........mmwkmyy.', 'dd.....mmmmmm...', 'dddd.mmmmmmll...', '.ddddddmmmlll...', '..dddddmllll....', '....ddmlll......', '......k.k.......'], { m: b[1], d: b[2], l: b[0], w: '#fff', k: INK, y: C.honey[1] }); r.outline(INK); return r.canvas(k === 'birdL'); }
  if (k === 'tulip') { for (const [x, y, c] of [[5, 7, C.red], [13, 4, C.honey]]) { r.rect(x, y + 4, 1, 15 - y, INK); r.art(x - 3, y - 3, ['k.kkk.k', 'kkmmmkk', 'kmlmmdk', 'kmlmmdk', 'kmmmddk', '.kmmdk.', '..kkk..'], { k: INK, l: c[0], m: c[1], d: c[2] }); } r.ell(7, 18, 3, 2, C.leaf[3]); r.ell(12, 17, 3, 2, C.leaf[3]); return r.canvas(); }
  for (const [x, y] of [[5, 8], [13, 5], [11, 15]]) { r.rect(x - 1, y + 3, 1, 6, C.leaf[4]); r.rr(x - 4, y - 4, 7, 7, INK); r.rect(x - 2, y - 3, 3, 5, '#fff8ea'); r.rect(x - 3, y - 2, 5, 3, '#fff8ea'); r.rect(x - 1, y - 1, 1, 1, C.honey[1]); }
  return r.canvas();
});
// Draws the whole ring on a canvas context. w and h are the room size in tiles.
export function walls(g, theme, w, h) {
  const { cap, back, hedge } = WALL[theme], put = (c, x, y) => g.drawImage(c, x * T, y * T);
  if (hedge) {
    const at = (x, y) => x < 0 || y < 0 || x > w + 1 || y > h + 1 || x === 0 || y === 0 || x === w + 1 || y === h + 1;
    for (let y = 0; y < h + 2; y++) for (let x = 0; x < w + 2; x++) if (at(x, y)) {
      const c = block(theme, { n: at(x, y - 1), e: at(x + 1, y), s: at(x, y + 1), w: at(x - 1, y), full: true }, (Math.min(x, w + 1 - x) * 5 + y * 3) % 6);
      g.drawImage(c, 0, 12, 32, 32, x * T, y * T, 32, 32);
    }
    const s = (k, x, y) => g.drawImage(scenery(k), x, y), R = (w + 1) * T, B = (h + 1) * T;
    g.fillStyle = INK; g.fillRect(T - 1, B, w * T + 2, 1); g.fillStyle = C.leaf[0]; g.fillRect(T, B + 1, w * T, 1);
    for (const [k, x, y] of [['bird', 92, 2], ['birdL', 330, 0], ['bird', 300, 6], ['tulip', 180, 2], ['tulip', 264, 4], ['daisies', 48, 4], ['daisies', R - 34, 3], ['daisies', 6, 150], ['tulip', 9, 262], ['tulip', R + 9, 120], ['daisies', R + 6, 230], ['birdL', R + 6, 330], ['daisies', 120, B + 4], ['tulip', 206, B + 3], ['daisies', 338, B + 4], ['bird', 40, B + 6]]) s(k, x, y);
    return;
  }
  const b = new Pix(w * T, 32); back(b, w * T); b.rect(0, 31, w * T, 1, INK); put(b.canvas(), 1, 0);
  const r = new Pix(T, T); r.rect(0, 0, T, T, cap[1]); for (const [x, y] of [[8, 8], [24, 24]]) r.art(x - 3, y - 3, ['...x...', '..x.x..', '.x...x.', 'x..x..x', '.x...x.', '..x.x..', '...x...'], { x: cap[0] }); for (const [x, y] of [[24, 8], [8, 24]]) r.rect(x - 1, y - 1, 2, 2, cap[2]);
  const c = r.canvas(); for (let y = 0; y < h + 2; y++) { put(c, 0, y); put(c, w + 1, y); } for (let x = 1; x <= w; x++) put(c, x, h + 1);
  const line = (x, y, a, d, col) => { g.fillStyle = col; g.fillRect(x, y, a, d); }, R = (w + 1) * T, B = (h + 1) * T;
  line(T - 5, 0, 5, B + 5, cap[0]); line(R, 0, 5, B + 5, cap[0]); line(T - 5, B, R - T + 10, 5, cap[0]); // skirting round the inside edge
  line(T - 6, 0, 1, B + 6, INK); line(R + 5, 0, 1, B + 6, INK); line(T - 6, B + 5, R - T + 12, 1, INK); line(T - 1, 0, 1, B + 1, INK); line(R, 0, 1, B + 1, INK); line(T - 1, B, R - T + 2, 1, INK);
  line(0, 0, (w + 2) * T, 1, INK); line(0, 0, 1, (h + 2) * T, INK); line((w + 2) * T - 1, 0, 1, (h + 2) * T, INK); line(0, (h + 2) * T - 1, (w + 2) * T, 1, INK);
}

// Floor tiles. Neighbours alternate slightly, so the grid is always readable.
const FLOOR = {
  kitchen(r, x, y) { const o = (x + y) % 2; r.rect(0, 0, 32, 32, o ? '#efdfbd' : '#f6e9cd'); for (const [a, b] of [[8, 8], [24, 24]]) for (const [i, j] of [[-2, -2], [1, -2], [-2, 1], [1, 1]]) r.rect(a + i, b + j, 1, 1, i === j ? '#d98873' : '#a9a74e'); for (const [a, b] of [[16, 16], [0, 0]]) r.px(a, b, '#d3b98b'); r.px(24, 8, '#d3b98b'); r.px(8, 24, '#d3b98b'); },
  living(r, x, y) { for (let j = 0; j < 4; j++) { const k = Math.floor(rnd(x + (j % 2 ? 0 : 1) >> 1, y * 4 + j) * 3) + (x + y) % 2; r.rect(0, j * 8, 32, 8, ['#efc890', '#ebc188', '#e6ba80', '#e2b479'][k]); r.rect(0, j * 8 + 7, 32, 1, '#cf9b61'); if ((x + j) % 2) r.rect(j * 7 % 30, j * 8, 1, 7, '#cf9b61'); if (rnd(x, y, j) < .4) r.rect(6 + Math.floor(rnd(y, x, j) * 14), j * 8 + 3, 7, 1, '#d8a76c'); } },
  bedroom(r, x, y) { const o = (x + y) % 2; r.rect(0, 0, 32, 32, o ? '#a3c2bb' : '#aecbc3'); if (o) { r.art(12, 12, ['...x...', '..xxx..', '.x.x.x.', 'xxxoxxx', '.x.x.x.', '..xxx..', '...x...'], { x: '#c4dcd2', o: '#f6e9cd' }); } else for (const [a, b] of [[8, 8], [23, 8], [8, 23], [23, 23]]) r.px(a, b, '#92b3ac'); },
  garden(r, x, y) {
    const o = (x + y) % 2, g = o ? '#7cb93a' : '#85c342'; r.rect(0, 0, 32, 32, g);
    for (let i = 0; i < 3; i++) sprig(r, 3 + Math.floor(rnd(x, y, i) * 24), 5 + Math.floor(rnd(y, i, x) * 23), i ? '#64a22c' : '#a3d65c');
    const k = rnd(x, y, 9); if (k < .16) daisy(r, 8 + Math.floor(k * 90), 20); else if (k < .24) daisy(r, 22, 9, '#ffd9dc'); else if (k > .9) { r.art(10, 13, ['....x....', 'x..xo..x.', 'xo.xo.xo.', '.xoxoxo..', '.xoxoxo..', '..xxxx...'], { x: '#4d8a22', o: '#a3d65c' }); }
  },
  party(r, x, y) { const o = (x + y) % 2; r.rect(0, 0, 32, 32, o ? '#b7c295' : '#c1cba0'); if (o) for (const [a, b] of [[16, 11], [16, 21], [11, 16], [21, 16]]) { r.rect(a - 2, b - 1, 4, 2, '#f3dcae'); r.rect(a - 1, b - 2, 2, 4, '#f3dcae'); } else { r.rect(15, 14, 2, 4, '#a9b588'); r.rect(14, 15, 4, 2, '#a9b588'); } },
};
export const floor = (theme, x, y) => { const r = new Pix(32, 32); FLOOR[theme](r, x, y); return r.canvas(); };

// What the centrepiece stands on: a rug, or a trodden patch of earth in the garden
const rug = (w, h, a, b, trim, motif) => { const r = new Pix(w, h); r.rr(3, 0, w - 6, h, INK); for (let y = 2; y < h - 2; y += 3) { r.rect(0, y, 3, 2, trim); r.rect(w - 3, y, 3, 2, trim); } r.rect(4, 1, w - 8, h - 2, a); r.rect(7, 4, w - 14, h - 8, trim); r.rect(9, 6, w - 18, h - 12, a); r.rect(10, 7, w - 20, h - 14, b); r.rect(12, 9, w - 24, h - 18, a); for (let y = 16; y < h - 12; y += 13) for (const x of [18, w - 19]) motif(r, x, y, trim); return r; };
const four = (r, x, y, c) => { for (const [a, b] of [[0, -3], [0, 3], [-3, 0], [3, 0]]) { r.rect(x + a - 1, y + b - 1, 2, 2, c); } };
const GROUND = {
  table: () => rug(152, 116, '#8ea274', '#6f8459', '#f3d9a4', four), chair: () => rug(152, 116, '#c2574a', '#8f3434', '#f7d9a6', four), bed: () => rug(152, 116, '#eab0a6', '#c97f7a', '#fff1df', four), tower: () => rug(152, 116, '#5f9c94', '#3f736f', '#f7e0b4', four),
  stall: () => {
    const r = new Pix(152, 132); for (let y = 0; y < 132; y++) for (let x = 0; x < 152; x++) { const a = (x - 76) / 74, b = (y - 66) / 64, d = Math.pow(Math.abs(a), 3.2) + Math.pow(Math.abs(b), 3.2) + .07 * Math.sin(x * .35) + .07 * Math.cos(y * .3 + x * .1); if (d < 1) r.px(x, y, d > .9 ? '#8a5a2e' : '#b98249'); }
    r.paint(() => { for (const [x, y, w] of [[14, 40, 9], [20, 96, 11], [128, 30, 10], [120, 104, 12], [60, 118, 10], [94, 121, 8], [10, 70, 7], [136, 74, 8]]) { r.ell(x, y, w * .7, w * .4, '#a6703b'); r.ell(x, y - 1, w * .6, w * .3, '#caa068'); } }); return r;
  },
};
export const ground = kind => memo('g' + kind, () => GROUND[kind]().canvas());

// Centrepieces: 96 px wide, 96 + 12 tall, standing on 3 x 3 tiles.
const HERO = {
  // dining table laid for lunch
  table(r) {
    const P = C.pine;
    for (const x of [6, 78]) { r.rr(x, 72, 12, 32, INK); r.rect(x + 1, 73, 10, 30, C.walnut[1]); r.rect(x + 1, 73, 3, 30, C.walnut[0]); r.rect(x + 1, 82, 10, 2, INK); r.rect(x + 8, 84, 3, 19, C.walnut[2]); }
    r.rect(17, 74, 62, 9, '#5c3524'); r.rr(1, 24, 94, 54, INK); r.rect(2, 25, 92, 42, P[1]); r.rect(2, 25, 92, 2, P[0]); r.rect(2, 66, 92, 1, INK); r.rect(2, 67, 92, 10, P[2]); r.rect(2, 67, 92, 2, P[1]); for (const [x, y, w] of [[8, 73, 14], [70, 73, 16], [6, 62, 9], [80, 60, 10]]) r.rect(x, y, w, 1, P[3]);
    // cloth hanging over the front in a point
    r.poly([[4, 25], [91, 25], [91, 48], [48, 84], [47, 84], [4, 48]], '#c9a9a0'); r.poly([[4, 25], [91, 25], [91, 46], [48, 82], [47, 82], [4, 46]], '#fdeee0'); r.line(8, 45, 47, 78, '#d5c2bb'); r.line(87, 45, 48, 78, '#d5c2bb'); r.poly([[24, 67], [71, 67], [48, 82], [47, 82]], '#ecd6cc'); r.line(30, 67, 47, 78, '#c9b3ae'); r.line(65, 67, 48, 78, '#c9b3ae');
    // place mat, plates, cutlery
    r.rr(24, 53, 48, 15, INK); r.rect(25, 54, 46, 13, '#8ea274'); r.rect(26, 55, 44, 1, '#f3d9a4'); r.rect(26, 65, 44, 1, '#f3d9a4'); r.ell(35, 60, 6.6, 5, INK); r.ell(35, 60, 5.4, 4, '#f3e2ea'); r.ell(35, 60, 3.4, 2.2, '#fff'); r.ell(51, 59, 9, 7, INK); r.ell(51, 59, 7.8, 5.8, '#f3e2ea'); r.ell(51, 59, 5.4, 3.6, '#fff'); for (const x of [63, 67]) { r.rect(x, 55, 2, 10, INK); r.rect(x, 55, 1, 9, '#e9eef0'); }
    // basket of baguettes
    for (const [a, b, c, d] of [[14, 24, 9, 9], [20, 24, 18, 5], [25, 24, 27, 8]]) { r.line(a, b, c, d, INK, 8); r.line(a, b, c, d, C.honey[2], 6); r.line(a - 1, b, c - 1, d, '#f0a860', 3); for (let k = 2; k < 14; k += 4) r.rect(Math.round(c + (a - c) * k / 16) - 1, d + k, 4, 1, C.honey[3]); }
    r.rr(8, 20, 24, 16, INK); r.rect(9, 21, 22, 14, C.walnut[1]); for (let y = 21; y < 35; y += 3) for (let x = 9 + (y % 2) * 3; x < 30; x += 6) { r.rect(x, y, 3, 2, C.walnut[0]); r.rect(x + 3, y + 1, 2, 2, C.walnut[2]); } r.rect(9, 21, 22, 2, C.walnut[0]);
    // daisies in a vase
    for (const [a, b] of [[34, 10], [40, 4], [47, 3], [53, 9], [37, 15], [50, 15]]) { r.ell(a, b, 5, 4.4, INK); } for (const [a, b] of [[34, 10], [40, 4], [47, 3], [53, 9], [37, 15], [50, 15], [44, 12]]) { r.ell(a, b, 4, 3.4, C.sage[2]); r.rect(a - 2, b - 2, 3, 2, C.sage[1]); } for (const [a, b] of [[39, 8], [47, 7], [44, 14], [51, 13]]) flower(r, a, b); r.rr(39, 18, 10, 15, INK); r.rect(40, 19, 8, 13, '#a8dccf'); r.rect(40, 19, 2, 13, '#e4fbf4'); r.rect(46, 24, 2, 8, '#6fb3a8');
    // wine, glass
    for (const [x, h, c, s] of [[60, 0, ['#6e2a36', '#4c1624', '#2f0c18'], '#fff4ea'], [70, 6, ['#c9cf6a', '#a3a83c', '#737a28'], '#fbe7b0']]) { r.rr(x + 2, h, 5, 14, INK); r.rect(x + 3, h + 1, 3, 13, c[1]); r.rect(x + 3, h + 1, 3, 4, '#8f2f4c'); r.rr(x, h + 11, 9, 24, INK); r.rect(x + 1, h + 12, 7, 22, c[1]); r.rect(x + 1, h + 13, 2, 20, c[0]); r.rect(x + 7, h + 13, 1, 20, c[2]); r.rect(x + 1, h + 19, 7, 8, s); r.rect(x + 3, h + 22, 3, 1, c[2]); }
    r.ell(86, 24, 5.4, 6, INK); r.ell(86, 24, 4.2, 4.8, '#f2f5f3'); r.rect(83, 23, 7, 4, '#f3d79c'); r.rect(83, 20, 2, 3, '#fff'); r.rect(85, 30, 3, 6, INK); r.rect(82, 36, 9, 2, INK);
    // bread board, cheese and grapes
    r.box(12, 38, 21, 14, C.pine, INK); r.rr(15, 35, 13, 14, INK); r.rect(16, 36, 11, 12, C.honey[2]); r.rect(16, 36, 11, 4, '#f0a860'); r.rect(17, 42, 9, 6, '#ffe6bd'); r.box(37, 39, 28, 13, C.pine, INK); r.poly([[39, 47], [52, 36], [54, 47]], INK); r.rect(41, 43, 12, 5, C.honey[1]); r.poly([[42, 42], [51, 37], [52, 42]], C.honey[0]); r.rect(47, 44, 2, 2, C.honey[2]); for (const [x, y] of [[57, 41], [60, 42], [58, 44], [61, 45], [59, 47]]) r.ell(x, y, 2.2, 2.2, INK); for (const [x, y] of [[57, 41], [60, 42], [58, 44], [61, 45], [59, 47]]) { r.rect(x - 1, y - 1, 2, 2, '#a63f80'); r.px(x - 1, y - 1, '#e58cc4'); }
    r.ell(80, 45, 9, 6, INK); r.ell(80, 45, 7.8, 5, '#f3e2ea'); r.ell(78, 44, 3.6, 2.6, C.red[1]); r.ell(82, 46, 3.6, 2.4, C.red[0]);
    // chair and stool
    r.rr(22, 74, 24, 34, INK); r.rect(23, 75, 22, 4, C.walnut[0]); r.rect(23, 79, 22, 14, '#5c3524'); for (let x = 24; x < 45; x += 5) { r.rect(x, 79, 3, 14, C.walnut[1]); r.rect(x, 79, 1, 14, C.walnut[0]); } r.rect(23, 92, 22, 1, INK); r.rect(23, 93, 22, 5, C.walnut[1]); r.rect(23, 93, 22, 1, C.walnut[0]); r.rect(23, 98, 22, 9, INK); r.rect(24, 98, 3, 9, C.walnut[2]); r.rect(41, 98, 3, 9, C.walnut[2]); r.rect(27, 101, 14, 2, C.walnut[2]);
    r.rect(54, 92, 20, 16, INK); r.rect(56, 94, 3, 13, C.walnut[2]); r.rect(69, 94, 3, 13, C.walnut[2]); r.rect(59, 99, 10, 2, C.walnut[2]); r.ell(64, 88, 11.4, 6.6, INK); r.ell(64, 88, 10.2, 5.4, C.walnut[1]); r.ell(63, 86.6, 8.6, 3.4, C.walnut[0]);
  },
  // the blue armchair with its cream cushion and grey quilt
  chair(r) {
    const N = C.navy, q = ['#c9c6cf', '#a29fac', '#7d7a8a', '#5b5868'], motif = (x, y, c) => r.art(x - 2, y - 3, ['..x..', '.xxx.', 'x.x.x', '.xxx.', '..x..', '.x.x.'], { x: c });
    for (const x of [10, 74]) { r.rr(x, 94, 12, 14, INK); r.rect(x + 1, 95, 10, 12, C.gold[1]); r.rect(x + 1, 95, 3, 12, C.gold[0]); r.rect(x + 1, 100, 10, 1, C.gold[3]); }
    r.poly([[14, 6], [20, 1], [75, 1], [81, 6], [84, 14], [84, 74], [11, 74], [11, 14]], INK); r.poly([[15, 7], [21, 2], [74, 2], [80, 7], [83, 14], [83, 74], [12, 74], [12, 14]], N[1]); r.poly([[16, 7], [21, 2], [74, 2], [79, 7]], N[0]); r.rect(18, 11, 59, 52, N[2]); r.rect(18, 11, 59, 1, N[3]); r.rect(18, 11, 1, 52, N[3]);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) motif(25 + i * 15 + (j % 2) * 7, 18 + j * 12, N[1]);
    // quilt
    r.rect(56, 0, 21, 66, INK); r.rect(57, 1, 19, 64, q[1]); r.paint(() => { for (let k = -20; k < 70; k += 8) { r.line(57, k, 76, k + 19, q[2]); r.line(76, k, 57, k + 19, q[2]); } }); r.rect(57, 1, 2, 64, q[0]); r.rect(74, 1, 2, 64, q[2]); r.rect(56, 0, 21, 1, INK);
    // cushion
    r.poly([[22, 28], [26, 25], [58, 25], [62, 28], [61, 44], [62, 61], [58, 64], [26, 64], [22, 61], [23, 44]], INK); r.poly([[23, 29], [27, 26], [57, 26], [61, 29], [60, 44], [61, 60], [57, 63], [27, 63], [23, 60], [24, 44]], C.cream[1]); r.poly([[24, 29], [27, 26], [57, 26], [58, 29]], C.cream[0]); r.rect(26, 59, 33, 4, C.cream[2]); r.rect(56, 32, 3, 27, C.cream[2]); r.ell(41, 44, 3, 3, C.cream[2]); r.ell(41, 44, 1.8, 1.8, C.red[0]); for (const [a, b] of [[30, 33], [52, 33], [30, 55], [52, 55]]) daisy(r, a, b, '#f2ab9b');
    // seat
    r.rect(12, 62, 72, 16, INK); r.rect(13, 63, 70, 14, N[1]); r.rect(13, 63, 70, 4, N[0]); r.rect(38, 63, 34, 14, q[1]); r.rect(38, 63, 34, 3, q[0]); r.paint(() => { for (let k = 38; k < 72; k += 8) { r.line(k, 63, k + 8, 77, q[2]); r.line(k + 8, 63, k, 77, q[2]); } }); r.rect(37, 63, 1, 14, INK); r.rect(72, 63, 1, 14, INK); r.rect(12, 77, 72, 20, INK); r.rect(13, 78, 70, 18, N[2]); r.rect(13, 78, 70, 2, N[1]); r.rect(13, 93, 70, 2, C.gold[1]); r.rect(13, 93, 70, 1, C.gold[0]); for (let x = 24; x < 76; x += 12) motif(x, 86, N[0]);
    for (const x of [1, 77]) { r.poly([[x, 42], [x + 4, 37], [x + 14, 37], [x + 17, 42], [x + 17, 98], [x, 98]], INK); r.poly([[x + 1, 42], [x + 5, 38], [x + 13, 38], [x + 16, 42], [x + 16, 97], [x + 1, 97]], N[1]); r.poly([[x + 1, 43], [x + 5, 38], [x + 13, 38], [x + 16, 43], [x + 16, 50], [x + 1, 50]], N[0]); r.rect(x + 1, 51, 16, 1, N[3]); r.rect(x + 14, 52, 3, 45, N[2]); r.rect(x + 1, 93, 16, 2, C.gold[1]); for (const y of [61, 73, 85]) motif(x + 7, y, N[0]); }
  },
  // carved bed, gingham quilt
  bed(r) {
    const W = C.gold;
    const post = (x, y, h) => { r.rr(x, y, 11, h, INK); r.rect(x + 1, y + 1, 9, h - 2, W[1]); r.rect(x + 1, y + 1, 3, h - 2, W[0]); r.rect(x + 8, y + 1, 2, h - 2, W[2]); r.rect(x + 1, y + 5, 9, 1, W[3]); r.rect(x + 1, y + 1, 9, 2, W[0]); };
    r.poly([[10, 12], [22, 12], [28, 5], [67, 5], [73, 12], [86, 12], [86, 34], [10, 34]], INK); r.poly([[11, 13], [22, 13], [28, 6], [67, 6], [73, 13], [85, 13], [85, 33], [11, 33]], W[1]); r.line(22, 13, 28, 6, W[0]); r.rect(28, 6, 40, 2, W[0]); r.rect(14, 18, 68, 12, W[2]); r.rect(15, 19, 66, 10, W[1]); carving(r, 48, 24, W[3]); carving(r, 30, 24, W[3]); carving(r, 66, 24, W[3]);
    r.rect(5, 27, 86, 68, INK); r.rect(6, 28, 84, 66, C.cream[1]); r.rect(6, 28, 3, 66, C.cream[2]); r.rect(87, 28, 3, 66, C.cream[2]);
    for (const x of [11, 50]) { r.rr(x, 29, 35, 18, INK); r.rect(x + 1, 30, 33, 16, C.cream[0]); r.rect(x + 2, 43, 31, 3, C.cream[2]); r.line(x + 4, 33, x + 8, 36, C.cream[2]); r.line(x + 30, 33, x + 26, 36, C.cream[2]); }
    r.rect(5, 48, 86, 10, INK); r.rect(6, 49, 84, 8, C.cream[0]); r.rect(6, 55, 84, 2, C.cream[2]); r.rect(5, 57, 86, 40, C.red[3]); gingham(r, 6, 58, 84, 38, CLOTH, 0, 0, 6); r.rect(6, 58, 84, 2, C.red[1]); gingham(r, 6, 60, 3, 36, CLOTH_DIM, 0, 2, 6); gingham(r, 87, 60, 3, 36, CLOTH_DIM, 81, 2, 6); r.poly([[40, 58], [43, 58], [41, 94]], CLOTH_DIM[1]);
    r.poly([[8, 88], [26, 88], [32, 84], [63, 84], [69, 88], [88, 88], [88, 105], [8, 105]], INK); r.poly([[9, 89], [26, 89], [32, 85], [63, 85], [69, 89], [87, 89], [87, 104], [9, 104]], W[1]); r.rect(32, 85, 32, 2, W[0]); r.rect(14, 92, 68, 9, W[2]); r.rect(15, 93, 66, 7, W[1]); carving(r, 48, 96, W[3]); carving(r, 30, 96, W[3]); carving(r, 66, 96, W[3]);
    post(1, 2, 30); post(84, 2, 30); post(1, 80, 28); post(84, 80, 28);
  },
  // market stall
  stall(r) {
    const W = ['#d9ab5e', '#ad7f3c', '#7f5828', '#553719'], R = C.teal;
    r.rect(7, 44, 82, 62, INK); r.rect(8, 45, 80, 34, '#5a3a1e'); // inside
    for (const [x, w] of [[14, 11], [27, 11], [40, 8]]) { r.rr(x, 46, w, 17, INK); r.rect(x + 1, 46, w - 2, 16, '#fbeed2'); r.rect(x + 1, 59, w - 2, 2, '#d8c39c'); r.rect(x + (w >> 1) - 1, 52, 3, 1, '#8aa06a'); r.px(x + (w >> 1), 53, '#8aa06a'); }
    for (let i = 0; i < 6; i++) { r.line(52 + i * 6, 64, 58 + i * 6, 76, W[1], 2); r.line(58 + i * 6, 64, 52 + i * 6, 76, W[1], 2); }
    r.poly([[51, 45], [87, 45], [87, 63], [51, 63]], INK); for (let i = 0; i < 6; i++) { const c = i % 2 ? ['#fff7e8', '#dcccb4'] : [C.red[1], C.red[2]]; r.rect(51 + i * 6, 45, 6, 14, c[0]); r.rect(52 + i * 6, 59, 4, 2, c[1]); r.rect(51 + i * 6, 56, 6, 3, c[1]); }
    // counter
    r.rect(4, 72, 88, 10, INK); r.rect(5, 73, 86, 8, W[1]); r.rect(5, 73, 86, 2, W[0]); r.rect(5, 78, 86, 1, W[2]); r.rect(7, 82, 82, 24, INK); r.rect(8, 83, 80, 20, W[2]); for (let x = 8; x < 88; x += 10) { r.rect(x, 83, 9, 20, W[1]); r.rect(x, 83, 1, 20, W[0]); } r.rect(8, 83, 80, 2, W[3]); r.rect(7, 94, 42, 1, W[3]);
    r.rr(12, 64, 9, 10, INK); r.rect(13, 65, 7, 8, C.red[1]); r.rect(14, 67, 5, 3, '#fff4ea'); r.rr(27, 65, 8, 10, INK); r.rect(28, 66, 6, 8, C.honey[1]); r.rect(28, 66, 6, 2, C.steel[1]); r.rect(28, 68, 2, 6, C.honey[0]);
    // crate of plants
    for (const [x, y] of [[56, 74], [66, 70], [77, 74], [84, 76]]) { r.ell(x, y, 6.4, 5.4, INK); } for (const [x, y] of [[56, 74], [66, 70], [77, 74], [84, 76]]) { r.ell(x, y, 5.4, 4.4, C.leaf[2]); r.ell(x - 1, y - 2, 3.4, 2, C.leaf[1]); r.rect(x - 2, y - 3, 2, 1, C.leaf[0]); } for (const [x, y] of [[54, 77], [60, 78]]) { r.ell(x, y, 2.6, 2.6, INK); r.rect(x - 1, y - 1, 3, 3, C.red[1]); r.px(x - 1, y - 1, C.red[0]); }
    r.rr(49, 79, 42, 18, INK); r.rect(50, 80, 40, 16, W[1]); r.rect(50, 80, 40, 2, W[0]); r.rect(50, 87, 40, 1, W[3]); r.rect(50, 88, 40, 1, W[0]); r.rect(50, 94, 40, 2, W[2]);
    for (const x of [5, 82]) { r.rr(x, 40, 9, 68, INK); r.rect(x + 1, 41, 7, 66, W[1]); r.rect(x + 1, 41, 2, 66, W[0]); r.rect(x + 6, 41, 2, 66, W[2]); r.rect(x, 98, 9, 10, INK); r.rect(x + 1, 99, 7, 8, C.steel[3]); r.rect(x + 1, 99, 7, 2, C.steel[2]); }
    // roof
    const tiles = (y, h, x0, x1, c) => { r.rr(x0, y, x1 - x0, h, INK); for (let x = x0 + 1; x < x1 - 1; x += 9) { const w = Math.min(8, x1 - 1 - x); r.rect(x, y + 1, w, h - 2, c[1]); r.rect(x, y + 1, 2, h - 2, c[0]); r.rect(x + w - 1, y + 1, 1, h - 2, c[2]); r.rect(x, y + h - 4, w, 2, c[2]); r.rect(x + 8, y + 1, 1, h - 2, c[3] || c[2]); } r.rect(x0 + 1, y + 1, x1 - x0 - 2, 1, c[2]); };
    tiles(0, 12, 5, 91, [R[1], R[2], R[3], INK]); tiles(15, 17, 2, 94, R); tiles(29, 17, 0, 96, R); r.rr(0, 10, 96, 8, INK); r.rect(1, 11, 94, 6, W[1]); r.rect(1, 11, 94, 2, W[0]); r.rect(20, 11, 3, 6, C.steel[3]); r.rect(73, 11, 3, 6, C.steel[3]);
    const vine = (x, y) => { r.ell(x, y, 4, 3, INK); r.ell(x, y, 3, 2, C.leaf[2]); r.rect(x - 1, y - 1, 2, 1, C.leaf[0]); }; for (const [x, y] of [[7, 16], [13, 18], [88, 17], [83, 19], [40, 44], [46, 42], [8, 84], [11, 90], [6, 45]]) vine(x, y); for (const [x, y, c] of [[10, 14], [86, 14], [43, 40, '#ffd27a'], [9, 87], [62, 5], [30, 32, '#f7a9b0']]) flower(r, x, y, c);
  },
  // cat tree
  tower(r) {
    const F = ['#fff3e2', '#f2cfa6', '#d79f73', '#a86c4b'], K = ['#f7e2b4', '#dcb679', '#b38850'];
    const post = (x, y, h) => { r.rect(x, y, 13, h, INK); r.rect(x + 1, y, 11, h, K[1]); for (let k = y; k < y + h; k += 3) { r.rect(x + 1, k, 11, 1, K[2]); r.rect(x + 1, k + 1, 4, 1, K[0]); } r.rect(x + 10, y, 2, h, K[2]); };
    const pad = (x, y, w) => { r.rr(x, y, w, 15, INK); r.rect(x + 1, y + 1, w - 2, 8, F[1]); r.rect(x + 2, y + 1, w - 4, 6, F[0]); r.rect(x + 4, y + 3, w - 8, 3, F[1]); r.rect(x + 1, y + 9, w - 2, 5, F[2]); for (let i = x + 2; i < x + w - 3; i += 4) { r.rect(i, y + 8, 3, 2, F[1]); } r.rect(x + 1, y + 13, w - 2, 1, F[3]); };
    r.rr(1, 78, 94, 30, INK); r.rect(2, 79, 92, 18, F[1]); r.rect(2, 79, 92, 3, F[0]); r.rect(2, 97, 92, 10, F[2]); r.rect(2, 97, 92, 1, INK); r.rect(2, 98, 92, 2, F[1]); r.rect(2, 105, 92, 2, F[3]);
    post(12, 50, 34); post(71, 36, 48); post(42, 12, 26);
    r.rr(27, 46, 42, 46, INK); r.rect(28, 47, 40, 44, C.teal[1]); r.rect(28, 47, 40, 3, C.teal[0]); r.rect(28, 47, 3, 44, C.teal[0]); r.rect(64, 47, 4, 44, C.teal[2]); r.rect(28, 88, 40, 3, C.teal[2]); r.ell(48, 72, 13, 13, INK); r.rect(35, 72, 27, 14, INK); r.ell(48, 72, 11.6, 11.6, '#3a1c2a'); r.rect(37, 72, 23, 13, '#3a1c2a'); for (const x of [41, 51]) { r.rr(x, 71, 5, 5, '#dff07a'); r.rect(x + 2, 72, 1, 3, INK); } r.rect(37, 82, 23, 3, F[1]); r.half(43, 50, ['.x..x', '.x..x', 'x..xx', '..xxx', '..xxx'], { x: F[0] });
    pad(22, 34, 52); pad(1, 40, 28); pad(66, 24, 29); pad(30, 1, 37);
    r.rect(83, 38, 1, 12, INK); r.ell(83, 54, 5, 5, INK); r.ell(83, 54, 3.8, 3.8, C.red[1]); r.rect(81, 51, 2, 2, C.red[0]); r.rect(7, 54, 1, 9, INK); r.art(3, 62, ['..kkkkk.k', '.kssssskk', 'kssssssk.', '.kssssskk', '..kkkkk.k'], { k: INK, s: C.sky[1] }); r.px(5, 64, INK);
  },
};
export const hero = kind => memo('h' + kind, () => { const r = new Pix(96, 108); HERO[kind](r); return r.canvas(); });

// 9-slice frames for the interface: carved wood and cream paper
export const frame = kind => {
  const r = new Pix(24, 24), [line, l, m, d, fill, lo] = { gold: [INK, '#f0cd84', '#c39a4c', '#8a642a', '#fdf1de', '#fdf1de'], btn: [INK, '#fff8ea', '#f6ddb0', '#d3a566', '#fbe6bd', '#eec98c'], go: [INK, '#f7a996', '#dc5f4e', '#97302e', '#dc5f4e', '#bf4640'], tray: [INK, '#5c2c1c', '#74401f', '#c98a58', '#4a2413', '#3f1e12'] }[kind];
  r.rect(0, 0, 24, 24, line); r.rect(1, 1, 22, 22, m); r.rect(1, 1, 22, 1, l); r.rect(1, 1, 1, 22, l); r.rect(1, 22, 22, 1, d); r.rect(22, 1, 1, 22, d); r.rect(3, 3, 18, 18, kind === 'gold' ? line : d); r.rect(4, 4, 16, 16, fill); r.rect(4, 18, 16, 2, lo); r.rect(4, 4, 16, 1, kind === 'gold' ? '#fff' : l);
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [23, 0], [22, 0], [23, 1], [0, 23], [1, 23], [0, 22], [23, 23], [22, 23], [23, 22]]) r.d[y * 24 + x] = null;
  for (const [x, y] of [[1, 1], [22, 1], [1, 22], [22, 22]]) r.d[y * 24 + x] = line;
  return r.canvas().toDataURL();
};
// Page background: soft peach with a woven flower pattern
export const blanket = () => {
  const r = new Pix(48, 48); r.rect(0, 0, 48, 48, '#f6c9a6'); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const x = 12 + i * 24, y = 12 + j * 24; if ((i + j) % 2) { for (const [a, b] of [[0, -4], [0, 3], [-4, 0], [3, 0]]) { r.rect(x + a - 1, y + b - 1, 3, 3, '#fbdabd'); } r.rect(x - 1, y - 1, 3, 3, '#f0b48c'); } else { r.rect(x - 1, y - 2, 2, 4, '#f0b991'); r.rect(x - 2, y - 1, 4, 2, '#f0b991'); } }
  return r.canvas().toDataURL();
};
