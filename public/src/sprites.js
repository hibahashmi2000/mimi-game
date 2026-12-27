// Pixel art drawn in code. Pix is a tiny pixel canvas; every shape lands on whole pixels.
export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); this.only = false; }
  px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; if (!this.only || this.d[i]) this.d[i] = c; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); }
  ell(cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / (rx + .3)) ** 2 + ((y - cy) / (ry + .3)) ** 2 <= 1) this.px(x, y, c); }
  line(x0, y0, x1, y1, c, t = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; t > 1 ? this.rect(Math.round(x - t / 2), Math.round(y - t / 2), t, t, c) : this.px(x, y, c); } }
  tri(a, b, c, col) {
    const s = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const k = [s(a, b, x, y), s(b, c, x, y), s(c, a, x, y)]; if (k.every(v => v >= 0) || k.every(v => v <= 0)) this.px(x, y, col); }
  }
  paint(f) { this.only = true; f(); this.only = false; }
  outline(c) { const o = [...this.d]; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!o[y * this.w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < this.w && y + b >= 0 && y + b < this.h && o[(y + b) * this.w + x + a])) this.d[y * this.w + x] = c; return this; }
  canvas(flip) { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; const g = c.getContext('2d'); this.d.forEach((v, i) => { if (v) { g.fillStyle = v; const x = i % this.w; g.fillRect(flip ? this.w - 1 - x : x, Math.floor(i / this.w), 1, 1); } }); return c; }
}
const cache = new Map();
const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

const M = { line: '#2f2833', dark: '#5f5a66', base: '#8f8a93', soft: '#aca6a8', cream: '#c9b9a2', pale: '#e6dccd', pink: '#eba3a6', eye: '#b9c65a', pupil: '#1f1a24', nose: '#b0626a', white: '#ffffff' };

function tail(r, pts, puff) {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) for (let k = 0; k <= 5; k++) {
    const t = (i + k / 5) / n, x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k / 5, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k / 5;
    const s = 1.3 + t * 2.3 + (puff ? 1.7 : 0);
    r.ell(x, y, s, s, t > .78 ? M.soft : t > .5 ? M.base : M.dark);
    if (t > .5) { r.px(x - s - .6, y - 1, M.soft); r.px(x + s + .6, y + 1, M.soft); }
  }
}
function ear(r, a, tip, b, inner) { r.tri(a, tip, b, M.base); if (inner) { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; r.tri([a[0] + (mx - a[0]) * .5, my], [tip[0] + (mx - tip[0]) * .25, tip[1] + 3], [b[0] + (mx - b[0]) * .5, my], M.pink); } }
const eye = (r, x, y, w, look = 0) => { r.rect(x, y, w, 5, M.eye); r.px(x, y, M.base); r.px(x + w - 1, y, M.base); r.rect(x + 1 + look, y + 1, w - 2, 4, M.pupil); r.px(x + 1 + look, y + 1, M.white); };

// dir: up | down | side. f: walk frame 0-3. sway: 0-2. mood: calm | puff | blink
function mimi(dir, f, sway, mood) {
  const r = new Pix(48, 44), puff = mood === 'puff', s = [0, 1, 0, -1][f], bob = f % 2, sw = sway - 1;
  if (dir === 'side') {
    tail(r, puff ? [[13, 29], [8, 24], [7, 17], [8, 10]] : [[13, 29], [7, 27], [5, 21], [7 + sw * 2, 14]], puff);
    for (const [x, o, c] of [[17, -s, M.dark], [30, s, M.dark], [14, s, M.soft], [27, -s, M.soft]]) { r.rect(x + o * 2, 32, 4, 7, c); r.rect(x + o * 2, 38, 5, 2, M.pale); }
    r.ell(21, 29 - bob, 11, 6, M.base);
    r.paint(() => {
      r.ell(21, 34 - bob, 9, 2.4, M.cream); r.ell(23, 28 - bob, 2.2, 3.5, M.cream); r.ell(17, 30 - bob, 1.6, 3, M.soft);
      for (const x of [12, 15, 19, 26]) r.line(x, 23 - bob, x - 1, 28 - bob, M.dark, x < 16 ? 2 : 1);
      r.line(13, 34, 17, 34, M.dark); r.line(13, 36, 17, 36, M.dark); r.line(27, 35, 31, 35, M.dark);
    });
    const y = 18 - bob;
    ear(r, [24, y - 4], [24, y - 15], [31, y - 7], true); ear(r, [33, y - 7], [38, y - 14], [39, y - 3], false);
    r.ell(32, y, 9, 7.5, M.base);
    r.paint(() => { r.ell(38, y + 4, 4, 3, M.pale); r.ell(35, y - 4, 2.5, 1, M.cream); for (const x of [30, 33]) r.line(x, y - 8, x, y - 5, M.dark); r.line(24, y + 1, 27, y + 2, M.dark); r.line(25, y + 4, 28, y + 4, M.dark); });
    mood === 'blink' ? r.line(33, y + 1, 36, y + 1, M.pupil) : eye(r, 33, y - 2, 4, 1);
    r.rect(41, y + 2, 2, 1, M.nose);
    r.outline(M.line); r.line(38, y + 5, 45, y + 6, M.white); r.line(38, y + 4, 45, y + 3, M.white);
  } else {
    const back = dir === 'up', y = 17 - bob, legs = () => { for (const [x, o] of [[17, s], [27, -s]]) { r.rect(x, 33, 5, 5 + o, M.soft); r.rect(x, 37 + o, 5, 2, M.pale); r.rect(x, 34, 5, 1, M.dark); } };
    const head = () => {
      ear(r, [13, y - 2], [12, y - 14], [21, y - 7], !back); ear(r, [35, y - 2], [36, y - 14], [27, y - 7], !back);
      r.ell(24, y, 11.5, 8.5, M.base);
      r.paint(() => {
        for (const x of [21, 24, 27]) r.line(x, y - 9, x, y - (x === 24 ? 4 : 5), M.dark);
        if (back) { r.ell(24, y + 5, 6, 3, M.dark); r.ell(24, y + 1, 3, 2, M.soft); return; }
        r.ell(18, y - 4, 2.5, 1, M.cream); r.ell(30, y - 4, 2.5, 1, M.cream); r.ell(24, y + 5, 5, 3.4, M.pale);
        for (const [a, b] of [[12, 15], [36, 33]]) { r.line(a, y + 2, b, y + 2, M.dark); r.line(a, y + 5, b, y + 5, M.dark); }
      });
      if (back) return;
      if (mood === 'blink') { r.line(16, y, 19, y, M.pupil); r.line(28, y, 31, y, M.pupil); } else { eye(r, 16, y - 3, 5); eye(r, 27, y - 3, 5); }
      r.rect(23, y + 3, 3, 1, M.nose); r.px(24, y + 4, M.nose); if (puff) r.rect(23, y + 6, 3, 2, M.nose); else { r.px(23, y + 6, M.dark); r.px(25, y + 6, M.dark); }
    };
    const body = () => { r.ell(24, 29 - bob, 8, 7, M.base); r.paint(() => { if (back) { r.ell(20, 29, 2, 4, M.cream); for (const k of [26, 29, 32]) r.line(19, k - bob, 29, k - bob, M.dark); } else { r.ell(24, 31 - bob, 4, 5, M.cream); for (const k of [27, 30]) { r.line(16, k, 20, k + 1, M.dark); r.line(32, k, 28, k + 1, M.dark); } } }); };
    if (back) { legs(); head(); body(); r.paint(() => r.ell(26, 20, 6, 8, M.dark)); tail(r, puff ? [[24, 33], [24, 27], [25, 20], [24, 13]] : [[24, 33], [25, 28], [27 + sw, 23], [26 + sw * 3, 17]], puff); }
    else { tail(r, puff ? [[31, 32], [38, 29], [40, 21], [40, 12]] : [[31, 33], [38, 32], [41, 26], [40 + sw * 2, 19]], puff); legs(); body(); head(); }
    r.outline(M.line);
    if (!back) for (const [a, b] of [[14, 6], [34, 42]]) { r.line(a, y + 4, b, y + 3, M.white); r.line(a, y + 6, b, y + 7, M.white); }
  }
  return r;
}
export const mimiSprite = (dir, f, sway, mood) => memo(`m${dir}${f}${sway}${mood}`, () => mimi(dir === 'left' || dir === 'right' ? 'side' : dir, f, sway, mood).canvas(dir === 'left'));

const DOGS = {
  bulldog: { line: '#3a2420', a: '#d9985a', b: '#fff3df', c: '#b5743d', collar: '#d8364a' },
  dachshund: { line: '#2b1816', a: '#8a4a2c', b: '#d99a5b', c: '#5b2d1e', collar: '#2f9fb0' },
  puppy: { line: '#4a3328', a: '#fbf1e0', b: '#ffffff', c: '#e2a552', collar: '#7a5bd0' },
};
function dog(kind, dir, f, mood) {
  const p = DOGS[kind], r = new Pix(48, 44), s = [0, 1, 0, -1][f], bob = f % 2, long = kind === 'dachshund', small = kind === 'puppy', out = mood === 'out';
  const eyes = (list, y) => { for (const x of list) if (out) { r.line(x, y, x + 2, y + 2, p.line); r.line(x + 2, y, x, y + 2, p.line); } else { r.rect(x, y, 3, 3, p.line); r.px(x, y, '#fff'); } };
  if (dir === 'side') {
    const x0 = long ? 3 : small ? 12 : 8, top = long ? 29 : 27, leg = long ? 35 : 33, y = (long ? 22 : small ? 21 : 20) - bob;
    r.line(x0 + 2, top, x0 - 2, top - 7 - (f % 2) * 2, p.a, 2);
    for (const [x, o, c] of [[x0 + 5, -s, p.c], [31, s, p.c], [x0 + 2, s, p.a], [28, -s, p.a]]) { r.rect(x + o * 2, leg, 5, 39 - leg, c); r.rect(x + o * 2, 38, 6, 2, p.b); }
    r.ell((x0 + 32) / 2, top + 2 - bob, (32 - x0) / 2 + 1, long ? 4.5 : 6.5, p.a);
    r.paint(() => { r.ell((x0 + 32) / 2, top + 7 - bob, 10, 2, p.b); if (small) r.ell(17, 27, 4, 3, p.c); });
    r.ell(33, y, small ? 7.5 : 8.5, kind === 'bulldog' ? 8 : 6.5, p.a);
    r.ell(long ? 41 : 39, y + 3, long ? 5 : 4, kind === 'bulldog' ? 4 : 2.6, p.b); r.rect(long ? 44 : 41, y, 3, 2, p.line);
    if (kind === 'bulldog') { r.tri([28, y - 5], [27, y - 11], [33, y - 7], p.c); r.rect(40, y + 3, 1, 2, '#fff'); r.line(36, y + 5, 42, y + 5, p.c); } else { r.ell(29, y + 2, 3, 6, p.c); r.line(40, y + 5, 44, y + 5, p.line); }
    r.line(27, y + 8, 34, y + 8, p.collar, 2); eyes([35], y - 2);
    if (mood === 'pant') r.rect(39, y + 6, 3, 4, '#f0707c');
  } else {
    const back = dir === 'up', w = small ? 9.5 : 11, y = (small ? 20 : long ? 21 : 18) - bob;
    for (const [x, o] of [[16, s], [27, -s]]) { r.rect(x, 33, 5, 5 + o, p.a); r.rect(x, 37 + o, 5, 2, p.b); }
    r.ell(24, 30 - bob, small ? 7 : 9, 6.5, p.a); if (!back) r.paint(() => r.ell(24, 32, 5, 5, p.b));
    r.line(18, 28, 30, 28, p.collar, 2);
    r.ell(24, y, w, kind === 'bulldog' ? 9 : 7.5, p.a);
    if (kind === 'bulldog') { r.tri([13, y - 3], [12, y - 9], [20, y - 8], p.c); r.tri([35, y - 3], [36, y - 9], [28, y - 8], p.c); } else { r.ell(24 - w, y + 1, 3, 6.5, p.c); r.ell(24 + w, y + 1, 3, 6.5, p.c); }
    if (back) { r.line(24, 33, 24 + s * 3, 24, p.c, 3); } else {
      r.paint(() => { if (kind === 'bulldog') r.rect(22, y - 9, 5, 10, p.b); if (small) r.ell(30, y - 2, 4, 4, p.c); });
      r.ell(24, y + 4, kind === 'bulldog' ? 7.5 : 5, kind === 'bulldog' ? 4 : 3.4, p.b); r.rect(22, y + 1, 5, 2, p.line); r.px(24, y + 3, p.line); r.line(21, y + 5, 27, y + 5, p.line);
      if (kind === 'bulldog') { r.rect(19, y + 4, 2, 2, '#fff'); r.rect(28, y + 4, 2, 2, '#fff'); r.line(16, y - 5, 20, y - 4, p.line); r.line(32, y - 5, 28, y - 4, p.line); }
      eyes([17, 29], y - 2); if (mood === 'pant') r.rect(23, y + 6, 3, 5, '#f0707c');
    }
  }
  return r.outline(p.line);
}
export const dogSprite = (kind, dir, f, mood) => memo(`d${kind}${dir}${f}${mood}`, () => dog(kind, dir === 'left' || dir === 'right' ? 'side' : dir, f, mood).canvas(dir === 'left'));

export const mouseSprite = (flip, f, tired) => memo(`mouse${flip}${f}${tired}`, () => {
  const r = new Pix(24, 20), a = '#f2e4d8', b = '#d3b9ad', l = '#5a3b44';
  r.line(6, 14, 1, 12 - f, '#e68d96'); r.ell(11, 12, 6, 4.5, a); r.paint(() => r.ell(9, 15, 6, 1.6, b)); r.ell(17, 12, 3.5, 3, a);
  r.ell(13, 7, 2.8, 2.8, b); r.ell(13, 7, 1.4, 1.4, '#f0a3a8'); r.rect(8 + f, 16, 3, 2, '#e68d96'); r.rect(14 - f, 16, 3, 2, '#e68d96');
  tired ? r.line(16, 11, 18, 11, l) : r.rect(17, 10, 2, 2, l); r.px(21, 12, '#e0606e'); r.outline(l);
  if (tired) { r.rect(20, 3, 2, 3, '#7fd0ee'); }
  return r.canvas(flip);
});
export const flySprite = (hue, f) => memo(`fly${hue}${f}`, () => {
  const [a, b] = [['#ff8a5c', '#ffd27a'], ['#6f8df5', '#bcd3ff'], ['#e763a4', '#ffc0dc']][hue], r = new Pix(22, 18), w = f ? 2.6 : 5;
  for (const s of [-1, 1]) { r.ell(11 + s * (w + .5), 6, w, 4.5, a); r.ell(11 + s * w, 12, w * .7, 3, a); r.ell(11 + s * (w + 1), 6, w * .45, 1.8, b); }
  r.rect(10, 4, 2, 11, '#3a2430'); r.px(8, 2, '#3a2430'); r.px(13, 2, '#3a2430'); return r.outline('#3a2430').canvas();
});

const ITEMS = {
  fish: r => { r.tri([3, 5], [3, 15], [9, 10], '#3f9fc4'); r.ell(13, 10, 6.5, 4, '#62c4e0'); r.paint(() => r.ell(13, 13, 6, 1.6, '#d8f4f7')); r.line(10, 8, 10, 12, '#3f9fc4'); r.rect(16, 8, 2, 2, '#20333f'); },
  nip: r => { r.line(11, 18, 11, 9, '#3d8b45', 2); for (const [x, y] of [[6, 12], [16, 12], [7, 7], [15, 7], [11, 4]]) r.ell(x, y, 3, 2.4, '#5fc05c'); for (const [x, y] of [[11, 3], [6, 6], [15, 6]]) r.rect(x, y, 2, 2, '#b98af0'); },
  box: r => { r.rect(2, 8, 18, 11, '#c98f55'); r.rect(4, 6, 14, 5, '#7b4c2b'); r.tri([0, 11], [4, 5], [5, 10], '#e0ac70'); r.tri([21, 11], [17, 5], [16, 10], '#e0ac70'); r.rect(2, 11, 18, 2, '#e0ac70'); r.rect(9, 13, 4, 5, '#ecd2a0'); },
  roses: r => { r.rect(8, 12, 6, 8, '#a9d8de'); r.line(9, 13, 9, 18, '#e8fbfb'); for (const [x, y, c] of [[6, 8, '#f3a9a5'], [11, 5, '#c22a45'], [16, 8, '#f3a9a5'], [11, 10, '#f7c4b8'], [15, 4, '#c22a45'], [6, 4, '#f7c4b8']]) { r.ell(x, y, 2.6, 2.4, c); r.px(x, y, '#8e2038'); } r.px(8, 11, '#4f8a4a'); r.px(14, 11, '#4f8a4a'); },
  coffee: r => { r.rect(4, 4, 14, 5, '#cfd2d6'); r.rect(5, 2, 8, 2, '#3b3a40'); r.rect(4, 9, 4, 10, '#a9adb3'); r.rect(8, 9, 10, 3, '#55565d'); r.rect(4, 18, 14, 2, '#cfd2d6'); r.rect(11, 13, 5, 5, '#eef0f2'); r.rect(14, 5, 2, 2, '#e35b5b'); },
  books: r => { r.rect(3, 15, 16, 4, '#e0475f'); r.rect(5, 11, 14, 4, '#2d3f6b'); r.rect(4, 7, 13, 4, '#5fa39b'); for (const y of [16, 12, 8]) r.rect(15, y, 4, 2, '#f7ecd8'); },
  tissue: r => { r.tri([7, 9], [6, 0], [14, 9], '#fff'); r.tri([9, 9], [16, 1], [15, 9], '#e8e6ee'); r.rect(2, 9, 18, 10, '#4b3f8f'); r.rect(2, 9, 18, 2, '#74c05a'); for (const [x, y] of [[6, 14], [12, 15], [17, 13]]) r.ell(x, y, 2, 2, '#d5e56f'); },
  soap: r => { r.rect(8, 1, 6, 2, '#c98768'); r.rect(10, 3, 2, 3, '#a86449'); r.rect(8, 6, 6, 2, '#c98768'); r.rect(6, 8, 10, 11, '#eaf4f6'); for (const [x, y] of [[7, 17], [9, 14], [12, 16], [14, 12], [8, 10]]) r.ell(x, y, 1, 1, '#2f7f95'); r.rect(11, 12, 2, 2, '#f0b04f'); },
  bottle: r => { r.rect(6, 1, 10, 6, '#f0cc55'); r.rect(5, 3, 8, 2, '#fbf0c4'); r.rect(6, 7, 10, 13, '#f8e08a'); r.rect(8, 10, 2, 7, '#e9cb6a'); },
  yarn: r => { r.ell(11, 11, 7, 7, '#e9405f'); r.paint(() => { for (const k of [-4, 0, 4]) r.line(5, 11 + k, 17, 8 + k, '#ff8f9f'); r.line(8, 4, 14, 18, '#b52646'); }); },
  heart: r => { r.ell(7, 8, 4, 4, '#f0506a'); r.ell(15, 8, 4, 4, '#f0506a'); r.tri([3, 10], [19, 10], [11, 18], '#f0506a'); r.rect(5, 6, 2, 2, '#ffd3d8'); },
};
export const item = k => memo('i' + k, () => { const r = new Pix(23, 22); ITEMS[k](r); return r.outline('#3a2430').canvas(); });

// Title picture: Mimi on the coffee table, from the photo. sw: tail tip 0-3, look: open | blink
export const mimiSitting = (sw, look) => memo(`sit${sw}${look}`, () => {
  const r = new Pix(120, 116), X = 78, k = [0, 2, 3, 2][sw];
  // tail along the table top, plume over the edge
  for (let i = 0; i <= 40; i++) { const t = i / 40, x = 60 - t * 38, y = 88 + (t > .72 ? (t - .72) * 52 : 0), s = 3.4 + t * 4.4; r.ell(x - (t > .72 ? k * (t - .7) * 3 : 0), y, s, s, t > .86 ? M.soft : t > .45 ? M.base : M.dark); }
  for (let i = 0; i < 9; i++) r.line(16 + i * 2 - k, 103, 11 + i * 3.2 - k * 1.6, 114 - Math.abs(i - 4), i % 2 ? M.soft : M.base, 2);
  r.ell(X - 12, 72, 20, 23, M.base); r.ell(X - 2, 56, 14, 18, M.base); r.ell(X + 2, 80, 12, 13, M.base); // body
  r.paint(() => {
    for (const [x, y, a, b, c] of [[60, 72, 3, 11, M.dark], [67, 68, 3, 9, M.cream], [73, 76, 3, 10, M.soft], [80, 70, 3, 8, M.cream], [66, 86, 7, 3, M.cream]]) r.ell(x, y, a, b, c);
    for (const [a, b, c, d] of [[56, 58, 63, 53], [54, 65, 60, 61], [69, 52, 72, 60], [77, 60, 79, 70], [84, 58, 90, 56], [84, 63, 90, 61], [85, 68, 90, 67], [70, 82, 76, 88]]) r.line(a, b, c, d, M.dark, 2);
  });
  r.ell(X, 91, 9, 3.4, M.soft); r.ell(X + 9, 90, 7, 3.6, M.pale); for (const x of [X + 8, X + 12]) r.line(x, 90, x, 93, M.dark);
  const y = 34;
  ear(r, [63, y - 3], [62, y - 27], [79, y - 12], true); ear(r, [103, y - 4], [106, y - 28], [88, y - 12], true);
  r.ell(83, y, 21, 17, M.base);
  r.paint(() => {
    for (const x of [77, 83, 89]) r.line(x, y - 18, x + (x - 83) * .2, y - (x === 83 ? 8 : 10), M.dark, 2);
    r.ell(73, y - 8, 5, 2, M.cream); r.ell(94, y - 8, 5, 2, M.cream); r.ell(84, y + 10, 9, 6, M.pale); r.ell(84, y + 1, 2, 5, M.soft);
    for (const [a, b] of [[62, 68], [104, 98]]) for (const o of [4, 9]) r.line(a, y + o - 1, b, y + o, M.dark, 2);
  });
  for (const x of [73, 94]) if (look === 'blink') r.line(x - 4, y + 1, x + 4, y + 1, M.pupil, 2); else { r.ell(x, y, 5.4, 5.6, M.line); r.ell(x, y, 4.4, 4.6, M.eye); r.ell(x, y, 2.9, 3.6, M.pupil); r.rect(x - 2, y - 3, 2, 2, M.white); }
  r.rect(81, y + 7, 6, 2, M.nose); r.rect(82, y + 9, 4, 1, M.nose); r.line(84, y + 10, 84, y + 12, M.dark); r.line(80, y + 12, 83, y + 13, M.dark); r.line(85, y + 13, 88, y + 12, M.dark);
  r.outline(M.line);
  for (const [a, b, c] of [[76, 54, 9], [76, 55, 14], [92, 115, 9], [92, 114, 14]]) r.line(a, y + 10, b, y + c, M.white);
  return r.canvas();
});
