import { LEVELS, DOGS, STILL, PACE, W, H } from './levels.js';

export const DIRS = { up: { x: 0, y: -1, n: 'up' }, down: { x: 0, y: 1, n: 'down' }, left: { x: -1, y: 0, n: 'left' }, right: { x: 1, y: 0, n: 'right' } };
const D4 = Object.values(DIRS);
export const SWISH_WAIT = 6, SCENT = 10; // seconds until Mimi's trail stops smelling
export const SCARE = .6, GHOST = 1.2; // seconds: a caught Mimi stands frightened, then her ghost floats off
export const TURN = .15, SAT = .1; // seconds: a key held this long after turning Mimi also moves her, and how long she must be still before a key only turns her
export const MIMI_SPEED = 5.4; // tiles a second
const ROLL = .035, GONE = .25, FLUTTER = 3; // seconds between one ball of a row and the next, seconds a laser dot is nowhere while it jumps, and a pigeon's flying speed
const key = (x, y) => y * W + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

export class Game {
  constructor(index, rnd = Math.random, L = LEVELS[index]) {
    this.level = L;
    Object.assign(this, { index, rnd, time: 0, score: 0, lives: 3, roll: null, events: [], state: 'play', hits: 0, caught: null,
      path: [], steps: 0, swish: 0, zoom: 0, safe: 0, hidden: false, critters: [], timers: [], bowl: null, nip: null, bowlIn: 14, nipIn: L.nip ? 18 : Infinity, spawnIn: 0 });
    this.solid = new Set();
    for (const [x, y] of L.blocks) this.solid.add(key(x, y));
    for (let j = 0; j < L.hero.h; j++) for (let i = 0; i < L.hero.w; i++) this.solid.add(key(L.hero.x + i, L.hero.y + j));
    this.boxes = L.boxes.map(([x, y]) => ({ x, y, back: 0, used: 0 }));
    this.balls = (L.yarn || []).map(([x, y]) => ({ x, y, at: -1 })); // laid before the room starts, so they don't hop
    this.mimi = Object.assign(this.actor(...L.mimi, 'mimi'), { still: SAT, turn: 0 });
    this.dogs = L.dogs.map(([kind, x, y]) => Object.assign(this.actor(x, y, kind), { wait: 0, stun: 0, why: '', chase: DOGS[kind].chase, pant: 0, alert: 0, wary: 0, dig: null, hop: null })); // only the scenes in How to play make a dog wait
    this.freshScent();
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
  pos(e) { return { x: e.x + (e.mv ? e.mv.x * e.p : 0), y: e.y + (e.mv ? e.mv.y * e.p : 0) }; }
  tile(e) { const p = this.pos(e); return { x: Math.round(p.x), y: Math.round(p.y) }; }
  open(x, y) { return inside(x, y) && !this.solid.has(key(x, y)); }
  ball(x, y) { return this.balls.find(b => b.x === x && b.y === y); }
  clear(x, y) { return this.open(x, y) && !this.ball(x, y); }
  emit(type, data = {}) { this.events.push({ type, ...data }); }
  gap(a, b) { const p = this.pos(a), q = this.pos(b); return Math.hypot(p.x - q.x, p.y - q.y); }

  // How many steps each tile is from tx, ty. With a toll, a ball of yarn on the way counts as that many extra steps.
  distances(tx, ty, blocked, toll = 0) {
    const d = new Int16Array(W * H).fill(-1), q = [[tx, ty]], wool = toll ? new Set(this.balls.map(b => key(b.x, b.y))) : null;
    d[key(tx, ty)] = wool?.has(key(tx, ty)) ? toll : 0;
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i];
      for (const v of D4) {
        const a = x + v.x, b = y + v.y, k = key(a, b);
        if (!this.open(a, b) || blocked?.has(k)) continue;
        const far = d[key(x, y)] + 1 + (wool?.has(k) ? toll : 0);
        if (d[k] < 0 || far < d[k]) { d[k] = far; q.push([a, b]); }
      }
    }
    return d;
  }
  bare(x, y) { return this.clear(x, y) && ![...this.boxes, ...this.treats].some(t => t.x === x && t.y === y); }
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
      if (!e.mv) { const v = choose(); if (!v) return; e.mv = e.dir = v; e.p = 0; }
      const need = 1 - e.p;
      e.walk += Math.min(d, need);
      if (d < need) { e.p += d; return; }
      d -= need; e.x += e.mv.x; e.y += e.mv.y; e.mv = null; e.p = 0;
      arrive?.();
    }
  }

  // input: { dirs: held directions, newest first; tap: a direction pressed since the last step; yarn, swish: pressed since the last step }
  update(dt, input) {
    if (this.state !== 'play') return;
    if (this.caught) return this.stepCaught(dt);
    this.time += dt;
    for (const k of ['swish', 'zoom', 'safe']) this[k] = Math.max(0, this[k] - dt);
    this.stepMimi(dt, input);
    this.stepRoll(dt);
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
      this.swish = SWISH_WAIT; this.emit('swish'); this.freshScent();
      for (const d of this.dogs) if (this.gap(d, m) < 2.6) { d.stun = Math.max(d.stun, 1.5); d.why ||= 'sneeze'; }
    }
    // Sitting still, she only turns at first. Holding the key walks her on, and so does a second press, as she faces that way by then.
    m.still = m.mv ? 0 : m.still + dt; m.turn = Math.max(0, m.turn - dt);
    if (input.tap && !m.mv) {
      m.turn = 0;
      if (input.tap !== m.dir && m.still >= SAT) { m.dir = input.tap; m.turn = TURN; input.tap = null; }
    }
    const back = m.mv && (input.tap || input.dirs[0]);
    if (back && back.x === -m.mv.x && back.y === -m.mv.y) { // turn round mid-step
      m.x += m.mv.x; m.y += m.mv.y; m.mv = m.dir = back; m.p = 1 - m.p; input.tap = null;
    }
    if (input.yarn) this.tapYarn(m.turn ? m.dir : input.tap || input.dirs[0] || m.dir);
    this.move(m, dt, MIMI_SPEED * (this.zoom ? 1.45 : 1), () => {
      if (m.turn) return null;
      const want = input.tap ? [input.tap, ...input.dirs] : input.dirs;
      input.tap = null;
      for (const v of want) if (this.clear(m.x + v.x, m.y + v.y)) return v;
      if (want[0]) m.dir = want[0];
      return null;
    }, () => this.leaveScent());
    this.path.at(-1).t = this.time; // the tile she is on always smells fresh
    while (this.time - this.path[0].t > SCENT) this.path.shift();
  }
  // The tiles Mimi walked, numbered in order, for a dog that follows its nose.
  leaveScent() { const { x, y } = this.mimi, last = this.path.at(-1); if (!last || last.x !== x || last.y !== y) this.path.push({ x, y, n: ++this.steps, t: this.time }); }
  // Wipes the trail and starts a new one under Mimi. The skipped number keeps a dog from carrying on where it was.
  freshScent() { this.path = []; this.steps++; this.leaveScent(); }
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
  // A ball can go on bare floor with no one on it, stepping onto it or about to land there. A pigeon in the air doesn't count, nor does the laser dot, which is only light.
  vacant(x, y) {
    const on = e => (e.x === x && e.y === y) || (e.mv && e.x + e.mv.x === x && e.y + e.mv.y === y);
    return this.bare(x, y) && ![this.bowl, this.nip].some(i => i?.x === x && i.y === y) && !on(this.mimi) && !this.dogs.some(d => on(d) || (d.hop?.x === x && d.hop.y === y))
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
        if (!b.used) { this.emit('hide'); this.freshScent(); }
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
    const d = this.distances(this.mimi.x, this.mimi.y), at = v => d[key(c.x + v.x, c.y + v.y)];
    return o.reduce((a, b) => !a || at(b) > at(a) ? b : a, null);
  }
  // A clockwork chick trundles straight on until something is in the way, like the bulldog. It is a toy, so it never notices Mimi.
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
      () => { c.lazy = !scared; c.rest = scared ? rest : 1 + this.rnd() * 1.5; });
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
    this.move(c, dt, scared ? MIMI_SPEED : speed, () => {
      const o = this.ways(c);
      if (!scared) return c.rest > 0 ? null : this.roam(c, o);
      const v = this.flee(c, o);
      if (this.flee(c, D4.filter(v => this.open(c.x + v.x, c.y + v.y))) !== v) c.balk = .4; // yarn is in its way
      return v;
    }, () => { if (!scared && this.rnd() < .3) c.rest = .6; });
  }
  stepDog(d, dt) {
    const B = DOGS[d.kind];
    if (d.wait > 0) { d.wait -= dt; return; }
    if (d.stun > 0) { d.charging = false; d.alert = 0; d.dig = null; if ((d.stun -= dt) <= 0) { d.stun = 0; d.why = ''; } return; }
    d.wary = Math.max(0, d.wary - dt);
    if (d.dig) return this.stepDig(d, dt, B);
    if (d.alert > 0) { d.alert -= dt; return; }
    if (d.pant > 0) { if ((d.pant -= dt) <= 0) d.chase = B.chase; return; }
    if (B.chase) d.chase -= dt;
    this.move(d, dt, d.charging ? B.charge : B.speed, () => {
      if (d.hop) { // in the air over a ball: on to where it lands
        const x = d.hop.x - d.x, y = d.hop.y - d.y;
        if (x || y) return D4.find(v => v.x === Math.sign(x) && v.y === Math.sign(y));
        d.hop = null;
      }
      if (d.stun || d.alert > 0 || d.pant > 0 || d.dig) return null;
      if (d.chase <= 0) { d.pant = B.rest; return null; }
      const ways = D4.filter(v => this.open(d.x + v.x, d.y + v.y));
      const v = this[B.brain](d, ways.filter(v => this.clear(d.x + v.x, d.y + v.y)), B, ways), b = v && this.ball(d.x + v.x, d.y + v.y);
      if (!b || d.hop) return v;
      if (d.charging) { this.unravel([b], 'burst', d); return v; }
      d.dir = v; d.dig = { x: b.x, y: b.y, t: B.tear };
      if (B.tears) this.emit('warn'); // it is about to break a lot of yarn at once
      return null;
    });
  }
  // Yarn in a dog's way, after a moment to get out of there. The dachshund tears up the ball in front of it, the shepherd rips the whole row
  // that ball is in, the collie smashes every ball around itself, and the puppy sits down to chew. The bulldog can do nothing about yarn.
  stepDig(d, dt, B) {
    const b = this.ball(d.dig.x, d.dig.y);
    if (b && (d.dig.t -= dt) > 0) return;
    d.dig = null;
    if (!b) return;
    if (B.tears === 'row') this.unravel(this.row(b), 'rip', d);
    else if (B.tears === 'around') this.unravel(this.balls.filter(q => Math.abs(q.x - d.x) < 2 && Math.abs(q.y - d.y) < 2), 'smash', d);
    else this.unravel([b], B.chew ? 'bite' : 'burst', d);
    if (B.chew) { d.stun = B.chew; d.why = 'chew'; d.wary = 2; }
  }
  unravel(balls, type, d) { this.balls = this.balls.filter(b => !balls.includes(b)); this.emit(type, { x: d.x, y: d.y, balls }); }
  // The longest unbroken row or column of yarn that a ball is part of
  row(b) {
    const line = v => { const l = [b]; for (const s of [1, -1]) for (let i = s, q; (q = this.ball(b.x + v.x * i, b.y + v.y * i)); i += s) l.push(q); return l; };
    const [a, c] = [line(DIRS.right), line(DIRS.down)];
    return c.length > a.length ? c : a;
  }

  // ---- Dog brains, simplest first. Each gets the clear ways out of the dog's tile (o) and all of them, yarn or not (ways). ----
  // It picks one, or null to stay put. Picking a way with yarn in it means: get rid of that yarn.
  // Bulldog: straight on until something is in the way, yarn too, then any way at all. It never looks for Mimi.
  wander(d, o) { return o.includes(d.dir) ? d.dir : o[Math.floor(this.rnd() * o.length)]; }
  // Puppy: sees Mimi down a clear line and charges, straight through any yarn, until something is in the way, wherever she has gone. Then it looks for her again at once.
  // Otherwise yarn is even better than cats, until it has just had some.
  spot(d, o, B, ways) {
    if (d.charging) {
      if (ways.includes(d.dir)) return d.dir;
      d.charging = false;
    }
    if (!d.wary) {
      const near = this.balls.reduce((a, b) => { const g = Math.abs(b.x - d.x) + Math.abs(b.y - d.y); return g < a.g ? { x: b.x, y: b.y, g } : a; }, { g: 5 });
      if (near.g < 5) return this.toward(d, ways, near) || this.amble(d, o, ways);
    }
    const v = !this.hidden && this.sees(d, this.mimi, B.sight);
    if (!v) return this.amble(d, o, ways);
    d.dir = v; d.charging = true; d.alert = B.alert; this.emit('spot');
    return null;
  }
  // Dachshund: once it finds Mimi's trail it walks the tiles she walked, in her order. Where the trail crosses itself it takes the fresher branch.
  sniff(d, o, B, ways) {
    const step = t => ways.find(v => d.x + v.x === t.x && d.y + v.y === t.y), last = this.path.at(-1);
    if (this.hidden) { d.nose = null; return this.amble(d, o, ways); }
    const here = this.path.findLast(t => t.x === d.x && t.y === d.y);
    if (here && !(here.n <= d.nose)) d.nose = here.n;
    const next = this.path.find(t => t.n === d.nose + 1);
    if (next && step(next)) { if (this.clear(next.x, next.y)) d.nose = next.n; return step(next); }
    if (d.nose === last.n && last.x === d.x && last.y === d.y) return o.includes(this.mimi.mv) ? this.mimi.mv : null; // right behind her
    const near = this.path.findLast(step);
    d.nose = near?.n;
    return near ? step(near) : this.amble(d, o, ways);
  }
  // Shepherd: the quickest way to Mimi, wherever she is. Yarn on the way counts as the steps it could have run while ripping it.
  chase(d, o, B, ways) { return this.after(d, B) ? this.toward(d, ways, this.ahead(), Math.round(B.tear * B.speed)) : this.amble(d, o, ways); }
  // Collie: runs to where Mimi is going, up to four tiles in front of her, to cut her off. If yarn keeps it from getting there it smashes its way out.
  herd(d, o, B, ways) {
    if (!this.after(d, B)) return this.amble(d, o, ways);
    const m = this.mimi;
    let t = this.ahead();
    if (this.gap(d, m) > 3) {
      let a = { x: m.x, y: m.y };
      for (let i = 0; i < 4 && this.clear(a.x + m.dir.x, a.y + m.dir.y); i++) a = { x: a.x + m.dir.x, y: a.y + m.dir.y };
      if (a.x !== d.x || a.y !== d.y) t = a;
    }
    if (t.x === d.x && t.y === d.y) return null;
    return this.over(d, t) || this.toward(d, ways, t);
  }
  // The first step of the shortest route that may hop over single balls of yarn with clear floor behind them, or undefined if there is none.
  over(d, t) {
    const others = new Set(this.dogs.filter(e => e !== d).map(e => key(e.x, e.y)));
    for (const block of [others, new Set()]) {
      const f = new Map([[key(t.x, t.y), 0]]), todo = [[t.x, t.y]];
      const from = (x, y) => D4.flatMap(v => this.clear(x + v.x, y + v.y) ? [[v, 1]] : this.ball(x + v.x, y + v.y) && this.clear(x + 2 * v.x, y + 2 * v.y) ? [[v, 2]] : []);
      for (let i = 0; i < todo.length; i++) {
        const [x, y] = todo[i], n = f.get(key(x, y));
        for (const [v, k] of from(x, y)) {
          const a = x + v.x * k, b = y + v.y * k, q = key(a, b);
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
  // Walks about without turning back on itself, and leaves yarn alone unless it is on every side.
  amble(d, o, ways) {
    if (!o.length) return ways[0];
    if (o.includes(d.dir) && this.rnd() < .7) return d.dir;
    const on = o.filter(v => v.x !== -d.dir.x || v.y !== -d.dir.y), pick = on.length ? on : o;
    return pick[Math.floor(this.rnd() * pick.length)];
  }
  // The way to look from e to t if they share a row or column with nothing in between, not even yarn.
  sees(e, t, far) {
    return D4.find(v => { for (let i = 1; i <= far && this.clear(e.x + v.x * i, e.y + v.y * i); i++) if (e.x + v.x * i === t.x && e.y + v.y * i === t.y) return true; });
  }
  after(d, B) { return !this.hidden && this.distances(this.mimi.x, this.mimi.y)[key(d.x, d.y)] <= B.sight; }
  ahead() { const m = this.mimi; return m.mv ? { x: m.x + m.mv.x, y: m.y + m.mv.y } : m; }
  // The first step of the shortest route, round the other dogs if there is a way.
  toward(d, o, t, toll) {
    if (t.x === d.x && t.y === d.y) return null;
    const others = new Set(this.dogs.filter(e => e !== d).map(e => key(e.x, e.y)));
    for (const block of [others, null]) {
      const f = this.distances(t.x, t.y, block, toll), at = v => f[key(d.x + v.x, d.y + v.y)];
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
      if (d.wait > 0 || d.stun || this.hidden || this.gap(d, m) > .55) continue;
      if (this.zoom) { d.stun = 3; d.why = 'dizzy'; this.score += 30; this.emit('bonk', this.pos(d)); continue; }
      if (this.safe) continue;
      this.lives--; this.hits++; this.safe = 2.2; this.roll = null; this.freshScent();
      for (const e of this.dogs) { e.stun = Math.max(e.stun, 1.5); e.why ||= 'proud'; }
      this.caught = { t: 0, left: this.pos(d).x < this.pos(m).x }; // she turns to face the dog
      this.emit('hit');
      return;
    }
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
