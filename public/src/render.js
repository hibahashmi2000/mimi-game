import { W, H, ROW, DOGS, PIECES } from './levels.js';
import { SCARE, GHOST, BURN, VENT } from './game.js';
import { mimiSprite, scaredSprite, ghostSprite, dogSprite, moundSprite, mouseSprite, pigeonSprite, frogSprite, dotSprite, bagSprite, bellSprite, chickSprite, boxSprite, SIDE_ROWS, openSprite, flatSprite, item } from './sprites.js';
import { T, UP, INK, C, UI, block, walls, floor, piece, joins, roundShade, fire, FIRE, stones, RING, smoke, charred, flatPiece, glint } from './tiles.js';
import { big, Pix, memo } from './pix.js';

// The room plus one ring of border tiles, so the whole picture is an exact grid.
const wide = L => L?.w ?? W, tall = L => L?.h ?? H; // the scenes in How to play don't give a size
const LINE = INK, X = x => (x + 1) * T, Y = y => (y + 1) * T;
// Every shadow falls straight down, FALL deep, never to the side. They are painted solid on a layer of their own that is laid over the floor at DIM, so they stay one even tone where they meet.
const SHADE = '#2a1418', DIM = .26, FALL = 8;

// Neighbouring blocks join up, so each one needs to know who is beside it. The look repeats left to right.
const isBlock = (L, x, y) => L.blocks.some(b => b[0] === x && b[1] === y);
const beside = is => ({ n: is(0, -1), e: is(1, 0), s: is(0, 1), w: is(-1, 0), ne: is(1, -1), se: is(1, 1), sw: is(-1, 1), nw: is(-1, -1) });
const variant = (L, x, y) => (Math.min(x, wide(L) - 1 - x) + y * 3) % 6;
const isArmchair = (L, x, y) => variant(L, x, y) % 2 && ![[0, -1], [1, 0], [0, 1], [-1, 0]].some(([a, c]) => isBlock(L, x + a, y + c)); // as in BLOCK.living
const look = L => new Map(L.blocks.map(([x, y]) => [`${x},${y}`, block(L.theme, beside((i, j) => isBlock(L, x + i, y + j)), variant(L, x, y))]));

// Set pieces that stand on the floor, and flat ones that are part of it
const kindAt = (L, x, y) => L.pieces.find(p => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h)?.kind;
const around = (L, p) => beside((i, j) => kindAt(L, p.x + i, p.y + j) === p.kind);
const stands = p => PIECES[p.kind].rule === 'block';
function lay(g, L, p) {
  const { rule, dir } = PIECES[p.kind], m = rule === 'wet' ? around(L, p) : {};
  g.drawImage(flatPiece(rule === 'wet' ? 'puddle' : rule, m, dir), X(p.x), Y(p.y));
}

// The shadow of something that stands on the floor: w wide, from `up` above its foot to FALL below it. left, right: how round its lower corners are, in art pixels
const strip = (w, up, left, right = left) => memo(`p${w},${up},${left},${right}`, () => {
  const a = w / 2, d = (up + FALL) / 2, r = new Pix(a, d);
  for (let y = 0; y < d; y++) for (let x = 0; x < a; x++) {
    const k = x < a / 2 ? left : right, over = Math.max(0, k - .5 - Math.min(x, a - 1 - x)), down = Math.max(0, k - .5 - (d - 1 - y));
    if (Math.hypot(over, down) <= k - (k === 1 ? .5 : 0) || !k) r.px(x, y, SHADE);
  }
  return big(r);
});
const ROUND = { table: 2, couch: 4, bed: 2, tower: 5 }; // how round the large pieces are. The fountain's and the well's shadows have their own shape
// The shadows of all that never moves
function shades(g, L) {
  g.fillStyle = SHADE; g.fillRect(X(0), Y(0), wide(L) * T, FALL); // of the top wall
  const small = (is, x, y, k = 1) => { if (!is(x, y + 1)) g.drawImage(strip(T, 8, is(x - 1, y) ? 0 : k, is(x + 1, y) ? 0 : k), X(x), Y(y) + T - 8); }; // one tile, in a row with those beside it
  for (const [x, y] of L.blocks) small((x, y) => isBlock(L, x, y), x, y, L.theme === 'living' && isArmchair(L, x, y) ? 4 : 1);
  for (const p of L.pieces.filter(stands)) {
    const round = roundShade(p.kind, p.w, p.h, SHADE), x = X(p.x), y = Y(p.y);
    if (round) g.drawImage(round, x, y - 12 + FALL);
    else if (p.w * p.h === 1) small((x, y) => { const q = L.pieces.find(q => q.x === x && q.y === y); return !!q && q.w * q.h === 1 && stands(q); }, p.x, p.y);
    else g.drawImage(strip(p.w * T, 22, ROUND[p.kind] || 1), x, y + p.h * T - 22);
  }
}

function room(g, L) {
  walls(g, L.theme, wide(L), tall(L));
  for (let y = 0; y < tall(L); y++) for (let x = 0; x < wide(L); x++) { g.fillStyle = floor(L.theme, x, y); g.fillRect(X(x), Y(y), T, T); }
  for (const p of L.pieces) if (['vent', 'wet', 'arrow'].includes(PIECES[p.kind].rule)) lay(g, L, p);
}

const GLIDE = 9; // how closely the camera keeps up with Mimi: higher is closer
const ACT = .24; // seconds Mimi's own movement takes when she lays a row of boxes or takes one back. It is only a picture: she can walk on at once
const STIR = 4; // seconds from one shake of a box with a catch under it to the next
const shout = () => memo('shout', () => { const r = new Pix(4, 9); r.art(0, 0, ['.##.', '#ww#', '#ww#', '#ww#', '#ww#', '#ww#', '.##.', '#ww#', '.##.'], { '#': INK, w: UI.name }); return big(r); }); // the ! over such a box
const GLYPH = { '!': [2, 2, 2, 0, 2], '?': [7, 1, 3, 0, 2] };
function mark(g, text, x, y, c, k = 2) {
  const at = (ox, oy, col) => { g.fillStyle = col; [...text].forEach((ch, n) => GLYPH[ch].forEach((row, j) => { for (let i = 0; i < 3; i++) if (row & (4 >> i)) g.fillRect(x + ox + (n * 4 + i) * k, y + oy + j * k, k, k); })); };
  x = Math.round(x - text.length * 2 * k); y = Math.round(y);
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [0, 2]]) at(a, b, LINE);
  at(0, 0, c);
}

// The round shadow under an animal or a thing on the floor, as under everybody in Bad Ice Cream
const oval = w => memo('s' + w, () => { const a = w / 2, d = Math.round(w * .21), r = new Pix(a, d); r.ell((a - 1) / 2, (d - 1) / 2, (a - 1) / 2, (d - 1) / 2, SHADE); return big(r); });

// A catch: its picture, drawn large so that it stays sharp while it shrinks, and its main colour, for the ring and the sparkle
const SHARP = 8;
const POP = {
  fish: [e => bagSprite(0, e.hue, SHARP), ['#ee7f2c', '#dc4436', '#8f5fd0']], bell: [e => bellSprite(e.hue, SHARP), ['#3f86c4', '#ec5f9c', '#9a68d4']],
  chick: [e => chickSprite(e.flip, 0, SHARP), ['#e8a020']], pigeon: [e => pigeonSprite(e.hue, e.flip, 'stand', SHARP), ['#6b7690', '#a07cb8', '#a56a44']], // the white pigeon has the purple of its neck, and the chick and the mouse a deeper tone: their own are lost on a pale floor
  frog: [e => frogSprite(e.flip, 0, SHARP), [C.teal[1]]], dot: [() => dotSprite(0, SHARP), ['#ff3040']], mouse: [e => mouseSprite(e.flip, 0, SHARP), ['#dd7f86']],
};
const SWELL = .08, GONE = .25; // seconds until a catch is at its largest, and until it has shrunk away

export class View {
  // crop: the part of the room to show, in the room's own pixels, or all of it. vw, vh: the size of the whole room
  constructor(canvas, crop) {
    this.out = canvas; this.part = crop; this.low = document.createElement('canvas'); this.dim = document.createElement('canvas'); this.g = this.low.getContext('2d'); this.fx = []; this.n = 2; this.room();
  }
  room(L) { this.vw = this.low.width = this.dim.width = (wide(L) + 2) * T; this.vh = this.low.height = this.dim.height = (tall(L) + 2) * T; this.g.imageSmoothingEnabled = false; this.crop = this.part || [0, 0, this.vw, this.vh]; this.size(this.n); }
  // Draw at a whole-number scale, then let the browser shrink it, so every pixel comes out the same size.
  size(n) { this.n = n; this.win = null; const [, , w, h] = this.crop; if (this.out.width !== w * n) { this.out.width = w * n; this.out.height = h * n; } this.og = this.out.getContext('2d'); this.og.imageSmoothingEnabled = false; }
  // Or show the room through a window smaller than the room, with a camera on Mimi. w, h: the window in screen pixels. k: how many of those one pixel of the room takes
  window(w, h, k) { this.win = { w, h, k }; if (this.out.width !== w || this.out.height !== h) { this.out.width = w; this.out.height = h; } this.og = this.out.getContext('2d'); }
  // Mimi stays in the middle, but the camera never looks past the room's walls. So it stands still while she is near a wall and moves with her through the middle. With dt it glides there
  follow(dt) {
    const { w, h, k } = this.win, p = this.game.pos(this.game.mimi), at = (v, all, part) => Math.max(0, Math.min(all - part, v - part / 2));
    const to = { x: at(X(p.x) + T / 2, this.vw, w / k), y: at(Y(p.y) + T / 2, this.vh, h / k) }, f = this.cam && dt !== undefined ? 1 - Math.exp(-dt * GLIDE) : 1;
    this.cam = f === 1 ? to : { x: this.cam.x + (to.x - this.cam.x) * f, y: this.cam.y + (to.y - this.cam.y) * f };
  }
  show() {
    if (!this.win) { this.og.drawImage(this.low, ...this.crop, 0, 0, this.out.width, this.out.height); return this.pops(this.og, -this.crop[0] * this.n, -this.crop[1] * this.n, this.n); }
    if (!this.cam) this.follow();
    const { w, h, k } = this.win, g = this.og, W = Math.round(this.vw * k), H = Math.round(this.vh * k), off = (v, all, part) => -Math.max(0, Math.min(all - part, Math.round(v * k))); // whole screen pixels, or the art would shimmer as the camera moves
    let from = this.low;
    if (k * 2 % 1) { // the art's pixels don't fill whole screen pixels: enlarge them first, then shrink that softly, so that all lines stay about equally thick
      const n = Math.ceil(k) + 1, b = from = this.big ||= document.createElement('canvas');
      if (b.width !== this.vw * n || b.height !== this.vh * n) { b.width = this.vw * n; b.height = this.vh * n; }
      const q = b.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(this.low, 0, 0, b.width, b.height);
    }
    const x = off(this.cam.x, W, w), y = off(this.cam.y, H, h);
    g.imageSmoothingEnabled = from !== this.low; g.drawImage(from, x, y, W, H); this.pops(g, x, y, k);
    const l = Math.max(1, Math.round(2 * k)); g.fillStyle = INK; for (const q of [[0, 0, w, l], [0, h - l, w, l], [0, 0, l, h], [w - l, 0, l, h]]) g.fillRect(...q); // the line round the walls, also where the room goes on
  }
  // A thin ring opens on the floor where Mimi has just caught something, with a sparkle in the middle and tiny glints round it, behind her and all that stands there, and never on the walls.
  // It is drawn smooth, straight on the screen, as the room's own pixels are too large for a round line. x, y, k: where the room is on it, and how large
  pops(g, x, y, k) {
    for (const f of this.fx) if (f.k === 'catch') {
      const t = f.t / f.life, cx = x + (X(f.x) + T / 2) * k, cy = y + (Y(f.y) + T / 2) * k, n = Math.ceil(84 * k), l = Math.round(cx - n / 2), u = Math.round(cy - n / 2);
      const c = this.ring ||= document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = n; // this also clears it
      q.save(); q.beginPath(); q.rect(x + X(0) * k - l, y + Y(0) * k - u, this.game.w * T * k, this.game.h * T * k); q.clip();
      q.globalAlpha = .85 * (1 - t ** 2); q.strokeStyle = q.fillStyle = POP[f.kind][1][f.hue] || POP[f.kind][1][0]; q.lineWidth = Math.max(1, 1.3 * k); q.lineCap = 'round';
      const far = 15 + 15 * (1 - (1 - t) ** 3), beam = Math.sin(Math.max(0, (t - .2) / .8) * Math.PI); // beam: the sparkle grows as the catch shrinks away, then goes too
      q.translate(cx - l, cy - u); q.beginPath(); q.arc(0, 0, far * k, 0, Math.PI * 2); q.stroke();
      q.globalAlpha = .85 * Math.min(1, beam * 1.5);
      for (let i = 0; i < 8; i++) { // glints: a short line and a dot in turn, just outside the ring
        const a = i * Math.PI / 4 + Math.PI / 8, d = (far + 3.5 + 2 * t) * k, e = i % 2 ? 0 : 3 * beam * k;
        q.beginPath(); q.moveTo(Math.cos(a) * d, Math.sin(a) * d); q.lineTo(Math.cos(a) * (d + e) + .01, Math.sin(a) * (d + e)); q.stroke();
      }
      const b = 8 * beam * k; q.beginPath(); q.moveTo(0, -b); for (const [ex, ey] of [[b, 0], [0, b], [-b, 0], [0, -b]]) q.quadraticCurveTo(0, 0, ex, ey); q.fill(); // a star with four points
      q.restore();
      q.globalCompositeOperation = 'destination-out'; q.imageSmoothingEnabled = false; q.drawImage(this.top, x - l, y - u, Math.round(this.vw * k), Math.round(this.vh * k)); // what stands in front of it
      g.drawImage(c, l, u);
    }
  }
  start(game) { this.game = game; this.cam = null; this.act = null; this.fx = []; this.room(game.level); this.bg = document.createElement('canvas'); this.bg.width = this.vw; this.bg.height = this.vh; room(this.bg.getContext('2d'), game.level); this.still = document.createElement('canvas'); this.still.width = this.vw; this.still.height = this.vh; shades(this.still.getContext('2d'), game.level); this.blocks = look(game.level); }
  event(e) {
    if (e.type === 'wind' || (e.type === 'lay' && e.n === 1)) this.act = { back: e.type === 'wind', from: e.from, dir: e.dir, t: 0 };
    if (e.type === 'home') e.boxes.forEach((q, i) => this.fx.push({ k: 'home', x: q.x, y: q.y, t: -.02 * i, life: .22 }));
    if (['burst', 'rip', 'smash', 'scratch', 'blast'].includes(e.type)) for (const q of e.boxes) for (let i = 0; i < (e.type === 'scratch' ? 3 : 7); i++) this.bit(q.x, q.y, [C.card[0], C.card[1], C.tape[0]][i % 3]);
    if (e.type === 'blast') for (const q of e.boxes) this.fx.push({ k: 'blast', x: q.x, y: q.y, t: 0, life: .75 });
    if (e.type === 'scorch') { this.fx.push({ k: 'scorch', x: e.x, y: e.y, t: 0, life: .35 }); for (let i = 0; i < 12; i++) this.bit(e.x, e.y, [INK, C.card[2], C.honey[1]][i % 3]); }
    if (e.type === 'swish') this.fx.push({ k: 'ring', t: 0, life: .4 });
    if (e.type === 'treat' || e.type === 'pounce') this.fx.push({ k: 'catch', x: e.x, y: e.y, kind: e.kind, hue: e.hue, flip: !!e.flip, t: 0, life: .45 });
    const c = { bowl: '#ffd25e', bonk: '#fff', dive: '#95683f', pop: '#95683f' }[e.type];
    if (c) for (let i = 0; i < 7; i++) this.bit(e.x, e.y, c);
  }
  bit(x, y, c) { const a = Math.random() * 7; this.fx.push({ k: 'bit', x: X(x) + 16, y: Y(y) + 14, vx: Math.cos(a) * 66, vy: Math.sin(a) * 50 - 40, c, t: 0, life: .5 + Math.random() * .3 }); }
  tick(dt) {
    const a = this.act, m = this.game?.mimi;
    if (a && ((a.t += dt) >= ACT || (m.x === a.from.x && m.y === a.from.y && m.dir !== a.dir))) this.act = null; // over, or she has turned to go another way
    if (this.win) this.follow(dt);
    for (const f of this.game?.fires || []) if (Math.random() < dt * (f.state === 'burn' ? 3 : f.t < .8 ? 14 : 0)) this.spark(f.x, f.y);
    for (const f of this.fx) { f.t += dt; if (f.k === 'bit') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 210 * dt; } } this.fx = this.fx.filter(f => f.t < f.life);
  }

  draw(now) {
    const { g, game: G } = this, L = G.level, b = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const put = (c, x, y) => g.drawImage(c, Math.round(x), Math.round(y));
    const dim = this.dim.getContext('2d'); dim.clearRect(0, 0, this.vw, this.vh); dim.drawImage(this.still, 0, 0);
    const cast = (x, y, w, feet) => this.shadow(x, y, w, feet, dim); // on the floor, under everything
    const list = [], add = (y, f) => list.push([y, f]);
    const to = G.pos(G.mimi); // boxes on their way home slide along the floor to Mimi, folded flat
    for (const f of this.fx) if (f.k === 'home') { const t = Math.max(0, f.t / f.life), x = f.x + (to.x - f.x) * t, y = f.y + (to.y - f.y) * t; dim.drawImage(strip(T, 8, 1), Math.round(X(x)), Math.round(Y(y)) + 20); add(-1, () => put(flatSprite(), X(x), Y(y) + 12)); }
    for (const { x, y } of G.boxes) if (G.clear(x, y + 1)) dim.drawImage(strip(T, 8, 0), X(x), Y(y) + T - 8); // their shadows, like the furniture's, only where there is floor below
    for (const [x, y] of L.blocks) add(y, () => put(this.blocks.get(`${x},${y}`), X(x), Y(y) - UP));
    for (const p of L.pieces) if (stands(p)) add(p.y + p.h - 1, () => put(piece(p.kind, p.w, p.h, now, joins(p.kind) ? around(L, p) : undefined), X(p.x), Y(p.y) - UP));
    for (const f of G.fires) { add(f.y + .003, () => this.fire(put, f, now)); if (f.state !== 'burn') add(f.y + .3, () => this.smoke(put, f, now)); } // in front of the furniture beside it, but behind Mimi and a box on its tile
    for (const f of G.treats) { if (G.box(f.x, f.y)) continue; cast(f.x, f.y, 28, f.kind === 'bell' ? 29 : 31); add(f.y - .3, () => put(f.kind === 'bell' ? bellSprite(f.hue) : bagSprite((Math.floor(now * 2.5) + f.x + f.y) % 2, f.hue), X(f.x), Y(f.y))); }
    for (const k of ['bowl', 'nip']) if (G[k] && (G[k].t > 2 || Math.floor(now * 8) % 2)) { cast(G[k].x, G[k].y, 28, k === 'bowl' ? 25 : 29); add(G[k].y, () => { put(item(k), X(G[k].x), Y(G[k].y)); const s = Math.floor(now * 6) % 4; for (const [i, a, c] of [[0, 3, 4], [1, 27, 8], [2, 24, 26], [3, 5, 24]]) if (s === i) { b(X(G[k].x) + a - 2, Y(G[k].y) + c, 5, 1, '#fff'); b(X(G[k].x) + a, Y(G[k].y) + c - 2, 1, 5, '#fff'); } }); }
    for (const q of G.boxes) {
      const stir = !G.hides(q.x, q.y) || (q.at >= 0 && G.time - q.at < STIR) ? STIR : (q.at < 0 ? now + (q.x * 7 + q.y * 11) % 10 * STIR / 10 : G.time - q.at) % STIR; // something under it: now and then it shakes a little, each box in its own time, and a box Mimi laid for the first time STIR after it landed
      if (stir < 1) add(q.y + G.h, () => put(shout(), X(q.x) + 12, Y(q.y) - SIDE_ROWS * 2 - 20));
      add(q.y + (G.fire(q.x, q.y) ? .006 : 0), () => { // each box lands with one small hop, and shakes while a dog works on it
        const hop = Math.sin(Math.min(1, (G.time - q.at) / .14) * Math.PI) * 8, more = G.box(q.x, q.y + 1), f = G.fire(q.x, q.y), air = G.vents.has(q.y * ROW + q.x) ? Math.max(0, G.time - q.at - .4) / (VENT - .4) : 0; // air: a vent is lifting it
        const dug = air || G.dogs.some(d => d.dig?.x === q.x && d.dig.y === q.y) || (f?.state === 'out' && f.t < .8), x = X(q.x) + (dug ? Math.floor(now * 12) % 2 * 2 : stir < .5 ? [2, 0, -2, 0][Math.floor(stir * 8)] : 0), y = Y(q.y) - SIDE_ROWS * 2 - hop - Math.round(air * 5) * 2;
        if (air) this.gust(b, q, now, 6 + air * 8);
        put(boxSprite(more && !air), x, y); if (f?.state === 'out') put(charred(Math.min(7, 1 + Math.floor((1 - f.t / BURN) * 7))), x, y + (more ? T : T + SIDE_ROWS * 2) - 18);
      });
    }
    for (const f of this.fx) {
      if (f.k === 'scorch') add(f.y + .002, () => { const s = boxSprite(), h = Math.max(2, Math.round((1 - f.t / f.life) * 20) * 2); g.drawImage(s, 0, 0, T, h, X(f.x), Y(f.y) + T - h, T, h); put(charred(7), X(f.x), Y(f.y) + T - 18); }); // the box sinks into the flames
      if (f.k === 'catch' && f.t < GONE) add(f.y - .3, () => { // it swells a little and shrinks away, behind Mimi, so that it never covers her face
        const size = T * (f.t < SWELL ? 1 + .15 * Math.sin(f.t / SWELL * Math.PI / 2) : 1.15 * (1 - ((f.t - SWELL) / (GONE - SWELL)) ** 2)), at = (T - size) / 2;
        g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(POP[f.kind][0](f), X(f.x) + at, Y(f.y) + at, size, size); g.restore();
      });
      if (f.k === 'blast') cast(f.x, f.y, 28);
      if (f.k === 'blast') add(f.y + G.h, () => { // the box shoots up, opens and falls down flat
        const t = f.t / f.life, up = t < .3 ? 12 + Math.sin(t / .3 * Math.PI / 2) * 34 : 46 * (1 - ((t - .3) / .7) ** 2);
        if (t < .55) this.gust(b, f, now, 44 * (1 - t));
        if (t < .15) put(boxSprite(), X(f.x), Y(f.y) - 8 - up); else if (t < .5) put(openSprite(), X(f.x) - 10, Y(f.y) - 6 - up); else put(flatSprite(), X(f.x) + Math.round(Math.sin(t * 14) * 2) * 2, Y(f.y) + 12 - up);
      });
    }
    for (const c of G.critters) {
      if (c.held && G.box(c.x, c.y)) continue;
      const p = G.pos(c), flip = c.dir.x < 0 || (c.flip && !c.dir.x); c.flip = flip;
      const up = c.kind === 'frog' && c.mv ? Math.sin(c.p * Math.PI) * 9 : 0;
      if (c.kind !== 'dot' && !c.fly) cast(p.x, p.y, up > 5 ? 20 : 28, 29);
      if (c.kind === 'mouse') add(p.y, () => { put(mouseSprite(!!flip, c.mv ? Math.floor(c.walk * 5) % 2 : 0), X(p.x), Y(p.y)); if (c.balk) mark(g, '!', X(p.x) + 16, Y(p.y) - 6, '#ffd25e'); });
      else if (c.kind === 'chick') add(p.y, () => { put(chickSprite(!!flip, Math.floor(c.walk * 4) % 2), X(p.x), Y(p.y)); });
      else if (c.kind === 'frog') add(p.y, () => { put(frogSprite(!!flip, c.mv ? 1 : 0), X(p.x), Y(p.y) - up); });
      else if (c.kind === 'dot') { if (!(c.gone > 0) && (c.rest > .8 || Math.floor(c.rest * 5) % 2)) add(p.y - .4, () => put(dotSprite(Math.floor(now * 4) % 2), X(p.x), Y(p.y))); } // it blinks slowly before it is off again
      else if (c.fly) add(p.y + G.h, () => { // above all furniture
        const up = Math.min(1, c.p * 3, (1 - c.p) * 3) * 18;
        this.shadow(p.x, p.y, up > 9 ? 20 : 28, 29); put(pigeonSprite(c.hue, !!flip, Math.floor(now * 9 + c.hue) % 2 ? 'up' : 'down'), X(p.x), Y(p.y) - up);
      });
      else add(p.y, () => { put(pigeonSprite(c.hue, !!flip, !c.mv && c.rest > .2 && Math.floor(now * 4 + c.hue) % 3 ? 'peck' : 'stand'), X(p.x), Y(p.y)); });
    }
    for (const d of G.dogs) { const p = G.pos(d); if (!d.under && !this.jumps(d)) cast(p.x, p.y, 36); add(p.y + (d.under ? .03 : .01), () => this.dog(b, put, d, p, now)); } // the bump shows in front of Mimi, so she can see it come up under her
    const m = G.mimi, p = G.pos(m), ghost = G.caught?.t >= SCARE, blink = !G.caught && G.safe > .5 && Math.floor((2.2 - G.safe) * 6) % 3 === 2; // blink: back with a new life, slowly, while she is safe
    if (!ghost && !blink) cast(p.x, p.y, 32);
    if (!blink) add(G.caught ? G.h : p.y + (this.act?.dir.n === 'down' && !this.act.back ? 1.005 : .02), () => this.mimi(b, put, m, p, now));
    list.sort((a, c) => a[0] - c[0]);
    const rings = this.fx.some(f => f.k === 'catch'); // then all that stands on the floor is drawn by itself first, to know what is in front of a ring
    if (rings) {
      const o = this.top ||= document.createElement('canvas'); o.width = this.vw; o.height = this.vh;
      g.clearRect(0, 0, this.vw, this.vh); list.forEach(l => l[1]()); o.getContext('2d').drawImage(this.low, 0, 0);
    }
    put(this.bg, 0, 0);
    for (const p of L.pieces) if (p.kind === 'puddle') put(glint(Math.floor(now * 1.5 + p.x + p.y * 2) % 4), X(p.x), Y(p.y));
    if (G.fires.length) { // the stones lie on the floor, under everything else, and only inside the room
      g.save(); g.beginPath(); g.rect(X(0), Y(0), G.w * T, G.h * T); g.clip(); for (const f of G.fires) put(stones(), X(f.x) + 16 - RING.w, Y(f.y) + 18 - RING.h); g.restore();
    }
    g.globalAlpha = DIM; g.drawImage(this.dim, T, T, G.w * T, G.h * T, T, T, G.w * T, G.h * T); g.globalAlpha = 1; // only on the floor, never on the walls
    if (rings) put(this.top, 0, 0); else list.forEach(l => l[1]());
    for (const f of this.fx) {
      if (f.k === 'bit') { b(f.x - 1, f.y - 1, 5, 5, LINE); b(f.x, f.y, 3, 3, f.c); }
      if (f.k === 'ring') { const r = 16 + f.t / f.life * 70; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; b(X(p.x) + 16 + Math.cos(a) * r, Y(p.y) + 16 + Math.sin(a) * r * .85, 4, 4, i % 2 ? '#fff' : '#aeaab4'); } }
    }
    this.show();
  }
  // A campfire: burning, only embers, or catching again just before it burns. Under a box there is nothing to see but the stones and the smoke.
  fire(put, f, now) {
    if (f.state === 'out') return;
    const beat = Math.floor(now * 7 + f.x) % 4, size = f.state === 'burn' ? 1 : f.t < .4 ? .45 : f.t < .8 ? .3 : 0;
    put(fire(size ? beat : Math.floor(now * 2) % 2, size), X(f.x) + 16 - FIRE.w, Y(f.y) + T - 2 - FIRE.h * 2);
  }
  // Smoke rises from the embers, or from both sides of the box on them.
  smoke(put, f, now) {
    for (let i = 0; i < 3; i++) { const t = (now * .7 + i / 3) % 1, side = f.state === 'out' ? (i % 2 ? 17 : -17) : (i - 1) * 6, n = t < .25 ? 0 : t < .6 ? 1 : 2; if (t < .9) put(smoke(n), X(f.x) + 13 - n + side + Math.sin(t * 6 + i) * 3, Y(f.y) + 14 - t * 34); }
  }
  spark(x, y) { this.fx.push({ k: 'bit', x: X(x) + 8 + Math.random() * 16, y: Y(y) + 6, vx: (Math.random() - .5) * 60, vy: -60 - Math.random() * 40, c: C.honey[Math.random() < .5 ? 0 : 1], t: 0, life: .45 }); }
  // Air rushing up out of a vent, h pixels high
  gust(b, q, now, h) { for (let i = 0; i < 5; i++) { const t = (now * 5 + i * .37) % 1, l = 6 + Math.round(h * .2) * 2; b(X(q.x) + 2 + i * 6, Y(q.y) + T - 2 - t * h - l, i % 2 ? 4 : 2, l, i % 2 ? '#ffffff' : C.sky[0]); } for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const t = (now * 4 + i * .5) % 1; b(X(q.x) + 14 + s * (16 + t * 9), Y(q.y) + 24 + i * 5, 6, 2, i ? '#ffffff' : C.sky[0]); } }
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
    const howls = B.howl && d.alert > 0, mood = d.stun && d.why !== 'proud' ? 'out' : howls ? 'howl' : d.chasing ? 'scent' : B.mood ? 'sniff' : 'on';
    const s = dogSprite(d.kind, howls ? (this.game.mimi.x < d.x ? 'left' : 'right') : d.dir.n, still ? 'sit' : Math.floor(digs || u ? now * 8 : d.walk * 3) % 4, mood);
    if (u) { const sunk = Math.round((1 - u.t / B.down) * 20) * 2, h = Math.max(0, 46 - sunk); if (h) this.g.drawImage(s, 0, 0, s.width, h, Math.round(x), Math.round(y) + sunk, s.width, h); mound(); return; } // it sinks behind the earth it throws up
    put(s, x, y);
    if (d.why === 'dizzy') for (let i = 0; i < 3; i++) { const a = now * 5 + i * 2.1, sx = x + 22 + Math.cos(a) * 17, sy = y + 6 + Math.sin(a) * 4; b(sx - 1, sy - 1, 6, 6, LINE); b(sx, sy, 4, 4, '#ffd25e'); }
    if ((d.alert > 0 && !howls) || (d.dig && B.tears)) mark(this.g, '!', x + 24, y - 4, '#ffd25e', 3);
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
    // With boxes she leans into the row and pushes it out with her paws, or reaches out for it and pulls it in. While she walks only her paw moves, so that her pace stays even.
    const a = this.act, first = a && a.t < (a.back ? .08 : .15), paw = !a ? '' : a.back ? (first ? 'reach' : 'pull') : first ? 'push' : 'ease';
    const lean = !a || m.mv ? 0 : a.back ? (first ? 2 : a.t < .18 ? -4 : -2) : first ? 4 : 2, dir = a ? a.dir : m.dir;
    put(mimiSprite(dir.n, m.mv ? Math.floor(m.walk * 2.4) % 4 : 'sit', [0, 1, 2, 1][Math.floor(now * (near < 4 ? 14 : 4)) % 4], mood, 2, paw), x + dir.x * lean, y + dir.y * lean);
  }
}
