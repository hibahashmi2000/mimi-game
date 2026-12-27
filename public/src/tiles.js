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

const flower = (r, x, y, c = '#fff8ea', eye = '#f6b843') => { r.rect(x - 1, y - 2, 2, 5, c); r.rect(x - 2, y - 1, 5, 2, c); r.rect(x - 1, y - 1, 2, 2, eye); };
const daisy = (r, x, y, c = '#fff8ea') => { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) r.px(x + a, y + b, c); r.px(x, y, '#f6b843'); };
const gingham = (r, x, y, w, h, [a, b, c], ox = 0, oy = 0, s = 4) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = Math.floor((i + ox) / s) % 2, q = Math.floor((j + oy) / s) % 2; r.px(x + i, y + j, p && q ? c : p || q ? b : a); } };
export const CLOTH = ['#fff4ea', '#f2ab9b', '#dc6a5a'], CLOTH_DIM = ['#e0b8ac', '#cd7f73', '#a8443f'];
const carving = (r, x, y, c) => { r.art(x - 4, y - 1, ['.x.xxx.x.', 'x.xx.xx.x', '.x.xxx.x.'], { x: c }); };

// A run of blocks reads as one piece of furniture: edges are only drawn where there is no neighbour.
// m: { n, e, s, w } neighbours. o: { top: [light, mid, dark], F: height of the front, front(r, x, w, y), over(r, x, y, w, yb), inlay }
function joined(m, o) {
  const r = new Pix(32, 44), x0 = m.w ? 0 : 1, x1 = m.e ? 32 : 31, w = x1 - x0, y0 = m.n ? 0 : 1, F = o.F, yb = m.s ? 44 : 44 - F;
  r.rect(0, 0, 32, 44, INK);
  r.rect(x0, y0, w, yb - y0, o.top[1]);
  o.over?.(r, x0, y0, w, yb);
  if (o.inlay) { // a line running round the top, a few pixels in from every free edge
    const a = m.w ? 0 : 5, b = m.e ? 31 : 26, t = m.n ? 0 : 5, u = m.s ? 43 : yb - 6, B = 44 - F - 6;
    const h = (x, x2, y) => { r.rect(x, y, x2 - x + 1, 1, o.inlay[1]); r.rect(x, y + 1, x2 - x + 1, 1, o.inlay[0]); }, v = (x, y, y2) => { r.rect(x, y, 1, y2 - y + 1, o.inlay[1]); r.rect(x + 1, y, 1, y2 - y + 1, o.inlay[0]); };
    if (!m.n) h(a, b, 5); if (!m.s) h(a, b, u); if (!m.w) v(5, t, u); if (!m.e) v(26, t, u);
    if (m.s && m.e) { h(26, 31, B); v(26, B, 43); } if (m.s && m.w) { h(0, 5, B); v(5, B, 43); } if (m.n && m.e) { h(26, 31, 5); v(26, 0, 5); } if (m.n && m.w) { h(0, 5, 5); v(5, 0, 5); }
  }
  if (o.rim !== false) {
    if (!m.n) r.rect(x0, y0, w, 2, o.top[0]);
    if (!m.w) r.rect(1, y0, 2, yb - y0, o.top[0]);
    if (!m.e) r.rect(29, y0 + (m.n ? 0 : 2), 2, yb - y0 - (m.n ? 0 : 2), o.top[2]);
    if (!m.s) r.rect(x0, yb - 2, w, 2, o.top[2]);
    if (!m.n && !m.w) r.rect(2, 2, 3, 1, '#fff6dc');
  }
  if (!m.s) o.front(r, x0, w, yb);
  if (m.s && m.e && !m.full) r.rect(31, 44 - F, 1, F, INK); // inside corners
  if (m.s && m.w && !m.full) r.rect(0, 44 - F, 1, F, INK);
  if (m.n && m.e && !m.full) r.px(31, 0, INK);
  if (m.n && m.w && !m.full) r.px(0, 0, INK);
  for (const [x, y, k] of [[0, 0, !m.n && !m.w], [31, 0, !m.n && !m.e], [0, 43, !m.s && !m.w], [31, 43, !m.s && !m.e]]) if (k) { r.d[y * 32 + x] = null; r.px(x ? 30 : 1, y ? 42 : 1, INK); }
  return r;
}
// wood grain: short strokes with the odd knot
const grain = (r, x, y, w, h, [l, , d], v) => { for (let j = 0; j < h; j += 3) { const a = Math.floor(rnd(j, v, 3) * (w - 9)), n = 5 + Math.floor(rnd(v, j, 5) * 7); r.rect(x + a, y + j, Math.min(n, w - a), 1, d); if (rnd(j, v, 7) < .5) r.rect(x + (a + 11) % (w - 5), y + j + 1, 4, 1, l); } };
const knob = (r, x, y) => { r.rect(x, y, 3, 3, INK); r.rect(x, y, 2, 2, '#f6c85a'); r.px(x, y, '#fff3c0'); r.px(x + 2, y + 1, '#a8702e'); };
const drawer = (r, x, y, w, h, c) => { // raised panel with a brass pull
  r.rect(x, y, w, h, c[3]); r.rect(x + 1, y + 1, w - 2, h - 2, c[1]); r.rect(x + 1, y + 1, w - 2, 1, c[0]); r.rect(x + 1, y + 1, 1, h - 2, c[0]); r.rect(x + 1, y + h - 2, w - 2, 1, c[2]); r.rect(x + w - 2, y + 2, 1, h - 3, c[2]);
  r.rect(x + 4, y + 3, 5, 1, c[2]); r.rect(x + w - 9, y + h - 4, 4, 1, c[2]); const k = x + (w >> 1) - 3; r.rect(k, y + (h >> 1) - 1, 7, 3, INK); r.rect(k + 1, y + (h >> 1) - 1, 5, 1, '#fff3c0'); r.rect(k + 1, y + (h >> 1), 5, 1, '#e0a43c'); r.px(k, y + (h >> 1) + 1, c[2]); r.px(k + 6, y + (h >> 1) + 1, c[2]);
};
const door = (r, x, y, w, h, c, right) => { // framed cupboard door: frame, bevelled middle, hinges and knob
  r.rect(x, y, w, h, c[3]); r.rect(x + 1, y + 1, w - 2, h - 2, c[1]); r.rect(x + 1, y + 1, w - 2, 1, c[0]); r.rect(x + 1, y + 1, 1, h - 2, c[0]); r.rect(x + 1, y + h - 2, w - 2, 1, c[2]);
  r.rect(x + 3, y + 3, w - 6, h - 6, c[3]); r.rect(x + 4, y + 4, w - 7, h - 7, c[2]); r.rect(x + 5, y + 5, w - 9, h - 9, c[1]); r.rect(x + 5, y + 5, w - 9, 1, c[0]); r.rect(x + w - 4, y + 4, 1, h - 7, c[0]); r.rect(x + 4, y + h - 4, w - 7, 1, c[0]);
  const hx = right ? x + w - 1 : x; r.rect(hx, y + 3, 1, 2, '#c9ccc4'); r.rect(hx, y + h - 5, 1, 2, '#c9ccc4'); knob(r, right ? x + 1 : x + w - 4, y + (h >> 1) - 1);
};

const BLOCK = {
  kitchen: (m, v) => { // butcher-block worktop on sage cupboards
    const w3 = ['#f9c48a', '#e59a55', '#bd6a33'];
    return joined(m, { F: 21, top: w3,
      over(r, x, y, w, yb) {
        for (let j = 0; j * 6 + y < yb; j++) { const a = y + j * 6, k = (j * 11 + v * 5) % 22 + 4; r.rect(x, a, w, 6, j % 2 ? '#e8a05c' : '#e2944e'); r.rect(x, a, w, 1, '#efae6c'); r.rect(x, a + 5, w, 1, '#c97a3e'); r.rect(k, a, 1, 5, '#c97a3e'); r.rect(k + 1, a, 1, 5, '#efae6c'); r.rect((k + 5) % 24 + 2, a + 2, 5, 1, '#d18344'); r.rect((k + 15) % 24 + 1, a + 3, 4, 1, '#d18344'); }
      },
      front(r, x, w, y) {
        const c = C.sage; r.rect(x, y - 2, w, 3, w3[2]); r.rect(x, y - 2, w, 1, w3[0]); r.rect(x, y + 1, w, 1, INK); r.rect(x, y + 2, w, 2, c[3]); r.rect(x, y + 4, w, 13, c[2]);
        if (v % 3 === 1) { drawer(r, 2, y + 3, 28, 7, c); drawer(r, 2, y + 10, 28, 7, c); } else { door(r, 2, y + 3, 14, 14, c); door(r, 16, y + 3, 14, 14, c, true); }
        r.rect(x, y + 17, w, 1, INK); r.rect(x, y + 18, w, 2, '#38463b'); r.rect(x, y + 18, w, 1, c[3]);
      } });
  },
  living: (m, v) => m.n || m.e || m.s || m.w ? joined(m, { F: 23, top: C.walnut, inlay: ['#d9a06a', '#5c2f18'], over(r, x, y, w, yb) { grain(r, x, y + 2, w, yb - y - 4, [C.walnut[0], 0, '#87502c'], v + 3); },
    front(r, x, w, y) { // bookcase
      const c = C.walnut, books = [C.red, C.teal, C.honey, C.navy, C.cream, C.sage]; r.rect(x, y, w, 1, INK); r.rect(x, y + 1, w, 2, c[0]); r.rect(x, y + 3, w, 19, c[1]); r.rect(x, y + 3, w, 1, c[2]); r.rect(3, y + 4, 26, 14, INK); r.rect(4, y + 5, 24, 13, '#3a1a12'); r.rect(4, y + 5, 24, 2, '#28100c');
      let i = 0; for (let a = 4; a < 27; i++) { const k = books[Math.floor(rnd(i, v, 5) * 6)], b = 3 + Math.floor(rnd(i, v, 2) * 2), h = 9 + Math.floor(rnd(v, i, 3) * 3); if (a + b > 28) break; r.rect(a, y + 18 - h, b, h, k[1]); r.rect(a, y + 18 - h, 1, h, k[0]); r.rect(a + b - 1, y + 18 - h, 1, h, k[3]); r.rect(a, y + 18 - h, b, 1, k[0]); r.rect(a, y + 20 - h, b - 1, 1, '#ffe3a0'); r.rect(a, y + 15, b - 1, 1, '#ffe3a0'); a += b; }
      r.rect(3, y + 18, 26, 1, c[0]); r.rect(x, y + 20, w, 1, c[2]); r.rect(x, y + 21, w, 1, c[3]); r.rect(1, y + 5, 1, 13, c[0]); r.rect(30, y + 5, 1, 13, c[2]);
    } }) : v % 2 ? armchair() : nightstand(C.walnut),
  bedroom: (m, v) => joined(m, { F: 24, top: C.gold, inlay: ['#f0d28c', '#80591f'], over(r, x, y, w, yb) { grain(r, x, y + 2, w, yb - y - 4, [C.gold[0], 0, '#ad853b'], v + 9); if (!m.n && !m.s && !m.e !== !m.w) carving(r, m.e ? 20 : 11, 10, '#80591f'); },
    front(r, x, w, y) { // chest of drawers
      const c = C.gold; r.rect(x, y, w, 1, INK); r.rect(x, y + 1, w, 2, c[0]); r.rect(x, y + 3, w, 1, c[3]); r.rect(x, y + 4, w, 17, c[2]);
      drawer(r, 3, y + 4, 26, 8, c); drawer(r, 3, y + 12, 26, 8, c); r.rect(x, y + 20, w, 1, c[0]); r.rect(x, y + 21, w, 2, c[1]); r.rect(9, y + 22, 14, 1, INK); r.rect(10, y + 21, 12, 1, c[3]); if (!m.w) r.rect(1, y + 4, 1, 16, c[0]);
    } }),
  garden: (m, v) => { // clipped hedge: rows of small lit leaves over a dark core
    const g = C.leaf, r = joined(m, { F: 20, rim: false, top: [g[1], g[2], g[2]], front(r, x, w, y) { r.rect(x, y - 2, w, 21, g[4]); leaves(r, x, y - 3, w, 21, v + 40, [g[2], g[3], '#1b4d16']); r.rect(x, y + 17, w, 2, '#0d2c10'); }, over(r, x, y, w, yb) { leaves(r, x, y, w, yb - y, v, m.full ? ['#468f20', '#3f821f', '#39771d'] : [g[0], g[1], g[2]]); } });
    if (!m.full && v % 2 === 0) flower(r, 10 + v, 13);
    return r;
  },
  party: (m, v) => joined(m, { F: 20, rim: false, top: CLOTH,
    front(r, x, w, y) { // the cloth hangs in folds with a lace hem
      const g = C.gold; r.rect(x, y + 13, w, 6, '#3a1c12');
      if (!m.w) { r.rect(3, y + 12, 6, 7, g[1]); r.rect(3, y + 12, 2, 7, g[0]); r.rect(8, y + 12, 1, 7, g[3]); r.rect(3, y + 16, 6, 1, g[3]); } if (!m.e) { r.rect(23, y + 12, 6, 7, g[1]); r.rect(23, y + 12, 2, 7, g[0]); r.rect(28, y + 12, 1, 7, g[3]); r.rect(23, y + 16, 6, 1, g[3]); }
      gingham(r, x, y, w, 11, CLOTH_DIM, x); for (let i = 3 + v % 3; i < 32; i += 8) if (i >= x && i < x + w) { r.rect(i, y + 1, 1, 10, '#93393a'); if (i + 1 < x + w) r.rect(i + 1, y + 1, 1, 10, '#f7c4b8'); }
      r.rect(x, y - 1, w, 1, '#fffaf2'); r.rect(x, y, w, 1, '#93393a'); r.rect(x, y + 10, w, 3, '#fff4ea'); r.rect(x, y + 12, w, 1, '#d9bcb0'); for (let i = x; i < x + w; i++) { if (i % 4 === 1) r.px(i, y + 11, '#c98f86'); if (i % 4 === 3) r.px(i, y + 12, INK); } r.rect(x, y + 13, w, 1, INK);
    },
    over(r, x, y, w, yb) { gingham(r, x, y, w, yb - y, CLOTH, x, y); r.paint(() => { for (let j = y; j < yb; j++) for (let i = x; i < x + w; i++) if (Math.floor(i / 4) % 2 && Math.floor(j / 4) % 2 && (i + j) % 4 === 0) r.px(i, j, '#c95347'); }); const b = (x, y, w, h, c) => r.rect(x, y, w, h, c); if (!m.n) { b(x, y, w, 2, '#fffaf2'); b(x, y + 2, w, 1, '#d98a7c'); } if (!m.w) { b(1, y, 2, yb - y, '#fffaf2'); b(3, y + 2, 1, yb - y - 2, '#d98a7c'); } if (!m.e) { b(29, y, 2, yb - y, '#f3ded2'); b(28, y + 2, 1, yb - y - 2, '#d98a7c'); } } }),
};
// little overlapping leaves, each with a lit edge
const leaves = (r, x0, y0, w, h, v, [l, m, d]) => {
  const x1 = x0 + w, y1 = y0 + h, p = (x, y, c) => { if (x >= x0 && x < x1 && y >= y0 && y < y1) r.px(x, y, c); };
  for (let j = -1; j * 4 < h + 4; j++) for (let i = -1; i < 8; i++) {
    const x = i * 5 + (j % 2 ? 2 : 0) + Math.round(rnd(i, j, v) * 2), y = y0 + j * 4 + Math.round(rnd(j, i, v + 1)), k = rnd(i, j, v + 2), a = k < .25 ? [m, d] : k > .8 ? [l, l] : [l, m];
    for (const [q, t] of [[1, 0], [2, 0], [0, 1]]) p(x + q, y + t, a[0]); for (const [q, t] of [[1, 1], [2, 1], [3, 1], [1, 2], [2, 2]]) p(x + q, y + t, a[1]); for (const [q, t] of [[0, 2], [3, 2], [1, 3], [2, 3]]) p(x + q, y + t, d);
  }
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
  grain(r, 7, 7, 18, 6, [c[0], 0, c[2]], 4); r.rect(5, 5, 22, 1, c[3]); r.rect(5, 14, 22, 1, c[0]); return r;
}
export const block = (theme, m, v) => memo(`b${theme}${+!!m.n}${+!!m.e}${+!!m.s}${+!!m.w}${+!!m.full}${v}`, () => {
  return BLOCK[theme](m, v).canvas();
});

// The ring round the room, kept plain so the board stands out: [light, mid, dark] for the wall tops, then the back wall
const WALL = {
  kitchen: ['#7d927c', '#667d6b', '#4c6054', '#dfe6d4', '#f1f3e4'], living: ['#6a9d91', '#4f7f75', '#3a635b', '#8ab5a6', '#b98055'], bedroom: ['#eec2b4', '#dba79b', '#b87a76', '#f6d9cc', '#fff6ec'],
  garden: null, party: ['#f8c795', '#eaa76f', '#c57f4e', '#fbdcb8', '#fff6ec'],
};
// Draws the whole ring on a canvas context, under the floor. w and h are the room size in tiles.
export function walls(g, theme, w, h) {
  const col = WALL[theme], R = (w + 1) * T, B = (h + 1) * T, box = (x, y, a, d, c) => { g.fillStyle = c; g.fillRect(x, y, a, d); };
  if (!col) {
    const at = (x, y) => x <= 0 || y <= 0 || x >= w + 1 || y >= h + 1;
    for (let y = 0; y < h + 2; y++) for (let x = 0; x < w + 2; x++) if (at(x, y)) g.drawImage(block(theme, { n: at(x, y - 1), e: at(x + 1, y), s: at(x, y + 1), w: at(x - 1, y), full: true }, (x + y * 2) % 4), 0, 12, 32, 32, x * T, y * T, 32, 32);
    box(T - 1, B, w * T + 2, 1, INK); return;
  }
  const [l, m, d, wall, base] = col;
  box(0, 0, R + T, B + T, INK); box(1, 1, R + T - 2, B + T - 2, m); box(1, 1, R + T - 2, 1, l); box(1, 1, 1, B + T - 2, l); box(1, B + T - 3, R + T - 2, 2, d);
  box(T - 6, 1, R - T + 12, B + 5, INK); box(T - 5, 1, R - T + 10, B + 4, l); box(T - 1, 1, R - T + 2, B, INK);
  box(T, 0, w * T, T, INK); box(T, 1, w * T, T - 2, wall); box(T, 1, w * T, 2, d); box(T, T - 8, w * T, 1, d); box(T, T - 7, w * T, 6, base);
}

// Floor: a plain two-tone check, so the grid is always readable and nothing competes with the characters
const FLOOR = { kitchen: ['#f6ead0', '#efdfbe'], living: ['#efcb98', '#e7be86'], bedroom: ['#b3cfc7', '#a7c5bd'], garden: ['#94cf52', '#8ac549'], party: ['#c6d0a6', '#bbc698'] };
export const floor = (theme, x, y) => FLOOR[theme][(x + y) % 2];

// Centrepieces: 96 px wide, 96 + 12 tall, standing on 3 x 3 tiles.
const HERO = {
  // dining table with a cloth, and two chairs pulled up to it
  table(r) {
    const P = C.pine, N = C.walnut;
    for (const x of [5, 78]) { r.rr(x, 72, 13, 34, INK); r.rect(x + 1, 73, 11, 32, N[1]); r.rect(x + 1, 73, 3, 32, N[0]); r.rect(x + 9, 73, 3, 32, N[2]); for (const y of [80, 84, 98]) { r.rect(x + 1, y, 11, 1, INK); r.rect(x + 1, y + 1, 11, 1, N[0]); } }
    r.rect(18, 74, 60, 10, '#4a2413'); r.rr(1, 8, 94, 71, INK); r.rect(2, 9, 92, 58, P[1]); for (let y = 9; y < 66; y += 7) { r.rect(2, y, 92, 1, P[0]); r.rect(2, y + 6, 92, 1, P[2]); grain(r, 3, y + 2, 90, 3, [P[0], 0, P[2]], y); }
    r.rect(2, 9, 92, 2, P[0]); r.rect(2, 66, 92, 1, INK); r.rect(2, 67, 92, 11, P[2]); r.rect(2, 67, 92, 2, P[0]); r.rect(2, 76, 92, 2, P[3]); grain(r, 4, 70, 88, 5, [P[1], 0, P[3]], 3);
    // cloth: two points, one over the front edge
    const shape = k => [[6 + k, 10], [89 - k, 10], [89 - k, 42], [48, 86 - k], [47, 86 - k], [6 + k, 42]];
    r.poly(shape(0), INK); r.poly(shape(1), '#fff3e6'); r.paint(() => { r.poly([[25, 67], [70, 67], [48, 85], [47, 85]], '#ecd3c6'); });
    r.line(7, 41, 47, 83, '#fffdf8', 2); r.line(88, 41, 48, 83, '#d9bdb0', 2); for (const [k, c] of [[5, C.red[1]], [7, C.red[1]], [11, '#efb3a4']]) { r.line(6 + k, 10 + k, 89 - k, 10 + k, c); r.line(6 + k, 10 + k, 6 + k, 41 - k / 3, c); r.line(89 - k, 10 + k, 89 - k, 41 - k / 3, c); r.line(6 + k, 41 - Math.floor(k / 3), 47, 84 - k * 1.4, c); r.line(89 - k, 41 - Math.floor(k / 3), 48, 84 - k * 1.4, c); }
    for (const [x, y] of [[32, 34], [63, 34], [47, 50], [47, 26]]) { for (const [a, b] of [[0, -3], [0, 3], [-3, 0], [3, 0]]) r.rect(x + a - 1, y + b - 1, 3, 3, '#efb3a4'); r.rect(x - 1, y - 1, 3, 3, C.red[1]); r.px(x, y, '#ffe08a'); }
    r.line(35, 67, 47, 80, '#d5b8ab'); r.line(60, 67, 48, 80, '#d5b8ab');
    for (const x of [21, 53]) { // chair backs
      r.rr(x, 71, 23, 37, INK); r.rect(x + 1, 72, 21, 5, N[1]); r.rect(x + 1, 72, 21, 2, N[0]); r.rect(x + 1, 76, 21, 1, N[2]); r.rect(x + 1, 77, 21, 14, '#4a2413'); for (let k = x + 1; k < x + 22; k += 6) { r.rect(k, 77, 3, 14, N[1]); r.rect(k, 77, 1, 14, N[0]); r.rect(k + 2, 77, 1, 14, N[2]); }
      r.rect(x + 1, 91, 21, 1, INK); r.rect(x + 1, 92, 21, 6, N[1]); r.rect(x + 1, 92, 21, 2, N[0]); r.rect(x + 1, 97, 21, 1, N[2]); r.rect(x + 1, 98, 21, 10, INK); for (const k of [x + 1, x + 18]) { r.rect(k, 98, 4, 9, N[1]); r.rect(k, 98, 1, 9, N[0]); r.rect(k + 3, 98, 1, 9, N[2]); } r.rect(x + 5, 101, 13, 2, N[2]);
    }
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
    const W = ['#e0b46a', '#b58743', '#855d2b', '#553719'], R = C.teal;
    r.rect(7, 44, 82, 62, INK); r.rect(8, 45, 80, 28, '#4a2d18'); for (let i = 0; i < 9; i++) { r.line(10 + i * 9, 62, 20 + i * 9, 72, W[2], 2); r.line(20 + i * 9, 62, 10 + i * 9, 72, W[2], 2); r.line(10 + i * 9, 62, 20 + i * 9, 72, W[1]); }
    // striped awning
    r.rect(12, 45, 72, 17, INK); for (let i = 0; i < 10; i++) { const c = i % 2 ? ['#fffaf0', '#f3e2cc', '#d3bda4'] : C.red, x = 13 + i * 7; r.rect(x, 45, 7, 13, c[1]); r.rect(x, 45, 1, 13, c[0]); r.rect(x + 6, 45, 1, 13, c[2]); r.rect(x, 55, 7, 3, c[2]); r.rect(x + 1, 58, 5, 2, c[2]); r.rect(x + 1, 58, 5, 1, c[1]); }
    // counter and boarded front
    r.rect(3, 71, 90, 12, INK); r.rect(4, 72, 88, 10, W[1]); r.rect(4, 72, 88, 2, W[0]); r.rect(4, 79, 88, 1, INK); r.rect(4, 80, 88, 2, W[2]); for (const [x, w] of [[14, 12], [38, 18], [66, 10]]) r.rect(x, 76, w, 1, W[2]); r.rect(7, 83, 82, 25, INK);
    for (let x = 8; x < 88; x += 8) { r.rect(x, 84, 7, 22, W[1]); r.rect(x, 84, 1, 22, W[0]); r.rect(x + 6, 84, 1, 22, W[2]); r.rect(x + 2 + x % 3, 89, 1, 7, W[2]); r.rect(x + 4, 98 - x % 5, 1, 5, W[2]); } r.rect(8, 84, 80, 2, W[3]); for (const y of [88, 100]) { r.rect(8, y, 80, 5, INK); r.rect(8, y + 1, 80, 3, W[1]); r.rect(8, y + 1, 80, 1, W[0]); for (let x = 11; x < 86; x += 8) r.px(x, y + 2, INK); }
    for (const x of [4, 82]) { r.rr(x, 40, 10, 68, INK); r.rect(x + 1, 41, 8, 66, W[1]); r.rect(x + 1, 41, 2, 66, W[0]); r.rect(x + 7, 41, 2, 66, W[2]); for (const y of [50, 61, 72, 85]) r.rect(x + 4, y, 1, 6, W[2]); r.rect(x, 97, 10, 11, INK); r.rect(x + 1, 98, 8, 9, C.steel[3]); r.rect(x + 1, 98, 8, 2, C.steel[1]); r.rect(x + 7, 100, 2, 7, '#3f4a5c'); }
    // roof
    const tiles = (y, h, x0, x1, c) => { r.rr(x0, y, x1 - x0, h, INK); for (let x = x0 + 1; x < x1 - 1; x += 9) { const w = Math.min(8, x1 - 1 - x); r.rect(x, y + 1, w, h - 2, c[1]); r.rect(x, y + 1, 2, h - 2, c[0]); r.rect(x + w - 1, y + 1, 1, h - 2, c[2]); r.rect(x, y + h - 4, w, 2, c[2]); r.rect(x + 8, y + 1, 1, h - 2, c[3] || c[2]); } r.rect(x0 + 1, y + 1, x1 - x0 - 2, 1, c[2]); };
    tiles(0, 12, 5, 91, [R[1], R[2], R[3], INK]); tiles(15, 17, 2, 94, R); tiles(29, 17, 0, 96, R); r.rr(0, 10, 96, 8, INK); r.rect(1, 11, 94, 6, W[1]); r.rect(1, 11, 94, 2, W[0]); r.rect(20, 11, 3, 6, C.steel[3]); r.rect(73, 11, 3, 6, C.steel[3]);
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
