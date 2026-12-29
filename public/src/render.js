import { W, H, DOGS } from './levels.js';
import { SCARE, GHOST } from './game.js';
import { mimiSprite, outlineSprite, FACE_W, FACE_H, scaredSprite, ghostSprite, dogSprite, moundSprite, mouseSprite, pigeonSprite, frogSprite, dotSprite, bagSprite, bellSprite, chickSprite, boxSprite, SIDE_ROWS, flatSprite, item } from './sprites.js';
import { T, UP, INK, C, UI, block, walls, floor, hero, roundShade } from './tiles.js';
import { big, Pix, memo } from './pix.js';

// The room plus one ring of border tiles, so the whole picture is an exact grid.
export const VW = (W + 2) * T, VH = (H + 2) * T;
const LINE = INK, X = x => (x + 1) * T, Y = y => (y + 1) * T;
// Every shadow falls straight down, FALL deep, never to the side. They are painted solid on a layer of their own that is laid over the floor at DIM, so they stay one even tone where they meet.
const SHADE = '#2a1418', DIM = .26, FALL = 8, SHADE_DIM = 'rgba(42,20,24,.26)';

// Neighbouring blocks join up, so each one needs to know who is beside it. The look repeats left to right.
const isBlock = (L, x, y) => L.blocks.some(b => b[0] === x && b[1] === y);
const variant = (x, y) => (Math.min(x, W - 1 - x) + y * 3) % 6;
const isArmchair = (L, x, y) => variant(x, y) % 2 && ![[0, -1], [1, 0], [0, 1], [-1, 0]].some(([a, c]) => isBlock(L, x + a, y + c)); // as in BLOCK.living
const look = L => new Map(L.blocks.map(([x, y]) => [`${x},${y}`, block(L.theme, { n: isBlock(L, x, y - 1), e: isBlock(L, x + 1, y), s: isBlock(L, x, y + 1), w: isBlock(L, x - 1, y) }, variant(x, y))]));

// How far a centrepiece sticks out over its three tiles on each side
const over = kind => (hero(kind).width - 3 * T) / 2;
// The shadow of something that stands on the floor: w wide, from `up` above its foot to FALL below it. left, right: how round its lower corners are, in art pixels
const strip = (w, up, left, right = left) => memo(`p${w},${up},${left},${right}`, () => {
  const a = w / 2, d = (up + FALL) / 2, r = new Pix(a, d);
  for (let y = 0; y < d; y++) for (let x = 0; x < a; x++) {
    const k = x < a / 2 ? left : right, over = Math.max(0, k - .5 - Math.min(x, a - 1 - x)), down = Math.max(0, k - .5 - (d - 1 - y));
    if (Math.hypot(over, down) <= k - (k === 1 ? .5 : 0) || !k) r.px(x, y, SHADE);
  }
  return big(r);
});
const ROUND = { table: 2, chair: 4, bed: 2, tower: 5 }; // how round the centrepieces are. The fountain's shadow has its own shape
// The shadows of all that never moves
function shades(g, L) {
  const h = L.hero, x = X(h.x), y = Y(h.y), o = over(h.kind);
  g.fillStyle = SHADE; g.fillRect(X(0), Y(0), W * T, FALL); // of the top wall
  for (const [x, y] of L.blocks) if (!isBlock(L, x, y + 1)) {
    const w = isBlock(L, x - 1, y), e = isBlock(L, x + 1, y), k = L.theme === 'living' && isArmchair(L, x, y) ? 4 : 1;
    g.drawImage(strip(T, 8, w ? 0 : k, e ? 0 : k), X(x), Y(y) + T - 8);
  }
  if (h.kind === 'fountain') g.drawImage(roundShade(SHADE), x, y - 12 + FALL);
  else g.drawImage(strip(3 * T + o * 2, 22, ROUND[h.kind]), x - o, y + 3 * T - 22);
}

function room(g, L) {
  walls(g, L.theme, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { g.fillStyle = floor(L.theme, x, y); g.fillRect(X(x), Y(y), T, T); }
}

const GLYPH = { '!': [2, 2, 2, 0, 2], '?': [7, 1, 3, 0, 2] };
function mark(g, text, x, y, c, k = 2) {
  const at = (ox, oy, col) => { g.fillStyle = col; [...text].forEach((ch, n) => GLYPH[ch].forEach((row, j) => { for (let i = 0; i < 3; i++) if (row & (4 >> i)) g.fillRect(x + ox + (n * 4 + i) * k, y + oy + j * k, k, k); })); };
  x = Math.round(x - text.length * 2 * k); y = Math.round(y);
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [0, 2]]) at(a, b, LINE);
  at(0, 0, c);
}

// The round shadow under an animal or a thing on the floor, as under everybody in Bad Ice Cream
const oval = w => memo('s' + w, () => { const a = w / 2, d = Math.round(w * .21), r = new Pix(a, d); r.ell((a - 1) / 2, (d - 1) / 2, (a - 1) / 2, (d - 1) / 2, SHADE); return big(r); });

export class View {
  // crop: the part of the room to show, in the room's own pixels
  constructor(canvas, crop = [0, 0, VW, VH]) {
    this.out = canvas; this.crop = crop; this.low = document.createElement('canvas'); this.low.width = VW; this.low.height = VH;
    this.dim = document.createElement('canvas'); this.dim.width = VW; this.dim.height = VH; this.g = this.low.getContext('2d'); this.g.imageSmoothingEnabled = false; this.fx = []; this.size(2);
  }
  // Draw at a whole-number scale, then let the browser shrink it, so every pixel comes out the same size.
  size(n) { const [, , w, h] = this.crop; if (this.out.width !== w * n) { this.out.width = w * n; this.out.height = h * n; } this.og = this.out.getContext('2d'); this.og.imageSmoothingEnabled = false; }
  start(game) { this.game = game; this.fx = []; this.bg = document.createElement('canvas'); this.bg.width = VW; this.bg.height = VH; room(this.bg.getContext('2d'), game.level); this.still = document.createElement('canvas'); this.still.width = VW; this.still.height = VH; shades(this.still.getContext('2d'), game.level); this.blocks = look(game.level); }
  event(e) {
    if (e.type === 'home') e.boxes.forEach((q, i) => this.fx.push({ k: 'home', x: q.x, y: q.y, t: -.02 * i, life: .22 }));
    if (['burst', 'rip', 'smash', 'scratch'].includes(e.type)) for (const q of e.boxes) for (let i = 0; i < (e.type === 'scratch' ? 3 : 7); i++) this.bit(q.x, q.y, [C.card[0], C.card[1], C.tape[0]][i % 3]);
    if (e.type === 'swish') this.fx.push({ k: 'ring', t: 0, life: .4 });
    const c = { pounce: '#fff', bowl: '#ffd25e', treat: C.sky[0], bonk: '#fff', dive: '#95683f', pop: '#95683f' }[e.type];
    if (c) for (let i = 0; i < (e.type === 'treat' ? 4 : 7); i++) this.bit(e.x, e.y, c);
  }
  bit(x, y, c) { const a = Math.random() * 7; this.fx.push({ k: 'bit', x: X(x) + 16, y: Y(y) + 14, vx: Math.cos(a) * 66, vy: Math.sin(a) * 50 - 40, c, t: 0, life: .5 + Math.random() * .3 }); }
  tick(dt) { for (const f of this.fx) { f.t += dt; if (f.k === 'bit') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 210 * dt; } } this.fx = this.fx.filter(f => f.t < f.life); }

  draw(now) {
    const { g, game: G } = this, L = G.level, b = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const put = (c, x, y) => g.drawImage(c, Math.round(x), Math.round(y));
    const dim = this.dim.getContext('2d'); dim.clearRect(0, 0, VW, VH); dim.drawImage(this.still, 0, 0);
    const cast = (x, y, w, feet) => this.shadow(x, y, w, feet, dim); // on the floor, under everything
    const list = [], add = (y, f) => list.push([y, f]);
    const to = G.pos(G.mimi); // boxes on their way home slide along the floor to Mimi, folded flat
    for (const f of this.fx) if (f.k === 'home') { const t = Math.max(0, f.t / f.life), x = f.x + (to.x - f.x) * t, y = f.y + (to.y - f.y) * t; dim.drawImage(strip(T, 8, 1), Math.round(X(x)), Math.round(Y(y)) + 20); add(-1, () => put(flatSprite(), X(x), Y(y) + 12)); }
    for (const { x, y } of G.boxes) if (G.clear(x, y + 1)) dim.drawImage(strip(T, 8, 0), X(x), Y(y) + T - 8); // their shadows, like the furniture's, only where there is floor below
    for (const [x, y] of L.blocks) add(y, () => put(this.blocks.get(`${x},${y}`), X(x), Y(y) - UP));
    const h = L.hero; add(h.y + h.h - 1, () => put(hero(h.kind, now), X(h.x) - over(h.kind), Y(h.y + h.h) - 108));
    for (const f of G.treats) { if (f.kind === 'bell') cast(f.x, f.y, 18, 23); else cast(f.x, f.y, 28); add(f.y - .3, () => put(f.kind === 'bell' ? bellSprite(f.hue) : bagSprite((Math.floor(now * 2.5) + f.x + f.y) % 2, f.hue), X(f.x), Y(f.y))); }
    for (const k of ['bowl', 'nip']) if (G[k] && (G[k].t > 2 || Math.floor(now * 8) % 2)) { cast(G[k].x, G[k].y, 28, k === 'bowl' ? 25 : 29); add(G[k].y, () => { put(item(k), X(G[k].x), Y(G[k].y)); const s = Math.floor(now * 6) % 4; for (const [i, a, c] of [[0, 3, 4], [1, 27, 8], [2, 24, 26], [3, 5, 24]]) if (s === i) { b(X(G[k].x) + a - 2, Y(G[k].y) + c, 5, 1, '#fff'); b(X(G[k].x) + a, Y(G[k].y) + c - 2, 1, 5, '#fff'); } }); }
    for (const q of G.boxes) add(q.y, () => { // each box lands with one small hop, and shakes while a dog works on it
      const hop = Math.sin(Math.min(1, (G.time - q.at) / .14) * Math.PI) * 8, dug = G.dogs.some(d => d.dig?.x === q.x && d.dig.y === q.y);
      put(boxSprite(G.box(q.x, q.y + 1)), X(q.x) + (dug ? Math.floor(now * 12) % 2 * 2 : 0), Y(q.y) - SIDE_ROWS * 2 - hop);
    });
    for (const c of G.critters) {
      const p = G.pos(c), flip = c.dir.x < 0 || (c.flip && !c.dir.x); c.flip = flip;
      const up = c.kind === 'frog' && c.mv ? Math.sin(c.p * Math.PI) * 9 : 0;
      if (c.kind !== 'dot' && !c.fly) cast(p.x, p.y, up > 5 ? 20 : c.kind === 'chick' ? 24 : 28, 29);
      if (c.kind === 'mouse') add(p.y, () => { put(mouseSprite(!!flip, c.mv ? Math.floor(c.walk * 5) % 2 : 0), X(p.x), Y(p.y)); if (c.balk) mark(g, '!', X(p.x) + 16, Y(p.y) - 6, '#ffd25e'); });
      else if (c.kind === 'chick') add(p.y, () => { put(chickSprite(!!flip, Math.floor(c.walk * 4) % 2), X(p.x), Y(p.y)); });
      else if (c.kind === 'frog') add(p.y, () => { put(frogSprite(!!flip, c.mv ? 1 : 0), X(p.x), Y(p.y) - up); });
      else if (c.kind === 'dot') { if (!(c.gone > 0) && (c.rest > .8 || Math.floor(c.rest * 5) % 2)) add(p.y - .4, () => put(dotSprite(Math.floor(now * 4) % 2), X(p.x), Y(p.y))); } // it blinks slowly before it is off again
      else if (c.fly) add(p.y + H, () => { // above all furniture
        const up = Math.min(1, c.p * 3, (1 - c.p) * 3) * 18;
        this.shadow(p.x, p.y, up > 9 ? 20 : 28, 29); put(pigeonSprite(c.hue, !!flip, Math.floor(now * 9 + c.hue) % 2 ? 'up' : 'down'), X(p.x), Y(p.y) - up);
      });
      else add(p.y, () => { put(pigeonSprite(c.hue, !!flip, !c.mv && c.rest > .2 && Math.floor(now * 4 + c.hue) % 3 ? 'peck' : 'stand'), X(p.x), Y(p.y)); });
    }
    for (const d of G.dogs) { const p = G.pos(d); if (!d.under && !this.jumps(d)) cast(p.x, p.y, 36); add(p.y + (d.under ? .03 : .01), () => this.dog(b, put, d, p, now)); } // the bump shows in front of Mimi, so she can see it come up under her
    const m = G.mimi, p = G.pos(m), ghost = G.caught?.t >= SCARE, blink = !G.caught && G.safe > .5 && Math.floor((2.2 - G.safe) * 6) % 3 === 2; // blink: back with a new life, slowly, while she is safe
    if (!ghost && !blink) cast(p.x, p.y, 32);
    if (!blink) add(G.caught ? H : p.y + .02, () => this.mimi(b, put, m, p, now));
    put(this.bg, 0, 0); g.globalAlpha = DIM; g.drawImage(this.dim, T, T, W * T, H * T, T, T, W * T, H * T); g.globalAlpha = 1; // only on the floor, never on the walls
    list.sort((a, c) => a[0] - c[0]).forEach(l => l[1]());
    for (const f of this.fx) {
      if (f.k === 'bit') { b(f.x - 1, f.y - 1, 5, 5, LINE); b(f.x, f.y, 3, 3, f.c); }
      if (f.k === 'ring') { const r = 16 + f.t / f.life * 70; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; b(X(p.x) + 16 + Math.cos(a) * r, Y(p.y) + 16 + Math.sin(a) * r * .85, 4, 4, i % 2 ? '#fff' : '#aeaab4'); } }
    }
    this.og.drawImage(this.low, ...this.crop, 0, 0, this.out.width, this.out.height);
  }
  // feet: the lowest row of the sprite in its tile. With no layer given it is drawn right away, over whatever is there: for those in the air
  shadow(x, y, w, feet = 31, layer) {
    const s = oval(w), g = layer || this.g; if (!layer) g.globalAlpha = DIM;
    g.drawImage(s, Math.round(X(x)) + 16 - w / 2, Math.round(Y(y)) + feet + 5 - s.height); g.globalAlpha = 1;
  }
  jumps(d) { return d.kind !== 'terrier' && this.hop(d) > 0; }
  // How high a dog is off the floor: the poodle while it crosses a tile with a box on it, and the terrier, a little, at every step.
  hop(d) {
    if (!d.mv) return 0;
    if (d.kind === 'terrier') return Math.sin(d.p * Math.PI) * 7;
    if (!DOGS[d.kind].jump) return 0;
    const G = this.game, from = G.box(d.x, d.y), to = G.box(d.x + d.mv.x, d.y + d.mv.y), a = d.p * Math.PI;
    return 20 * (from ? Math.cos(a / 2) : to ? Math.sin(a / 2) : 0);
  }
  dog(b, put, d, p, now) {
    const B = DOGS[d.kind], u = d.under, digs = d.dig && !B.tears, still = (!d.mv && !digs && !u) || d.stun || d.wait > 0;
    const x = X(p.x) - 8 + (d.why === 'sneeze' ? Math.sin(now * 50) : 0), y = Y(p.y) - 21 - this.hop(d);
    const mound = () => put(moundSprite(Math.floor(now * (u.at === 'run' ? 7 : 12)) % 2), X(p.x) + (u.at === 'up' ? Math.floor(now * 16) % 2 * 2 - 1 : 0), Y(p.y) + 4);
    if (this.game.below(d)) { mound(); if (u.at === 'up') mark(this.g, '!', x + 24, y - 6, '#ffd25e', 3); return; }
    if (!u && this.jumps(d)) this.shadow(p.x, p.y, 28);
    const s = dogSprite(d.kind, d.dir.n, still ? 'sit' : Math.floor(digs || u ? now * 8 : d.walk * 3) % 4, d.stun && d.why !== 'proud' ? 'out' : d.chasing ? 'scent' : 'on');
    if (u) { const sunk = Math.round((1 - u.t / B.down) * 20) * 2, h = Math.max(0, 46 - sunk); if (h) this.g.drawImage(s, 0, 0, s.width, h, Math.round(x), Math.round(y) + sunk, s.width, h); mound(); return; } // it sinks behind the earth it throws up
    put(s, x, y);
    if (d.why === 'dizzy') for (let i = 0; i < 3; i++) { const a = now * 5 + i * 2.1, sx = x + 22 + Math.cos(a) * 17, sy = y + 6 + Math.sin(a) * 4; b(sx - 1, sy - 1, 6, 6, LINE); b(sx, sy, 4, 4, '#ffd25e'); }
    if (d.alert > 0 || (d.dig && B.tears)) mark(this.g, '!', x + 24, y - 4, '#ffd25e', 3);
    else if (!d.stun && d.wait <= 0 && d.pause > 0 && d.kind === 'shepherd') mark(this.g, '?', x + 44, y + 4 + Math.sin(now * 4) * 2, '#fff', 3);
  }
  // A lost life: Mimi bristles, then turns into an angel ghost that drifts up. Always solid, so she is easy to see.
  caught(b, put, p, x, y) {
    const { t, left } = this.game.caught, up = (t - SCARE) / GHOST;
    if (up < 0) { put(scaredSprite(left), x + (t < .25 ? Math.floor(t * 24) % 2 * 2 : 0), y - (t < .12 ? 4 : 0)); }
    else if (up < 1) put(ghostSprite(Math.floor(up * 6) % 2), x + Math.sin(up * 8) * 3, y - 4 - up * 34);
  }
  mimi(b, put, m, p, now) {
    const G = this.game, x = Math.round(X(p.x)) - 8, y = Math.round(Y(p.y)) - 21;
    if (G.caught) return this.caught(b, put, p, x, y);
    const near = Math.min(9, ...G.dogs.filter(d => !d.stun && d.under?.at !== 'run').map(d => G.gap(d, m)));
    const mood = near < 2 || G.safe > 1.2 ? 'puff' : !m.mv && Math.floor(now * 5) % 17 === 0 ? 'blink' : 'calm';
    if (G.zoom) for (let i = 1; i < 5; i++) { const c = ['#ea86ac', '#ffd25e', '#8cc63e', '#5cb3d9'][i - 1]; b(x + 21 - m.dir.x * i * 9, y + 30 - m.dir.y * i * 9, 6, 6, LINE); b(x + 22 - m.dir.x * i * 9, y + 31 - m.dir.y * i * 9, 4, 4, c); }
    put(mimiSprite(m.dir.n, m.mv ? Math.floor(m.walk * 2.4) % 4 : 'sit', [0, 1, 2, 1][Math.floor(now * (near < 4 ? 14 : 4)) % 4], mood), x, y);
  }
}

// The title screen: one big cardboard box in a plain room, with a cat's face drawn on it. The name and the buttons lie on top of it.
// w, h: the screen in art pixels, k: screen pixels to an art pixel. box and face: [left, top, right, bottom] of the cardboard and of the space for the face
export function drawTitle(c, w, h, box, face, k, blink) {
  const key = [w, h, ...box, ...face, k, blink].join(); if (c.dataset.key === key) return; // draw only when something changes
  c.dataset.key = key; c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false;
  const b = (x, y, a, d, q) => { g.fillStyle = q; g.fillRect(x, y, a, d); }, mid = Math.floor(w / 2);
  const [x, y, r, e] = box.map(Math.round), F = Math.min(h - 24, e - 9); // F: where the floor starts, always behind the box, so that it stands on the floor
  b(0, 0, w, F, UI.page[0]); for (let x = mid % 24 - 24; x < w; x += 24) b(x, 0, 12, F, UI.page[1]);
  b(0, F - 7, w, 7, UI.line); b(0, F - 6, w, 5, UI.paper); b(0, F - 2, w, 1, UI.edge[1]);
  for (let y = 0; y < (h - F) / 16; y++) for (let x = -1; x < w / 16 + 1; x++) b(x * 16 + mid % 16 - 8, F + y * 16, 16, 16, (x + y) % 2 ? UI.floor[0] : UI.floor[1]);
  // the box: the same as in the rooms, only big. LID: how much of its top is seen
  const W = r - x, D = e - y, LID = 9, [l, m, s, line] = C.card, [t, fold] = C.tape, tx = x + Math.round(W / 2) - 7;
  b(x, e - 1, W, 4, SHADE_DIM); b(x + 1, e + 3, W - 2, 1, SHADE_DIM);
  b(x + 1, y, W - 2, D, line); b(x, y + 1, W, D - 2, line);
  b(x + 1, y + 1, W - 2, LID - 1, l); b(x + 1, y + LID, W - 2, D - LID - 1, m); b(x + 1, y + LID, W - 2, 1, s); b(x + 1, e - 3, W - 2, 2, s);
  b(tx, y + 1, 14, LID - 1, t); b(tx, y + LID + 1, 14, 4, fold); // the tape over the two flaps
  const p = Math.max(1, Math.floor(Math.min((face[2] - face[0]) / FACE_W, (face[3] - face[1]) / FACE_H)));
  g.drawImage(outlineSprite(blink), Math.round((face[0] + face[2] - FACE_W * p) / 2), Math.round((face[1] + face[3] - FACE_H * p) / 2), FACE_W * p, FACE_H * p);
}
