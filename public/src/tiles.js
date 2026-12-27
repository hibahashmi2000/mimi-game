// Blocks, walls, floors and centrepieces. One tile is 32 x 32; a block is 32 x 44 with a 12 px front face.
import { Pix, memo } from './pix.js';
export const T = 32, UP = 12;
const rnd = (a, b, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const rose = (r, x, y, [l, m, d], leaf) => { if (leaf) { r.rect(x - 5, y + 1, 3, 2, leaf); r.rect(x + 3, y + 2, 3, 2, leaf); } r.blob(x, y, 3.6, 3.4, [l, m, m, d]); r.px(x, y, d); r.px(x - 1, y - 1, d); r.px(x + 1, y - 1, d); r.px(x + 1, y + 1, d); r.px(x - 1, y - 2, l); };
const FLORAL = (r, x0, y0, w, h, seed) => { r.paint(() => { for (let j = 0; j < h / 11; j++) for (let i = 0; i < w / 13 + 1; i++) { const x = x0 + 5 + i * 13 + (j % 2) * 6, y = y0 + 5 + j * 11; if (x > x0 + w - 3 || y > y0 + h - 3) continue; (i + j + seed) % 3 === 1 ? (r.rect(x - 1, y, 3, 1, '#ffc93f'), r.rect(x, y - 1, 1, 3, '#ffc93f'), r.px(x, y, '#fff'), r.px(x + 4, y + 2, '#8fcf8a'), r.px(x - 4, y - 1, '#c3b6cf')) : rose(r, x, y, ['#ffc4bd', '#ff8a86', '#d94f66'], '#8fcf8a'); } }); };

const BLOCK = {
  kitchen: { line: '#1c3a6b', top(r, v) {
    r.bev(1, 1, 30, 30, ['#ffffff', '#e6f2fb', '#aecbe6']); r.rect(3, 3, 26, 26, '#f3f9fe');
    r.line(4, 20 - v * 4, 13, 14, '#c3daee'); r.line(13, 14, 19, 17, '#c3daee'); r.line(19, 17, 28, 9 + v * 5, '#b3cee8'); r.line(10, 28, 17, 21, '#d3e4f3');
    for (let i = 0; i < 9; i++) r.px(4 + rnd(i, v) * 24, 4 + rnd(v, i, 3) * 24, i % 3 ? '#c3daee' : '#8fb4d9'); r.line(5, 9, 9, 5, '#fff', 2); r.line(9, 11, 13, 7, '#fff');
  }, front(r) { r.bev(1, 32, 30, 11, ['#9cf5e2', '#33c9b8', '#148592']); r.rect(1, 31, 30, 2, '#ffc66b'); r.rect(1, 33, 30, 1, '#17707f'); r.bev(4, 35, 24, 7, ['#1a9aa0', '#5be0cd', '#a9fae9']); r.rect(13, 38, 6, 2, '#ffe27a'); r.rect(13, 39, 6, 1, '#d98f2c'); } },
  living: { line: '#1d1a5c', top(r, v) {
    r.blob(16, 16, 17, 17, ['#6f8dfa', '#4a66ea', '#3a4fcf', '#2c3aa6']); r.rect(1, 1, 30, 30, '#4059dd'); r.rect(2, 1, 28, 2, '#8aa4ff'); r.rect(1, 2, 2, 28, '#6f8dfa'); r.rect(29, 3, 2, 27, '#2c3aa6'); r.rect(3, 29, 27, 2, '#2c3aa6');
    const g = '#ffd670', k = '#c99a3c'; r.art(8, 6, ['.......x.......', '......xxx......', '..x..x.x.x..x..', '.xxx.x.x.x.xxx.', '..x...xxx...x..', '...xx..x..xx...', '.x...x.x.x...x.', 'xxx...xox...xxx', '.x...x.x.x...x.', '...xx..x..xx...', '..x...xxx...x..', '.xxx.x.x.x.xxx.', '..x..x.x.x..x..', '......xxx......', '.......x.......'], { x: v ? g : '#9db3ff', o: '#fff' });
    for (const [x, y] of [[4, 4], [27, 4], [4, 27], [27, 27]]) { r.rect(x - 1, y - 1, 2, 2, g); r.px(x, y, k); }
  }, front(r) { r.rect(1, 32, 30, 11, '#2c3aa6'); r.rect(1, 31, 30, 2, '#ffe08a'); r.rect(1, 33, 30, 1, '#c98f33'); for (let x = 2; x < 31; x += 3) { r.rect(x, 34, 2, 5, '#ffd05c'); r.px(x + 1, 38, '#c98f33'); r.px(x, 34, '#fff0b8'); } r.rect(3, 40, 5, 3, '#a8562c'); r.rect(24, 40, 5, 3, '#a8562c'); } },
  bedroom: { line: '#3f1c6e', top(r, v) {
    r.bev(1, 1, 30, 30, ['#f2ccff', '#c583f5', '#8a4bcf']); r.bev(4, 4, 24, 24, ['#a765e6', '#d79bff', '#efc8ff']); r.rect(5, 5, 22, 22, '#d293fb');
    r.art(9, 9, v ? ['......x.......', '.....xxx......', '.....xxx......', 'xxxxxxxxxxxxx.', '.xxxxxxxxxxx..', '..xxxxxxxxx...', '...xxxxxxx....', '..xxxxxxxxx...', '..xxx...xxx...', '.xx.......xx..'] : ['....xxxx......', '..xxxx........', '.xxxx.........', '.xxxx.......x.', 'xxxxx........', 'xxxxx.....x...', '.xxxxx........', '.xxxxxxx..xx..', '..xxxxxxxxx...', '....xxxxx.....'], { x: '#ffe88f' }); r.line(6, 10, 10, 6, '#f6dcff', 2);
  }, front(r) { r.bev(1, 32, 30, 11, ['#e8b4ff', '#a765e6', '#6a33ad']); r.bev(3, 34, 26, 7, ['#8a4bcf', '#c583f5', '#e8b4ff']); r.art(13, 35, ['xx.xx', 'xxxxx', '.xxx.', '..x..'], { x: '#ff7aa8' }); r.px(14, 36, '#fff'); } },
  garden: { line: '#0f4636', top(r, v) {
    r.rect(1, 1, 30, 30, '#2f9a46'); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const x = 4 + i * 6 + (j % 2) * 3 - 1, y = 4 + j * 6; r.blob(Math.min(28, x), y, 3.6, 3.2, ['#d8ff7a', '#8be04f', '#4dbb4a', '#2a8a48']); }
    for (let i = 0; i < 8; i++) r.px(3 + rnd(i, v, 1) * 26, 3 + rnd(i, v, 2) * 26, '#1f7a45');
    for (const [x, y, c] of v ? [[9, 11, '#ff8ab8'], [22, 21, '#fff']] : [[21, 9, '#fff'], [10, 23, '#ffd23f']]) { r.rect(x - 1, y, 4, 2, c); r.rect(x, y - 1, 2, 4, c); r.rect(x, y, 2, 2, c === '#ffd23f' ? '#f07a2c' : '#ffc02e'); }
  }, front(r, v) { r.rect(1, 31, 30, 12, '#1f7a45'); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) r.blob(3 + i * 5 + j * 2, 34 + j * 5, 2.4, 2.2, ['#5cc84f', '#36a04a', '#1f7a45']); r.rect(1, 42, 30, 1, '#145c3c'); } },
  party: { line: '#6e1c4e', top(r, v) { r.bev(1, 1, 30, 30, ['#ffffff', '#fff0ea', '#f2c4c8']); r.rect(29, 3, 2, 28, '#f7d3d3'); FLORAL(r, 1, 1, 30, 30, v); },
    front(r) { r.rect(1, 31, 30, 12, '#ff9aa2'); r.rect(1, 31, 30, 2, '#fff'); for (let x = 1; x < 31; x += 5) { r.rect(x, 33, 5, 8, '#ffb8ba'); r.rect(x + 4, 33, 1, 8, '#e0687e'); r.rect(x, 33, 1, 8, '#ffdcd8'); r.rect(x, 41, 5, 1, '#e0687e'); r.px(x + 2, 42, '#ff9aa2'); } } },
};
export const block = (theme, v) => memo(`b${theme}${v}`, () => {
  const r = new Pix(32, 44), B = BLOCK[theme]; B.top(r, v); B.front(r, v);
  r.rect(0, 0, 32, 1, B.line); r.rect(0, 0, 1, 44, B.line); r.rect(31, 0, 1, 44, B.line); r.rect(0, 43, 32, 1, B.line); r.rect(1, 31, 30, 1, r.d[31 * 32 + 5]);
  for (const [x, y] of [[0, 0], [31, 0], [0, 43], [31, 43]]) r.d[y * 32 + x] = null;
  for (const [x, y] of [[1, 1], [30, 1], [1, 42], [30, 42]]) r.px(x, y, B.line);
  return r.canvas();
});

// Border tiles, one ring round the room
const WALL = {
  kitchen: ['#1c4f8a', r => { for (const [x, y] of [[1, 1], [16, 1], [1, 16], [16, 16]]) { const w = x === 1 ? 15 : 15; r.bev(x, y, w, 15, ['#d9f7ff', (x + y) % 2 ? '#6fd0f5' : '#8fe0fb', '#3c9fd6']); r.line(x + 3, y + 6, x + 6, y + 3, '#fff'); } }],
  living: ['#5c1f2e', r => { r.rect(0, 0, 32, 32, '#8f3340'); for (const [x, y, w] of [[1, 1, 14], [16, 1, 15], [1, 9, 6], [8, 9, 15], [24, 9, 7], [1, 17, 14], [16, 17, 15], [1, 25, 6], [8, 25, 15], [24, 25, 7]]) r.bev(x, y, w, 7, ['#ffb08a', (x + y) % 3 ? '#f0705a' : '#e55f58', '#b03c48']); }],
  bedroom: ['#2a1c66', r => { r.bev(1, 1, 30, 30, ['#8f8bf5', '#5f57d9', '#3f38a6']); r.rect(3, 3, 26, 26, '#564dcf'); for (const [x, y] of [[9, 9], [23, 22]]) { r.rect(x - 2, y, 5, 1, '#ffe88f'); r.rect(x, y - 2, 1, 5, '#ffe88f'); r.px(x, y, '#fff'); } for (const [x, y] of [[22, 8], [8, 23], [16, 16]]) r.px(x, y, '#c9c5ff'); }],
  garden: ['#6b3a1f', r => { r.rect(0, 0, 32, 32, '#9a5a2e'); for (const x of [1, 9, 17, 25]) { r.bev(x, 1, x === 25 ? 6 : 7, 30, ['#ffe9b0', '#f2bd6d', '#c98543']); r.line(x + 3, 6, x + 3, 13, '#dba052'); r.line(x + 2, 18, x + 2, 26, '#dba052'); r.rect(x + 2, 3, 2, 2, '#a8642f'); } }],
  party: ['#7a1f4e', r => { r.rect(0, 0, 32, 32, '#ff9f5c'); for (const x of [0, 16]) { r.rect(x, 0, 8, 32, '#ffd45c'); r.rect(x, 0, 1, 32, '#fff0a8'); r.rect(x + 8, 0, 1, 32, '#ffbf85'); r.rect(x + 7, 0, 1, 32, '#e8a032'); r.rect(x + 15, 0, 1, 32, '#d9703f'); } r.art(12, 12, ['..x.x..', '.xxxxx.', '.xxxxx.', '..xxx..', '...x...'], { x: '#fff' }); }],
};
export const wall = (theme, front) => memo(`w${theme}${front}`, () => {
  const [line, f] = WALL[theme], r = new Pix(32, 32); f(r);
  if (front) { const d = [...r.d]; r.rect(0, 20, 32, 12, line); for (let y = 0; y < 10; y++) for (let x = 1; x < 31; x++) r.px(x, 21 + y, shade(d[(y + 8) * 32 + x], .72)); r.rect(0, 20, 32, 1, line); }
  r.rect(0, 0, 1, 32, line); r.rect(31, 0, 1, 32, line); r.rect(0, 0, 32, 1, line); r.rect(0, 31, 32, 1, line);
  return r.canvas();
});
function shade(c, k) { const n = parseInt(c.length === 4 ? [...c.slice(1)].map(q => q + q).join('') : c.slice(1), 16); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v, i) => Math.round(v * k + (i === 2 ? 14 : 0)).toString(16).padStart(2, '0')).join(''); }

// Floor tiles. Neighbours alternate, so the grid is always readable.
const FLOOR = {
  kitchen: { shadow: '#b9cfe0', tile(r, x, y) { const o = (x + y) % 2; r.rect(0, 0, 32, 32, o ? '#d9f0ee' : '#fffaf0'); r.rect(0, 0, 32, 1, o ? '#eefaf8' : '#fff'); r.rect(0, 0, 1, 32, o ? '#eefaf8' : '#fff'); r.rect(0, 31, 32, 1, '#c3dfe0'); r.rect(31, 0, 1, 32, '#c3dfe0'); if (rnd(x, y) < .4) { r.line(5, 12, 11, 6, '#fff', 2); r.line(10, 13, 14, 9, '#fff'); } if (o) for (const [a, b] of [[0, 0], [28, 0], [0, 28], [28, 28]]) r.rect(a, b, 4, 4, '#8fd6d0'); } },
  living: { shadow: '#d99a58', tile(r, x, y) { const o = (x + y) % 2; for (let i = 0; i < 4; i++) { const c = ['#ffd592', '#fbc97f', '#ffdda3', '#f7c077'][(i + x * 3 + y) % 4]; if (o) { r.rect(0, i * 8, 32, 8, c); r.rect(0, i * 8, 32, 1, '#ffe9bf'); r.rect(0, i * 8 + 7, 32, 1, '#dfa25c'); r.line(4 + rnd(x, y, i) * 12, i * 8 + 3, 14 + rnd(x, i, y) * 14, i * 8 + 3, '#eeb56c'); } else { r.rect(i * 8, 0, 8, 32, c); r.rect(i * 8, 0, 1, 32, '#ffe9bf'); r.rect(i * 8 + 7, 0, 1, 32, '#dfa25c'); r.line(i * 8 + 4, 4 + rnd(x, y, i) * 10, i * 8 + 4, 14 + rnd(y, i, x) * 14, '#eeb56c'); } } } },
  bedroom: { shadow: '#b3a0dd', tile(r, x, y) { const o = (x + y) % 2; r.rect(0, 0, 32, 32, o ? '#e6dcff' : '#f3edff'); for (let i = 0; i < 14; i++) r.px(rnd(x, y, i) * 32, rnd(y, i, x) * 32, o ? '#d3c4fa' : '#e2d7fc'); if (o) r.art(11, 11, ['....x....', '....x....', '...xxx...', '.xxxoxxx.', 'xxxooxxxx', '.xxxoxxx.', '...xxx...', '....x....', '....x....'], { x: '#cdbaf7', o: '#fff' }); else for (const [a, b] of [[4, 5], [27, 6], [6, 26], [25, 27]]) { r.px(a, b, '#ffc2dd'); r.px(a + 1, b, '#ffc2dd'); r.px(a, b + 1, '#ffc2dd'); } } },
  garden: { shadow: '#5cae4e', tile(r, x, y) { const o = (x + y) % 2; r.rect(0, 0, 32, 32, o ? '#9be368' : '#aef07a'); for (let i = 0; i < 4; i++) { const a = 3 + rnd(x, y, i) * 24, b = 5 + rnd(y, i, x) * 22; r.px(a, b, '#6cc452'); r.px(a, b + 1, '#6cc452'); r.px(a + 2, b - 1, '#6cc452'); r.px(a + 2, b, '#6cc452'); r.px(a + 2, b + 1, '#6cc452'); r.px(a + 4, b + 1, '#6cc452'); r.px(a + 1, b - 1, '#d3ff9c'); } if (rnd(x, y, 9) < .22) { const c = ['#fff', '#ff9ac4', '#ffe14d'][Math.floor(rnd(y, x, 4) * 3)], a = 9 + Math.floor(rnd(x, y, 7) * 12), b = 12; r.rect(a - 2, b, 6, 2, c); r.rect(a, b - 2, 2, 6, c); r.rect(a, b, 2, 2, '#ffb02e'); r.px(a + 1, b + 5, '#4aa548'); r.px(a + 1, b + 6, '#4aa548'); } } },
  party: { shadow: '#e0a07c', tile(r, x, y) { const o = (x + y) % 2; r.rect(0, 0, 32, 32, o ? '#ffe0b8' : '#fff4dc'); if (o) { r.art(8, 8, ['.......x.......', '......xxx......', '.....xx.xx.....', '....xx...xx....', '...xx..o..xx...', '..xx..ooo..xx..', '.xx..ooooo..xx.', 'xx..ooo.ooo..xx', '.xx..ooooo..xx.', '..xx..ooo..xx..', '...xx..o..xx...', '....xx...xx....', '.....xx.xx.....', '......xxx......', '.......x.......'], { x: '#ffc27d', o: '#ff9f8a' }); } else { r.rect(0, 0, 32, 1, '#fff'); r.rect(14, 15, 5, 2, '#ffdfae'); r.rect(15, 14, 2, 5, '#ffdfae'); } for (const [a, b] of [[0, 0], [30, 0], [0, 30], [30, 30]]) r.rect(a, b, 2, 2, '#ffb36e'); } },
};
export const floor = (theme, x, y) => { const r = new Pix(32, 32); FLOOR[theme].tile(r, x, y); return r.canvas(); };
export const shadowOf = theme => FLOOR[theme].shadow;

// Centrepieces: 96 px wide, 96 + rise tall, standing on 3 x 3 tiles.
const HERO = {
  stove(r) {
    r.rect(3, 4, 90, 14, '#3a4a8a'); r.bev(4, 5, 88, 12, ['#fff', '#e3ebf7', '#a3b5d9']); for (const x of [14, 30, 66, 82]) { r.blob(x, 11, 4, 4, ['#ff9aa8', '#f0486a', '#b01f50']); r.line(x, 8, x, 11, '#fff'); } r.rect(40, 7, 16, 8, '#1f2a5c'); r.art(43, 9, ['xx.xxx.xx', '.x.x.x.x.', '.x.x.x.x.', 'xxxxxxxxx'], { x: '#6ff5c8' });
    r.bev(2, 18, 92, 58, ['#ffffff', '#ccd8ec', '#8fa3cc']); r.rect(5, 21, 86, 52, '#46507f'); r.rect(5, 21, 86, 2, '#6b77ad');
    for (const [x, y] of [[26, 35], [70, 35], [26, 59], [70, 59]]) { r.ell(x, y, 16, 10, '#2a3158'); r.ell(x, y, 13, 8, '#ff8a3c'); r.ell(x, y, 10, 6, '#39426f'); r.ell(x, y, 6, 3.4, '#ffd24a'); r.ell(x, y, 3.6, 2, '#39426f'); r.line(x - 15, y, x + 15, y, '#1f2547', 2); r.line(x, y - 9, x, y + 9, '#1f2547', 2); }
    // frying pan with a fish
    r.line(82, 58, 94, 50, '#7a4428', 4); r.line(82, 57, 93, 49, '#c98050'); r.blob(70, 57, 15, 10, ['#6b77ad', '#3a4377', '#262d57']); r.blob(70, 57, 12, 7.6, ['#1f2547', '#2f3767']); r.tri([58, 53], [58, 62], [64, 57], '#ff9a5c'); r.blob(71, 57, 8, 4.4, ['#ffe0b0', '#ffb070', '#f07a4a']); r.rect(75, 55, 2, 2, '#3a1c3c');
    // kettle
    r.blob(26, 32, 15, 13, ['#ffd0d6', '#ff7a8f', '#ee3f66', '#a81f50']); r.line(38, 32, 46, 24, '#ee3f66', 5); r.line(38, 30, 45, 23, '#ffb0bc'); r.rect(20, 18, 12, 3, '#ffd6da'); r.rect(24, 14, 4, 4, '#3a2a5c'); r.line(14, 24, 16, 9, '#3a2a5c', 3); r.line(16, 9, 36, 9, '#3a2a5c', 3); r.line(36, 9, 38, 22, '#3a2a5c', 3); r.rect(18, 25, 4, 8, '#fff'); r.rect(18, 35, 3, 3, '#fff');
    // steaming soup pot
    r.blob(70, 32, 15, 10, ['#e9fbff', '#9fd4f5', '#5b93d9', '#365fae']); r.blob(70, 28, 13, 7, ['#ffcf6b', '#ff9f3c', '#f0702c']); for (const [x, y] of [[65, 27], [73, 26], [70, 31]]) r.blob(x, y, 2, 1.4, ['#fff', '#8be36a']); r.rect(52, 30, 4, 4, '#365fae'); r.rect(84, 30, 4, 4, '#365fae');
    // oven door
    r.bev(2, 76, 92, 31, ['#fff', '#dfe8f6', '#98abd3']); r.rect(10, 79, 76, 3, '#98abd3'); r.rect(10, 78, 76, 2, '#fff'); r.bev(12, 85, 72, 18, ['#6b77ad', '#2a3158', '#1f2547']); r.rect(15, 88, 66, 12, '#a83a2c'); r.rect(15, 92, 66, 8, '#f07a2c'); r.rect(15, 96, 66, 4, '#ffcf4a'); r.blob(48, 94, 12, 5, ['#ffe9b0', '#e8a052', '#b0622f']); r.line(18, 98, 26, 88, '#ffb98a'); r.line(21, 98, 29, 88, '#ffb98a');
  },
  chair(r) {
    const N = ['#7f9aff', '#4d69ee', '#374ac4', '#28348f'], g = '#ffd670';
    r.rect(12, 98, 9, 10, '#a8562c'); r.rect(75, 98, 9, 10, '#a8562c'); r.rect(12, 98, 2, 10, '#e59a5c'); r.rect(75, 98, 2, 10, '#e59a5c');
    r.blob(48, 26, 40, 25, N); r.rect(9, 24, 78, 48, N[1]); r.rect(9, 24, 3, 48, N[0]); r.rect(84, 24, 3, 48, N[3]);
    r.paint(() => { for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const x = 16 + i * 16 + (j % 2) * 8, y = 12 + j * 14; r.art(x - 4, y - 4, ['....x....', '...xxx...', '..x.x.x..', '.xx.x.xx.', '...xxx...', '..x.x.x..', '....x....'], { x: '#a3b8ff' }); } });
    // cream cushion and grey quilt thrown over the back, as in the photo
    r.blob(48, 46, 22, 20, ['#ffffff', '#fff6e2', '#f0dcb8', '#d3b68c']); r.line(34, 38, 62, 38, '#f0dcb8'); r.line(32, 48, 64, 48, '#f0dcb8'); r.blob(48, 46, 3, 3, ['#ffd0d6', '#ff8a9c']);
    r.rect(60, 3, 24, 66, '#8d89a6'); r.paint(() => { for (let k = -60; k < 60; k += 9) { r.line(60, 40 + k, 84, 64 + k, '#a9a5c2'); r.line(84, 40 + k, 60, 64 + k, '#726e8e'); } r.rect(60, 3, 2, 66, '#c2bfd9'); r.rect(82, 3, 2, 66, '#5d5878'); });
    // seat and arms
    r.rect(10, 66, 76, 34, N[2]); r.blob(48, 74, 36, 12, ['#aaa6c4', '#8d89a6', '#77738f']); r.paint(() => { for (let k = 0; k < 9; k++) { r.line(14 + k * 9, 66, 20 + k * 9, 86, '#a9a5c2'); r.line(20 + k * 9, 66, 14 + k * 9, 86, '#6b6786'); } });
    r.rect(10, 86, 76, 14, N[2]); r.rect(10, 85, 76, 2, g); r.rect(10, 98, 76, 2, N[3]); for (let x = 20; x < 80; x += 12) r.art(x, 89, ['..x..', '.xxx.', 'x.x.x', '.xxx.', '..x..'], { x: '#7f9aff' });
    for (const x of [10, 86]) { r.rect(x - 8, 58, 16, 40, N[1]); r.rect(x - 8, 58, 2, 40, N[0]); r.rect(x + 6, 58, 2, 40, N[3]); r.blob(x, 58, 8.5, 8, N); r.blob(x, 58, 4, 4, [g, '#d99a2b']); for (const y of [72, 84]) r.art(x - 2, y, ['..x..', '.xxx.', 'xx.xx', '.xxx.', '..x..'], { x: '#a3b8ff' }); }
  },
  bed(r) {
    r.blob(48, 14, 45, 13, ['#ffcf8a', '#e8924a', '#b8602f']); r.rect(3, 14, 90, 14, '#d97f40'); r.rect(3, 14, 90, 2, '#ffcf8a'); for (const x of [24, 48, 72]) r.blob(x, 13, 7, 6, ['#b8602f', '#c96f38', '#f0a45c']); r.blob(48, 13, 3, 3, ['#ffd0d6', '#ff7a8f']);
    r.bev(3, 24, 90, 72, ['#fff', '#fff4ec', '#e6c9d6']);
    for (const x of [8, 51]) { r.blob(x + 18, 35, 18, 9, ['#ffffff', '#f3f0ff', '#d6cff5', '#b3a8e0']); r.line(x + 6, 33, x + 12, 36, '#d6cff5'); r.line(x + 28, 32, x + 23, 36, '#c3baeb'); }
    r.rect(3, 48, 90, 48, '#ffeee6'); FLORAL(r, 3, 56, 90, 40, 0); r.rect(3, 46, 90, 9, '#ff9aa8'); r.rect(3, 46, 90, 2, '#ffd0d4'); r.rect(3, 54, 90, 1, '#d9546e'); for (let x = 8; x < 92; x += 9) { r.rect(x, 49, 3, 3, '#fff'); r.px(x + 1, 50, '#ffcf3f'); }
    r.rect(3, 48, 2, 48, '#fff'); r.rect(90, 55, 3, 41, '#f2c4c8');
    r.rect(3, 94, 90, 14, '#c96f38'); r.rect(3, 94, 90, 3, '#ffe0dc'); r.rect(3, 97, 90, 1, '#8a3f28'); r.bev(8, 99, 36, 8, ['#a85229', '#e8924a', '#ffcf8a']); r.bev(52, 99, 36, 8, ['#a85229', '#e8924a', '#ffcf8a']); r.rect(24, 102, 5, 2, '#ffe27a'); r.rect(68, 102, 5, 2, '#ffe27a');
  },
  fountain(r) {
    const S = ['#ffffff', '#e2e6f5', '#b5bcdb', '#838bb8'];
    r.blob(48, 72, 46, 36, S.slice(1)); r.blob(48, 64, 46, 35, S); r.blob(48, 65, 39, 28, ['#2f7fc9', '#3f9fe0', '#57bdf0']); r.blob(48, 68, 37, 24, ['#57bdf0', '#6fd3fa', '#8fe6ff']);
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; r.line(48 + Math.cos(a) * 41, 64 + Math.sin(a) * 30.5, 48 + Math.cos(a) * 45, 64 + Math.sin(a) * 34, S[3]); }
    for (const [x, y, w] of [[18, 62, 8], [66, 82, 10], [30, 86, 9], [74, 60, 6]]) { r.line(x, y, x + w, y, '#fff'); r.line(x + 2, y + 2, x + w - 3, y + 2, '#c3f5ff'); }
    r.blob(22, 74, 6, 4, ['#c6f56b', '#6fd04a', '#2f9a46']); r.tri([22, 74], [28, 71], [28, 75], '#6fd3fa'); r.blob(21, 72, 2.4, 2, ['#ffe0f0', '#ff8ab8']); r.blob(74, 74, 5, 3.4, ['#c6f56b', '#6fd04a', '#2f9a46']);
    r.blob(60, 89, 4.4, 2.4, ['#ffd08a', '#ff8a3c', '#e0552c']); r.tri([65, 89], [69, 86], [69, 92], '#ff8a3c');
    r.rect(42, 40, 13, 30, S[1]); r.rect(42, 40, 3, 30, S[0]); r.rect(51, 40, 4, 30, S[2]); r.ell(48, 70, 11, 5, S[2]); r.ell(48, 69, 9, 3.6, S[0]);
    r.blob(48, 40, 24, 10, S); r.blob(48, 37, 20, 7, ['#3f9fe0', '#6fd3fa', '#a6efff']);
    r.blob(48, 24, 8, 8, S); for (const [a, b, c] of [[41, 40, 46], [50, 56, 55]]) r.tri([a, 20], [b, 9], [c, 17], S[1]); r.rect(44, 22, 2, 3, '#3a3f73'); r.rect(51, 22, 2, 3, '#3a3f73'); r.rect(47, 26, 3, 2, '#ff8a9c'); r.blob(48, 33, 6, 4, S);
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const x = 48 + s * (22 + i * .9), y = 40 + i * 2.6; r.rect(x - 1, y, 3, 3, i % 3 ? '#a6efff' : '#fff'); } for (const x of [38, 58]) r.line(x, 44, x, 62, '#c3f5ff', 2);
  },
  tower(r) {
    const C = ['#ffd6e6', '#ff96bd', '#e8588f', '#a82f6c'], K = ['#fff0c8', '#f0c98a', '#c9955a'];
    const post = (x, y, h) => { r.rect(x, y, 12, h, K[1]); r.rect(x, y, 2, h, K[0]); r.rect(x + 9, y, 3, h, K[2]); for (let k = y + 1; k < y + h; k += 3) r.line(x, k + 1, x + 11, k, '#d9ab6b'); };
    const pad = (x, y, w, h) => { r.blob(x, y + 5, w, h, C.slice(1)); r.blob(x, y, w, h, C.slice(0, 3)); r.ell(x, y, w - 4, h - 3, '#ffc4da'); for (let i = 0; i < w; i += 5) r.px(x - w / 2 + i, y - 1 + i % 3, '#fff'); };
    r.bev(2, 76, 92, 20, [C[0], C[1], C[2]]); r.rect(2, 96, 92, 11, C[2]); r.rect(2, 96, 92, 2, C[0]); r.rect(2, 105, 92, 2, C[3]); for (let i = 0; i < 40; i++) r.px(4 + rnd(i, 1) * 88, 78 + rnd(i, 2) * 17, i % 2 ? '#ffd6e6' : '#ff7aaa');
    post(14, 46, 38); post(70, 34, 50); post(42, 14, 34);
    // playhouse in the middle
    r.bev(30, 50, 37, 42, C); r.rect(30, 50, 37, 42, C[1]); r.rect(30, 50, 3, 42, C[0]); r.rect(63, 50, 4, 42, C[2]); r.blob(48, 72, 11, 13, ['#4a1c5c', '#5c2a70']); r.rect(37, 72, 23, 18, '#4a1c5c'); r.rect(43, 74, 4, 5, '#e6ff6b'); r.rect(51, 74, 4, 5, '#e6ff6b'); r.rect(45, 75, 1, 4, '#1d1536'); r.rect(53, 75, 1, 4, '#1d1536'); r.art(44, 53, ['.x.x.x.', '.......', '..xxx..', '.xxxxx.', '.xx.xx.'], { x: '#fff' });
    pad(48, 47, 24, 8); pad(20, 44, 17, 8); pad(76, 32, 17, 8); pad(48, 13, 20, 9);
    r.line(82, 42, 82, 54, '#7a4f9c'); r.blob(82, 58, 4.4, 4.4, ['#fff6b0', '#ffcf3f', '#e08a24']); r.line(14, 54, 12, 64, '#7a4f9c'); r.blob(12, 68, 4, 4, ['#c3f5ff', '#57bdf0', '#2f6fc9']);
    r.blob(48, 9, 9, 4, ['#fff', '#ffe9f2', '#f5bcd3']);
  },
};
const HLINE = { stove: '#1c2a5c', chair: '#1d1a5c', bed: '#5c1f3e', fountain: '#2c3570', tower: '#5c1450' };
export const hero = kind => memo('h' + kind, () => { const r = new Pix(96, 108); HERO[kind](r); return r.outline(HLINE[kind]).canvas(); });

// 9-slice frames for the interface
export const frame = kind => {
  const r = new Pix(24, 24), [line, l, m, d, fill, lo] = { gold: ['#4d2a12', '#fff0a8', '#ffc23f', '#c97a24', '#fff6e0', '#fff6e0'], btn: ['#4d2a12', '#ffffff', '#ffe9b8', '#e0ac62', '#ffdf96', '#f7c566'], go: ['#5c0f36', '#ffc4cb', '#ff5a7c', '#a81848', '#f03a62', '#d92a58'], tray: ['#4d2a12', '#c97a24', '#a85f28', '#ffd670', '#7a3f2a', '#693322'], slot: ['#4d2a12', '#ffffff', '#ffc23f', '#c97a24', '#ffe9b8', '#ffd98a'] }[kind];
  r.rect(0, 0, 24, 24, line); r.rect(1, 1, 22, 22, m); r.rect(1, 1, 22, 1, l); r.rect(1, 1, 1, 22, l); r.rect(1, 22, 22, 1, d); r.rect(22, 1, 1, 22, d); r.rect(3, 3, 18, 18, d); r.rect(4, 4, 17, 17, fill); r.rect(4, 18, 16, 2, lo); r.rect(4, 20, 17, 1, l);
  for (const [x, y] of [[0, 0], [1, 0], [0, 1], [23, 0], [22, 0], [23, 1], [0, 23], [1, 23], [0, 22], [23, 23], [22, 23], [23, 22]]) r.d[y * 24 + x] = null;
  for (const [x, y] of [[1, 1], [22, 1], [1, 22], [22, 22]]) r.d[y * 24 + x] = line;
  for (const [x, y] of [[4, 4], [20, 4], [4, 20], [20, 20]]) r.d[y * 24 + x] = m;
  return r.canvas().toDataURL();
};
export const blanket = () => { const r = new Pix(78, 66); r.rect(0, 0, 78, 66, '#ffe0d8'); for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const x = i * 13 + (j % 2) * 6 + 3, y = j * 11 + 5; const k = (i + j * 2) % 3; for (const o of [0, -78, 78]) if (k === 1) { r.rect(x - 1 + o, y, 4, 2, '#ffe09a'); r.rect(x + o, y - 1, 2, 4, '#ffe09a'); r.px(x + o, y, '#fff'); } else rose(r, x + o, y, k ? ['#ffd6cf', '#ffc0b8', '#f5a3a3'] : ['#ffcac2', '#ffaea8', '#ee9095'], '#d3e3c0'); } return r.canvas().toDataURL(); };
