import { W, H, DOGS, PIECES } from './levels.js';
import { SCARE, GHOST, BURN, VENT } from './game.js';
import { mimiSprite, outlineSprite, FACE_W, FACE_H, scaredSprite, ghostSprite, dogSprite, moundSprite, mouseSprite, pigeonSprite, frogSprite, dotSprite, bagSprite, bellSprite, chickSprite, boxSprite, SIDE_ROWS, openSprite, flatSprite, item } from './sprites.js';
import { T, UP, INK, C, UI, block, walls, floor, piece, joins, roundShade, fire, FIRE, stones, RING, smoke, charred, flatPiece, glint } from './tiles.js';
import { Pix, memo } from './pix.js';

// The room plus one ring of border tiles, so the whole picture is an exact grid.
export const VW = (W + 2) * T, VH = (H + 2) * T;
const LINE = INK, SHADE = 'rgba(42,20,24,.26)', X = x => (x + 1) * T, Y = y => (y + 1) * T;

// Neighbouring blocks join up, so each one needs to know who is beside it. The look repeats left to right.
const isBlock = (L, x, y) => L.blocks.some(b => b[0] === x && b[1] === y);
const beside = is => ({ n: is(0, -1), e: is(1, 0), s: is(0, 1), w: is(-1, 0), ne: is(1, -1), se: is(1, 1), sw: is(-1, 1), nw: is(-1, -1) });
const look = L => new Map(L.blocks.map(([x, y]) => [`${x},${y}`, block(L.theme, beside((i, j) => isBlock(L, x + i, y + j)), (Math.min(x, W - 1 - x) + y * 3) % 6)]));

// Set pieces that stand on the floor, and flat ones that are part of it
const kindAt = (L, x, y) => L.pieces.find(p => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h)?.kind;
const around = (L, p) => beside((i, j) => kindAt(L, p.x + i, p.y + j) === p.kind);
const stands = p => PIECES[p.kind].rule === 'block';
function lay(g, L, p) {
  const { rule, dir } = PIECES[p.kind], m = rule === 'wet' ? around(L, p) : {};
  g.drawImage(flatPiece(rule === 'wet' ? 'puddle' : rule, m, dir), X(p.x), Y(p.y));
}

function room(g, L) {
  walls(g, L.theme, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { g.fillStyle = floor(L.theme, x, y); g.fillRect(X(x), Y(y), T, T); }
  for (const p of L.pieces) if (['vent', 'wet', 'arrow'].includes(PIECES[p.kind].rule)) lay(g, L, p);
  g.fillStyle = SHADE; g.beginPath(); // one path, so overlapping shadows don't darken twice
  g.rect(X(0), Y(0), W * T, 6); g.rect(X(0), Y(0) + 6, 4, H * T - 6);
  for (const [x, y] of L.blocks) { const l = isBlock(L, x - 1, y) ? 0 : 4; if (!isBlock(L, x, y + 1)) g.rect(X(x) + l, Y(y) + T - 4, T - l, 10); if (!isBlock(L, x + 1, y)) g.rect(X(x) + T, Y(y) + 4, 4, T + (isBlock(L, x, y + 1) ? -4 : 2)); }
  const stood = L.pieces.filter(stands), round = p => roundShade(p.kind, p.w, p.h, SHADE);
  for (const p of stood) if (!round(p)) { const x = X(p.x), y = Y(p.y), w = p.w * T, h = p.h * T; g.rect(x + 4, y + h - 22, w - 4, 28); g.rect(x + w, y + (p.h > 1 ? 20 : 4), 4, h - (p.h > 1 ? 14 : -2)); } // it lies under it too, and shows between its legs
  g.fill('nonzero');
  for (const p of stood) if (round(p)) g.drawImage(round(p), X(p.x) + 4, Y(p.y) - 6);
}

const GLYPH = { '!': [2, 2, 2, 0, 2], '?': [7, 1, 3, 0, 2] };
function mark(g, text, x, y, c, k = 2) {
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
    if (e.type === 'home') e.boxes.forEach((q, i) => this.fx.push({ k: 'home', x: q.x, y: q.y, t: -.02 * i, life: .22 }));
    if (['burst', 'rip', 'smash', 'scratch', 'blast'].includes(e.type)) for (const q of e.boxes) for (let i = 0; i < (e.type === 'scratch' ? 3 : 7); i++) this.bit(q.x, q.y, [C.card[0], C.card[1], C.tape[0]][i % 3]);
    if (e.type === 'blast') for (const q of e.boxes) this.fx.push({ k: 'blast', x: q.x, y: q.y, t: 0, life: .75 });
    if (e.type === 'scorch') { this.fx.push({ k: 'scorch', x: e.x, y: e.y, t: 0, life: .35 }); for (let i = 0; i < 12; i++) this.bit(e.x, e.y, [INK, C.card[2], C.honey[1]][i % 3]); }
    if (e.type === 'swish') this.fx.push({ k: 'ring', t: 0, life: .4 });
    const c = { pounce: '#fff', bowl: '#ffd25e', treat: C.sky[0], bonk: '#fff', dive: '#95683f', pop: '#95683f' }[e.type];
    if (c) for (let i = 0; i < (e.type === 'treat' ? 4 : 7); i++) this.bit(e.x, e.y, c);
  }
  bit(x, y, c) { const a = Math.random() * 7; this.fx.push({ k: 'bit', x: X(x) + 16, y: Y(y) + 14, vx: Math.cos(a) * 66, vy: Math.sin(a) * 50 - 40, c, t: 0, life: .5 + Math.random() * .3 }); }
  tick(dt) {
    for (const f of this.game?.fires || []) if (Math.random() < dt * (f.state === 'burn' ? 3 : f.t < .8 ? 14 : 0)) this.spark(f.x, f.y);
    for (const f of this.fx) { f.t += dt; if (f.k === 'bit') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 210 * dt; } } this.fx = this.fx.filter(f => f.t < f.life);
  }

  draw(now) {
    const { g, game: G } = this, L = G.level, b = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const put = (c, x, y) => g.drawImage(c, Math.round(x), Math.round(y));
    put(this.bg, 0, 0);
    for (const p of L.pieces) if (p.kind === 'puddle') put(glint(Math.floor(now * 1.5 + p.x + p.y * 2) % 4), X(p.x), Y(p.y));
    if (G.fires.length) { // the stones lie on the floor, under everything else, and only inside the room
      g.save(); g.beginPath(); g.rect(X(0), Y(0), W * T, H * T); g.clip(); for (const f of G.fires) put(stones(), X(f.x) + 16 - RING.w, Y(f.y) + 18 - RING.h); g.restore();
    }
    const to = G.pos(G.mimi); // boxes on their way home slide along the floor to Mimi, folded flat
    for (const f of this.fx) if (f.k === 'home') { const t = Math.max(0, f.t / f.life), x = f.x + (to.x - f.x) * t, y = f.y + (to.y - f.y) * t; this.shadow(b, x, y, 28); put(flatSprite(), X(x), Y(y) + 12); }
    for (const { x, y } of G.boxes) { // their shadows, like the furniture's, only where there is floor beside them
      const l = G.box(x - 1, y) ? 0 : 4; if (G.clear(x, y + 1)) b(X(x) + l, Y(y) + T, T - l, 5, SHADE); if (G.clear(x + 1, y)) b(X(x) + T, Y(y) + 4, 4, T + (G.clear(x, y + 1) ? 1 : -4), SHADE);
    }
    const list = [], add = (y, f) => list.push([y, f]);
    for (const [x, y] of L.blocks) add(y, () => put(this.blocks.get(`${x},${y}`), X(x), Y(y) - UP));
    for (const p of L.pieces) if (stands(p)) add(p.y + p.h - 1, () => put(piece(p.kind, p.w, p.h, now, joins(p.kind) ? around(L, p) : undefined), X(p.x), Y(p.y) - UP));
    for (const f of G.fires) { add(f.y + .003, () => this.fire(put, f, now)); if (f.state !== 'burn') add(f.y + .3, () => this.smoke(put, f, now)); } // in front of the furniture beside it, but behind Mimi and a box on its tile
    for (const f of G.treats) add(f.y - .3, () => { this.shadow(b, f.x, f.y, f.kind === 'bell' ? 26 : 32); put(f.kind === 'bell' ? bellSprite(f.hue) : bagSprite((Math.floor(now * 2.5) + f.x + f.y) % 2, f.hue), X(f.x), Y(f.y)); });
    for (const k of ['bowl', 'nip']) if (G[k] && (G[k].t > 2 || Math.floor(now * 8) % 2)) add(G[k].y, () => { this.shadow(b, G[k].x, G[k].y, 26); put(item(k), X(G[k].x), Y(G[k].y)); const s = Math.floor(now * 6) % 4; for (const [i, a, c] of [[0, 3, 4], [1, 27, 8], [2, 24, 26], [3, 5, 24]]) if (s === i) { b(X(G[k].x) + a - 2, Y(G[k].y) + c, 5, 1, '#fff'); b(X(G[k].x) + a, Y(G[k].y) + c - 2, 1, 5, '#fff'); } });
    for (const q of G.boxes) add(q.y + (G.fire(q.x, q.y) ? .006 : 0), () => { // each box lands with one small hop, and shakes while a dog works on it
      const hop = Math.sin(Math.min(1, (G.time - q.at) / .14) * Math.PI) * 8, more = G.box(q.x, q.y + 1), f = G.fire(q.x, q.y), air = G.vents.has(q.y * W + q.x) ? Math.max(0, G.time - q.at - .4) / (VENT - .4) : 0; // air: a vent is lifting it
      const dug = air || G.dogs.some(d => d.dig?.x === q.x && d.dig.y === q.y) || (f?.state === 'out' && f.t < .8), x = X(q.x) + (dug ? Math.floor(now * 12) % 2 * 2 : 0), y = Y(q.y) - SIDE_ROWS * 2 - hop - Math.round(air * 5) * 2;
      if (air) this.gust(b, q, now, 6 + air * 8);
      put(boxSprite(more && !air), x, y); if (f?.state === 'out') put(charred(Math.min(7, 1 + Math.floor((1 - f.t / BURN) * 7))), x, y + (more ? T : T + SIDE_ROWS * 2) - 18);
    });
    for (const f of this.fx) {
      if (f.k === 'scorch') add(f.y + .002, () => { const s = boxSprite(), h = Math.max(2, Math.round((1 - f.t / f.life) * 20) * 2); g.drawImage(s, 0, 0, T, h, X(f.x), Y(f.y) + T - h, T, h); put(charred(7), X(f.x), Y(f.y) + T - 18); }); // the box sinks into the flames
      if (f.k === 'blast') add(f.y + H, () => { // the box shoots up, opens and falls down flat
        const t = f.t / f.life, up = t < .3 ? 12 + Math.sin(t / .3 * Math.PI / 2) * 34 : 46 * (1 - ((t - .3) / .7) ** 2);
        if (t < .55) this.gust(b, f, now, 44 * (1 - t)); this.shadow(b, f.x, f.y, 28);
        if (t < .15) put(boxSprite(), X(f.x), Y(f.y) - 8 - up); else if (t < .5) put(openSprite(), X(f.x) - 10, Y(f.y) - 6 - up); else put(flatSprite(), X(f.x) + Math.round(Math.sin(t * 14) * 2) * 2, Y(f.y) + 12 - up);
      });
    }
    for (const c of G.critters) {
      const p = G.pos(c), flip = c.dir.x < 0 || (c.flip && !c.dir.x); c.flip = flip;
      if (c.kind === 'mouse') add(p.y, () => { this.shadow(b, p.x, p.y, 20); put(mouseSprite(!!flip, c.mv ? Math.floor(c.walk * 5) % 2 : 0), X(p.x), Y(p.y)); if (c.balk) mark(g, '!', X(p.x) + 16, Y(p.y) - 6, '#ffd25e'); });
      else if (c.kind === 'chick') add(p.y, () => { this.shadow(b, p.x, p.y, 20); put(chickSprite(!!flip, Math.floor(c.walk * 4) % 2), X(p.x), Y(p.y)); });
      else if (c.kind === 'frog') add(p.y, () => { const up = c.mv ? Math.sin(c.p * Math.PI) * 9 : 0; this.shadow(b, p.x, p.y, up > 5 ? 16 : 22); put(frogSprite(!!flip, c.mv ? 1 : 0), X(p.x), Y(p.y) - up); });
      else if (c.kind === 'dot') { if (!(c.gone > 0) && (c.rest > .8 || Math.floor(c.rest * 5) % 2)) add(p.y - .4, () => put(dotSprite(Math.floor(now * 4) % 2), X(p.x), Y(p.y))); } // it blinks slowly before it is off again
      else if (c.fly) add(p.y + H, () => { // above all furniture
        const up = Math.min(1, c.p * 3, (1 - c.p) * 3) * 18;
        this.shadow(b, p.x, p.y, up > 9 ? 16 : 22); put(pigeonSprite(c.hue, !!flip, Math.floor(now * 9 + c.hue) % 2 ? 'up' : 'down'), X(p.x), Y(p.y) - up);
      });
      else add(p.y, () => { this.shadow(b, p.x, p.y, 22); put(pigeonSprite(c.hue, !!flip, !c.mv && c.rest > .2 && Math.floor(now * 4 + c.hue) % 3 ? 'peck' : 'stand'), X(p.x), Y(p.y)); });
    }
    for (const d of G.dogs) { const p = G.pos(d); add(p.y + (d.under ? .03 : .01), () => this.dog(b, put, d, p, now)); } // the bump shows in front of Mimi, so she can see it come up under her
    const m = G.mimi, p = G.pos(m); add(G.caught ? H : p.y + .02, () => this.mimi(b, put, m, p, now));
    list.sort((a, c) => a[0] - c[0]).forEach(l => l[1]());
    for (const f of this.fx) {
      if (f.k === 'bit') { b(f.x - 1, f.y - 1, 5, 5, LINE); b(f.x, f.y, 3, 3, f.c); }
      if (f.k === 'ring') { const r = 16 + f.t / f.life * 70; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; b(X(p.x) + 16 + Math.cos(a) * r, Y(p.y) + 16 + Math.sin(a) * r * .85, 4, 4, i % 2 ? '#fff' : '#aeaab4'); } }
    }
    this.og.drawImage(this.low, ...this.crop, 0, 0, this.out.width, this.out.height);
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
  shadow(b, x, y, w) { this.g.drawImage(blot(w), Math.round(X(x)) + 16 - w / 2, Math.round(Y(y)) + 24); }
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
    if (!u) this.shadow(b, p.x, p.y, 28);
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
    if (up < 0) { this.shadow(b, p.x, p.y, 30); put(scaredSprite(left), x + (t < .25 ? Math.floor(t * 24) % 2 * 2 : 0), y - (t < .12 ? 4 : 0)); }
    else if (up < 1) put(ghostSprite(Math.floor(up * 6) % 2), x + Math.sin(up * 8) * 3, y - 4 - up * 34);
  }
  mimi(b, put, m, p, now) {
    const G = this.game, x = Math.round(X(p.x)) - 8, y = Math.round(Y(p.y)) - 21;
    if (G.caught) return this.caught(b, put, p, x, y);
    const near = Math.min(9, ...G.dogs.filter(d => !d.stun && d.under?.at !== 'run').map(d => G.gap(d, m)));
    const mood = near < 2 || G.safe > 1.2 ? 'puff' : !m.mv && Math.floor(now * 5) % 17 === 0 ? 'blink' : 'calm';
    if (G.safe > .5 && Math.floor((2.2 - G.safe) * 6) % 3 === 2) return; // back with a new life: a slow blink while she is safe
    this.shadow(b, p.x, p.y, 22);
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
  b(x + 3, e, W, 3, SHADE); b(r, y + LID, 3, D - LID, SHADE);
  b(x + 1, y, W - 2, D, line); b(x, y + 1, W, D - 2, line);
  b(x + 1, y + 1, W - 2, LID - 1, l); b(x + 1, y + LID, W - 2, D - LID - 1, m); b(x + 1, y + LID, W - 2, 1, s); b(x + 1, e - 3, W - 2, 2, s);
  b(tx, y + 1, 14, LID - 1, t); b(tx, y + LID + 1, 14, 4, fold); // the tape over the two flaps
  const p = Math.max(1, Math.floor(Math.min((face[2] - face[0]) / FACE_W, (face[3] - face[1]) / FACE_H)));
  g.drawImage(outlineSprite(blink), Math.round((face[0] + face[2] - FACE_W * p) / 2), Math.round((face[1] + face[3] - FACE_H * p) / 2), FACE_W * p, FACE_H * p);
}
