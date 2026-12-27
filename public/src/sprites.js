// Characters and items. Characters stand on one 32 px tile: sprites are 48 x 56, tile spans x 8-40, feet at y 50.
import { Pix, memo } from './pix.js';

const G = ['#e6e3ea', '#c0bcc8', '#9994a5', '#716b80'], TAIL = ['#dad6df', '#aeaab8', '#858092', '#5f596e'], CR = ['#fff1d6', '#f6d9ae', '#dfb184'];
const M = { line: '#2c2140', stripe: '#5f586f', pink: '#ff9fae', pinkD: '#d9657f', eye: '#d6f25c', eyeD: '#8fc33a', pupil: '#1d1536', nose: '#e8607c', white: '#ffffff' };

function plume(r, pts, puff) {
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) for (let k = 0; k <= 4; k++) {
    const t = (i + k / 4) / n, x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k / 4, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k / 4, s = 1.4 + t * 2.6 + (puff ? 1.6 : 0);
    r.blob(x, y, s, s, t > .6 ? TAIL.slice(0, 3) : TAIL.slice(1));
  }
  const [x, y] = pts[n], s = puff ? 5.6 : 4; // fluffy tip
  for (const [a, b] of [[-s, -1], [-s + 1, -s + 1], [0, -s - 1], [s - 1, -s + 1], [s, 0]]) { r.px(x + a, y + b, TAIL[1]); r.px(x + a * .7, y + b * .7, TAIL[0]); }
}
function catEar(r, a, tip, b, inner) {
  r.tri(a, tip, b, G[2]); r.line(a[0], a[1], tip[0], tip[1], G[0]);
  if (inner) { const k = (p, t) => [p[0] + (tip[0] - p[0]) * t, p[1] + (tip[1] - p[1]) * t], mx = (a[0] + b[0]) / 2; r.tri([a[0] + (mx - a[0]) * .45, a[1]], k([mx, a[1]], .72), [b[0] + (mx - b[0]) * .45, b[1]], M.pink); r.line(b[0] + (mx - b[0]) * .55, b[1], ...k([mx, a[1]], .6), M.pinkD); }
}
function catEye(r, x, y, w = 5) { r.rect(x, y, w, 6, M.pupil); r.rect(x, y + 1, w, 4, M.eye); r.rect(x, y + 4, w, 1, M.eyeD); r.rect(x + 1, y + 1, w - 2, 4, M.pupil); r.rect(x + 1, y + 1, 2, 2, M.white); r.px(x + w - 2, y + 4, M.eye); }

function mimi(dir, f, sway, mood) {
  const r = new Pix(48, 56), puff = mood === 'puff', s = [0, 1, 0, -1][f], bob = f % 2, sw = sway - 1;
  if (dir === 'side') {
    plume(r, puff ? [[15, 41], [12, 36], [12, 30], [13, 23]] : [[15, 42], [11, 39], [11, 33], [13 + sw, 27]], puff);
    for (const [x, o, c] of [[18, -s, G[3]], [29, s, G[3]], [15, s, G[1]], [26, -s, G[1]]]) { r.rect(x + o * 2, 44, 4, 5, c); r.rect(x + o * 2, 48, 5, 2, CR[0]); r.px(x + o * 2 + 3, 49, CR[2]); }
    r.blob(22, 41 - bob, 9, 5.5, G);
    r.paint(() => { r.blob(22, 45 - bob, 6, 2, CR); r.blob(24, 40 - bob, 1.6, 3, CR); for (const x of [15, 18, 21]) r.line(x, 35 - bob, x - 1, 39 - bob, M.stripe); r.line(15, 46, 18, 46, M.stripe); r.line(26, 46, 29, 46, M.stripe); });
    const y = 29 - bob;
    catEar(r, [20, y - 3], [20, y - 15], [27, y - 7], true); catEar(r, [30, y - 6], [35, y - 15], [36, y - 2], false);
    r.blob(28, y, 9.5, 8.5, G);
    r.paint(() => { r.blob(33, y + 4, 5, 3.5, CR); r.rect(30, y - 5, 4, 1, CR[1]); for (const x of [25, 28]) r.line(x, y - 9, x, y - 5, M.stripe); for (const k of [1, 4]) r.line(19, y + k, 23, y + k + 1, M.stripe); r.px(26, y + 5, M.pink); r.px(27, y + 5, M.pink); });
    if (mood === 'blink') r.line(29, y + 1, 32, y + 1, M.pupil); else catEye(r, 29, y - 3, 4);
    r.rect(36, y + 1, 2, 2, M.nose); r.line(34, y + 5, 36, y + 5, M.line);
    r.outline(M.line); r.line(34, y + 3, 41, y + 4, M.white); r.line(34, y + 2, 41, y + 1, M.white);
    return r;
  }
  const back = dir === 'up', y = 28 - bob;
  const legs = () => { for (const [x, o] of [[17, s], [26, -s]]) { r.rect(x, 44, 5, 4 + o, G[1]); r.rect(x + 4, 44, 1, 4 + o, G[3]); r.rect(x, 45, 5, 1, M.stripe); r.rect(x, 47 + o, 5, 3, CR[0]); r.px(x + 1, 49 + o, CR[2]); r.px(x + 3, 49 + o, CR[2]); } };
  const head = () => {
    catEar(r, [13, y - 3], [12, y - 16], [21, y - 8], !back); catEar(r, [35, y - 3], [36, y - 16], [27, y - 8], !back);
    r.blob(24, y, 12, 9, G);
    r.paint(() => {
      for (const x of [21, 24, 27]) r.line(x, y - 10, x, y - (x === 24 ? 4 : 6), M.stripe);
      if (back) { r.line(17, y - 3, 17, y + 2, M.stripe); r.line(31, y - 3, 31, y + 2, M.stripe); r.blob(24, y + 5, 6, 3, G.slice(2)); return; }
      r.rect(16, y - 5, 4, 1, CR[1]); r.rect(29, y - 5, 4, 1, CR[1]); r.blob(24, y + 5, 5.5, 3.6, CR); r.rect(23, y - 1, 3, 3, G[0]);
      for (const k of [2, 5]) { r.line(12, y + k, 14, y + k, M.stripe); r.line(36, y + k, 34, y + k, M.stripe); }
      r.rect(15, y + 4, 3, 1, M.pink); r.rect(31, y + 4, 3, 1, M.pink);
    });
    if (back) return;
    if (mood === 'blink') for (const x of [16, 28]) { r.line(x, y + 1, x + 4, y + 1, M.pupil); r.px(x, y, M.pupil); r.px(x + 4, y, M.pupil); } else { catEye(r, 16, y - 3); catEye(r, 28, y - 3); }
    r.rect(23, y + 3, 3, 1, M.nose); r.px(24, y + 4, M.nose);
    if (puff) { r.rect(23, y + 6, 3, 2, M.line); r.rect(23, y + 7, 3, 1, M.nose); } else { r.px(22, y + 6, M.line); r.px(23, y + 7, M.line); r.px(24, y + 6, M.line); r.px(25, y + 7, M.line); r.px(26, y + 6, M.line); }
  };
  const body = () => { r.blob(24, 41 - bob, 7.5, 6, G); r.paint(() => { if (back) for (const k of [38, 41, 44]) r.line(18, k - bob, 30, k - bob, M.stripe); else { r.blob(24, 42 - bob, 3.6, 4.5, CR); for (const k of [39, 42]) { r.line(17, k, 19, k + 1, M.stripe); r.line(31, k, 29, k + 1, M.stripe); } } }); };
  if (back) { legs(); head(); body(); r.outline(M.line); const t = new Pix(48, 56); plume(t, puff ? [[24, 45], [24, 38], [25, 31], [24, 24]] : [[24, 45], [25, 40], [27 + sw, 35], [26 + sw * 2, 30]], puff); r.stamp(t.outline(M.line), 0, 0); return r; }
  plume(r, puff ? [[30, 44], [35, 40], [36, 33], [36, 26]] : [[30, 45], [35, 43], [37, 38], [36 + sw, 33]], puff); legs(); body(); head();
  r.outline(M.line);
  for (const [a, b] of [[16, 8], [32, 40]]) { r.line(a, y + 4, b, y + 3, M.white); r.line(a, y + 6, b, y + 7, M.white); }
  return r;
}
export const mimiSprite = (dir, f, sway, mood) => memo(`m${dir}${f}${sway}${mood}`, () => mimi(dir === 'left' || dir === 'right' ? 'side' : dir, f, sway, mood).canvas(dir === 'left'));

const DOGS = {
  bulldog: { line: '#4a1c2c', a: ['#ffdf9e', '#ffb452', '#ee8432', '#b85426'], b: ['#ffffff', '#fff0d8', '#eac59c'], c: ['#e98a4a', '#b85426', '#8a3522'], collar: ['#ff7a8a', '#e6304f', '#9c1a3e'], stud: '#ffe66b' },
  dachshund: { line: '#32122a', a: ['#d98a58', '#b05a38', '#87392c', '#5c2229'], b: ['#ffd79a', '#f2a65a', '#c8743c'], c: ['#87392c', '#642634', '#451a2c'], collar: ['#8ff0e6', '#2fc2c4', '#187c92'], stud: '#ffe66b' },
  puppy: { line: '#4a2a4c', a: ['#ffffff', '#fdf3ec', '#e9d3dc', '#bfa3bd'], b: ['#ffffff', '#fff8f2', '#ecd9e0'], c: ['#ffd76e', '#f7ae3c', '#cc7a2a'], collar: ['#a5b6ff', '#5b74f0', '#3a41b0'], stud: '#ffe66b' },
};
function dogEyes(r, xs, y, out, line, angry) {
  for (const [i, x] of xs.entries()) {
    if (out) { for (let k = 0; k < 4; k++) { r.px(x + k, y + k, line); r.px(x + 3 - k, y + k, line); } continue; }
    r.rect(x, y, 4, 5, line); r.rect(x, y, 2, 2, '#fff'); r.px(x + 3, y + 4, '#8a5a6a');
    if (angry) { r.line(x - 1, y - (i ? 1 : 3), x + 4, y - (i ? 3 : 1), line, 2); }
  }
}
function dog(kind, dir, f, mood) {
  const p = DOGS[kind], r = new Pix(48, 56), s = [0, 1, 0, -1][f], bob = f % 2, bull = kind === 'bulldog', long = kind === 'dachshund', out = mood === 'out', pant = mood === 'pant';
  const collar = (x, y, w) => { r.rect(x, y, w, 1, p.collar[0]); r.rect(x, y + 1, w, 2, p.collar[1]); r.rect(x, y + 3, w, 1, p.collar[2]); if (bull) for (let i = x + 1; i < x + w - 1; i += 4) r.rect(i, y + 1, 2, 2, p.stud); };
  const leg = (x, o, w, c) => { r.rect(x, 43, w, 5 + o, c[1]); r.rect(x, 43, 1, 5 + o, c[0]); r.rect(x + w - 1, 43, 1, 5 + o, c[2]); r.rect(x, 47 + o, w, 3, p.b[0]); r.rect(x, 49 + o, w, 1, p.b[2]); r.px(x + 2, 49 + o, p.line); r.px(x + w - 2, 49 + o, p.line); };
  if (dir === 'side') {
    const y = (long ? 28 : bull ? 25 : 26) - bob, w = f % 2 * 2;
    r.line(12, 38, 9, 32 - w, p.a[2], 3); r.line(11, 37, 9, 32 - w, p.a[0]);
    leg(18 - s * 2, 0, 5, p.a.slice(2).concat(p.a[3])); leg(30 + s * 2, 0, 5, p.a.slice(2).concat(p.a[3])); leg(12 + s * 2, 0, 6, p.a); leg(25 - s * 2, 0, 6, p.a);
    r.blob(22, 39 - bob, 12, bull ? 8 : long ? 6 : 7, p.a);
    r.paint(() => { r.blob(22, 45 - bob, 9, 2.4, p.b); if (kind === 'puppy') { r.blob(16, 37, 4, 3, p.c); r.blob(25, 41, 2, 2, p.c); } if (bull) r.blob(13, 36, 4, 5, p.c.slice(0, 2)); });
    r.blob(27, y, bull ? 11.5 : 10, bull ? 10.5 : 9, p.a);
    if (kind === 'puppy') r.paint(() => r.blob(30, y - 4, 5, 6, p.c));
    r.blob(35, y + 4, bull ? 5 : 6, bull ? 5 : 3.6, p.b);
    if (bull) { r.blob(22, y - 8, 4, 3.6, p.c); r.line(30, y + 7, 38, y + 7, p.line); r.rect(36, y + 5, 2, 2, '#fff'); r.line(28, y + 3, 30, y + 8, p.a[3]); } else { r.blob(21, y + 2, 4, 8.5, p.c); r.line(34, y + 6, 39, y + 6, p.line); }
    r.rect(38, y, 3, 4, p.line); r.px(38, y, '#fff'); collar(18, y + (bull ? 10 : 9), 14);
    dogEyes(r, [30], y - 3, out, p.line, bull); if (pant) { r.rect(35, y + 7, 4, 5, '#ff7a8f'); r.rect(37, y + 7, 1, 4, '#d9486c'); }
    return r.outline(p.line);
  }
  const back = dir === 'up', y = (bull ? 25 : long ? 27 : 26) - bob, w = bull ? 14 : 12.5;
  leg(bull ? 13 : 14, s, 7, p.a); leg(bull ? 28 : 27, -s, 7, p.a);
  r.blob(24, 40 - bob, bull ? 12 : 10.5, 7.5, p.a); if (!back) r.paint(() => r.blob(24, 42, 6, 6, p.b));
  collar(15, 34 - bob, 18); if (!bull && !back) { r.blob(24, 40 - bob, 2, 2, ['#fff3b0', p.stud, '#d99a2b']); }
  if (bull) for (const [q, i] of [[13, 1], [35, -1]]) { r.blob(q, y - 9, 4, 4, p.c); r.px(q + i, y - 8, '#ff9fae'); }
  r.blob(24, y, w, bull ? 11 : 9.5, p.a);
  if (!bull) for (const q of [24 - w, 24 + w]) { r.blob(q, y + 2, 3.8, 8.5, p.c); r.line(q - 1, y - 3, q - 2, y + 3, p.c[0]); }
  if (back) { r.paint(() => { if (kind === 'puppy') r.blob(26, y - 2, 6, 5, p.c); if (bull) r.blob(24, y - 5, 4, 6, p.b); r.blob(24, y + 6, 8, 2, p.a.slice(2)); }); r.outline(p.line); const t = new Pix(48, 56); t.line(24, 43, 24 + s * 3, 34, p.a[1], 4); t.line(23, 43, 23 + s * 3, 34, p.a[0]); r.stamp(t.outline(p.line), 0, 0); return r; }
  r.paint(() => {
    if (bull) { r.rect(22, y - 11, 5, 11, p.b[1]); r.rect(26, y - 11, 1, 11, p.b[2]); r.line(17, y - 7, 20, y - 6, p.a[3]); r.line(31, y - 7, 28, y - 6, p.a[3]); }
    if (long) { r.rect(17, y - 6, 3, 2, p.b[1]); r.rect(29, y - 6, 3, 2, p.b[1]); }
    if (kind === 'puppy') { r.blob(31, y - 3, 6, 6, p.c); for (const [a, b] of [[16, y + 4], [18, y + 6]]) r.px(a, b, p.c[1]); }
  });
  if (bull) { r.blob(18, y + 6, 6.5, 5, p.b); r.blob(30, y + 6, 6.5, 5, p.b); r.rect(20, y + 8, 9, 2, p.line); r.rect(20, y + 7, 2, 3, '#fff'); r.rect(27, y + 7, 2, 3, '#fff'); for (const q of [[15, 6], [17, 8], [33, 6], [31, 8]]) r.px(q[0], y + q[1], p.b[2]); } else { r.blob(24, y + 5, 6.5, 4.5, p.b); r.line(24, y + 4, 24, y + 6, p.line); r.line(20, y + 6, 23, y + 7, p.line); r.line(28, y + 6, 25, y + 7, p.line); }
  r.blob(24, y + 2, 3.4, 2, [p.line]); r.rect(22, y + 1, 2, 1, '#fff');
  dogEyes(r, [15, 30], y - 3, out, p.line, bull);
  if (pant) { r.rect(22, y + 8, 5, 6, '#ff7a8f'); r.rect(24, y + 8, 1, 5, '#d9486c'); r.rect(22, y + 13, 5, 1, '#d9486c'); }
  return r.outline(p.line);
}
export const dogSprite = (kind, dir, f, mood) => memo(`d${kind}${dir}${f}${mood}`, () => dog(kind, dir === 'left' || dir === 'right' ? 'side' : dir, f, mood).canvas(dir === 'left'));

// Critters and items are drawn on 32 x 32, centred on their tile.
export const mouseSprite = (flip, f, tired) => memo(`mouse${flip}${f}${tired}`, () => {
  const r = new Pix(32, 32), A = ['#ffffff', '#fbe6dc', '#e9bfb4', '#bd8a92'], l = '#4d2348', P = ['#ffc2cb', '#ff8fa3', '#d95c80'];
  r.line(8, 22, 4, 22, P[1]); r.line(4, 22, 2, 19 - f, P[1]); r.line(2, 18 - f, 4, 15 - f, P[1]);
  r.blob(13, 20, 7, 5.4, A); r.tri([19, 14], [19, 25], [29, 22], A[1]); r.blob(20, 19.5, 5, 4.6, A);
  r.blob(20, 11, 3.4, 3.8, A.slice(1)); r.blob(15, 11, 4, 4.2, A.slice(1)); r.blob(15, 11.4, 2.4, 2.6, P.slice(0, 2));
  r.line(18, 9, 18, 13, l);
  for (const x of [9 + f * 2, 17 - f * 2]) { r.rect(x, 25, 4, 2, P[1]); r.px(x, 25, P[0]); }
  if (tired) { r.line(21, 19, 24, 19, l); r.rect(27, 8, 2, 4, '#7ad9ff'); } else { r.rect(21, 17, 3, 4, l); r.rect(21, 17, 1, 2, '#fff'); }
  r.rect(28, 21, 2, 2, P[2]); r.px(19, 23, P[0]); r.px(20, 23, P[0]); r.outline(l);
  return r.canvas(flip);
});
export const flySprite = (hue, f) => memo(`fly${hue}${f}`, () => {
  const [A, e] = [[['#fff0a0', '#ffc13b', '#ff8a2b', '#d9531f'], '#7a1f2e'], [['#d3f6ff', '#6fd0ff', '#3b8cf5', '#2f55c9'], '#1f1f6b'], [['#ffe0f4', '#ff94d0', '#f0509f', '#b32c85'], '#5c1458']][hue], r = new Pix(32, 32), w = f ? 3.4 : 6.2;
  for (const s of [-1, 1]) {
    r.tri([16 + s, 15], [16 + s * (w * 2 + 1), 4], [16 + s * (w * 2 + 2), 14], A[2]); r.blob(16 + s * (w * 1.35 + 1), 10, w * .95, 5, A);
    r.tri([16 + s, 16], [16 + s * (w * 1.6 + 1), 18], [16 + s * w, 26], A[3]); r.blob(16 + s * (w + 1), 20, w * .62, 3.4, A.slice(1));
  }
  r.outline(e);
  r.paint(() => { for (const s of [-1, 1]) { r.line(16 + s * 2, 14, 16 + s * (w * 1.7), 9, e); r.line(16 + s * 2, 16, 16 + s * (w * 2), 14, e); r.rect(16 + Math.round(s * w * 1.8) - 1, 6, 2, 2, '#fff'); r.px(16 + s * (w + 1), 21, '#fff'); } });
  r.rect(15, 9, 3, 15, e); r.rect(15, 11, 1, 10, A[2]); r.line(14, 8, 12, 5, e); r.line(18, 8, 20, 5, e); r.px(11, 4, e); r.px(21, 4, e);
  return r.canvas();
});

const fishy = (r, A, B) => { r.tri([4, 10], [4, 24], [12, 17], A[2]); r.line(4, 10, 11, 16, A[0]); r.line(5, 23, 9, 19, A[3]); r.tri([14, 12], [20, 6], [22, 12], A[2]); r.blob(18, 17, 9.5, 6.2, A); r.paint(() => { r.blob(18, 21, 8, 2.4, B); for (const x of [13, 16, 19]) { r.px(x, 15, A[0]); r.px(x + 1, 16, A[3]); r.px(x, 17, A[3]); } r.line(21, 13, 20, 20, A[3]); }); r.rect(23, 14, 3, 3, '#1d1536'); r.px(23, 14, '#fff'); r.px(27, 18, A[3]); };
const vessel = (r, x, y, w, h, A) => { r.rect(x, y, w, h, A[1]); r.rect(x, y, 2, h, A[0]); r.rect(x + w - 3, y, 3, h, A[2]); };
const ITEMS = {
  fish: ['#17315c', r => fishy(r, ['#c9fbff', '#5fdcf0', '#2fa8dc', '#1f6fb5'], ['#ffffff', '#e2fbff', '#a9e4f2'])],
  gold: ['#6b2a12', r => { fishy(r, ['#fffbc2', '#ffe04a', '#ffae1f', '#d9701c'], ['#ffffff', '#fff6cf', '#ffd98a']); }],
  nip: ['#0f4a3a', r => { r.line(16, 28, 16, 14, '#2f9a4e', 3); for (const [x, y, s] of [[9, 19, 5], [23, 19, 5], [10, 12, 4.4], [22, 12, 4.4], [16, 8, 4.4]]) { r.blob(x, y, s, s * .75, ['#d9ff7a', '#86e05a', '#3fb054', '#1f7a4a']); r.line(x - s * .5, y, x + s * .5, y, '#2f9a4e'); } for (const [x, y] of [[16, 5], [11, 8], [21, 8]]) { r.rect(x - 1, y - 1, 3, 3, '#c79bff'); r.px(x, y, '#fff'); } }],
  box: ['#4d2414', r => { r.rect(4, 13, 24, 15, '#e2a35c'); r.rect(4, 13, 24, 2, '#f7c884'); r.rect(4, 25, 24, 3, '#b8743a'); r.rect(26, 15, 2, 13, '#c98645'); r.rect(6, 8, 20, 6, '#5c2f22'); r.rect(6, 11, 20, 3, '#7d4429'); r.tri([1, 15], [6, 7], [8, 13], '#ffd99b'); r.tri([31, 15], [25, 7], [24, 13], '#d99750'); r.rect(4, 13, 24, 1, '#ffe2ad'); r.rect(14, 14, 5, 12, '#fbe9c0'); r.rect(17, 14, 2, 12, '#e6c88c'); r.art(6, 18, ['x.x', '.x.', 'xxx', 'xxx'], { x: '#8a4d26' }); r.rect(21, 21, 4, 1, '#8a4d26'); r.rect(21, 23, 4, 1, '#8a4d26'); }],
  roses: ['#5c1440', r => { vessel(r, 11, 19, 11, 11, ['#f0ffff', '#a5e8ee', '#5bb9d0']); r.rect(12, 24, 9, 1, '#e0fbff'); for (const [x, y] of [[8, 17], [24, 17], [16, 19]]) r.blob(x, y, 3, 2, ['#8be36a', '#3fa84e', '#1f7a4a']); for (const [x, y, k] of [[16, 5, 1], [9, 8, 0], [23, 8, 0], [16, 13, 0], [9, 14, 1], [23, 14, 1]]) { r.blob(x, y, 4, 3.8, k ? ['#ff8a9c', '#f03a5c', '#b01746'] : ['#fff0ec', '#ffc0bd', '#f28a96']); r.line(x - 1, y, x + 1, y - 1, k ? '#8a0f3a' : '#d9657f'); r.px(x + 1, y + 1, k ? '#8a0f3a' : '#d9657f'); } }],
  coffee: ['#251f4a', r => { r.bev(5, 5, 22, 9, ['#ffffff', '#d5dbec', '#98a1c4']); r.rect(7, 2, 12, 3, '#5a4a6e'); r.rect(8, 2, 10, 1, '#8f7fa6'); r.bev(5, 14, 7, 14, ['#eef1fa', '#b7bfd9', '#8089b0']); r.rect(12, 14, 14, 9, '#3a3358'); r.rect(16, 14, 5, 3, '#98a1c4'); r.rect(18, 17, 1, 3, '#9b5a2c'); r.bev(15, 19, 8, 7, ['#ffffff', '#ff8a9c', '#d9486c']); r.rect(23, 20, 2, 4, '#ff8a9c'); r.bev(5, 26, 22, 4, ['#ffffff', '#c3cae2', '#8089b0']); r.blob(22, 9, 2, 2, ['#fff', '#ff5a6e']); r.rect(8, 8, 6, 3, '#4fe0c8'); r.px(8, 8, '#e2fff8'); }],
  books: ['#2a1f4a', r => { for (const [x, y, w, c] of [[4, 23, 25, ['#ff9aa8', '#f0486a', '#b01f50']], [7, 16, 21, ['#8fb2ff', '#4a6cf0', '#2f3fae']], [5, 9, 20, ['#a8f5d5', '#36c9a0', '#1c8a7e']]]) { r.bev(x, y, w, 7, c); r.rect(x + w - 6, y + 2, 6, 3, '#fff3d6'); r.rect(x + w - 6, y + 3, 6, 1, '#e0c49a'); r.rect(x + 3, y + 1, 2, 5, '#ffe27a'); } r.rect(20, 5, 2, 7, '#ffcf3f'); }],
  tissue: ['#2a1f5c', r => { r.tri([10, 14], [6, 1], [20, 13], '#ffffff'); r.tri([14, 14], [25, 2], [22, 14], '#e3e4fb'); r.line(12, 13, 10, 5, '#c7c9f0'); r.line(19, 12, 23, 5, '#ffffff'); r.rect(3, 14, 26, 15, '#5b46b8'); r.rect(3, 14, 26, 3, '#8be36a'); r.rect(3, 14, 26, 1, '#d0ff9c'); r.rect(3, 27, 26, 2, '#4fae54'); r.rect(27, 17, 2, 10, '#42309a'); for (const [x, y] of [[8, 21], [17, 23], [24, 20]]) { r.blob(x, y, 3, 3, ['#f7ffb0', '#d6ee6a', '#9fc83f']); r.px(x, y, '#ff7a4a'); r.line(x + 1, y - 4, x + 3, y - 4, '#4fd07a'); } }],
  soap: ['#16315c', r => { r.rect(11, 2, 8, 3, '#e79a78'); r.rect(11, 2, 8, 1, '#ffd0b0'); r.rect(14, 5, 3, 4, '#b8664e'); r.bev(11, 9, 9, 3, ['#ffd0b0', '#e79a78', '#a8533f']); vessel(r, 8, 12, 15, 17, ['#ffffff', '#dff6fb', '#a3d4e6']); for (const [a, b, c, d] of [[10, 27, 12, 18], [12, 22, 15, 19], [19, 27, 18, 21], [18, 24, 21, 21]]) r.line(a, b, c, d, '#1f8aa6'); for (const [x, y, c] of [[12, 16, '#ffb63f'], [17, 18, '#ff8a9c'], [14, 24, '#ffb63f'], [20, 25, '#ff8a9c']]) { r.rect(x - 1, y, 3, 1, c); r.rect(x, y - 1, 1, 3, c); r.px(x, y, '#fff'); } }],
  bottle: ['#5c3312', r => { r.bev(9, 3, 14, 8, ['#fff6b0', '#ffcf3f', '#e09a24']); r.rect(7, 6, 12, 3, '#fffbe0'); r.rect(7, 8, 12, 1, '#e6cf8a'); vessel(r, 8, 11, 16, 19, ['#fffbd0', '#ffe680', '#efb93f']); r.rect(11, 14, 3, 12, '#fff6b8'); r.rect(17, 15, 3, 10, '#f3c750'); r.rect(8, 28, 16, 2, '#dba032'); }],
  yarn: ['#5c0f36', r => { r.blob(16, 17, 10, 10, ['#ffb0bd', '#ff5a7c', '#e62e5c', '#a81848']); r.paint(() => { for (const k of [-6, -2, 2, 6]) { r.line(6, 18 + k, 18, 12 + k, '#ffc9d2'); } for (const k of [0, 4, 8]) r.line(16 + k, 8, 12 + k, 27, '#a81848'); }); r.line(24, 25, 29, 27, '#ff5a7c'); r.line(29, 27, 30, 25, '#ff5a7c'); }],
  heart: ['#5c0f36', r => { r.blob(11, 12, 6, 6, ['#ffb0bd', '#ff5a7c', '#f03a62']); r.blob(21, 12, 6, 6, ['#ff7a94', '#f03a62', '#c71f50']); r.tri([5, 14], [27, 14], [16, 26], '#f03a62'); r.tri([18, 14], [27, 14], [16, 26], '#c71f50'); r.rect(8, 9, 3, 2, '#fff'); r.rect(8, 11, 1, 2, '#fff'); }],
  clock: ['#3d2414', r => { r.blob(16, 17, 11, 11, ['#ffe27a', '#f0ae3c', '#b8702a']); r.blob(16, 17, 8, 8, ['#fffdf2', '#fff3d6']); r.line(16, 17, 16, 11, '#3d2414', 2); r.line(16, 17, 20, 19, '#3d2414', 2); r.rect(14, 3, 5, 3, '#f0ae3c'); }],
};
export const item = k => memo('i' + k, () => { const r = new Pix(32, 32); ITEMS[k][1](r); return r.outline(ITEMS[k][0]).canvas(); });

// Title picture: Mimi on the coffee table, after the photo. sw: tail tip 0-3, look: open | blink
export const mimiSitting = (sw, look) => memo(`sit${sw}${look}`, () => {
  const r = new Pix(124, 120), X = 78, k = [0, 2, 3, 2][sw];
  for (let i = 0; i <= 44; i++) { const t = i / 44, x = 62 - t * 40, y = 89 + (t > .72 ? (t - .72) * 52 : 0), s = 3.6 + t * 4.8; r.blob(x - (t > .72 ? k * (t - .7) * 3 : 0), y, s, s, t > .5 ? TAIL.slice(0, 3) : TAIL.slice(1)); }
  for (let i = 0; i < 11; i++) { const a = 14 + i * 2 - k, b = 8 + i * 3 - k * 1.6; r.line(a, 104, b, 116 - Math.abs(i - 5) * .8, TAIL[i % 3], 2); }
  r.paint(() => { for (let i = 0; i < 26; i++) { const x = 18 + (i * 17) % 42, y = 84 + (i * 7) % 12; r.line(x, y, x - 3, y + 1, TAIL[i % 2]); } });
  r.blob(X - 12, 73, 21, 23, G); r.blob(X - 1, 57, 15, 18, G); r.blob(X + 2, 81, 13, 13, G);
  r.paint(() => {
    for (const [x, y, a, b] of [[67, 69, 4, 10], [82, 71, 3.4, 8], [66, 87, 8, 3], [90, 78, 3, 6]]) r.blob(x, y, a, b, CR);
    for (const [a, b, c, d] of [[54, 60, 62, 54], [51, 68, 59, 62], [51, 77, 57, 72], [55, 86, 60, 80], [70, 53, 73, 62], [76, 62, 78, 72], [73, 76, 76, 86], [85, 58, 91, 56], [85, 63, 92, 61], [86, 68, 92, 67]]) r.line(a, b, c, d, M.stripe, 2);
    for (let i = 0; i < 90; i++) { const x = 48 + (i * 37) % 46, y = 46 + (i * 23) % 48; r.line(x, y, x - 1, y + 2, i % 3 ? G[0] : G[3]); }
  });
  r.blob(X, 92, 10, 3.6, G); r.blob(X + 10, 91, 8, 4, CR); for (const x of [X + 8, X + 12]) r.line(x, 91, x, 94, CR[2]);
  const y = 35;
  catEar(r, [63, y - 3], [61, y - 29], [80, y - 13], true); catEar(r, [104, y - 4], [107, y - 30], [88, y - 13], true);
  for (const [x, d] of [[69, 1], [99, -1]]) for (let i = 0; i < 4; i++) r.line(x + i * d, y - 10, x + i * d * 2, y - 16 + i, '#ffe3e6');
  r.blob(84, y, 22, 18, G);
  r.paint(() => {
    for (const x of [77, 84, 91]) r.line(x, y - 18, x + (x - 84) * .2, y - (x === 84 ? 8 : 10), M.stripe, 2);
    r.blob(73, y - 9, 6, 2, CR); r.blob(95, y - 9, 6, 2, CR); r.blob(84, y + 10, 10, 7, CR); r.blob(84, y, 2.6, 6, G.slice(0, 1));
    for (const [a, b] of [[61, 68], [107, 100]]) for (const o of [4, 9, 13]) r.line(a, y + o - 1, b, y + o, M.stripe, 2);
    for (const x of [69, 99]) r.blob(x, y + 9, 3, 1.4, [M.pink]);
    for (let i = 0; i < 30; i++) { const x = 65 + (i * 29) % 40, q = y - 14 + (i * 11) % 12; r.line(x, q, x, q + 1, G[0]); }
  });
  for (const x of [73, 95]) if (look === 'blink') { r.line(x - 5, y, x, y + 2, M.pupil, 2); r.line(x, y + 2, x + 5, y, M.pupil, 2); } else { r.ell(x, y, 6.4, 6.6, M.line); r.blob(x, y, 5.4, 5.6, ['#a6d944', '#c5ea52', '#eaff8a']); r.ell(x, y, 3.4, 4.4, M.pupil); r.rect(x - 3, y - 4, 3, 3, M.white); r.rect(x + 2, y + 2, 1, 2, M.white); }
  r.rect(81, y + 6, 7, 2, M.nose); r.rect(82, y + 8, 5, 1, M.nose); r.rect(83, y + 9, 3, 1, M.nose); r.rect(82, y + 6, 2, 1, '#ffc0cb'); r.line(84, y + 10, 84, y + 12, M.line); r.line(79, y + 12, 83, y + 13, M.line); r.line(85, y + 13, 89, y + 12, M.line);
  r.outline(M.line);
  for (const [a, b, c] of [[76, 52, 8], [76, 53, 14], [92, 117, 8], [92, 116, 14]]) r.line(a, y + 11, b, y + c, M.white);
  return r.canvas();
});
