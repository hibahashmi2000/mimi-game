import { W, H, DOGS } from './levels.js';
import { SCARE, GHOST } from './game.js';
import { mimiSprite, scaredSprite, ghostSprite, dogSprite, mouseSprite, pigeonSprite, frogSprite, dotSprite, bagSprite, item, strand } from './sprites.js';
import { T, UP, INK, C, UI, block, walls, floor, hero } from './tiles.js';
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
  for (const [x, y] of L.blocks) { const l = isBlock(L, x - 1, y) ? 0 : 4; if (!isBlock(L, x, y + 1)) g.rect(X(x) + l, Y(y) + T, T - l, 6); if (!isBlock(L, x + 1, y)) g.rect(X(x) + T, Y(y) + 4, 4, T + (isBlock(L, x, y + 1) ? -4 : 2)); }
  g.rect(X(h.x) + 4, Y(h.y + h.h), h.w * T - 4, 6); g.rect(X(h.x + h.w), Y(h.y) + 20, 4, h.h * T - 14);
  g.fill('nonzero');
}

const GLYPH = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 3, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], '+': [0, 2, 7, 2, 0], '!': [2, 2, 2, 0, 2], '?': [7, 1, 3, 0, 2] };
function digits(g, text, x, y, c, k = 2) {
  const at = (ox, oy, col) => { g.fillStyle = col; [...text].forEach((ch, n) => GLYPH[ch].forEach((row, j) => { for (let i = 0; i < 3; i++) if (row & (4 >> i)) g.fillRect(x + ox + (n * 4 + i) * k, y + oy + j * k, k, k); })); };
  x = Math.round(x - text.length * 2 * k); y = Math.round(y);
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [0, 2]]) at(a, b, LINE);
  at(0, 0, c);
}

const blot = w => memo('s' + w, () => { const r = new Pix(w, 8); r.ell(w / 2 - .5, 3.5, w / 2 - .5, 3.5, SHADE); return r.canvas(); });

export class View {
  // crop: the part of the room to show, in the room's own pixels
  constructor(canvas, crop = [0, 0, VW, VH]) {
    this.out = canvas; this.crop = crop; this.low = document.createElement('canvas'); this.low.width = VW; this.low.height = VH;
    this.g = this.low.getContext('2d'); this.g.imageSmoothingEnabled = false; this.fx = []; this.size(2);
  }
  // Draw at a whole-number scale, then let the browser shrink it, so every pixel comes out the same size.
  size(n) { const [, , w, h] = this.crop; if (this.out.width !== w * n) { this.out.width = w * n; this.out.height = h * n; } this.og = this.out.getContext('2d'); this.og.imageSmoothingEnabled = false; }
  start(game) { this.game = game; this.fx = []; this.bg = document.createElement('canvas'); this.bg.width = VW; this.bg.height = VH; room(this.bg.getContext('2d'), game.level); this.blocks = look(game.level); }
  event(e) {
    if (e.points) this.fx.push({ k: 'num', x: X(e.x) + 16, y: Y(e.y) - 10, t: 0, life: 1.1, text: '+' + e.points, c: e.points >= 50 ? '#ffd25e' : '#fff' });
    if (e.type === 'loop') { this.fx.push({ k: 'loop', t: 0, life: .55, area: [...e.area] }); for (let i = 0; i < 6 + e.n * 5; i++) this.bit(e.x, e.y, [C.yarn[1], '#ffd25e', '#fff'][i % 3]); }
    if (e.lost) this.fx.push({ k: 'loose', t: 0, life: .7, tiles: e.lost, ball: e.ball });
    if (e.type === 'swish') this.fx.push({ k: 'ring', t: 0, life: .4 });
    const c = { pounce: '#fff', bowl: '#ffd25e', treat: C.sky[0], bonk: '#fff', bite: C.yarn[1], trip: '#ffd25e', box: '#d9a45e' }[e.type];
    if (c) for (let i = 0; i < (e.type === 'treat' ? 4 : 7); i++) this.bit(e.x, e.y, c);
  }
  bit(x, y, c) { const a = Math.random() * 7; this.fx.push({ k: 'bit', x: X(x) + 16, y: Y(y) + 14, vx: Math.cos(a) * 66, vy: Math.sin(a) * 50 - 40, c, t: 0, life: .5 + Math.random() * .3 }); }
  tick(dt) { for (const f of this.fx) { f.t += dt; if (f.k === 'bit') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 210 * dt; } } this.fx = this.fx.filter(f => f.t < f.life); }

  draw(now) {
    const { g, game: G } = this, L = G.level, b = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const put = (c, x, y) => g.drawImage(c, Math.round(x), Math.round(y));
    put(this.bg, 0, 0);
    for (const f of this.fx) if (f.k === 'loop') {
      g.globalAlpha = .8 * (1 - f.t / f.life);
      for (const id of f.area) { const x = X(id % W), y = Y(Math.floor(id / W)); b(x, y, T, T, C.yarn[0]); for (let i = 0; i < T; i += 8) { b(x + i, y + i, 8, 3, C.yarn[1]); b(x + T - 8 - i, y + i, 8, 3, '#fff'); } }
      g.globalAlpha = 1;
    }
    for (const f of this.fx) if (f.k === 'loose' && Math.floor(f.t * 12) % 3 < 2) this.strand(put, f.tiles, f.ball);
    this.yarn(put, G);
    const list = [], add = (y, f) => list.push([y, f]);
    for (const [x, y] of L.blocks) add(y, () => put(this.blocks.get(`${x},${y}`), X(x), Y(y) - UP));
    const h = L.hero; add(h.y + h.h - 1, () => put(hero(h.kind), X(h.x), Y(h.y + h.h) - 108));
    for (const f of G.treats) add(f.y - .3, () => { this.shadow(b, f.x, f.y, 32); put(bagSprite((Math.floor(now * 2.5) + f.x + f.y) % 2), X(f.x), Y(f.y)); });
    for (const x of G.boxes) if (x.back <= 0 && !x.used) add(x.y - .3, () => { this.shadow(b, x.x, x.y, 28); put(item('box'), X(x.x), Y(x.y) + 1); });
    for (const k of ['bowl', 'nip']) if (G[k] && (G[k].t > 2 || Math.floor(now * 8) % 2)) add(G[k].y, () => { this.shadow(b, G[k].x, G[k].y, 26); put(item(k), X(G[k].x), Y(G[k].y)); const s = Math.floor(now * 6) % 4; for (const [i, a, c] of [[0, 3, 4], [1, 27, 8], [2, 24, 26], [3, 5, 24]]) if (s === i) { b(X(G[k].x) + a - 2, Y(G[k].y) + c, 5, 1, '#fff'); b(X(G[k].x) + a, Y(G[k].y) + c - 2, 1, 5, '#fff'); } });
    for (const c of G.critters) {
      const p = G.pos(c), flip = c.dir.x < 0 || (c.flip && !c.dir.x); c.flip = flip;
      if (c.kind === 'mouse') add(p.y, () => { this.shadow(b, p.x, p.y, 20); put(mouseSprite(!!flip, c.mv ? Math.floor(c.walk * 5) % 2 : 0, c.tired > 0), X(p.x), Y(p.y)); if (c.balk) digits(g, '!', X(p.x) + 16, Y(p.y) - 6, '#ffd25e'); });
      else if (c.kind === 'frog') add(p.y + (c.mv ? 1.5 : 0), () => { const up = c.mv ? Math.sin(c.p * Math.PI) * 18 : 0; this.shadow(b, p.x, p.y, up > 9 ? 16 : 22); put(frogSprite(!!flip, c.mv ? 1 : 0), X(p.x), Y(p.y) - up); });
      else if (c.kind === 'dot') add(p.y - .4, () => { // it stretches into a streak on the move and flickers before it is off again
        if (c.mv) for (const [t, a] of [[.6, .3], [.3, .6]]) if (c.p > t) { g.globalAlpha = a; put(dotSprite(0), X(p.x - c.mv.x * t), Y(p.y - c.mv.y * t)); g.globalAlpha = 1; }
        if (c.mv || c.rest > .15 || Math.floor(now * 14) % 2) put(dotSprite(c.mv ? 0 : Math.floor(now * 4) % 2), X(p.x), Y(p.y));
      });
      else if (c.mv) add(p.y + H, () => { // above all furniture: it climbs over the first tile and comes down over the last
        const far = Math.hypot(c.mv.x, c.mv.y), up = Math.min(1, c.p * far, (1 - c.p) * far) * 18;
        this.shadow(b, p.x, p.y, up > 9 ? 16 : 22); put(pigeonSprite(c.hue, !!flip, Math.floor(now * 9 + c.hue) % 2 ? 'up' : 'down'), X(p.x), Y(p.y) - up);
      });
      else add(p.y, () => { this.shadow(b, p.x, p.y, 22); put(pigeonSprite(c.hue, !!flip, c.rest > .4 && Math.floor(now * 4 + c.hue) % 3 === 0 ? 'peck' : 'stand'), X(p.x), Y(p.y)); }); // head up just before it is off again
    }
    for (const d of G.dogs) { const p = G.pos(d); add(p.y + .01, () => this.dog(b, put, d, p, now)); }
    const m = G.mimi, p = G.pos(m); add(G.caught ? H : p.y + .02, () => this.mimi(b, put, m, p, now));
    list.sort((a, c) => a[0] - c[0]).forEach(l => l[1]());
    for (const f of this.fx) {
      if (f.k === 'bit') { b(f.x - 1, f.y - 1, 5, 5, LINE); b(f.x, f.y, 3, 3, f.c); }
      if (f.k === 'num') digits(g, f.text, f.x, f.y - f.t * 18, f.c);
      if (f.k === 'ring') { const r = 16 + f.t / f.life * 70; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; b(X(p.x) + 16 + Math.cos(a) * r, Y(p.y) + 16 + Math.sin(a) * r * .85, 4, 4, i % 2 ? '#fff' : '#aeaab4'); } }
    }
    this.og.drawImage(this.low, ...this.crop, 0, 0, this.out.width, this.out.height);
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
  // How high a dog that hops over yarn is: up while it crosses a tile with yarn on it.
  hop(d) {
    if (!DOGS[d.kind].hops || !d.mv) return 0;
    const G = this.game, from = G.strung(d.x, d.y), to = G.strung(d.x + d.mv.x, d.y + d.mv.y), a = d.p * Math.PI;
    return 10 * (from && to ? 1 - .8 * Math.sin(a) : from ? Math.cos(a / 2) : to ? Math.sin(a / 2) : 0);
  }
  dog(b, put, d, p, now) {
    const x = X(p.x) - 8 + (d.why === 'sneeze' ? Math.sin(now * 50) : 0), y = Y(p.y) - 21 - this.hop(d), still = !d.mv || d.stun || d.pant > 0 || d.wait > 0;
    this.shadow(b, p.x, p.y, 28);
    if (d.why === 'trip') { const g = this.g; g.save(); g.translate(x + 24, y + 37); g.rotate(d.dir.x < 0 ? -Math.PI / 2 : Math.PI / 2); g.drawImage(dogSprite(d.kind, 'down', 'sit', 'out'), -24, -36); g.restore(); } // flat on its side
    else put(dogSprite(d.kind, d.dir.n, still ? 'sit' : Math.floor(d.walk * 3) % 4, d.stun && d.why !== 'proud' && d.why !== 'chew' ? 'out' : d.pant > 0 || d.wait > 0 ? 'pant' : 'on'), x, y);
    if (d.why === 'yarn') for (const [k, o] of [[21, 1], [36, 3], [42, 0]]) { const w = k > 30 && !['bulldog', 'shepherd'].includes(d.kind) ? 24 : 30, l = x + 23 - w / 2 + o; b(l, y + k, w, 5, C.yarn[3]); b(l + 1, y + k + 1, w - 2, 3, C.yarn[1]); for (let i = 3; i < w - 2; i += 4) b(l + i, y + k + 1, 2, 1, C.yarn[0]); }
    if (d.why === 'chew') put(item('yarn'), x + 14, y + 27);
    if (d.why === 'yarn' || d.why === 'dizzy' || d.why === 'trip') for (let i = 0; i < 3; i++) { const a = now * 5 + i * 2.1, sx = x + 22 + Math.cos(a) * 17, sy = y + 6 + Math.sin(a) * 4; b(sx - 1, sy - 1, 6, 6, LINE); b(sx, sy, 4, 4, '#ffd25e'); }
    if (d.alert > 0) digits(this.g, '!', x + 24, y - 4, '#ffd25e', 3);
    else if (this.game.hidden && !d.stun && d.wait <= 0) digits(this.g, '?', x + 44, y + 4 + Math.sin(now * 4) * 2, '#fff', 3);
  }
  // A lost life: Mimi bristles, then turns into an angel ghost that drifts up. Always solid, so she is easy to see.
  caught(b, put, p, x, y) {
    const { t, left } = this.game.caught, up = (t - SCARE) / GHOST;
    if (up < 0) { this.shadow(b, p.x, p.y, 30); put(scaredSprite(left), x + (t < .25 ? Math.floor(t * 24) % 2 * 2 : 0), y - (t < .12 ? 4 : 0)); }
    else if (up < 1) put(ghostSprite(Math.floor(up * 6) % 2), x + Math.sin(up * 8) * 3, y - 4 - up * 34);
  }
  mimi(b, put, m, p, now) {
    const G = this.game, x = Math.round(X(p.x)) - 8, y = Math.round(Y(p.y)) - 21;
    if (G.hidden) { this.shadow(b, p.x, p.y, 28); put(item('box'), x + 8, y + 22); this.g.drawImage(mimiSprite('down', 'sit', 1, Math.floor(now * 5) % 17 ? 'calm' : 'blink'), 0, 0, 36, 36, x, y - 1, 36, 36); this.g.drawImage(item('box'), 0, 12, 32, 20, x + 8, y + 34, 32, 20); return; }
    if (G.caught) return this.caught(b, put, p, x, y);
    const near = Math.min(9, ...G.dogs.filter(d => !d.stun).map(d => G.gap(d, m)));
    const mood = near < 2 || G.safe > 1.2 ? 'puff' : !m.mv && Math.floor(now * 5) % 17 === 0 ? 'blink' : 'calm';
    if (G.safe > .5 && Math.floor((2.2 - G.safe) * 6) % 3 === 2) return; // back with a new life: a slow blink while she is safe
    this.shadow(b, p.x, p.y, 22);
    if (G.zoom) for (let i = 1; i < 5; i++) { const c = ['#ea86ac', '#ffd25e', '#8cc63e', '#5cb3d9'][i - 1]; b(x + 21 - m.dir.x * i * 9, y + 30 - m.dir.y * i * 9, 6, 6, LINE); b(x + 22 - m.dir.x * i * 9, y + 31 - m.dir.y * i * 9, 4, 4, c); }
    put(mimiSprite(m.dir.n, m.mv ? Math.floor(m.walk * 2.4) % 4 : 'sit', [0, 1, 2, 1][Math.floor(now * (near < 4 ? 14 : 4)) % 4], mood), x, y);
  }
}

// The title screen is one wide room, w x h art pixels: Mimi and her yarn, the bulldog, a pigeon and a mouse running past.
export function drawTitle(c, now, w, h) {
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d'), b = (x, y, a, d, q) => { g.fillStyle = q; g.fillRect(x, y, a, d); }, F = h - 24, mid = Math.floor(w / 2); // F: where the floor starts
  b(0, 0, w, F, UI.page[0]); for (let x = mid % 24 - 24; x < w; x += 24) b(x, 0, 12, F, UI.page[1]);
  b(0, F - 7, w, 7, UI.line); b(0, F - 6, w, 5, UI.paper); b(0, F - 2, w, 1, UI.edge[1]);
  for (let y = 0; y < 3; y++) for (let x = -1; x < w / 16 + 1; x++) b(x * 16 + mid % 16 - 8, F + y * 16, 16, 16, (x + y) % 2 ? UI.floor[0] : UI.floor[1]);
  const shade = (x, y, a) => b(x, y, a, 3, SHADE), yarn = mid - 38;
  const run = Math.round((now * 24 + mid * .3) % (w + 120)) - 40; shade(run + 3, F + 3, 10); g.drawImage(mouseSprite(false, Math.floor(now * 8) % 2, false, 1), run, F - 9);
  for (const s of [SHADE, '']) for (let x = 0; x < 2; x++) g.drawImage(strand(x ? 'w' : '', 'e', s, 1), yarn + x * 16, F - 1);
  g.drawImage(item('yarn', 1), yarn, F - 1);
  shade(mid - 9, F + 14, 17); g.drawImage(mimiSprite('down', 'sit', [0, 1, 2, 1][Math.floor(now * 5) % 4], Math.floor(now * 6) % 23 === 0 ? 'blink' : 'calm', 1), mid - 12, F - 11);
  shade(mid + 20, F + 14, 18); g.drawImage(dogSprite('bulldog', 'down', 'sit', Math.floor(now / 3) % 2 ? 'pant' : 'on', 1), mid + 17, F - 11);
  if (w > 170) { shade(mid - 72, F + 13, 12); g.drawImage(pigeonSprite(0, false, Math.floor(now * 3) % 5 < 2 ? 'peck' : 'stand', 1), mid - 74, F); }
}
// A room's picture for the menu: its centrepiece on its own floor
export function roomPicture(L) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 128; c.height = 128;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = floor(L.theme, x, y); g.fillRect(x * T, y * T, T, T); }
  g.fillStyle = SHADE; g.fillRect(20, 116, 92, 6); g.fillRect(112, 30, 4, 92); g.drawImage(hero(L.hero.kind), 16, 8); return c;
}
