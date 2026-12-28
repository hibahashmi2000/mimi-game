import { W, H, DOGS } from './levels.js';
import { SCARE, GHOST } from './game.js';
import { mimiSprite, scaredSprite, ghostSprite, dogSprite, mouseSprite, pigeonSprite, frogSprite, dotSprite, bagSprite, item } from './sprites.js';
import { T, UP, INK, C, UI, block, walls, floor, hero, roundShade } from './tiles.js';
import { Pix, memo } from './pix.js';

// The room plus one ring of border tiles, so the whole picture is an exact grid.
export const VW = (W + 2) * T, VH = (H + 2) * T;
const LINE = INK, SHADE = 'rgba(42,20,24,.26)', X = x => (x + 1) * T, Y = y => (y + 1) * T;

// Neighbouring blocks join up, so each one needs to know who is beside it. The look repeats left to right.
const isBlock = (L, x, y) => L.blocks.some(b => b[0] === x && b[1] === y);
const look = L => new Map(L.blocks.map(([x, y]) => [`${x},${y}`, block(L.theme, { n: isBlock(L, x, y - 1), e: isBlock(L, x + 1, y), s: isBlock(L, x, y + 1), w: isBlock(L, x - 1, y) }, (Math.min(x, W - 1 - x) + y * 3) % 6)]));

// How far a centrepiece sticks out over its three tiles on each side
const over = kind => (hero(kind).width - 3 * T) / 2;
// Its shadow on the floor. x, y: the top left of its tiles. It lies under it too, and shows between its legs
function under(g, kind, x, y) {
  if (kind === 'fountain') return g.drawImage(roundShade(SHADE), x + 4, y - 6);
  const o = over(kind), w = 3 * T; g.fillStyle = SHADE; g.fillRect(x + 4 - o, y + w - 22, w - 4 + o * 2, 28); g.fillRect(x + w + o, y + 20, 4, w - 14);
}

function room(g, L) {
  const h = L.hero;
  walls(g, L.theme, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { g.fillStyle = floor(L.theme, x, y); g.fillRect(X(x), Y(y), T, T); }
  g.fillStyle = SHADE; g.beginPath(); // one path, so overlapping shadows don't darken twice
  g.rect(X(0), Y(0), W * T, 6); g.rect(X(0), Y(0) + 6, 4, H * T - 6);
  for (const [x, y] of L.blocks) { const l = isBlock(L, x - 1, y) ? 0 : 4; if (!isBlock(L, x, y + 1)) g.rect(X(x) + l, Y(y) + T - 4, T - l, 10); if (!isBlock(L, x + 1, y)) g.rect(X(x) + T, Y(y) + 4, 4, T + (isBlock(L, x, y + 1) ? -4 : 2)); }
  g.fill('nonzero'); under(g, h.kind, X(h.x), Y(h.y));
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
    if (e.type === 'home') e.balls.forEach((q, i) => this.fx.push({ k: 'home', x: q.x, y: q.y, t: -.02 * i, life: .22 }));
    if (['burst', 'rip', 'smash', 'bite'].includes(e.type)) for (const q of e.balls) for (let i = 0; i < 7; i++) this.bit(q.x, q.y, C.yarn[i % 3]);
    if (e.type === 'swish') this.fx.push({ k: 'ring', t: 0, life: .4 });
    const c = { pounce: '#fff', bowl: '#ffd25e', treat: C.sky[0], bonk: '#fff', box: '#d9a45e' }[e.type];
    if (c) for (let i = 0; i < (e.type === 'treat' ? 4 : 7); i++) this.bit(e.x, e.y, c);
  }
  bit(x, y, c) { const a = Math.random() * 7; this.fx.push({ k: 'bit', x: X(x) + 16, y: Y(y) + 14, vx: Math.cos(a) * 66, vy: Math.sin(a) * 50 - 40, c, t: 0, life: .5 + Math.random() * .3 }); }
  tick(dt) { for (const f of this.fx) { f.t += dt; if (f.k === 'bit') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 210 * dt; } } this.fx = this.fx.filter(f => f.t < f.life); }

  draw(now) {
    const { g, game: G } = this, L = G.level, b = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const put = (c, x, y) => g.drawImage(c, Math.round(x), Math.round(y));
    put(this.bg, 0, 0);
    const to = G.pos(G.mimi); // balls on their way home roll along the floor to Mimi
    for (const f of this.fx) if (f.k === 'home') { const t = Math.max(0, f.t / f.life), x = f.x + (to.x - f.x) * t, y = f.y + (to.y - f.y) * t; this.shadow(b, x, y, 26); put(item('yarn'), X(x), Y(y) - 2); }
    const list = [], add = (y, f) => list.push([y, f]);
    for (const [x, y] of L.blocks) add(y, () => put(this.blocks.get(`${x},${y}`), X(x), Y(y) - UP));
    const h = L.hero; add(h.y + h.h - 1, () => put(hero(h.kind, now), X(h.x) - over(h.kind), Y(h.y + h.h) - 108));
    for (const f of G.treats) add(f.y - .3, () => { this.shadow(b, f.x, f.y, 32); put(bagSprite((Math.floor(now * 2.5) + f.x + f.y) % 2), X(f.x), Y(f.y)); });
    for (const x of G.boxes) if (x.back <= 0 && !x.used) add(x.y - .3, () => { this.shadow(b, x.x, x.y, 28); put(item('box'), X(x.x), Y(x.y) + 1); });
    for (const k of ['bowl', 'nip']) if (G[k] && (G[k].t > 2 || Math.floor(now * 8) % 2)) add(G[k].y, () => { this.shadow(b, G[k].x, G[k].y, 26); put(item(k), X(G[k].x), Y(G[k].y)); const s = Math.floor(now * 6) % 4; for (const [i, a, c] of [[0, 3, 4], [1, 27, 8], [2, 24, 26], [3, 5, 24]]) if (s === i) { b(X(G[k].x) + a - 2, Y(G[k].y) + c, 5, 1, '#fff'); b(X(G[k].x) + a, Y(G[k].y) + c - 2, 1, 5, '#fff'); } });
    for (const q of G.balls) add(q.y, () => { // each ball lands with one small hop, and shakes while a dog works on it
      const hop = Math.sin(Math.min(1, (G.time - q.at) / .14) * Math.PI) * 8, dug = G.dogs.some(d => d.dig?.x === q.x && d.dig.y === q.y);
      this.shadow(b, q.x, q.y, 28); put(item('yarn'), X(q.x) + (dug ? Math.floor(now * 12) % 2 * 2 : 0), Y(q.y) - 2 - hop);
    });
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
  // How high a dog that hops over yarn is: up while it crosses a tile with yarn on it.
  hop(d) {
    if (!DOGS[d.kind].hops || !d.mv) return 0;
    const G = this.game, from = G.ball(d.x, d.y), to = G.ball(d.x + d.mv.x, d.y + d.mv.y), a = d.p * Math.PI;
    return 10 * (from && to ? 1 - .8 * Math.sin(a) : from ? Math.cos(a / 2) : to ? Math.sin(a / 2) : 0);
  }
  dog(b, put, d, p, now) {
    const x = X(p.x) - 8 + (d.why === 'sneeze' ? Math.sin(now * 50) : 0), y = Y(p.y) - 21 - this.hop(d), dig = d.dig && DOGS[d.kind].tears !== 'around', still = (!d.mv && !dig) || d.stun || d.pant > 0 || d.wait > 0;
    this.shadow(b, p.x, p.y, 28);
    put(dogSprite(d.kind, d.dir.n, still ? 'sit' : Math.floor(dig ? now * 8 : d.walk * 3) % 4, d.stun && d.why !== 'proud' && d.why !== 'chew' ? 'out' : d.pant > 0 || d.wait > 0 ? 'pant' : 'on'), x, y);
    if (d.why === 'chew') put(item('yarn'), x + 14, y + 27);
    if (d.why === 'dizzy') for (let i = 0; i < 3; i++) { const a = now * 5 + i * 2.1, sx = x + 22 + Math.cos(a) * 17, sy = y + 6 + Math.sin(a) * 4; b(sx - 1, sy - 1, 6, 6, LINE); b(sx, sy, 4, 4, '#ffd25e'); }
    if (d.alert > 0 || (d.dig && DOGS[d.kind].tears)) digits(this.g, '!', x + 24, y - 4, '#ffd25e', 3);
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

// The title screen is one wide room, w x h art pixels: Mimi and her balls of yarn, the bulldog, a pigeon and a mouse running past.
// The title screen's ball of yarn, the one smooth drawing in the game: curved strands, wound three ways, in the pixel ball's colours.
function smoothYarn(g, x, y, r) {
  const [, red, deep, ink] = C.yarn, W = .125; // W: from one strand to the next
  const strand = (a, color, width) => { // a line of longitude on the ball, a from -1 (its left edge) to 1
    g.beginPath(); g.ellipse(0, 0, Math.abs(a) * 1.08, 1.35, 0, -Math.PI / 2, Math.PI / 2, a < 0); g.strokeStyle = color; g.lineWidth = width; g.stroke();
  };
  const wind = (turn, from, to) => { // strands side by side; their bed is dark, so they look laid over what is beneath
    g.save(); g.rotate(turn);
    const n = Math.round((to - from) / W);
    for (let i = 0; i <= n; i++) strand(from + i * W, deep, W * 1.75);
    for (let i = 0; i <= n; i++) strand(from + i * W, i % 2 ? '#f08a99' : red, W * .68);
    g.restore();
  };
  g.save(); g.translate(x, y); g.scale(r, r);
  g.fillStyle = ink; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill();
  g.beginPath(); g.arc(0, 0, .93, 0, 7); g.clip(); g.fillStyle = deep; g.fillRect(-1, -1, 2, 2);
  wind(-.75, -.98, .98); wind(1.75, .12, .9); wind(.7, -.42, .34);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = '#cf8796'; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.arc(-.2, -.24, 1.02, 0, 7, true); g.fill('evenodd'); // shade, low on the right
  g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#ffe3e2'; g.lineWidth = .085; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, .74, 3.55, 4.15); g.stroke();
  g.restore();
}
export function drawTitle(c, w, h, top, k) { // top: where the buttons end. k: screen pixels to an art pixel
  const key = [w, h, top, k].join(); if (c.dataset.key === key) return; // nothing moves, so draw only when the size changes
  c.dataset.key = key; c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0);
  const b = (x, y, a, d, q) => { g.fillStyle = q; g.fillRect(x, y, a, d); }, F = h - 24, mid = Math.floor(w / 2); // F: where the floor starts
  b(0, 0, w, F, UI.page[0]); for (let x = mid % 24 - 24; x < w; x += 24) b(x, 0, 12, F, UI.page[1]);
  b(0, F - 7, w, 7, UI.line); b(0, F - 6, w, 5, UI.paper); b(0, F - 2, w, 1, UI.edge[1]);
  for (let y = 0; y < 3; y++) for (let x = -1; x < w / 16 + 1; x++) b(x * 16 + mid % 16 - 8, F + y * 16, 16, 16, (x + y) % 2 ? UI.floor[0] : UI.floor[1]);
  // one ball of yarn in the middle, as large as the space under the buttons allows
  const n = Math.max(1, Math.min(3, Math.floor((h - top - 5) / 18) - 1, Math.floor(w / 30) - 1)), r = 7.6 * n, foot = h - 4 - 2 * n;
  g.fillStyle = SHADE; g.beginPath(); g.ellipse(w / 2 + n * .5, foot - n * .3, r * .86, n * 1.3, 0, 0, 7); g.fill();
  smoothYarn(g, w / 2, foot - r, r);
}
