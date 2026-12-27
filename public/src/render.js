import { W, H } from './levels.js';
import { mimiSprite, dogSprite, mouseSprite, flySprite, item, mimiSitting } from './sprites.js';
import { T, UP, INK, C, block, walls, floor, ground, hero, CLOTH, CLOTH_DIM } from './tiles.js';
import { Pix, memo } from './pix.js';

// The room plus one ring of border tiles, so the whole picture is an exact grid.
export const VW = (W + 2) * T, VH = (H + 2) * T;
const LINE = INK, SHADE = 'rgba(42,20,24,.26)', X = x => (x + 1) * T, Y = y => (y + 1) * T;

// Neighbouring blocks join up, so each one needs to know who is beside it. The look repeats left to right.
const isBlock = (L, x, y) => L.blocks.some(b => b[0] === x && b[1] === y);
const look = L => new Map(L.blocks.map(([x, y]) => [`${x},${y}`, block(L.theme, { n: isBlock(L, x, y - 1), e: isBlock(L, x + 1, y), s: isBlock(L, x, y + 1), w: isBlock(L, x - 1, y) }, (Math.min(x, W - 1 - x) + y * 3) % 6, L.decor?.find(d => d[1] === x && d[2] === y)?.[0])]));

function room(g, L) {
  const put = (c, x, y) => g.drawImage(c, x, y), h = L.hero;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(floor(L.theme, x, y), X(x), Y(y));
  const rug = ground(h.kind); put(rug, X(h.x) + 48 - rug.width / 2, Y(h.y) + 52 - rug.height / 2);
  g.fillStyle = SHADE; g.beginPath(); // one path, so overlapping shadows don't darken twice
  g.rect(X(0), Y(0), W * T, 6); g.rect(X(0), Y(0) + 6, 4, H * T - 6);
  for (const [x, y] of L.blocks) { if (!isBlock(L, x, y + 1)) g.rect(X(x) + (isBlock(L, x - 1, y) ? 0 : 3), Y(y) + T, isBlock(L, x - 1, y) ? T : T - 3, 5); if (!isBlock(L, x + 1, y)) g.rect(X(x) + T, Y(y) + 4, 4, T + (isBlock(L, x, y + 1) ? -4 : 1)); }
  g.rect(X(h.x) + 4, Y(h.y + h.h), h.w * T - 4, 5); g.rect(X(h.x + h.w), Y(h.y) + 20, 4, h.h * T - 15);
  g.fill('nonzero');
  walls(g, L.theme, W, H);
}

const GLYPH = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 3, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], '+': [0, 2, 7, 2, 0], '!': [2, 2, 2, 0, 2], z: [0, 7, 2, 4, 7] };
function digits(g, text, x, y, c, k = 2) {
  const at = (ox, oy, col) => { g.fillStyle = col; [...text].forEach((ch, n) => GLYPH[ch].forEach((row, j) => { for (let i = 0; i < 3; i++) if (row & (4 >> i)) g.fillRect(x + ox + (n * 4 + i) * k, y + oy + j * k, k, k); })); };
  x = Math.round(x - text.length * 2 * k); y = Math.round(y);
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [0, 2]]) at(a, b, LINE);
  at(0, 0, c);
}

const blot = w => memo('s' + w, () => { const r = new Pix(w, 8); r.ell(w / 2 - .5, 3.5, w / 2 - .5, 3.5, SHADE); return r.canvas(); });

export class View {
  constructor(canvas) {
    this.out = canvas; this.low = document.createElement('canvas'); this.low.width = VW; this.low.height = VH;
    this.g = this.low.getContext('2d'); this.g.imageSmoothingEnabled = false; this.fx = []; this.shake = 0; this.size(2);
  }
  // Draw at a whole-number scale, then let the browser shrink it, so every pixel comes out the same size.
  size(n) { if (this.out.width !== VW * n) { this.out.width = VW * n; this.out.height = VH * n; } this.og = this.out.getContext('2d'); this.og.imageSmoothingEnabled = false; }
  start(game) { this.game = game; this.fx = []; this.shake = 0; this.bg = document.createElement('canvas'); this.bg.width = VW; this.bg.height = VH; room(this.bg.getContext('2d'), game.level); this.blocks = look(game.level); }
  event(e, calm) {
    if (e.points) this.fx.push({ k: 'num', x: X(e.x) + 16, y: Y(e.y) - 10, t: 0, life: 1.1, text: '+' + e.points, c: e.points >= 50 ? '#ffd25e' : '#fff' });
    if (e.type === 'loop') { this.fx.push({ k: 'loop', t: 0, life: .55, area: [...e.area] }); for (let i = 0; i < 6 + e.n * 5; i++) this.bit(e.x, e.y, [C.yarn[1], '#ffd25e', '#fff'][i % 3]); }
    if (e.type === 'crash') { this.fx.push({ k: 'fall', t: 0, life: 4, item: e.item, x: X(e.x), y: Y(e.y), tx: X(this.game.mimi.x), ty: Y(this.game.mimi.y) }); if (!calm) this.shake = .25; }
    if (e.type === 'swish') this.fx.push({ k: 'ring', t: 0, life: .4 });
    if (e.type === 'hit') { if (!calm) this.shake = .35; for (let i = 0; i < 10; i++) this.bit(this.game.mimi.x, this.game.mimi.y, i % 2 ? '#aeaab4' : '#fbe3c0'); }
    const c = { pounce: '#fff', gold: '#ffd25e', fish: C.sky[0], bonk: '#fff', bite: C.yarn[1], box: '#d9a45e' }[e.type];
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
      for (const id of f.area) { const x = X(id % W), y = Y(Math.floor(id / W)); b(x, y, T, T, C.yarn[0]); for (let i = 0; i < T; i += 8) { b(x + i, y + i, 8, 3, C.yarn[1]); b(x + T - 8 - i, y + i, 8, 3, '#fff'); } }
      g.globalAlpha = 1;
    }
    for (const f of G.fish) { // a block just below would hide the fish, so nudge it up
      const hid = this.blocks.has(`${f.x},${f.y + 1}`), s = Math.floor(now * 2 + f.x * .7 + f.y) % 6 === 0; if (!hid) this.shadow(b, f.x, f.y, 20); put(item('fish'), X(f.x), Y(f.y) - (s ? 1 : 0) - (hid ? 9 : 0));
    }
    this.yarn(b, G);
    const list = [], add = (y, f) => list.push([y, f]);
    for (const [x, y] of L.blocks) add(y, () => {
      put(this.blocks.get(`${x},${y}`), X(x), Y(y) - UP);
      const n = G.knocks.find(n => !n.down && n.x === x && n.y === y); if (n) { b(X(x) + 7, Y(y) + 7, 19, 3, SHADE); put(item(n.type), X(x), Y(y) - 20); }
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
      if (f.k === 'fall') { const t = Math.min(1, f.t * 2.5); if (f.t < 3.3 || Math.floor(now * 10) % 2) { g.save(); g.translate(Math.round(f.x + (f.tx - f.x) * t) + 16, Math.round(f.y + (f.ty - f.y) * t - Math.sin(t * Math.PI) * 18) + 16); g.rotate(Math.round(t * 2) * Math.PI / 4); g.drawImage(item(f.item), -16, -16); g.restore(); } if (f.t < 1) digits(g, '!', f.x + 16, f.y - 34, '#ffd25e', 3); }
      if (f.k === 'ring') { const r = 16 + f.t / f.life * 70; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; b(X(p.x) + 16 + Math.cos(a) * r, Y(p.y) + 16 + Math.sin(a) * r * .85, 4, 4, i % 2 ? '#fff' : '#aeaab4'); } }
    }
    this.og.drawImage(this.low, 0, 0, this.out.width, this.out.height);
  }
  shadow(b, x, y, w) { this.g.drawImage(blot(w), Math.round(X(x)) + 16 - w / 2, Math.round(Y(y)) + 24); }
  yarn(b, G) {
    const t = G.trail; if (!t.length) return;
    const p = G.pos(G.mimi), pts = [...t.map(q => [X(q.x) + 16, Y(q.y) + 19]), [Math.round(X(p.x)) + 16, Math.round(Y(p.y)) + 19]], dots = [];
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.abs(x1 - x0) + Math.abs(y1 - y0); for (let k = 0; k < n; k++) dots.push([x0 + Math.sign(x1 - x0) * k, y0 + Math.sign(y1 - y0) * k, y0 === y1]); }
    this.g.fillStyle = SHADE; this.g.beginPath(); for (const [x, y] of dots) this.g.rect(x - 4, y - 2, 8, 8); this.g.fill('nonzero');
    for (const [x, y] of dots) b(x - 4, y - 4, 8, 8, C.yarn[3]);
    for (const [x, y] of dots) b(x - 3, y - 3, 6, 6, C.yarn[1]);
    dots.forEach(([x, y, flat], i) => { if (flat) b(x, y + 1, 1, 2, C.yarn[2]); else b(x + 1, y, 2, 1, C.yarn[2]); const k = i % 7; if (k < 5) flat ? b(x, y + 1 - k, 1, 1, C.yarn[0]) : b(x + 1 - k, y, 1, 1, C.yarn[0]); }); // twist
    this.g.drawImage(item('yarn'), pts[0][0] - 16, pts[0][1] - 19);
  }
  dog(b, put, d, p, now) {
    const x = X(p.x) - 8 + (d.why === 'sneeze' ? Math.sin(now * 50) : 0), y = Y(p.y) - 21, still = d.stun || d.pant > 0 || d.wait > 0;
    this.shadow(b, p.x, p.y, 28);
    put(dogSprite(d.kind, d.dir.n, still ? 0 : Math.floor(d.walk * 3) % 4, d.stun && d.why !== 'proud' && d.why !== 'chew' ? 'out' : d.pant > 0 || d.wait > 0 ? 'pant' : 'on'), x, y);
    if (d.why === 'yarn') for (const [k, o] of [[21, 1], [36, 3], [42, 0]]) { b(x + 8 + o, y + k, 30, 5, C.yarn[3]); b(x + 9 + o, y + k + 1, 28, 3, C.yarn[1]); for (let i = 0; i < 7; i++) b(x + 11 + o + i * 4, y + k + 1, 2, 1, C.yarn[0]); }
    if (d.why === 'chew') put(item('yarn'), x + 14, y + 27);
    if (d.why === 'yarn' || d.why === 'dizzy') for (let i = 0; i < 3; i++) { const a = now * 5 + i * 2.1, sx = x + 22 + Math.cos(a) * 17, sy = y + 6 + Math.sin(a) * 4; b(sx - 1, sy - 1, 6, 6, LINE); b(sx, sy, 4, 4, '#ffd25e'); }
    if (this.game.hidden && !d.stun) digits(this.g, 'z', x + 44, y + 4 + Math.sin(now * 4) * 2, '#fff');
  }
  mimi(b, put, m, p, now) {
    const G = this.game, x = Math.round(X(p.x)) - 8, y = Math.round(Y(p.y)) - 21;
    if (G.hidden) { this.shadow(b, p.x, p.y, 28); put(item('box'), x + 8, y + 22); this.g.drawImage(mimiSprite('down', 0, 1, Math.floor(now * 5) % 17 ? 'calm' : 'blink'), 0, 0, 37, 40, x, y - 5, 37, 40); this.g.drawImage(item('box'), 0, 12, 32, 20, x + 8, y + 34, 32, 20); return; }
    if (G.safe > .5 && Math.floor(now * 12) % 2) return;
    const near = Math.min(9, ...G.dogs.filter(d => !d.stun).map(d => G.gap(d, m)));
    const mood = near < 2 || G.safe > 1.2 ? 'puff' : !m.mv && Math.floor(now * 5) % 17 === 0 ? 'blink' : 'calm';
    this.shadow(b, p.x, p.y, 22);
    if (G.zoom) for (let i = 1; i < 5; i++) { const c = ['#ea86ac', '#ffd25e', '#8cc63e', '#5cb3d9'][i - 1]; b(x + 21 - m.dir.x * i * 9, y + 30 - m.dir.y * i * 9, 6, 6, LINE); b(x + 22 - m.dir.x * i * 9, y + 31 - m.dir.y * i * 9, 4, 4, c); }
    put(mimiSprite(m.dir.n, m.mv ? Math.floor(m.walk * 2.4) % 4 : 0, [0, 1, 2, 1][Math.floor(now * (near < 4 ? 14 : 4)) % 4], mood), x, y);
  }
}

// Title picture, 300 x 170: the living room, with Mimi on the coffee table
const scene = () => memo('scene', () => {
  const r = new Pix(300, 170), W = C.gold, N = C.walnut, P = C.pine;
  r.rect(0, 0, 300, 122, '#f6cfa8'); for (let x = 0; x < 300; x += 20) r.rect(x, 0, 10, 122, '#f2c598');
  for (let j = 0; j < 6; j++) for (let i = 0; i < 15; i++) r.art(i * 20 + 13, j * 18 + 5 + (i % 2) * 9, ['.x.', 'xxx', '.x.'], { x: '#fbe3c4' });
  r.rect(0, 92, 300, 30, C.sage[1]); r.rect(0, 90, 300, 4, INK); r.rect(0, 91, 300, 2, C.sage[0]); for (let x = 8; x < 300; x += 28) { r.rect(x, 98, 22, 22, C.sage[2]); r.rect(x + 1, 99, 21, 21, C.sage[0]); r.rect(x + 1, 99, 20, 20, C.sage[1]); }
  // window with curtains
  r.rr(12, 8, 78, 62, INK); r.rect(13, 9, 76, 60, W[1]); r.rect(13, 9, 76, 2, W[0]); r.rect(17, 13, 68, 52, '#bfe6f2'); r.rect(17, 40, 68, 25, '#e4f5ee');
  r.paint(() => { for (const [x, y, w] of [[34, 24, 8], [66, 30, 10], [42, 26, 6]]) { r.ell(x, y, w, 3.4, '#fff'); } for (let x = 17; x < 85; x++) { const h = 9 + Math.round(3 * Math.sin(x * .13)), k = 5 + Math.round(3 * Math.sin(x * .2 + 2)); r.rect(x, 65 - h - 5, 1, h + 5, '#a8cf7c'); r.rect(x, 65 - k, 1, k, C.leaf[1]); } });
  r.rect(50, 13, 3, 52, W[1]); r.rect(49, 13, 1, 52, W[3]); r.rect(17, 36, 68, 3, W[1]); r.rect(17, 39, 68, 1, W[3]); r.rr(8, 68, 86, 6, INK); r.rect(9, 69, 84, 2, W[0]); r.rect(9, 71, 84, 2, W[1]);
  for (const [x, d] of [[12, 1], [89, -1]]) { r.poly([[x, 6], [x + d * 20, 6], [x + d * 12, 40], [x + d * 8, 66], [x, 66]], INK); r.poly([[x + d, 7], [x + d * 19, 7], [x + d * 11, 40], [x + d * 7, 65], [x + d, 65]], C.red[1]); for (const k of [4, 9]) r.line(x + d * k * 1.5, 8, x + d * k * .7, 64, C.red[2]); r.line(x + d * 3, 8, x + d * 2, 64, C.red[0]); } r.rr(6, 3, 90, 5, INK); r.rect(7, 4, 88, 2, W[0]); r.rect(7, 6, 88, 1, W[2]);
  // shelf with a plant and books
  r.rr(196, 46, 74, 6, INK); r.rect(197, 47, 72, 2, N[0]); r.rect(197, 49, 72, 2, N[1]);
  let bx = 200; for (const [w, h, c] of [[5, 20, C.teal], [4, 17, C.honey], [6, 21, C.navy], [4, 18, C.red], [5, 16, C.sage]]) { r.rect(bx, 46 - h, w + 1, h, INK); r.rect(bx + 1, 47 - h, w - 1, h - 1, c[1]); r.rect(bx + 1, 47 - h, 1, h - 1, c[0]); r.rect(bx + 1, 50 - h, w - 1, 1, c[2]); bx += w; }
  for (const [a, b] of [[-9, -12], [-5, -17], [0, -19], [5, -16], [9, -11], [-3, -13], [4, -12]]) r.line(250, 36, 250 + a, 36 + b, INK, 5); for (const [i, [a, b]] of [[-9, -12], [-5, -17], [0, -19], [5, -16], [9, -11], [-3, -13], [4, -12]].entries()) r.line(250, 36, 250 + a, 36 + b, C.leaf[i % 3], 3);
  r.rr(243, 34, 15, 12, INK); r.rect(244, 35, 13, 10, C.cream[1]); r.rect(244, 35, 13, 2, C.cream[0]); r.rect(254, 37, 3, 8, C.cream[2]);
  // floor
  r.rect(0, 122, 300, 48, '#e2b479'); r.rect(0, 120, 300, 3, INK); r.rect(0, 121, 300, 1, C.sage[3]); for (let y = 130; y < 170; y += 9) { r.rect(0, y, 300, 1, '#c8925a'); for (let x = (y * 7) % 50; x < 300; x += 62) r.rect(x, y - 8, 1, 8, '#c8925a'); }
  r.rect(196, 156, 104, 14, INK); r.rect(196, 157, 104, 13, '#c2574a'); r.rect(196, 159, 104, 2, '#f7d9a6'); for (let x = 202; x < 300; x += 12) r.rect(x, 164, 3, 3, '#f7d9a6');
  // coffee table with a gingham runner
  r.rect(0, 124, 216, 46, INK); r.rect(0, 125, 215, 14, N[1]); r.rect(0, 125, 215, 2, N[0]); for (const [x, y, w] of [[8, 131, 22], [44, 135, 16], [176, 131, 24], [196, 135, 12]]) r.rect(x, y, w, 1, N[2]); r.rect(0, 138, 215, 1, INK);
  r.rect(0, 139, 211, 31, N[2]); for (const x of [8, 110]) { r.rr(x, 142, 94, 28, INK); r.rect(x + 1, 143, 92, 27, N[1]); r.rect(x + 1, 143, 92, 2, N[0]); r.rect(x + 5, 148, 84, 22, N[2]); r.rect(x + 6, 149, 82, 21, N[1]); r.ell(x + 46, 158, 5, 5, INK); r.orb(x + 46, 158, 4, 4, W); }
  const q = CLOTH; for (let y = 125; y < 152; y++) for (let x = 84; x < 176; x++) { const a = Math.floor((x - 84) / 6) % 2, b = Math.floor((y - 125) / 5) % 2, k = y > 138 ? CLOTH_DIM : q; r.px(x, y, a && b ? k[2] : a || b ? k[1] : k[0]); } r.rect(83, 125, 1, 27, INK); r.rect(176, 125, 1, 27, INK); r.rect(84, 138, 92, 1, '#a8443f'); r.rect(84, 150, 92, 2, '#fff4ea'); r.rect(84, 152, 92, 1, INK);
  return r.canvas();
});
export function drawTitle(c, now) {
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(scene(), 0, 0);
  g.drawImage(hero('chair'), 206, 60); g.drawImage(item('bottle'), 2, 103); g.drawImage(item('soap'), 28, 103); g.drawImage(item('books'), 54, 103); g.drawImage(item('tissue'), 54, 81); g.drawImage(item('roses'), 180, 103);
  g.drawImage(mimiSitting(Math.floor(now * 3) % 4, Math.floor(now * 6) % 23 === 0 ? 'blink' : 'open'), 87, 36);
  g.drawImage(item('yarn'), 70, 112);
  g.drawImage(mouseSprite(false, Math.floor(now * 8) % 2, false), Math.round((now * 26) % 420 - 60), 141);
}
