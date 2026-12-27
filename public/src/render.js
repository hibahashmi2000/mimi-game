import { W, H } from './levels.js';
import { mimiSprite, dogSprite, mouseSprite, flySprite, item, mimiSitting } from './sprites.js';
import { T, UP, block, wall, floor, shadowOf, hero } from './tiles.js';
import { Pix, memo } from './pix.js';

// The room plus one ring of border tiles, so the whole picture is an exact grid.
export const VW = (W + 2) * T, VH = (H + 2) * T;
const LINE = '#2c2140', X = x => (x + 1) * T, Y = y => (y + 1) * T;

function room(g, L) {
  const put = (c, x, y) => g.drawImage(c, x, y), sh = shadowOf(L.theme);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(floor(L.theme, x, y), X(x), Y(y));
  g.fillStyle = sh;
  g.fillRect(X(0), Y(0), W * T, 5); g.fillRect(X(0), Y(0), 3, H * T);
  for (const [x, y] of L.blocks) { g.fillRect(X(x) + 2, Y(y) + T, T - 2, 5); g.fillRect(X(x) + T, Y(y) + 2, 4, T); }
  const h = L.hero; g.fillRect(X(h.x) + 3, Y(h.y + h.h), h.w * T - 4, 5); if (h.kind === 'stove' || h.kind === 'bed') g.fillRect(X(h.x + h.w), Y(h.y) + 14, 4, h.h * T - 14);
  for (let x = -1; x <= W; x++) { put(wall(L.theme, x >= 0 && x < W), X(x), Y(-1)); put(wall(L.theme, false), X(x), Y(H)); }
  for (let y = 0; y < H; y++) { put(wall(L.theme, false), X(-1), Y(y)); put(wall(L.theme, false), X(W), Y(y)); }
}

const GLYPH = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 3, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], '+': [0, 2, 7, 2, 0], '!': [2, 2, 2, 0, 2], z: [0, 7, 2, 4, 7] };
function digits(g, text, x, y, c, k = 2) {
  const at = (ox, oy, col) => { g.fillStyle = col; [...text].forEach((ch, n) => GLYPH[ch].forEach((row, j) => { for (let i = 0; i < 3; i++) if (row & (4 >> i)) g.fillRect(x + ox + (n * 4 + i) * k, y + oy + j * k, k, k); })); };
  x = Math.round(x - text.length * 2 * k); y = Math.round(y);
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [0, 2]]) at(a, b, LINE);
  at(0, 0, c);
}

export class View {
  constructor(canvas) {
    this.out = canvas; this.low = document.createElement('canvas'); this.low.width = VW; this.low.height = VH;
    this.g = this.low.getContext('2d'); this.g.imageSmoothingEnabled = false; this.fx = []; this.shake = 0; this.size(2);
  }
  // Draw at a whole-number scale, then let the browser shrink it, so every pixel comes out the same size.
  size(n) { if (this.out.width !== VW * n) { this.out.width = VW * n; this.out.height = VH * n; } this.og = this.out.getContext('2d'); this.og.imageSmoothingEnabled = false; }
  start(game) { this.game = game; this.fx = []; this.shake = 0; this.bg = document.createElement('canvas'); this.bg.width = VW; this.bg.height = VH; room(this.bg.getContext('2d'), game.level); this.shade = shadowOf(game.level.theme); }
  event(e, calm) {
    if (e.points) this.fx.push({ k: 'num', x: X(e.x) + 16, y: Y(e.y) - 10, t: 0, life: 1.1, text: '+' + e.points, c: e.points >= 50 ? '#ffe04a' : '#fff' });
    if (e.type === 'loop') { this.fx.push({ k: 'loop', t: 0, life: .55, area: [...e.area] }); for (let i = 0; i < 6 + e.n * 5; i++) this.bit(e.x, e.y, ['#ff5a7c', '#ffe04a', '#fff'][i % 3]); }
    if (e.type === 'crash') { this.fx.push({ k: 'fall', t: 0, life: 4, item: e.item, x: X(e.x), y: Y(e.y), tx: X(this.game.mimi.x), ty: Y(this.game.mimi.y) }); if (!calm) this.shake = .25; }
    if (e.type === 'swish') this.fx.push({ k: 'ring', t: 0, life: .4 });
    if (e.type === 'hit') { if (!calm) this.shake = .35; for (let i = 0; i < 10; i++) this.bit(this.game.mimi.x, this.game.mimi.y, i % 2 ? '#c0bcc8' : '#fff1d6'); }
    const c = { pounce: '#fff', gold: '#ffe04a', fish: '#8ff3ff', bonk: '#fff', bite: '#ff5a7c', box: '#e2a35c' }[e.type];
    if (c) for (let i = 0; i < (e.type === 'fish' ? 4 : 7); i++) this.bit(e.x, e.y, c);
  }
  bit(x, y, c) { const a = Math.random() * 7; this.fx.push({ k: 'bit', x: X(x) + 16, y: Y(y) + 14, vx: Math.cos(a) * 66, vy: Math.sin(a) * 50 - 40, c, t: 0, life: .5 + Math.random() * .3 }); }
  tick(dt) { this.shake = Math.max(0, this.shake - dt); for (const f of this.fx) { f.t += dt; if (f.k === 'bit') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 210 * dt; } } this.fx = this.fx.filter(f => f.t < f.life); }

  draw(now) {
    const { g, game: G } = this, L = G.level, b = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const put = (c, x, y) => g.drawImage(c, Math.round(x), Math.round(y));
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (this.shake) g.translate(Math.round(Math.sin(now * 70) * 2), Math.round(Math.cos(now * 55)));
    put(this.bg, 0, 0);
    for (const f of this.fx) if (f.k === 'loop') {
      g.globalAlpha = .8 * (1 - f.t / f.life);
      for (const id of f.area) { const x = X(id % W), y = Y(Math.floor(id / W)); b(x, y, T, T, '#ffb0bd'); for (let i = 0; i < T; i += 8) { b(x + i, y + i, 8, 3, '#ff5a7c'); b(x + T - 8 - i, y + i, 8, 3, '#fff'); } }
      g.globalAlpha = 1;
    }
    for (const f of G.fish) { this.shadow(b, f.x, f.y, 20); const s = Math.floor(now * 2 + f.x * .7 + f.y) % 6 === 0; put(item('fish'), X(f.x), Y(f.y) - (s ? 1 : 0)); }
    this.yarn(b, G);
    const list = [], add = (y, f) => list.push([y, f]);
    for (const [x, y] of L.blocks) add(y, () => {
      put(block(L.theme, (x * 5 + y * 3) % 2), X(x), Y(y) - UP);
      const n = G.knocks.find(n => !n.down && n.x === x && n.y === y); if (n) { b(X(x) + 6, Y(y) + 8, 20, 3, this.shade); put(item(n.type), X(x), Y(y) - 20); }
    });
    const h = L.hero; add(h.y + h.h - 1, () => put(hero(h.kind), X(h.x), Y(h.y + h.h) - 108));
    for (const x of G.boxes) if (x.back <= 0 && !x.used) add(x.y - .3, () => { this.shadow(b, x.x, x.y, 28); put(item('box'), X(x.x), Y(x.y) + 1); });
    const float = Math.round(Math.sin(now * 4) * 2);
    for (const k of ['gold', 'nip']) if (G[k] && (G[k].t > 2 || Math.floor(now * 8) % 2)) add(G[k].y, () => { this.shadow(b, G[k].x, G[k].y, 18); put(item(k), X(G[k].x), Y(G[k].y) - 3 + float); const s = Math.floor(now * 6) % 4; for (const [i, a, c] of [[0, 3, 4], [1, 27, 8], [2, 24, 26], [3, 5, 24]]) if (s === i) { b(X(G[k].x) + a - 2, Y(G[k].y) + c, 5, 1, '#fff'); b(X(G[k].x) + a, Y(G[k].y) + c - 2, 1, 5, '#fff'); } });
    for (const c of G.critters) {
      const p = G.pos(c), flip = c.dir.x < 0 || (c.flip && !c.dir.x); c.flip = flip;
      if (c.kind === 'mouse') add(p.y, () => { this.shadow(b, p.x, p.y, 20); put(mouseSprite(!!flip, c.mv ? Math.floor(c.walk * 5) % 2 : 0, c.tired > 0), X(p.x), Y(p.y)); });
      else add(p.y + 1.5, () => { this.shadow(b, p.x, p.y, 14); put(flySprite(c.hue, Math.floor(now * 9 + c.hue) % 2), X(p.x), Y(p.y) - 10 + Math.sin(now * 5 + c.hue) * 2); });
    }
    for (const d of G.dogs) { const p = G.pos(d); add(p.y + .01, () => this.dog(b, put, d, p, now)); }
    const m = G.mimi, p = G.pos(m); add(p.y + .02, () => this.mimi(b, put, m, p, now));
    list.sort((a, c) => a[0] - c[0]).forEach(l => l[1]());
    for (const f of this.fx) {
      if (f.k === 'bit') { b(f.x - 1, f.y - 1, 5, 5, LINE); b(f.x, f.y, 3, 3, f.c); }
      if (f.k === 'num') digits(g, f.text, f.x, f.y - f.t * 18, f.c);
      if (f.k === 'fall') { const t = Math.min(1, f.t * 2.5); if (f.t < 3.3 || Math.floor(now * 10) % 2) { g.save(); g.translate(Math.round(f.x + (f.tx - f.x) * t) + 16, Math.round(f.y + (f.ty - f.y) * t - Math.sin(t * Math.PI) * 18) + 16); g.rotate(Math.round(t * 2) * Math.PI / 4); g.drawImage(item(f.item), -16, -16); g.restore(); } if (f.t < 1) digits(g, '!', f.x + 16, f.y - 34, '#ffe04a', 3); }
      if (f.k === 'ring') { const r = 16 + f.t / f.life * 70; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; b(X(p.x) + 16 + Math.cos(a) * r, Y(p.y) + 16 + Math.sin(a) * r * .85, 4, 4, i % 2 ? '#fff' : '#c0bcc8'); } }
    }
    this.og.drawImage(this.low, 0, 0, this.out.width, this.out.height);
  }
  shadow(b, x, y, w) { const l = X(x) + 16 - w / 2; b(l + 1, Y(y) + 25, w - 2, 7, this.shade); b(l, Y(y) + 26, w, 5, this.shade); b(l - 1, Y(y) + 27, w + 2, 3, this.shade); }
  yarn(b, G) {
    const t = G.trail; if (!t.length) return;
    const p = G.pos(G.mimi), pts = [...t.map(q => [X(q.x) + 16, Y(q.y) + 19]), [Math.round(X(p.x)) + 16, Math.round(Y(p.y)) + 19]], dots = [];
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.abs(x1 - x0) + Math.abs(y1 - y0); for (let k = 0; k < n; k++) dots.push([x0 + Math.sign(x1 - x0) * k, y0 + Math.sign(y1 - y0) * k, y0 === y1]); }
    for (const [x, y] of dots) b(x - 4, y - 3, 8, 9, this.shade);
    for (const [x, y] of dots) b(x - 4, y - 4, 8, 8, '#7a1238');
    for (const [x, y] of dots) b(x - 3, y - 3, 6, 6, '#ff4f74');
    dots.forEach(([x, y, flat], i) => { const k = i % 7; if (k < 6) flat ? b(x, y + 2 - k, 1, 1, '#ffc4cd') : b(x + 2 - k, y, 1, 1, '#ffc4cd'); if (k === 6 || k === 0) flat ? b(x, y - 3 + (k ? 0 : 5), 1, 1, '#c21f50') : b(x - 3 + (k ? 0 : 5), y, 1, 1, '#c21f50'); });
    this.g.drawImage(item('yarn'), pts[0][0] - 16, pts[0][1] - 19);
  }
  dog(b, put, d, p, now) {
    const x = X(p.x) - 8 + (d.why === 'sneeze' ? Math.sin(now * 50) : 0), y = Y(p.y) - 21, still = d.stun || d.pant > 0 || d.wait > 0;
    this.shadow(b, p.x, p.y, 28);
    put(dogSprite(d.kind, d.dir.n, still ? 0 : Math.floor(d.walk * 3) % 4, d.stun && d.why !== 'proud' && d.why !== 'chew' ? 'out' : d.pant > 0 || d.wait > 0 ? 'pant' : 'on'), x, y);
    if (d.why === 'yarn') for (const [k, o] of [[18, 0], [26, 3], [34, -1], [41, 2]]) { b(x + 8 + o, y + k, 30, 5, '#7a1238'); b(x + 9 + o, y + k + 1, 28, 3, '#ff4f74'); for (let i = 0; i < 7; i++) b(x + 11 + o + i * 4, y + k + 1, 2, 1, '#ffc4cd'); }
    if (d.why === 'chew') put(item('yarn'), x + 14, y + 27);
    if (d.why === 'yarn' || d.why === 'dizzy') for (let i = 0; i < 3; i++) { const a = now * 5 + i * 2.1, sx = x + 22 + Math.cos(a) * 17, sy = y + 6 + Math.sin(a) * 4; b(sx - 1, sy - 1, 6, 6, LINE); b(sx, sy, 4, 4, '#ffe04a'); }
    if (this.game.hidden && !d.stun) digits(this.g, 'z', x + 44, y + 4 + Math.sin(now * 4) * 2, '#fff');
  }
  mimi(b, put, m, p, now) {
    const G = this.game, x = Math.round(X(p.x)) - 8, y = Math.round(Y(p.y)) - 21;
    if (G.hidden) { this.shadow(b, p.x, p.y, 28); this.g.drawImage(mimiSprite('down', 0, 1, Math.floor(now * 5) % 17 ? 'calm' : 'blink'), 0, 0, 48, 38, x, y + 3, 48, 38); this.g.drawImage(item('box'), 0, 12, 32, 20, x + 8, y + 34, 32, 20); return; }
    if (G.safe > .5 && Math.floor(now * 12) % 2) return;
    const near = Math.min(9, ...G.dogs.filter(d => !d.stun).map(d => G.gap(d, m)));
    const mood = near < 2 || G.safe > 1.2 ? 'puff' : !m.mv && Math.floor(now * 5) % 17 === 0 ? 'blink' : 'calm';
    this.shadow(b, p.x, p.y, 22);
    if (G.zoom) for (let i = 1; i < 5; i++) { const c = ['#ff94d0', '#ffe04a', '#8be36a', '#6fd0ff'][i - 1]; b(x + 21 - m.dir.x * i * 9, y + 30 - m.dir.y * i * 9, 6, 6, LINE); b(x + 22 - m.dir.x * i * 9, y + 31 - m.dir.y * i * 9, 4, 4, c); }
    put(mimiSprite(m.dir.n, m.mv ? Math.floor(m.walk * 2.4) % 4 : 0, [0, 1, 2, 1][Math.floor(now * (near < 4 ? 14 : 4)) % 4], mood), x, y);
  }
}

// Title picture, 300 x 170
const scene = () => memo('scene', () => {
  const r = new Pix(300, 170);
  for (let x = 0; x < 300; x++) r.rect(x, 0, 1, 130, Math.floor(x / 15) % 2 ? '#bfe9e4' : '#d2f4ee');
  for (let j = 0; j < 6; j++) for (let i = 0; i < 21; i++) r.art(i * 15 + 5, j * 22 + 6 + (i % 2) * 11, ['..x..', '.xxx.', 'xx.xx', '.xxx.', '..x..'], { x: i % 2 ? '#a9ddd6' : '#b9e8e2' });
  // window at dusk
  r.rect(8, 8, 72, 62, '#5c2f1e'); r.bev(9, 9, 70, 60, ['#ffd9a0', '#e39a55', '#a8602f']);
  ['#4a4fb8', '#6a62cc', '#9a78d8', '#d18fd2', '#ffa8b4', '#ffc59a', '#ffe0a0'].forEach((c, i) => r.rect(14, 14 + i * 7, 60, 7, c));
  r.blob(60, 25, 6, 6, ['#fffbe0', '#fff0b0']); for (const [x, y] of [[20, 18], [32, 24], [45, 17], [24, 32]]) r.px(x, y, '#fff');
  for (const [x, h] of [[14, 12], [22, 20], [32, 14], [41, 24], [51, 16], [60, 21], [68, 11]]) { r.rect(x, 63 - h, 8, h, '#4b3f8f'); for (let k = 66 - h; k < 61; k += 4) { r.rect(x + 1, k, 2, 2, (x + k) % 3 ? '#ffe04a' : '#6a5cb0'); r.rect(x + 5, k, 2, 2, (x + k) % 2 ? '#ffe04a' : '#6a5cb0'); } }
  r.rect(42, 13, 4, 50, '#e39a55'); r.rect(14, 37, 60, 3, '#e39a55'); r.rect(42, 13, 1, 50, '#ffd9a0'); r.rect(14, 37, 60, 1, '#ffd9a0'); r.bev(4, 68, 80, 6, ['#ffd9a0', '#e39a55', '#a8602f']);
  // framed fish portrait
  r.rect(172, 14, 40, 32, '#5c2f1e'); r.bev(173, 15, 38, 30, ['#fff0a8', '#ffc23f', '#c97a24']); r.rect(177, 19, 30, 22, '#fff6e0'); r.blob(191, 30, 8, 5, ['#8ff3ff', '#3fc3e8', '#1f86c4']); r.tri([184, 30], [178, 25], [178, 35], '#3fc3e8'); r.rect(195, 28, 2, 2, '#1d1536');
  r.rect(0, 112, 300, 18, '#fff6e0'); r.rect(0, 112, 300, 2, '#fff'); r.rect(0, 114, 300, 1, '#e6cf9f'); r.rect(0, 130, 300, 40, '#c97a4a');
  // coffee table
  r.rect(0, 125, 222, 45, '#4d2012'); r.rect(0, 126, 221, 14, '#e0843f'); r.rect(0, 126, 221, 2, '#ffd49a'); r.rect(0, 138, 221, 2, '#a34d22');
  for (let i = 0; i < 12; i++) { r.rect(4 + i * 18, 130 + (i % 3) * 3, 13, 1, '#c56a2c'); r.rect(9 + i * 18, 129 + (i % 4) * 2, 7, 1, '#f5a862'); }
  r.rect(0, 141, 216, 29, '#b5592a'); for (const x of [8, 112]) { r.bev(x, 144, 96, 26, ['#7a3418', '#c96a34', '#e8995c']); r.bev(x + 4, 148, 88, 22, ['#f0a868', '#d97a3f', '#a34d22']); r.line(x + 10, 156, x + 34, 156, '#b85c2b'); r.line(x + 56, 162, x + 84, 162, '#b85c2b'); r.blob(x + 48, 157, 4, 4, ['#fff', '#f3e9dc', '#cbb49c']); r.px(x + 48, 157, '#4d2012'); }
  return r.canvas();
});
export function drawTitle(c, now) {
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(scene(), 0, 0);
  g.drawImage(hero('chair'), 210, 64); g.drawImage(item('bottle'), 2, 98); g.drawImage(item('soap'), 32, 98); g.drawImage(item('books'), 62, 98); g.drawImage(item('tissue'), 62, 76); g.drawImage(item('roses'), 184, 97);
  g.drawImage(mimiSitting(Math.floor(now * 3) % 4, Math.floor(now * 6) % 23 === 0 ? 'blink' : 'open'), 88, 36);
  g.drawImage(mouseSprite(false, Math.floor(now * 8) % 2, false), Math.round((now * 26) % 420 - 60), 142);
}
