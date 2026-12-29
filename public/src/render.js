import { W, H, DOGS, PIECES } from './levels.js';
import { SCARE, GHOST, DIRS } from './game.js';
import { mimiSprite, portraitSprite, scaredSprite, ghostSprite, dogSprite, moundSprite, mouseSprite, pigeonSprite, frogSprite, dotSprite, bagSprite, bellSprite, chickSprite, item } from './sprites.js';
import { T, UP, INK, C, UI, block, walls, floor, piece, joins, roundShade, vacuum, VACUUM, dust, DUST, flatPiece, glint } from './tiles.js';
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
  const { rule, dir } = PIECES[p.kind]; let m = {};
  if (rule === 'wet') m = around(L, p);
  if (rule === 'rug') { const v = DIRS[dir], rug = s => PIECES[kindAt(L, p.x + v.x * s, p.y + v.y * s)]?.rule === 'rug'; m = { front: rug(1), back: rug(-1) }; }
  g.drawImage(flatPiece(rule === 'wet' ? 'puddle' : rule, m, dir), X(p.x), Y(p.y));
}

function room(g, L) {
  walls(g, L.theme, W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { g.fillStyle = floor(L.theme, x, y); g.fillRect(X(x), Y(y), T, T); }
  for (const p of L.pieces) if (['vent', 'wet', 'rug'].includes(PIECES[p.kind].rule)) lay(g, L, p);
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
    if (e.type === 'home') e.balls.forEach((q, i) => this.fx.push({ k: 'home', x: q.x, y: q.y, t: -.02 * i, life: .22 }));
    if (['burst', 'rip', 'smash', 'scratch', 'puff'].includes(e.type)) for (const q of e.balls) for (let i = 0; i < (e.type === 'scratch' ? 3 : 7); i++) this.bit(q.x, q.y, C.yarn[i % 3]);
    if (e.type === 'gulp') this.fx.push({ k: 'gulp', x: e.x, y: e.y, t: 0, life: .25 });
    if (e.type === 'swish') this.fx.push({ k: 'ring', t: 0, life: .4 });
    const c = { pounce: '#fff', bowl: '#ffd25e', treat: C.sky[0], bonk: '#fff', box: '#d9a45e', dive: '#95683f', pop: '#95683f' }[e.type];
    if (c) for (let i = 0; i < (e.type === 'treat' ? 4 : 7); i++) this.bit(e.x, e.y, c);
  }
  bit(x, y, c) { const a = Math.random() * 7; this.fx.push({ k: 'bit', x: X(x) + 16, y: Y(y) + 14, vx: Math.cos(a) * 66, vy: Math.sin(a) * 50 - 40, c, t: 0, life: .5 + Math.random() * .3 }); }
  tick(dt) {
    for (const v of this.game?.vacuums || []) if (v.state === 'spasm' && Math.random() < dt * 7) this.bit(v.x, v.y, C.stone[Math.random() < .5 ? 0 : 1]); // puffs of dust
    for (const f of this.fx) { f.t += dt; if (f.k === 'bit') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 210 * dt; } } this.fx = this.fx.filter(f => f.t < f.life);
  }

  draw(now) {
    const { g, game: G } = this, L = G.level, b = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
    const put = (c, x, y) => g.drawImage(c, Math.round(x), Math.round(y));
    put(this.bg, 0, 0);
    for (const p of L.pieces) if (p.kind === 'puddle') put(glint(Math.floor(now * 1.5 + p.x + p.y * 2) % 4), X(p.x), Y(p.y));
    if (G.vacuums.length) { // dust on the floor, under everything else. It turns while a vacuum is dangerous, and lies still while it is not
      g.save(); g.beginPath(); g.rect(X(0), Y(0), W * T, H * T); g.clip();
      for (const v of G.vacuums) put(dust(v.state === 'run' ? Math.floor(now * 10) % DUST.frames : 4), X(v.x) + 16 - DUST.w, Y(v.y) + 18 - DUST.h);
      g.restore();
    }
    const to = G.pos(G.mimi); // balls on their way home roll along the floor to Mimi
    for (const f of this.fx) if (f.k === 'home') { const t = Math.max(0, f.t / f.life), x = f.x + (to.x - f.x) * t, y = f.y + (to.y - f.y) * t; this.shadow(b, x, y, 26); put(item('yarn'), X(x), Y(y) - 2); }
    const list = [], add = (y, f) => list.push([y, f]);
    for (const [x, y] of L.blocks) add(y, () => put(this.blocks.get(`${x},${y}`), X(x), Y(y) - UP));
    for (const p of L.pieces) if (stands(p)) add(p.y + p.h - 1, () => put(piece(p.kind, p.w, p.h, now, joins(p.kind) ? around(L, p) : undefined), X(p.x), Y(p.y) - UP));
    for (const v of G.vacuums) add(v.y + .003, () => this.vacuum(put, b, v, now)); // in front of the furniture beside it, but behind Mimi and yarn on its tile
    for (const f of G.treats) add(f.y - .3, () => { this.shadow(b, f.x, f.y, f.kind === 'bell' ? 26 : 32); put(f.kind === 'bell' ? bellSprite(f.hue) : bagSprite((Math.floor(now * 2.5) + f.x + f.y) % 2, f.hue), X(f.x), Y(f.y)); });
    for (const x of G.boxes) if (x.back <= 0 && !x.used) add(x.y - .3, () => { this.shadow(b, x.x, x.y, 28); put(item('box'), X(x.x), Y(x.y) + 1); });
    for (const k of ['bowl', 'nip']) if (G[k] && (G[k].t > 2 || Math.floor(now * 8) % 2)) add(G[k].y, () => { this.shadow(b, G[k].x, G[k].y, 26); put(item(k), X(G[k].x), Y(G[k].y)); const s = Math.floor(now * 6) % 4; for (const [i, a, c] of [[0, 3, 4], [1, 27, 8], [2, 24, 26], [3, 5, 24]]) if (s === i) { b(X(G[k].x) + a - 2, Y(G[k].y) + c, 5, 1, '#fff'); b(X(G[k].x) + a, Y(G[k].y) + c - 2, 1, 5, '#fff'); } });
    for (const q of G.balls) add(q.y + (G.vacuum(q.x, q.y) ? .006 : 0), () => { // each ball lands with one small hop, and shakes while a dog works on it
      const hop = Math.sin(Math.min(1, (G.time - q.at) / .14) * Math.PI) * 8, under = G.vacuum(q.x, q.y), dug = G.dogs.some(d => d.dig?.x === q.x && d.dig.y === q.y) || (under?.state === 'jam' && under.t < .8);
      this.shadow(b, q.x, q.y, 28); put(item('yarn'), X(q.x) + (dug ? Math.floor(now * 12) % 2 * 2 : 0), Y(q.y) - 2 - hop);
    });
    for (const f of this.fx) if (f.k === 'gulp') add(f.y + .006, () => { const n = Math.round((1 - f.t / f.life) * 13) * 2; this.g.drawImage(item('yarn'), X(f.x) + 16 - n / 2, Y(f.y) + 14 - n / 2, n, n); }); // yarn on its way into a vacuum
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
  // Running, its headlight is red and its bag swells and shrinks. Jammed, the light is off and the bag sags, until it strains to suck up the yarn.
  // In a spasm it jerks about and blinks amber, faster just before it runs again.
  vacuum(put, b, v, now) {
    const gulps = this.fx.some(f => f.k === 'gulp' && f.x === v.x && f.y === v.y), soon = v.t < .8, beat = Math.floor(now * 8), jerk = [0, 2, 0, -2, 2, -2][beat % 6];
    const s = gulps ? vacuum('gulp', 'red') : v.state === 'run' ? vacuum([0, 1, 2, 1][beat % 4], 'red') : v.state === 'jam' ? vacuum(soon ? beat % 2 : 'sag', '', soon ? 0 : 4)
      : vacuum(beat % 3, Math.floor(now * (soon ? 8 : 3)) % 2 ? '' : 'amber', jerk * 1.5);
    this.shadow(b, v.x, v.y, 40); put(s, X(v.x) + 16 - VACUUM.w + (v.state === 'spasm' ? jerk : 0), Y(v.y) + T + 2 - VACUUM.h * 2);
  }
  shadow(b, x, y, w) { this.g.drawImage(blot(w), Math.round(X(x)) + 16 - w / 2, Math.round(Y(y)) + 24); }
  // How high a dog is off the floor: the poodle while it crosses a tile with yarn on it, and the terrier, a little, at every step.
  hop(d) {
    if (!d.mv) return 0;
    if (d.kind === 'terrier') return Math.sin(d.p * Math.PI) * 7;
    if (!DOGS[d.kind].jump) return 0;
    const G = this.game, from = G.ball(d.x, d.y), to = G.ball(d.x + d.mv.x, d.y + d.mv.y), a = d.p * Math.PI;
    return 14 * (from ? Math.cos(a / 2) : to ? Math.sin(a / 2) : 0);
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
    else if (!d.stun && d.wait <= 0 && (this.game.hidden || (d.pause > 0 && d.kind === 'shepherd'))) mark(this.g, '?', x + 44, y + 4 + Math.sin(now * 4) * 2, '#fff', 3);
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
    const near = Math.min(9, ...G.dogs.filter(d => !d.stun && d.under?.at !== 'run').map(d => G.gap(d, m)));
    const mood = near < 2 || G.safe > 1.2 ? 'puff' : !m.mv && Math.floor(now * 5) % 17 === 0 ? 'blink' : 'calm';
    if (G.safe > .5 && Math.floor((2.2 - G.safe) * 6) % 3 === 2) return; // back with a new life: a slow blink while she is safe
    this.shadow(b, p.x, p.y, 22);
    if (G.zoom) for (let i = 1; i < 5; i++) { const c = ['#ea86ac', '#ffd25e', '#8cc63e', '#5cb3d9'][i - 1]; b(x + 21 - m.dir.x * i * 9, y + 30 - m.dir.y * i * 9, 6, 6, LINE); b(x + 22 - m.dir.x * i * 9, y + 31 - m.dir.y * i * 9, 4, 4, c); }
    put(mimiSprite(m.dir.n, m.mv ? Math.floor(m.walk * 2.4) % 4 : 'sit', [0, 1, 2, 1][Math.floor(now * (near < 4 ? 14 : 4)) % 4], mood), x, y);
  }
}

// The title screen is one wide room, w x h art pixels: Mimi and her balls of yarn, the bulldog, a pigeon and a mouse running past.
export function drawTitle(c, w, h, top, k, blink) { // top: where the buttons end. k: screen pixels to an art pixel
  const key = [w, h, top, k, blink].join(); if (c.dataset.key === key) return; // draw only when something changes
  c.dataset.key = key; c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false;
  const b = (x, y, a, d, q) => { g.fillStyle = q; g.fillRect(x, y, a, d); }, F = h - 24, mid = Math.floor(w / 2); // F: where the floor starts
  b(0, 0, w, F, UI.page[0]); for (let x = mid % 24 - 24; x < w; x += 24) b(x, 0, 12, F, UI.page[1]);
  b(0, F - 7, w, 7, UI.line); b(0, F - 6, w, 5, UI.paper); b(0, F - 2, w, 1, UI.edge[1]);
  for (let y = 0; y < 3; y++) for (let x = -1; x < w / 16 + 1; x++) b(x * 16 + mid % 16 - 8, F + y * 16, 16, 16, (x + y) % 2 ? UI.floor[0] : UI.floor[1]);
  // Mimi with her yarn, as large as the space under the buttons allows, in whole screen pixels. 53 and 55: the space she is given, in her own pixels
  const cat = portraitSprite(blink), p = Math.max(1, Math.floor(Math.min((h - top - 3) * k / 53, (w - 8) * k / 55))) / k;
  const x = Math.round((w - cat.width * p) / 2 * k) / k, y = Math.round((h - (cat.height + 2) * p) * k) / k;
  b(x + 19 * p, y + 46 * p, 9 * p, 2 * p, SHADE); b(x + 31 * p, y + 43 * p, 22 * p, 2 * p, SHADE); g.drawImage(cat, x, y, cat.width * p, cat.height * p);
}
