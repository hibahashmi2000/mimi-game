import { W, H } from './levels.js';
import { mimiSprite, dogSprite, mouseSprite, flySprite, item, strand } from './sprites.js';
import { T, UP, INK, C, block, walls, floor, hero } from './tiles.js';
import { Pix, memo } from './pix.js';

// The room plus one ring of border tiles, so the whole picture is an exact grid.
export const VW = (W + 2) * T, VH = (H + 2) * T;
const side = (x, y) => (Math.abs(x) > Math.abs(y) ? (x > 0 ? 'e' : 'w') : y > 0 ? 's' : 'n');
const LINE = INK, SHADE = 'rgba(42,20,24,.26)', X = x => (x + 1) * T, Y = y => (y + 1) * T;

// Neighbouring blocks join up, so each one needs to know who is beside it. The look repeats left to right.
const isBlock = (L, x, y) => L.blocks.some(b => b[0] === x && b[1] === y);
const look = L => new Map(L.blocks.map(([x, y]) => [`${x},${y}`, block(L.theme, { n: isBlock(L, x, y - 1), e: isBlock(L, x + 1, y), s: isBlock(L, x, y + 1), w: isBlock(L, x - 1, y) }, (Math.min(x, W - 1 - x) + y * 3) % 6)]));

function room(g, L) {
  const h = L.hero;
  walls(g, L.theme, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { g.fillStyle = floor(L.theme, x, y); g.fillRect(X(x), Y(y), T, T); }
  g.fillStyle = SHADE; g.beginPath(); // one path, so overlapping shadows don't darken twice
  g.rect(X(0), Y(0), W * T, 6); g.rect(X(0), Y(0) + 6, 4, H * T - 6);
  for (const [x, y] of L.blocks) { if (!isBlock(L, x, y + 1)) g.rect(X(x) + (isBlock(L, x - 1, y) ? 0 : 3), Y(y) + T, isBlock(L, x - 1, y) ? T : T - 3, 5); if (!isBlock(L, x + 1, y)) g.rect(X(x) + T, Y(y) + 4, 4, T + (isBlock(L, x, y + 1) ? -4 : 1)); }
  g.rect(X(h.x) + 4, Y(h.y + h.h), h.w * T - 4, 5); g.rect(X(h.x + h.w), Y(h.y) + 20, 4, h.h * T - 15);
  g.fill('nonzero');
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
    if (e.lost) this.fx.push({ k: 'loose', t: 0, life: .7, tiles: e.lost, ball: e.ball });
    if (e.type === 'crash') { this.fx.push({ k: 'fall', t: 0, life: 4, x: X(e.x), y: Y(e.y), tx: X(this.game.mimi.x), ty: Y(this.game.mimi.y) }); if (!calm) this.shake = .25; }
    if (e.type === 'swish') this.fx.push({ k: 'ring', t: 0, life: .4 });
    if (e.type === 'hit') { if (!calm) this.shake = .35; for (let i = 0; i < 10; i++) this.bit(this.game.mimi.x, this.game.mimi.y, i % 2 ? '#aeaab4' : '#fbe3c0'); }
    const c = { pounce: '#fff', gold: '#ffd25e', fish: C.sky[0], bonk: '#fff', bite: C.yarn[1], trip: '#ffd25e', box: '#d9a45e' }[e.type];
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
    for (const f of this.fx) if (f.k === 'loose' && Math.floor(f.t * 12) % 3 < 2) this.strand(put, f.tiles, f.ball);
    this.yarn(put, G);
    const list = [], add = (y, f) => list.push([y, f]);
    for (const [x, y] of L.blocks) add(y, () => {
      put(this.blocks.get(`${x},${y}`), X(x), Y(y) - UP);
      const n = G.knocks.find(n => !n.down && n.x === x && n.y === y); if (n) { b(X(x) + 7, Y(y) + 7, 19, 3, SHADE); put(item('pot'), X(x), Y(y) - 20); }
    });
    const h = L.hero; add(h.y + h.h - 1, () => put(hero(h.kind), X(h.x), Y(h.y + h.h) - 108));
    for (const x of G.boxes) if (x.back <= 0 && !x.used) add(x.y - .3, () => { this.shadow(b, x.x, x.y, 28); put(item('box'), X(x.x), Y(x.y) + 1); });
    const float = Math.round(Math.sin(now * 4) * 2);
    for (const k of ['gold', 'nip']) if (G[k] && (G[k].t > 2 || Math.floor(now * 8) % 2)) add(G[k].y, () => { this.shadow(b, G[k].x, G[k].y, 18); put(item(k), X(G[k].x), Y(G[k].y) - 3 + float); const s = Math.floor(now * 6) % 4; for (const [i, a, c] of [[0, 3, 4], [1, 27, 8], [2, 24, 26], [3, 5, 24]]) if (s === i) { b(X(G[k].x) + a - 2, Y(G[k].y) + c, 5, 1, '#fff'); b(X(G[k].x) + a, Y(G[k].y) + c - 2, 1, 5, '#fff'); } });
    for (const c of G.critters) {
      const p = G.pos(c), flip = c.dir.x < 0 || (c.flip && !c.dir.x); c.flip = flip;
      if (c.kind === 'mouse') add(p.y, () => { this.shadow(b, p.x, p.y, 20); put(mouseSprite(!!flip, c.mv ? Math.floor(c.walk * 5) % 2 : 0, c.tired > 0), X(p.x), Y(p.y)); if (c.balk) digits(g, '!', X(p.x) + 16, Y(p.y) - 6, '#ffd25e'); });
      else add(p.y + 1.5, () => { this.shadow(b, p.x, p.y, 14); put(flySprite(c.hue, Math.floor(now * 9 + c.hue) % 2), X(p.x), Y(p.y) - 10 + Math.sin(now * 5 + c.hue) * 2); });
    }
    for (const d of G.dogs) { const p = G.pos(d); add(p.y + .01, () => this.dog(b, put, d, p, now)); }
    const m = G.mimi, p = G.pos(m); add(p.y + .02, () => this.mimi(b, put, m, p, now));
    list.sort((a, c) => a[0] - c[0]).forEach(l => l[1]());
    for (const f of this.fx) {
      if (f.k === 'bit') { b(f.x - 1, f.y - 1, 5, 5, LINE); b(f.x, f.y, 3, 3, f.c); }
      if (f.k === 'num') digits(g, f.text, f.x, f.y - f.t * 18, f.c);
      if (f.k === 'fall') { const t = Math.min(1, f.t * 2.5); if (f.t < 3.3 || Math.floor(now * 10) % 2) { g.save(); g.translate(Math.round(f.x + (f.tx - f.x) * t) + 16, Math.round(f.y + (f.ty - f.y) * t - Math.sin(t * Math.PI) * 18) + 16); g.rotate(Math.round(t * 2) * Math.PI / 4); g.drawImage(item('pot'), -16, -16); g.restore(); } if (f.t < 1) digits(g, '!', f.x + 16, f.y - 34, '#ffd25e', 3); }
      if (f.k === 'ring') { const r = 16 + f.t / f.life * 70; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; b(X(p.x) + 16 + Math.cos(a) * r, Y(p.y) + 16 + Math.sin(a) * r * .85, 4, 4, i % 2 ? '#fff' : '#aeaab4'); } }
    }
    this.og.drawImage(this.low, 0, 0, this.out.width, this.out.height);
  }
  shadow(b, x, y, w) { this.g.drawImage(blot(w), Math.round(X(x)) + 16 - w / 2, Math.round(Y(y)) + 24); }
  // The trail is one thin strand from the ball, or from a snapped end, to wherever Mimi is right now.
  yarn(put, G) {
    const t = G.trail; if (!t.length) return;
    const p = G.pos(G.mimi), z = t[t.length - 1], dx = p.x - z.x, dy = p.y - z.y, off = Math.abs(dx) + Math.abs(dy), out = off ? side(dx, dy) : '';
    const tiles = [...t]; if (off > .5) tiles.push({ x: z.x + Math.sign(dx), y: z.y + Math.sign(dy) });
    const back = t[t.length - 2]; // rewinding: Mimi is on her way back over her own yarn
    if (back && off && side(back.x - z.x, back.y - z.y) === out) tiles.length = t.length - (off > .5 ? 1 : 0);
    this.strand(put, tiles, !G.cut, tiles.length === t.length && out !== (back ? side(back.x - z.x, back.y - z.y) : '') ? out : '');
  }
  strand(put, tiles, ball, out = '') {
    const parts = tiles.map((t, i) => { const a = tiles[i - 1], b = tiles[i + 1]; return [a ? side(a.x - t.x, a.y - t.y) : ball ? '' : 'x', b ? side(b.x - t.x, b.y - t.y) : out, X(t.x), Y(t.y)]; }).filter(q => q[0] || q[1]).filter(q => q[0] !== 'x' || q[1]);
    for (const [a, b, x, y] of parts) put(strand(a, b, SHADE), x, y);
    for (const [a, b, x, y] of parts) put(strand(a, b), x, y);
    if (ball) put(item('yarn'), X(tiles[0].x), Y(tiles[0].y));
  }
  dog(b, put, d, p, now) {
    const x = X(p.x) - 8 + (d.why === 'sneeze' ? Math.sin(now * 50) : 0), y = Y(p.y) - 21, still = d.stun || d.pant > 0 || d.wait > 0;
    this.shadow(b, p.x, p.y, 28);
    if (d.why === 'trip') { const g = this.g; g.save(); g.translate(x + 24, y + 37); g.rotate(d.dir.x < 0 ? -Math.PI / 2 : Math.PI / 2); g.drawImage(dogSprite(d.kind, 'down', 0, 'out'), -24, -36); g.restore(); } // flat on its side
    else put(dogSprite(d.kind, d.dir.n, still ? 0 : Math.floor(d.walk * 3) % 4, d.stun && d.why !== 'proud' && d.why !== 'chew' ? 'out' : d.pant > 0 || d.wait > 0 ? 'pant' : 'on'), x, y);
    if (d.why === 'yarn') for (const [k, o] of [[21, 1], [36, 3], [42, 0]]) { b(x + 8 + o, y + k, 30, 5, C.yarn[3]); b(x + 9 + o, y + k + 1, 28, 3, C.yarn[1]); for (let i = 0; i < 7; i++) b(x + 11 + o + i * 4, y + k + 1, 2, 1, C.yarn[0]); }
    if (d.why === 'chew') put(item('yarn'), x + 14, y + 27);
    if (d.why === 'yarn' || d.why === 'dizzy' || d.why === 'trip') for (let i = 0; i < 3; i++) { const a = now * 5 + i * 2.1, sx = x + 22 + Math.cos(a) * 17, sy = y + 6 + Math.sin(a) * 4; b(sx - 1, sy - 1, 6, 6, LINE); b(sx, sy, 4, 4, '#ffd25e'); }
    if (this.game.hidden && !d.stun) digits(this.g, 'z', x + 44, y + 4 + Math.sin(now * 4) * 2, '#fff');
  }
  mimi(b, put, m, p, now) {
    const G = this.game, x = Math.round(X(p.x)) - 8, y = Math.round(Y(p.y)) - 21;
    if (G.hidden) { this.shadow(b, p.x, p.y, 28); put(item('box'), x + 8, y + 22); this.g.drawImage(mimiSprite('down', 0, 1, Math.floor(now * 5) % 17 ? 'calm' : 'blink'), 0, 0, 36, 34, x, y + 1, 36, 34); this.g.drawImage(item('box'), 0, 12, 32, 20, x + 8, y + 34, 32, 20); return; }
    if (G.safe > .5 && Math.floor(now * 12) % 2) return;
    const near = Math.min(9, ...G.dogs.filter(d => !d.stun).map(d => G.gap(d, m)));
    const mood = near < 2 || G.safe > 1.2 ? 'puff' : !m.mv && Math.floor(now * 5) % 17 === 0 ? 'blink' : 'calm';
    this.shadow(b, p.x, p.y, 22);
    if (G.zoom) for (let i = 1; i < 5; i++) { const c = ['#ea86ac', '#ffd25e', '#8cc63e', '#5cb3d9'][i - 1]; b(x + 21 - m.dir.x * i * 9, y + 30 - m.dir.y * i * 9, 6, 6, LINE); b(x + 22 - m.dir.x * i * 9, y + 31 - m.dir.y * i * 9, 4, 4, c); }
    put(mimiSprite(m.dir.n, m.mv ? Math.floor(m.walk * 2.4) % 4 : 0, [0, 1, 2, 1][Math.floor(now * (near < 4 ? 14 : 4)) % 4], mood), x, y);
  }
}

// Title picture, 300 x 170. Everything is drawn with one 4 px pixel: Mimi on her strand of yarn, a dog and a passing mouse.
export function drawTitle(c, now) {
  const g = c.getContext('2d'), b = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(x, y, w, h); }; g.imageSmoothingEnabled = false;
  b(0, 0, 300, 170, '#a9c9b4'); for (let x = 0; x < 300; x += 40) b(x, 0, 20, 104, '#b4d2bd');
  b(0, 100, 300, 4, INK); b(0, 104, 300, 8, '#fff6ec'); b(0, 112, 300, 4, INK);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 10; x++) b(x * 32 - 8, 116 + y * 32, 32, 32, (x + y) % 2 ? '#efcb98' : '#e4b981');
  const shade = (x, y, w) => b(x, y, w, 8, 'rgba(42,20,24,.26)'), wag = Math.floor(now * 5) % 4;
  g.drawImage(mouseSprite(false, Math.floor(now * 8) % 2, false, 4), Math.round((now * 26) % 460 / 4) * 4 - 80, 60);
  for (const s of [SHADE, '']) for (const x of [8, 72, 136, 200]) g.drawImage(strand(x > 8 ? 'w' : '', 'e', s, 4), x, 100);
  g.drawImage(item('yarn', 4), 8, 100);
  shade(212, 148, 72); g.drawImage(dogSprite('bulldog', 'down', 0, Math.floor(now / 3) % 2 ? 'pant' : 'on', 4), 200, 48);
  g.drawImage(flySprite(0, Math.floor(now * 6) % 2, 4), 44, 16 + Math.round(Math.sin(now * 2) * 2) * 4);
  g.drawImage(mimiSprite('down', 0, [0, 1, 2, 1][wag], Math.floor(now * 6) % 23 === 0 ? 'blink' : 'calm', 4), 122, 28);
}
