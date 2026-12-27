import { W, H } from './levels.js';
import { mimiSprite, dogSprite, mouseSprite, flySprite, item, mimiSitting } from './sprites.js';

export const T = 24, TOP = 34, PAD = 8, VW = W * T + PAD * 2, VH = H * T + TOP + PAD;
const LINE = '#3a2430';
const X = x => PAD + x * T, Y = y => TOP + y * T;
const noise = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

function floor(g, L) {
  const b = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  if (L.floor === 'grass') {
    b(0, 0, VW, VH, '#8fcf6a');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if ((x + y) % 2) b(X(x), Y(y), T, T, '#86c662'); const n = noise(x, y); b(X(x) + n % 18, Y(y) + (n >> 5) % 18, 1, 3, '#5fa648'); b(X(x) + n % 18 + 2, Y(y) + (n >> 5) % 18 + 1, 1, 2, '#5fa648'); if (n % 7 === 0) { b(X(x) + 10, Y(y) + 12, 3, 3, '#fff'); b(X(x) + 11, Y(y) + 13, 1, 1, '#f5b93d'); } }
  } else {
    b(0, 0, VW, VH, '#c5b5a8');
    for (let y = 0; y < H * 2; y++) { b(PAD, TOP + y * 12, W * T, 1, '#a99789'); for (let i = 0; i < 4; i++) b(PAD + (noise(i, y) % W) * T, TOP + y * 12, 1, 12, '#a99789'); for (let i = 0; i < 7; i++) b(PAD + noise(i + 9, y) % (W * T - 20), TOP + y * 12 + 3 + i, 8 + i * 2, 1, i % 2 ? '#d2c4b8' : '#b7a698'); }
    if (L.floor === 'rug') {
      const x = X(1), y = Y(1), w = 13 * T, h = 9 * T;
      b(x, y, w, h, '#8d7f5a'); b(x + 3, y + 3, w - 6, h - 6, '#efe5c8'); b(x + 9, y + 9, w - 18, h - 18, '#d8c99b'); b(x + 11, y + 11, w - 22, h - 22, '#f3ead1');
      for (let j = 0; j < 9; j++) for (let i = 0; i < 13; i++) { const a = x + i * T + 11, c = y + j * T + 11; if ((i + j) % 2) { b(a - 4, c, 9, 1, '#c3b277'); b(a, c - 4, 1, 9, '#c3b277'); } else if ((i * 3 + j) % 4 === 0) { b(a - 2, c - 2, 5, 5, '#c9777a'); b(a - 1, c - 3, 3, 7, '#c9777a'); b(a, c, 1, 1, '#8c3b46'); } }
    }
  }
  b(0, 0, VW, TOP - 4, L.wall);
  if (L.floor === 'grass') {
    for (let i = 0; i < VW; i += 12) { b(i, 10, 10, TOP - 14, '#e9d3a7'); b(i + 2, 7, 6, 3, '#e9d3a7'); b(i + 9, 10, 1, TOP - 14, '#c9ab77'); } b(0, 16, VW, 3, '#d5b985');
  } else {
    b(0, TOP - 8, VW, 4, '#f4efe6'); b(0, TOP - 4, VW, 1, '#8b7c78');
    for (const [a, w] of [[52, 34], [VW - 86, 34]]) { b(a, 3, w, 20, '#6d4d3a'); b(a + 2, 5, w - 4, 16, '#8fc4dd'); b(a + 2, 15, w - 4, 6, '#bfe2ea'); b(a + w / 2 - 1, 5, 2, 16, '#6d4d3a'); b(a + 4, 7, 4, 2, '#fff'); }
    b(VW / 2 - 14, 3, 28, 19, '#a8803e'); b(VW / 2 - 12, 5, 24, 15, '#f0dfc0'); b(VW / 2 - 8, 9, 16, 11, '#d59a86'); b(VW / 2 - 4, 7, 8, 5, '#a65a5e');
  }
  b(0, TOP, PAD - 2, VH, L.floor === 'grass' ? '#5c9c45' : '#8b7c78'); b(VW - PAD + 2, TOP, PAD, VH, L.floor === 'grass' ? '#5c9c45' : '#8b7c78'); b(0, VH - PAD + 2, VW, PAD, L.floor === 'grass' ? '#5c9c45' : '#8b7c78');
}

// Furniture: a top face raised above the floor and a front face below it.
function block(g, x, y, w, h, up, top, front, edge) {
  g.fillStyle = LINE; g.fillRect(x, y - up, w, h + up);
  g.fillStyle = top; g.fillRect(x + 1, y - up + 1, w - 2, h - 2);
  g.fillStyle = edge; g.fillRect(x + 1, y - up + 1, w - 2, 1);
  g.fillStyle = front; g.fillRect(x + 1, y + h - up, w - 2, up - 1);
}
const FURN = {
  counter(g, x, y, w, h, b) { block(g, x, y, w, h, 10, '#d5d0cd', '#fbf8f2', '#fff'); for (let i = 0; i < w * h / 26; i++) b(x + 2 + noise(i, x) % (w - 5), y - 8 + noise(x, i) % (h - 5), 2, 1, i % 2 ? '#a9a19f' : '#fff'); for (let i = 0; i < w / T; i++) { b(x + i * T + 3, y + h - 7, T - 6, 5, '#ebe5dc'); b(x + i * T + 10, y + h - 6, 4, 1, LINE); } },
  table(g, x, y, w, h, b) { block(g, x, y, w, h, 9, '#a85a2c', '#7a3d20', '#e09a5c'); for (let i = 0; i < h / 6; i++) b(x + 4 + (i * 17) % 20, y - 4 + i * 6, w - 34, 1, i % 2 ? '#bd6d38' : '#8f4a24'); for (let i = 0; i < w / T; i++) { b(x + i * T + 3, y + h - 6, T - 6, 4, '#8f4a24'); b(x + i * T + 11, y + h - 5, 2, 2, '#fff'); } },
  chair(g, x, y, w, h, b) { block(g, x, y, w, h, 12, '#27376e', '#1b2750', '#4c61a6'); for (let i = 0; i < 12; i++) { const a = x + 5 + (i * 11) % (w - 10), c = y - 9 + Math.floor(i / 4) * 5; b(a, c, 3, 1, '#8c9bc9'); b(a + 1, c - 1, 1, 3, '#8c9bc9'); } b(x + 7, y + 10, w - 14, h - 18, '#5d5a63'); b(x + 9, y + 12, w - 18, h - 22, '#6f6b75'); for (let i = 0; i < 3; i++) b(x + 9, y + 16 + i * 6, w - 18, 1, '#5d5a63'); b(x + 12, y + 7, w - 24, 8, '#f1ead9'); },
  blanket(g, x, y, w, h, b) { block(g, x, y, w, h, 11, '#f7e6dc', '#eed0c5', '#fff'); for (let j = 0; j < (h + 8) / 9; j++) for (let i = 0; i < w / 11 - 1; i++) { const a = x + 4 + i * 11 + (j % 2) * 5, c = y - 8 + j * 9; if ((i + j) % 3 === 2) { b(a, c, 2, 2, '#f1c94f'); b(a + 3, c + 2, 2, 1, '#a9a4a0'); } else { b(a, c + 1, 5, 3, '#e8857b'); b(a + 1, c, 3, 5, '#e8857b'); b(a + 2, c + 2, 1, 1, '#b94a50'); } } },
  shelf(g, x, y, w, h, b) { block(g, x, y, w, h, 14, '#c98f5a', '#6d432c', '#f0c08a'); for (let i = 0; i < (w - 6) / 4; i++) { const t = 7 + noise(i, x) % 4; b(x + 3 + i * 4, y + h - 2 - t, 3, t, ['#d8495d', '#3f8f8a', '#efc04c', '#5668a8', '#f3e6cf'][noise(x, i) % 5]); } },
  plant(g, x, y, w, h, b) { b(x + 5, y + 8, 14, 14, LINE); b(x + 6, y + 9, 12, 12, '#d57a55'); b(x + 6, y + 9, 12, 3, '#eb9a72'); for (const [a, c, s] of [[2, -2, 9], [13, -2, 9], [7, -9, 10], [6, 1, 12]]) { b(x + a - 1, y + c - 1, s + 2, s + 2, LINE); } for (const [a, c, s] of [[2, -2, 9], [13, -2, 9], [7, -9, 10], [6, 1, 12]]) { b(x + a, y + c, s, s, '#4d9a58'); b(x + a + 1, y + c + 1, 3, 3, '#7cc67a'); } },
  bed(g, x, y, w, h, b) { block(g, x, y, w, h, 12, '#f7e6dc', '#a85a2c', '#fff'); b(x + 5, y - 8, w / 2 - 9, 13, '#fff'); b(x + w / 2 + 4, y - 8, w / 2 - 9, 13, '#fff'); b(x + 1, y + 10, w - 2, h - 24, '#8f86bd'); b(x + 1, y + 10, w - 2, 4, '#b9b2dd'); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) b(x + 6 + i * 11 + (j % 2) * 4, y + 18 + j * 7, 2, 2, '#f3d98a'); },
  hedge(g, x, y, w, h, b) { block(g, x, y, w, h, 12, '#4c9a4a', '#2f6d3b', '#8fd06f'); for (let i = 0; i < w * h / 34; i++) { const a = x + 2 + noise(i, x + y) % (w - 6), c = y - 10 + noise(y + 3, i) % (h + 6); b(a, c, 3, 2, i % 2 ? '#6bb85a' : '#3b8443'); if (i % 9 === 0) b(a, c, 2, 2, '#f7a3b8'); } },
  pot(g, x, y, w, h, b) { block(g, x + 2, y + 3, 20, 19, 12, '#6b4630', '#d57a55', '#eb9a72'); b(x + 3, y + 12, 18, 2, '#eb9a72'); },
  pond(g, x, y, w, h, b) { b(x, y, w, h, '#8c8f98'); b(x + 1, y + 1, w - 2, h - 2, '#c2c6cc'); b(x + 4, y + 4, w - 8, h - 8, '#3f8fb8'); b(x + 4, y + 7, w - 8, h - 11, '#5db4d4'); for (const [a, c] of [[12, 14], [44, 26], [30, 34]]) b(x + a, y + c, 10, 1, '#d2f1f7'); b(x + 52, y + 12, 9, 6, '#62ae58'); b(x + 54, y + 11, 3, 3, '#f7a3b8'); b(x + 18, y + 26, 6, 3, '#f28a4b'); },
};
const GLYPH = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 3, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], '+': [0, 2, 7, 2, 0], '!': [2, 2, 2, 0, 2], z: [0, 7, 2, 4, 7] };
function digits(g, text, x, y, c, k = 2) {
  const at = (ox, oy, col) => { g.fillStyle = col; [...text].forEach((ch, n) => GLYPH[ch].forEach((row, j) => { for (let i = 0; i < 3; i++) if (row & (4 >> i)) g.fillRect(x + ox + (n * 4 + i) * k, y + oy + j * k, k, k); })); };
  x = Math.round(x - text.length * 2 * k); y = Math.round(y);
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) at(a, b, LINE);
  at(0, 0, c);
}

export class View {
  constructor(canvas) { this.c = canvas; canvas.width = VW; canvas.height = VH; this.g = canvas.getContext('2d'); this.g.imageSmoothingEnabled = false; this.fx = []; this.shake = 0; }
  start(game) { this.game = game; this.fx = []; this.shake = 0; this.bg = document.createElement('canvas'); this.bg.width = VW; this.bg.height = VH; floor(this.bg.getContext('2d'), game.level); }
  event(e, calm) {
    if (e.points) this.fx.push({ k: 'num', x: X(e.x) + 12, y: Y(e.y) - 8, t: 0, life: 1.1, text: '+' + e.points, c: e.n > 1 ? '#ffd94f' : '#fff' });
    if (e.type === 'loop') { this.fx.push({ k: 'loop', t: 0, life: .55, area: [...e.area], loop: e.loop }); for (let i = 0; i < 6 + e.n * 5; i++) this.bit(e.x, e.y, ['#e9405f', '#ffd94f', '#fff'][i % 3]); }
    if (e.type === 'crash') { this.fx.push({ k: 'fall', t: 0, life: 4, item: e.item, x: X(e.x), y: Y(e.y), tx: X(this.game.mimi.x) + 6 }); if (!calm) this.shake = .25; }
    if (e.type === 'swish') this.fx.push({ k: 'ring', t: 0, life: .4 });
    if (e.type === 'hit') { if (!calm) this.shake = .35; for (let i = 0; i < 10; i++) this.bit(this.game.mimi.x, this.game.mimi.y, i % 2 ? '#aca6a8' : '#e6dccd'); }
    if (['pounce', 'fish', 'bonk', 'bite', 'box'].includes(e.type)) for (let i = 0; i < 7; i++) this.bit(e.x, e.y, { bite: '#e9405f', box: '#c98f55' }[e.type] || '#fff');
  }
  bit(x, y, c) { const a = Math.random() * 7; this.fx.push({ k: 'bit', x: X(x) + 12, y: Y(y) + 10, vx: Math.cos(a) * 50, vy: Math.sin(a) * 40 - 30, c, t: 0, life: .5 + Math.random() * .3 }); }
  tick(dt) { this.shake = Math.max(0, this.shake - dt); for (const f of this.fx) { f.t += dt; if (f.k === 'bit') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 160 * dt; } } this.fx = this.fx.filter(f => f.t < f.life); }

  draw(now) {
    const { g, game: G } = this, b = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (this.shake) g.translate(Math.round(Math.sin(now * 70) * 2), Math.round(Math.cos(now * 55) * 1));
    g.drawImage(this.bg, 0, 0);
    for (const f of this.fx) if (f.k === 'loop') {
      g.globalAlpha = .75 * (1 - f.t / f.life);
      for (const id of f.area) { const x = X(id % W), y = Y(Math.floor(id / W)); b(x, y, T, T, '#ff9fb0'); for (let i = 0; i < T; i += 6) { b(x + i, y + i, 6, 2, '#e9405f'); b(x + T - 6 - i, y + i, 6, 2, '#fff'); } }
      g.globalAlpha = 1;
    }
    this.yarn(b, G);
    const list = [], add = (y, f) => list.push([y, f]);
    for (const [k, x, y, w, h] of G.level.f) add(y + h - 1 + (k === 'pond' ? -9 : 0), () => {
      if (k !== 'pond') { g.globalAlpha = .22; b(X(x) + 3, Y(y + h) - 3, w * T, 6, '#2b1a2b'); g.globalAlpha = 1; }
      FURN[k](g, X(x), Y(y), w * T, h * T, b);
      for (const n of G.knocks) if (!n.down && n.x >= x && n.y >= y && n.x < x + w && n.y < y + h) g.drawImage(item(n.type), X(n.x), Y(n.y) - 15);
    });
    for (const x of G.boxes) if (x.back <= 0 && !x.used) add(x.y - .3, () => g.drawImage(item('box'), X(x.x) + 1, Y(x.y) + 1));
    const float = Math.round(Math.sin(now * 4) * 2);
    for (const k of ['fish', 'nip']) if (G[k] && (G[k].t > 2 || Math.floor(now * 8) % 2)) add(G[k].y, () => { this.shadow(b, G[k].x, G[k].y, 12); g.drawImage(item(k), X(G[k].x) + 1, Y(G[k].y) - 2 + float); });
    for (const c of G.critters) { const p = G.pos(c), flip = c.dir.x < 0 || (c.flip && !c.dir.x); c.flip = flip; const f = Math.floor(c.walk * 4) % 2;
      if (c.kind === 'mouse') add(p.y, () => { this.shadow(b, p.x, p.y, 14); g.drawImage(mouseSprite(!!flip, c.mv ? f : 0, c.tired > 0), Math.round(X(p.x)), Math.round(Y(p.y)) + 1); });
      else add(p.y + 1.5, () => { this.shadow(b, p.x, p.y, 10); g.drawImage(flySprite(c.hue, Math.floor(now * 9 + c.hue) % 2), Math.round(X(p.x)) + 1, Math.round(Y(p.y) - 9 + Math.sin(now * 5 + c.hue) * 2)); });
    }
    for (const d of G.dogs) { const p = G.pos(d); add(p.y + .01, () => this.dog(b, d, p, now)); }
    const m = G.mimi, p = G.pos(m); add(p.y + .02, () => this.mimi(b, m, p, now));
    list.sort((a, c) => a[0] - c[0]).forEach(l => l[1]());
    for (const f of this.fx) {
      if (f.k === 'bit') b(f.x, f.y, 2, 2, f.c);
      if (f.k === 'num') digits(g, f.text, f.x, f.y - f.t * 14, f.c);
      if (f.k === 'fall') { const t = Math.min(1, f.t * 2.5), bounce = -Math.sin(t * Math.PI) * 14; if (f.t < 3.3 || Math.floor(now * 10) % 2) { g.save(); g.translate(Math.round(f.x + (f.tx - f.x) * t) + 11, Math.round(f.y + 14 * t + bounce)); g.rotate(t * Math.PI / 2); g.drawImage(item(f.item), -11, -11); g.restore(); } if (f.t < 1) digits(g, '!', f.x + 12, f.y - 26, '#ffd94f'); }
      if (f.k === 'ring') { const r = 12 + f.t / f.life * 52; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; b(X(p.x) + 12 + Math.cos(a) * r, Y(p.y) + 12 + Math.sin(a) * r * .8, 3, 3, i % 2 ? '#fff' : '#aca6a8'); } }
    }
  }
  shadow(b, x, y, w) { this.g.globalAlpha = .22; b(X(x) + 12 - w / 2, Y(y) + 19, w, 3, '#2b1a2b'); b(X(x) + 14 - w / 2, Y(y) + 18, w - 4, 5, '#2b1a2b'); this.g.globalAlpha = 1; }
  yarn(b, G) {
    const t = G.trail; if (!t.length) return;
    const p = G.pos(G.mimi), pts = [...t.map(q => [X(q.x) + 12, Y(q.y) + 15]), [X(p.x) + 12, Y(p.y) + 15]];
    for (const [w, c, o] of [[6, '#7c1d38', 1], [4, '#e9405f', 0], [1, '#ffb3bf', -1]]) for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; b(Math.min(x0, x1) - w / 2, Math.min(y0, y1) - w / 2 + o, Math.round(Math.abs(x1 - x0)) + w, Math.round(Math.abs(y1 - y0)) + w, c); }
    this.g.drawImage(item('yarn'), pts[0][0] - 11, pts[0][1] - 13);
  }
  dog(b, d, p, now) {
    const x = Math.round(X(p.x)) - 12, y = Math.round(Y(p.y)) - 18, mood = d.stun && d.why !== 'proud' && d.why !== 'chew' ? 'out' : d.pant > 0 || d.wait > 0 ? 'pant' : 'on';
    this.shadow(b, p.x, p.y, d.kind === 'dachshund' ? 28 : 22);
    const f = d.stun || d.pant > 0 || d.wait > 0 ? 0 : Math.floor(d.walk * 3) % 4;
    this.g.drawImage(dogSprite(d.kind, d.dir.n, f, mood), x + (d.why === 'sneeze' ? Math.round(Math.sin(now * 50)) : 0), y);
    if (d.why === 'yarn') for (const [k, o] of [[14, 0], [20, 3], [26, -1], [31, 2]]) { b(x + 11 + o, y + k, 26, 3, '#7c1d38'); b(x + 11 + o, y + k, 26, 2, '#e9405f'); }
    if (d.why === 'chew') this.g.drawImage(item('yarn'), x + 12, y + 20);
    if (d.why === 'yarn' || d.why === 'dizzy') for (let i = 0; i < 3; i++) { const a = now * 5 + i * 2.1; b(x + 23 + Math.cos(a) * 13, y + 5 + Math.sin(a) * 3, 3, 3, '#ffd94f'); }
    if (this.game.hidden && !d.stun) digits(this.g, 'z', x + 36, y + 2 + Math.sin(now * 4) * 2, '#fff', 1);
  }
  mimi(b, m, p, now) {
    const G = this.game, x = Math.round(X(p.x)) - 12, y = Math.round(Y(p.y)) - 17;
    if (G.hidden) { this.shadow(b, p.x, p.y, 20); this.g.drawImage(mimiSprite('down', 0, 1, 'calm'), 0, 0, 48, 26, x, y + 4, 48, 26); this.g.drawImage(item('box'), 0, 8, 23, 14, Math.round(X(p.x)) + 1, Math.round(Y(p.y)) + 9, 23, 14); return; }
    if (G.safe > .5 && Math.floor(now * 12) % 2) return;
    const near = Math.min(9, ...G.dogs.filter(d => !d.stun).map(d => G.gap(d, m)));
    const mood = near < 2 || G.safe > 1.2 ? 'puff' : !m.mv && Math.floor(now * 5) % 17 === 0 ? 'blink' : 'calm';
    const sway = [0, 1, 2, 1][Math.floor(now * (near < 4 ? 14 : 4)) % 4];
    this.shadow(b, p.x, p.y, 22);
    if (G.zoom) for (let i = 1; i < 4; i++) b(x + 24 - m.dir.x * i * 9, y + 22 - m.dir.y * i * 9, 4, 4, ['#b98af0', '#7be07a', '#ffd94f'][i - 1]);
    this.g.drawImage(mimiSprite(m.dir.n, m.mv ? Math.floor(m.walk * 2.4) % 4 : 0, sway, mood), x, y);
  }
}

// Title picture, 300 x 170
export function drawTitle(c, now) {
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; const b = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  b(0, 0, 300, 170, '#d9d3c7'); for (let i = 0; i < 90; i++) b(noise(i, 3) % 300, noise(5, i) % 120, 2, 1, i % 2 ? '#e4dfd5' : '#cdc6b9');
  // armchair
  b(206, 32, 94, 138, LINE); b(212, 26, 88, 10, LINE); b(208, 34, 92, 136, '#27376e'); b(213, 28, 87, 8, '#27376e'); b(208, 40, 3, 90, '#4c61a6');
  for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) { const x = 216 + i * 15 + (j % 2) * 7, y = 38 + j * 13; b(x, y, 7, 1, '#6f80ba'); b(x + 3, y - 3, 1, 7, '#6f80ba'); b(x + 1, y - 2, 1, 1, '#6f80ba'); b(x + 5, y - 2, 1, 1, '#6f80ba'); }
  b(252, 24, 48, 90, LINE); b(254, 26, 46, 88, '#5d5a63'); for (let i = 0; i < 6; i++) b(254, 34 + i * 14, 46, 1, '#75717c'); b(262, 66, 38, 46, '#f1ead9'); b(222, 108, 78, 62, LINE); b(224, 110, 76, 60, '#6f6b75'); for (let i = 0; i < 4; i++) b(224, 120 + i * 13, 76, 1, '#5d5a63');
  // table
  b(0, 126, 226, 44, LINE); b(0, 127, 224, 12, '#c2703a'); b(0, 127, 224, 2, '#f0b077'); for (let i = 0; i < 5; i++) b(8 + i * 41, 131 + i % 3 * 3, 30, 1, '#a85a2c'); b(0, 140, 218, 30, '#8f4a24'); b(10, 146, 92, 24, '#7a3d20'); b(12, 148, 88, 22, '#9c5229'); b(120, 146, 88, 24, '#7a3d20'); b(122, 148, 84, 22, '#9c5229');
  for (const [k, x, y, s] of [['bottle', 2, 82, 2], ['soap', 42, 84, 2], ['books', 86, 88, 2], ['tissue', 84, 64, 2]]) g.drawImage(item(k), x, y, 23 * s, 22 * s);
  const blink = Math.floor(now * 6) % 23 === 0;
  g.drawImage(mimiSitting(Math.floor(now * 3) % 4, blink ? 'blink' : 'open'), 88, 38);
  // a mouse trots by along the drawer edge
  const mx = (now * 26) % 420 - 60; g.drawImage(mouseSprite(false, Math.floor(now * 8) % 2, false), Math.round(mx), 151);
}
