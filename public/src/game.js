import { LEVELS, DOGS, PIECES, MIMI, STILL, PACE, W, H } from './levels.js';

export const DIRS = { up: { x: 0, y: -1, n: 'up' }, down: { x: 0, y: 1, n: 'down' }, left: { x: -1, y: 0, n: 'left' }, right: { x: 1, y: 0, n: 'right' } };
const D4 = Object.values(DIRS), CLOCK = [DIRS.up, DIRS.right, DIRS.down, DIRS.left];
export const SWISH_WAIT = 6; // seconds
export const SCARE = .6, GHOST = 1.2; // seconds: a caught Mimi stands frightened, then her ghost floats off
export const TURN = .06, SAT = .15; // seconds: a key held this long after turning Mimi also moves her, and how long she must be still before a key only turns her
export const JAM = 3, SPASM = 3, VENT = 1; // seconds: until a vacuum has sucked up the yarn on it, how long it only jerks about once yarn is taken off it, and until a vent has puffed yarn away
const ROLL = .035, GONE = .25, FLUTTER = 3; // seconds between one ball of a row and the next, seconds a laser dot is nowhere while it jumps, and a pigeon's flying speed
const key = (x, y) => y * W + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

export class Game {
  constructor(index, rnd = Math.random, L = LEVELS[index]) {
    this.level = L;
    Object.assign(this, { index, rnd, time: 0, score: 0, lives: 3, roll: null, events: [], state: 'play', hits: 0, caught: null,
      swish: 0, zoom: 0, safe: 0, hidden: false, critters: [], timers: [], bowl: null, nip: null, bowlIn: L.bowl ? 14 : Infinity, nipIn: L.nip ? 18 : Infinity, spawnIn: 0 });
    this.solid = new Set();
    for (const [x, y] of L.blocks) this.solid.add(key(x, y));
    this.vacuums = []; this.vents = new Set(); this.wet = new Set(); this.arrows = new Map(); // the set pieces that do something
    for (const { kind, x, y, w, h } of L.pieces) {
      const { rule, dir } = PIECES[kind], k = key(x, y);
      if (rule === 'vacuum') this.vacuums.push({ x, y, state: 'run', t: 0 });
      if (rule === 'vent') this.vents.add(k);
      if (rule === 'wet') this.wet.add(k);
      if (rule === 'arrow') this.arrows.set(k, DIRS[dir]);
      if (rule === 'block' || rule === 'vacuum') for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.solid.add(key(x + i, y + j)); // only Mimi and yarn get onto a vacuum
    }
    this.boxes = L.boxes.map(([x, y]) => ({ x, y, back: 0, used: 0 }));
    this.balls = (L.yarn || []).map(([x, y]) => ({ x, y, at: -1 })); // laid before the room starts, so they don't hop
    this.mimi = Object.assign(this.actor(...L.mimi, 'mimi'), { still: SAT, turn: 0 });
    this.dogs = L.dogs.map(d => this.dog(...d));
    this.startWave(0);
  }
  // Each wave lays out its one kind of catch.
  startWave(n) {
    const L = this.level, w = L.waves[n];
    this.wave = n;
    this.kind = w.kind; this.left = w.n;
    const still = STILL.includes(w.kind);
    this.treats = still ? L.treats.map(([x, y]) => ({ x, y, kind: w.kind, hue: (Math.min(x, W - 1 - x) + y) % 3 })) : []; // the colours are left-right symmetrical, like the room
    this.toSpawn = still ? 0 : w.n;
    while (this.critters.length < L.max && this.spawn());
    this.emit('wave', { n });
  }
  actor(x, y, kind) { return { x, y, kind, dir: DIRS.down, mv: null, p: 0, walk: 0 }; }
  dog(kind, x, y) { return Object.assign(this.actor(x, y, kind), { wait: 0, stun: 0, why: '', alert: 0, pause: 0, charging: false, dazed: false, dig: null, hop: null, chasing: false, mood: 0, under: null, again: 0 }); } // only the scenes in How to play make a dog wait
  pos(e) { return { x: e.x + (e.mv ? e.mv.x * e.p : 0), y: e.y + (e.mv ? e.mv.y * e.p : 0) }; }
  tile(e) { const p = this.pos(e); return { x: Math.round(p.x), y: Math.round(p.y) }; }
  open(x, y) { return inside(x, y) && !this.solid.has(key(x, y)); }
  ball(x, y) { return this.balls.find(b => b.x === x && b.y === y); }
  clear(x, y) { return this.open(x, y) && !this.ball(x, y); }
  vacuum(x, y) { return this.vacuums.find(v => v.x === x && v.y === y); }
  // Where Mimi can step: not into a puddle, but onto a vacuum, even a running one. Only while she is safe after a lost life does that stop her.
  walk(x, y) { const v = this.vacuum(x, y); return v ? !this.ball(x, y) && !(v.state === 'run' && this.safe) : this.clear(x, y) && !this.wet.has(key(x, y)); }
  emit(type, data = {}) { this.events.push({ type, ...data }); }
  gap(a, b) { const p = this.pos(a), q = this.pos(b); return Math.hypot(p.x - q.x, p.y - q.y); }

  // How many steps it is from each tile to tx, ty. From an arrow there is only one way on. way: 1 to walk there, -1 to walk from there, 0 to take no notice of arrows.
  distances(tx, ty, blocked, way = 1) {
    const d = new Int16Array(W * H).fill(-1), q = [[tx, ty]];
    d[key(tx, ty)] = 0;
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i];
      for (const v of D4) {
        const a = x + v.x, b = y + v.y, k = key(a, b), arrow = way && (way > 0 ? this.arrows.get(k) : i ? this.arrows.get(key(x, y)) : null);
        if (arrow && (arrow.x !== -v.x * way || arrow.y !== -v.y * way)) continue;
        if (d[k] < 0 && this.open(a, b) && !blocked?.has(k)) { d[k] = d[key(x, y)] + 1; q.push([a, b]); }
      }
    }
    return d;
  }
  bare(x, y) { return this.clear(x, y) && !this.wet.has(key(x, y)) && ![...this.boxes, ...this.treats].some(t => t.x === x && t.y === y); }
  // Bare floor in plain sight: a block hides the tile above it
  plain(x, y) { return this.bare(x, y) && !this.solid.has(key(x, y + 1)); }
  freeTile(far = 5, ok = 'bare') {
    let best = null, bd = -1;
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(this.rnd() * W), y = Math.floor(this.rnd() * H);
      if (!this[ok](x, y)) continue;
      const d = Math.abs(x - this.mimi.x) + Math.abs(y - this.mimi.y);
      if (d >= far && this.rnd() < .4) return { x, y };
      if (d > bd) { bd = d; best = { x, y }; }
    }
    return best;
  }
  spawn() {
    const dot = this.kind === 'dot', t = this.toSpawn && this.freeTile(5, dot ? 'plain' : 'bare'), wait = PACE[this.kind]?.rest ?? 0;
    if (!t) return false;
    this.toSpawn--;
    this.critters.push(Object.assign(this.actor(t.x, t.y, this.kind), { rest: dot ? wait * (.7 + .3 * this.rnd()) : 0, due: wait * this.rnd(), balk: 0, gone: 0, hue: Math.floor(this.rnd() * 3) }));
    return true;
  }
  move(e, dt, speed, choose, arrive) {
    let d = speed * dt;
    while (d > 0) {
      if (!e.mv) { const v = this.carried(e) || choose(); if (!v) return; e.mv = e.dir = v; e.p = 0; }
      const need = 1 - e.p;
      e.walk += Math.min(d, need);
      if (d < need) { e.p += d; return; }
      d -= need; e.x += e.mv.x; e.y += e.mv.y; e.mv = null; e.p = 0;
      arrive?.();
    }
  }

  // The way an arrow tile carries whoever is on it, unless something is in the way there: then they can step off any side.
  carried(e) {
    const v = this.arrows.get(key(e.x, e.y));
    return v && !e.hop && !e.under && (e === this.mimi ? this.walk(e.x + v.x, e.y + v.y) : this.clear(e.x + v.x, e.y + v.y)) ? v : null;
  }

  // input: { dirs: held directions, newest first; tap: a direction pressed since the last step; yarn, swish: pressed since the last step }
  update(dt, input) {
    if (this.state !== 'play') return;
    if (this.caught) return this.stepCaught(dt);
    this.time += dt;
    for (const k of ['swish', 'zoom', 'safe']) this[k] = Math.max(0, this[k] - dt);
    this.stepMimi(dt, input);
    this.stepRoll(dt);
    this.stepTiles(dt);
    this.stepBoxes(dt);
    for (const c of this.critters) this.stepCritter(c, dt);
    for (const d of this.dogs) this.stepDog(d, dt);
    this.contacts();
    if (this.caught) return;
    this.extras(dt);
    if (this.state === 'play' && !this.left) {
      if (this.wave + 1 < this.level.waves.length) return this.startWave(this.wave + 1);
      this.state = 'won';
      const quick = this.time <= this.level.par;
      this.stars = 1 + (this.hits === 0) + quick;
      this.bonus = Math.max(0, Math.round((this.level.par - this.time) * 2));
      this.score += this.bonus;
      this.emit('win');
    }
  }
  // The room, its clock included, waits while a lost life plays out. Then Mimi is back where she was, or the room is lost.
  stepCaught(dt) {
    const c = this.caught, was = c.t;
    c.t += dt;
    if (was < SCARE && c.t >= SCARE) this.emit('ghost');
    if (c.t < SCARE + GHOST) return;
    if (this.lives > 0) { this.caught = null; this.emit('back'); } else { this.state = 'lost'; this.emit('lose'); }
  }
  stepMimi(dt, input) {
    const m = this.mimi;
    if (input.swish && !this.swish) {
      this.swish = SWISH_WAIT; this.emit('swish');
      for (const d of this.dogs) if (!this.below(d) && this.gap(d, m) < 2.6) { d.stun = Math.max(d.stun, 1.5); d.why ||= 'sneeze'; }
    }
    // Sitting still, she only turns at first. Holding the key walks her on, and so does a second press, as she faces that way by then.
    m.still = m.mv ? 0 : m.still + dt; m.turn = Math.max(0, m.turn - dt);
    if (input.tap && !m.mv) {
      m.turn = 0;
      if (input.tap !== m.dir && m.still >= SAT) { m.dir = input.tap; m.turn = TURN; input.tap = null; }
    }
    const back = m.mv && (input.tap || input.dirs[0]);
    if (back && back.x === -m.mv.x && back.y === -m.mv.y && this.arrows.get(key(m.x, m.y)) !== m.mv) { // turn round mid-step
      m.x += m.mv.x; m.y += m.mv.y; m.mv = m.dir = back; m.p = 1 - m.p; input.tap = null;
    }
    if (input.yarn) this.tapYarn(m.turn ? m.dir : input.tap || input.dirs[0] || m.dir);
    this.move(m, dt, MIMI * (this.zoom ? 1.45 : 1), () => {
      if (m.turn) return null;
      const want = input.tap ? [input.tap, ...input.dirs] : input.dirs;
      input.tap = null;
      for (const v of want) if (this.walk(m.x + v.x, m.y + v.y)) return v;
      if (want[0]) m.dir = want[0];
      return null;
    });
  }
  // One tap: a ball right in front of Mimi brings its row home, otherwise a new row rolls out ahead of her.
  // There is no limit to how much yarn is out, and none of it comes back by itself.
  tapYarn(dir) {
    const m = this.mimi, from = { x: m.x + (m.mv?.x || 0), y: m.y + (m.mv?.y || 0) };
    if (!m.mv) m.dir = dir;
    if (this.ball(from.x + dir.x, from.y + dir.y)) {
      const row = [];
      for (let x = from.x + dir.x, y = from.y + dir.y, b; (b = this.ball(x, y)); x += dir.x, y += dir.y) row.push(b);
      this.roll = null; this.home(row); this.emit('wind');
    } else {
      if (!this.vacant(from.x + dir.x, from.y + dir.y)) { this.roll = null; return this.emit('dud'); }
      this.roll = { from, dir, n: 0, wait: 0 };
      this.stepRoll(0); // the first ball is down before she can step there
    }
  }
  // A ball can go on bare floor with no one on it, stepping onto it or about to land there. A pigeon in the air doesn't count, nor does the laser dot, which is only light, nor a dog running along under the floor.
  vacant(x, y) {
    const on = e => (e.x === x && e.y === y) || (e.mv && e.x + e.mv.x === x && e.y + e.mv.y === y);
    return (this.vacuum(x, y) ? !this.ball(x, y) : this.bare(x, y)) && ![this.bowl, this.nip].some(i => i?.x === x && i.y === y) && !on(this.mimi) && !this.dogs.some(d => (on(d) && d.under?.at !== 'run') || (d.hop?.x === x && d.hop.y === y))
      && !this.critters.some(c => c.kind !== 'dot' && !c.fly && on(c));
  }
  stepRoll(dt) {
    const r = this.roll;
    if (!r) return;
    for (r.wait -= dt; this.roll && r.wait <= 0; r.wait += ROLL) {
      r.n++;
      const x = r.from.x + r.dir.x * r.n, y = r.from.y + r.dir.y * r.n;
      if (!this.vacant(x, y)) { this.roll = null; return; }
      this.balls.push({ x, y, at: this.time });
      for (const c of this.critters) if (c.kind === 'dot' && c.x === x && c.y === y) this.vanish(c); // it slips out from under
      this.emit('ball', { n: r.n });
    }
  }
  // Yarn on a vent is puffed away. Yarn on a vacuum jams it: left there it is sucked up, and taken off sooner it leaves the vacuum in a spasm,
  // which is the time to cross. Either way the vacuum soon runs again.
  stepTiles(dt) {
    const gone = this.balls.filter(b => this.vents.has(key(b.x, b.y)) && this.time - b.at >= VENT);
    if (gone.length) this.unravel(gone, 'puff', gone[0]);
    for (const v of this.vacuums) {
      const b = this.ball(v.x, v.y), to = (state, t, type) => { Object.assign(v, { state, t }); this.emit(type, { x: v.x, y: v.y }); };
      if (b && v.state !== 'jam') to('jam', JAM, 'jam');
      else if (!b && v.state === 'jam') to('spasm', SPASM, 'sputter');
      else if (v.state !== 'run' && (v.t -= dt) <= 0) { if (b) this.balls.splice(this.balls.indexOf(b), 1); to('run', 0, b ? 'gulp' : 'whirr'); }
    }
  }
  // These balls roll back to Mimi.
  home(balls) { this.balls = this.balls.filter(b => !balls.includes(b)); this.emit('home', { balls }); }
  // a treat is worth a few points
  eat(f) {
    this.treats.splice(this.treats.indexOf(f), 1); this.left--;
    this.score += 5; this.emit('treat', { x: f.x, y: f.y, kind: f.kind });
  }
  take(c) { this.critters.splice(this.critters.indexOf(c), 1); this.left--; this.spawnIn = Math.max(this.spawnIn, 1); }

  stepBoxes(dt) {
    const m = this.mimi; this.hidden = false;
    for (const b of this.boxes) {
      if (b.back > 0) { b.back -= dt; continue; }
      if (!m.mv && m.x === b.x && m.y === b.y) {
        if (!b.used) this.emit('hide');
        b.used += dt; this.hidden = true;
      } else if (b.used && this.gap(m, b.at ??= this.actor(b.x, b.y)) < .7) this.hidden = b.used < 3;
      if (b.used > 3 || (b.used && !this.hidden)) { b.used = 0; b.back = 9; this.hidden = false; this.safe = Math.max(this.safe, .5); this.emit('box', b); }
    }
  }
  // ---- Prey, easiest first. Only the pigeon and the laser dot get past yarn. ----
  stepCritter(c, dt) {
    if (!c.mv && c.rest > 0) c.rest -= dt;
    this[c.kind](c, dt, PACE[c.kind]);
  }
  ways(c) { return D4.filter(v => this.clear(c.x + v.x, c.y + v.y)); }
  // Goes about calmly: mostly straight on, now and then another way
  roam(c, o) { return o.includes(c.dir) && this.rnd() < .7 ? c.dir : o[Math.floor(this.rnd() * o.length)]; }
  scared(c, sense) { return !this.hidden && this.gap(c, this.mimi) < sense; }
  // The way that leads farthest from Mimi
  flee(c, o) {
    const d = this.distances(this.mimi.x, this.mimi.y, null, -1), at = v => d[key(c.x + v.x, c.y + v.y)];
    return o.reduce((a, b) => !a || at(b) > at(a) ? b : a, null);
  }
  // A clockwork chick trundles straight on until something is in the way, then turns any way. It is a toy, so it never notices Mimi.
  chick(c, dt, { speed }) { this.move(c, dt, speed, () => this.wander(c, this.ways(c))); }
  // A pigeon struts about and pecks, and doesn't mind Mimi. Once a flutter is due, it takes the first chance to cross a single ball or block,
  // with clear floor in plain sight right behind it. Two in a row are too much for it. In the air it is out of reach.
  pigeon(c, dt, { speed, rest }) {
    c.due -= dt;
    if (c.fly) {
      c.p += FLUTTER * dt / 2;
      if (c.p < 1) return;
      c.x += c.mv.x; c.y += c.mv.y; c.mv = null; c.p = 0; c.fly = false; c.due = rest;
      if (this.ball(c.x, c.y)) c.due = 0; else c.rest = .5; // yarn has rolled onto its landing spot, so it must be off again
    }
    if (!c.mv && this.ball(c.x, c.y)) { const on = this.ways(c)[0]; if (on) return this.flutter(c, on, 1); }
    this.move(c, dt, speed, () => {
      if (c.rest > 0) return null;
      const over = c.due <= 0 && D4.filter(v => !this.clear(c.x + v.x, c.y + v.y) && this.plain(c.x + 2 * v.x, c.y + 2 * v.y));
      if (over.length) { this.flutter(c, over[Math.floor(this.rnd() * over.length)], 2); return null; }
      return this.roam(c, this.ways(c));
    }, () => { if (this.rnd() < .25 && this.plain(c.x, c.y)) c.rest = 1; });
  }
  flutter(c, v, n) { c.fly = true; c.dir = v; c.mv = { x: v.x * n, y: v.y * n }; c.p = 0; }
  // A frog sits, with a lazy hop now and then, and hops away tile by tile when Mimi comes near. The pauses between its hops make it slower than her.
  frog(c, dt, { speed, rest, sense }) {
    const scared = this.scared(c, sense);
    if (scared && c.lazy) { c.lazy = false; c.rest = Math.min(c.rest, rest); }
    this.move(c, dt, speed, () => c.rest > 0 ? null : scared ? this.flee(c, this.ways(c)) : this.roam(c, this.ways(c)),
      () => { c.lazy = !scared; c.rest = scared || this.wet.has(key(c.x, c.y)) ? rest : 1 + this.rnd() * 1.5; }); // never a long rest in a puddle, where Mimi can't get at it
  }
  // The laser dot holds still, then is gone for a moment and turns up somewhere else.
  dot(c, dt, { rest }) {
    if (c.gone > 0) {
      if ((c.gone -= dt) > 0) return;
      const t = this.freeTile(3, 'plain');
      if (t && this.gap(this.actor(t.x, t.y), this.mimi) >= 3) { c.x = t.x; c.y = t.y; c.rest = rest; } else c.gone = dt; // no good spot: it looks again on the next step
    } else if (c.rest <= 0) this.vanish(c);
  }
  vanish(c) { c.gone = GONE; c.rest = 0; }
  // A mouse potters about until Mimi comes near, then runs exactly as fast as she does and never tires: it has to be cut off with yarn.
  mouse(c, dt, { speed, sense }) {
    c.balk = Math.max(0, c.balk - dt);
    const scared = this.scared(c, sense);
    this.move(c, dt, scared ? MIMI : speed, () => {
      const o = this.ways(c);
      if (!scared) return c.rest > 0 ? null : this.roam(c, o);
      const v = this.flee(c, o);
      if (this.flee(c, D4.filter(v => this.open(c.x + v.x, c.y + v.y))) !== v) c.balk = .4; // yarn is in its way
      return v;
    }, () => { if (!scared && !this.wet.has(key(c.x, c.y)) && this.rnd() < .3) c.rest = .6; });
  }
  below(d) { return !!d.under && d.under.at !== 'down'; }
  stepDog(d, dt) {
    const B = DOGS[d.kind];
    if (d.wait > 0) { d.wait -= dt; return; }
    if (d.stun > 0) { d.charging = false; d.alert = 0; d.dig = null; if (!this.below(d)) d.under = null; if ((d.stun -= dt) <= 0) { d.stun = 0; d.why = ''; } return; }
    if (d.under) return this.stepUnder(d, dt, B);
    if (d.dig) return this.stepDig(d, dt, B);
    if (d.alert > 0) { d.alert -= dt; return; }
    if (d.pause > 0) { d.pause -= dt; return; }
    d.again = Math.max(0, d.again - dt);
    if (B.mood && (d.mood += dt) >= B.mood) { d.mood = 0; d.chasing = !d.chasing; if (d.chasing) this.emit('scent'); }
    this.move(d, dt, MIMI * (d.charging ? B.charge : d.hop ? B.jump : d.chasing ? B.chase : B.speed), () => {
      if (d.hop) { // in the air over a ball: on to where it lands
        const x = d.hop.x - d.x, y = d.hop.y - d.y;
        if (x || y) return D4.find(v => v.x === Math.sign(x) && v.y === Math.sign(y));
        d.hop = null;
      }
      const ways = D4.filter(v => this.open(d.x + v.x, d.y + v.y));
      const v = this[B.brain](d, ways.filter(v => this.clear(d.x + v.x, d.y + v.y)), B, ways), b = v && this.ball(d.x + v.x, d.y + v.y);
      if (!b || d.hop) return v;
      d.dir = v; d.dig = { x: b.x, y: b.y, t: B.tear, n: 1 };
      if (B.tears) this.emit('warn'); // it is about to break a lot of yarn at once
      return null;
    });
  }
  // Yarn in a dog's way, after a moment to get out of there. The dachshund scratches at the ball in front of it and has it on the third go,
  // the shepherd smashes every ball around itself, and the collie destroys the whole row that ball is in.
  stepDig(d, dt, B) {
    const b = this.ball(d.dig.x, d.dig.y);
    if (b && (d.dig.t -= dt) > 0) {
      if (B.digs && B.tear - d.dig.t >= d.dig.n * B.tear / B.digs) { d.dig.n++; this.emit('scratch', { balls: [b] }); }
      return;
    }
    d.dig = null;
    if (!b) return;
    if (B.tears === 'row') this.unravel(this.row(b), 'rip', d);
    else if (B.tears === 'around') this.unravel(this.balls.filter(q => Math.abs(q.x - d.x) < 2 && Math.abs(q.y - d.y) < 2), 'smash', d);
    else this.unravel([b], 'burst', d);
    d.pause = B.pause || 0;
  }
  unravel(balls, type, d) { this.balls = this.balls.filter(b => !balls.includes(b)); this.emit(type, { x: d.x, y: d.y, balls }); }
  // The longest unbroken row or column of yarn that a ball is part of
  row(b) {
    const line = v => { const l = [b]; for (const s of [1, -1]) for (let i = s, q; (q = this.ball(b.x + v.x * i, b.y + v.y * i)); i += s) l.push(q); return l; };
    const [a, c] = [line(DIRS.right), line(DIRS.down)];
    return c.length > a.length ? c : a;
  }
  // The terrier's tunnel. It digs in, runs under yarn but never under furniture, and where it comes up the floor shakes first.
  stepUnder(d, dt, B) {
    const u = d.under;
    if (u.at === 'run') {
      this.move(d, dt, MIMI * B.tunnel, () => {
        const t = this.exit(d, B);
        if (!t || (t.x === d.x && t.y === d.y)) { if (t) { u.at = 'up'; u.t = B.up; this.emit('rumble'); } return null; }
        const far = this.distances(t.x, t.y, null, 0), at = v => far[key(d.x + v.x, d.y + v.y)];
        return D4.filter(v => this.open(d.x + v.x, d.y + v.y)).reduce((a, b) => at(b) < at(a) ? b : a);
      });
    } else if ((u.t -= dt) <= 0) {
      if (u.at === 'down') u.at = 'run'; else { d.under = null; d.again = B.again; }
      this.emit(d.under ? 'dive' : 'pop', { x: d.x, y: d.y });
    }
  }
  // Where the terrier will come up: under Mimi if she just sits there, otherwise on the nearest clear floor two or three tiles from her, on her side of the yarn if there is room.
  exit(d, B) {
    const m = this.mimi;
    if (!this.hidden && m.still >= B.sat && this.open(m.x, m.y)) return m;
    const far = this.distances(d.x, d.y, null, 0), near = this.hidden ? null : this.distances(m.x, m.y, this.wool());
    const pick = ok => { let best = null; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const n = far[key(x, y)]; if (n >= 0 && this.clear(x, y) && ok(x, y) && !(best?.n <= n)) best = { x, y, n }; } return best; };
    const by = (x, y) => Math.abs(x - m.x) + Math.abs(y - m.y);
    return (near && (pick((x, y) => near[key(x, y)] === 2 || near[key(x, y)] === 3) || pick((x, y) => by(x, y) === 2 || by(x, y) === 3))) || pick((x, y) => this.hidden || by(x, y) > 1);
  }

  // ---- Dog brains. Each gets the clear ways out of the dog's tile (o) and all of them, yarn or not (ways). ----
  // It picks one, or null to stay put. Picking a way with yarn in it means: get rid of that yarn.
  // Bulldog: straight on until something is in the way, yarn too, then right, or else left, or else back. It never looks for Mimi.
  patrol(d, o) { const i = CLOCK.indexOf(d.dir); return [0, 1, 3, 2].map(n => CLOCK[(i + n) % 4]).find(v => o.includes(v)) || null; }
  // Puppy: straight on until something is in the way, then any way at all.
  wander(d, o) { return o.includes(d.dir) ? d.dir : o[Math.floor(this.rnd() * o.length)] || null; }
  // Pug, dalmatian, shepherd: the shortest way to Mimi that is open. When yarn shuts them off, the shepherd goes up to it and breaks it, and the others wander.
  chase(d, o, B, ways) {
    if (this.hidden) return this.amble(d, o);
    const t = this.ahead();
    if (t.x === d.x && t.y === d.y) return null;
    return this.toward(d, o, t, true) || (B.tear && this.toward(d, ways, t)) || this.amble(d, o);
  }
  // Dachshund, collie: straight for Mimi, as if there were no yarn. Of two ways just as short they take the clear one.
  barge(d, o, B, ways) { return this.hidden ? this.amble(d, o) : this.toward(d, [...o, ...ways.filter(v => !o.includes(v))], this.ahead()); }
  // Beagle: wanders for a while, then picks up the scent and chases for as long.
  moods(d, o, B, ways) { return d.chasing ? this.chase(d, o, B, ways) : this.amble(d, o); }
  // Greyhound: wanders like the puppy until it sees Mimi down a clear line, then charges until something is in the way, wherever she has gone.
  // The impact stops it for a moment, and it walks on a tile before it looks for her again.
  spot(d, o, B) {
    if (d.charging) {
      if (o.includes(d.dir)) return d.dir;
      d.charging = false; d.dazed = true; d.pause = B.pause; this.emit('thud');
      return null;
    }
    const v = !d.dazed && !this.hidden && this.sees(d, this.mimi);
    d.dazed = false;
    if (!v) return this.wander(d, o);
    d.dir = v; d.charging = true; d.alert = B.alert; this.emit('spot');
    return null;
  }
  // Poodle: the shortest way to Mimi, jumping over single balls of yarn. Two thick is too much for it.
  leap(d, o) {
    const t = this.ahead();
    if (this.hidden) return this.amble(d, o);
    return t.x === d.x && t.y === d.y ? null : this.over(d, t) || this.amble(d, o);
  }
  // Terrier: the shortest open way to Mimi, and when yarn shuts it off it digs in.
  burrow(d, o, B) {
    const t = this.ahead();
    if (this.hidden) return this.amble(d, o);
    if (t.x === d.x && t.y === d.y) return null;
    const v = this.toward(d, o, t, true);
    if (v || d.again > 0) return v || this.amble(d, o);
    d.under = { at: 'down', t: B.down }; this.emit('dig');
    return null;
  }
  // The other dogs that are in the way
  pack(d) { return this.dogs.filter(e => e !== d && !this.below(e)).map(e => key(e.x, e.y)); }
  wool() { return new Set(this.balls.map(b => key(b.x, b.y))); }
  // The first step of the shortest route that may hop over single balls of yarn with clear floor behind them, or undefined if there is none.
  over(d, t) {
    for (const block of [new Set(this.pack(d)), new Set()]) {
      const f = new Map([[key(t.x, t.y), 0]]), todo = [[t.x, t.y]];
      const from = (x, y) => D4.flatMap(v => this.clear(x + v.x, y + v.y) ? [[v, 1]] : this.open(x + v.x, y + v.y) && this.clear(x + 2 * v.x, y + 2 * v.y) ? [[v, 2]] : []);
      for (let i = 0; i < todo.length; i++) {
        const [x, y] = todo[i], n = f.get(key(x, y));
        for (const [v, k] of from(x, y)) {
          const a = x + v.x * k, b = y + v.y * k, q = key(a, b), arrow = this.arrows.get(q);
          if (arrow && (k > 1 || arrow.x !== -v.x || arrow.y !== -v.y)) continue; // from an arrow there is only one way on
          if (!block.has(q) && !(f.get(q) <= n + k)) { f.set(q, n + k); todo.push([a, b]); }
        }
      }
      const at = ([v, k]) => k + (f.get(key(d.x + v.x * k, d.y + v.y * k)) ?? Infinity), ok = from(d.x, d.y).filter(w => at(w) < Infinity);
      if (!ok.length) continue;
      const [v, k] = ok.reduce((a, b) => at(b) < at(a) ? b : a);
      if (k > 1) d.hop = { x: d.x + v.x * k, y: d.y + v.y * k };
      return v;
    }
  }
  // Walks about without turning back on itself.
  amble(d, o) {
    if (o.includes(d.dir) && this.rnd() < .7) return d.dir;
    const on = o.filter(v => v.x !== -d.dir.x || v.y !== -d.dir.y), pick = on.length ? on : o;
    return pick[Math.floor(this.rnd() * pick.length)] || null;
  }
  // The way to look from e to t if they share a row or column with nothing in between, not even yarn.
  sees(e, t) {
    return D4.find(v => { for (let i = 1; this.clear(e.x + v.x * i, e.y + v.y * i); i++) if (e.x + v.x * i === t.x && e.y + v.y * i === t.y) return true; });
  }
  ahead() { const m = this.mimi; return m.mv ? { x: m.x + m.mv.x, y: m.y + m.mv.y } : m; }
  // The first of the ways in o on the shortest route to t, round the other dogs if there is a way. wall: yarn is in the way too.
  toward(d, o, t, wall) {
    if (t.x === d.x && t.y === d.y) return null;
    const wool = wall ? this.wool() : [];
    for (const block of [[...wool, ...this.pack(d)], [...wool]]) {
      const f = this.distances(t.x, t.y, new Set(block)), at = v => f[key(d.x + v.x, d.y + v.y)];
      const ok = o.filter(v => at(v) >= 0);
      if (ok.length) return ok.reduce((a, b) => at(b) < at(a) ? b : a);
    }
    return null;
  }
  contacts() {
    const m = this.mimi;
    // out of reach: a pigeon in the air, and a laser dot that is nowhere just now
    for (const c of [...this.critters]) if (!c.fly && !(c.gone > 0) && this.gap(c, m) < .55) {
      this.take(c); this.score += 10; this.emit('pounce', { ...this.pos(c), kind: c.kind });
    }
    for (const d of this.dogs) {
      if (d.wait > 0 || d.stun || this.below(d) || this.hidden || this.gap(d, m) > .55) continue;
      if (this.zoom) { d.stun = 3; d.why = 'dizzy'; this.score += 30; this.emit('bonk', this.pos(d)); continue; }
      if (this.safe) continue;
      return this.hurt(d);
    }
    const v = !this.safe && this.vacuums.find(v => v.state === 'run' && this.gap(v, m) < .55);
    if (!v) return;
    this.hurt(v);
    if (m.mv) { if (m.x === v.x && m.y === v.y) { m.x += m.mv.x; m.y += m.mv.y; } m.mv = null; m.p = 0; } // back to the tile she came from, or on to the one she was leaving for
  }
  // Mimi loses a life to a dog or a vacuum.
  hurt(by) {
    this.lives--; this.hits++; this.safe = 2.2; this.roll = null;
    for (const e of this.dogs) { e.stun = Math.max(e.stun, 1.5); e.why ||= 'proud'; }
    this.caught = { t: 0, left: this.pos(by).x < this.pos(this.mimi).x }; // she turns to face it
    this.emit('hit');
  }
  extras(dt) {
    const bite = this.treats.find(f => this.gap(f, this.mimi) < .5);
    if (bite) this.eat(bite);
    if ((this.spawnIn -= dt) <= 0 && this.critters.length < this.level.max) { this.spawn(); this.spawnIn = .7; }
    for (const [item, wait, every, life] of [['bowl', 'bowlIn', 18, 8], ['nip', 'nipIn', 26, 9]]) {
      if (this[item]) {
        if (this.gap(this[item], this.mimi) < .6) {
          if (item === 'bowl') { this.score += 50; if (this.lives < 3) { this.lives++; this.emit('heal'); } this.emit('bowl', { x: this[item].x, y: this[item].y }); } else { this.zoom = 5; this.emit('nip'); }
          this[item] = null;
        } else if ((this[item].t -= dt) <= 0) this[item] = null;
      } else if ((this[wait] -= dt) <= 0) { const t = this.freeTile(4); if (t) this[item] = { ...t, t: life }; this[wait] = every; }
    }
  }
}
