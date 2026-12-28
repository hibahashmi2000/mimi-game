import { LEVELS, W, H } from './levels.js';

export const DIRS = { up: { x: 0, y: -1, n: 'up' }, down: { x: 0, y: 1, n: 'down' }, left: { x: -1, y: 0, n: 'left' }, right: { x: 1, y: 0, n: 'right' } };
const D4 = Object.values(DIRS);
export const YARN_MAX = 16, SWISH_WAIT = 6; // balls of yarn that can be out at once
const ROLL = .035; // seconds between one ball of a row and the next
const DIG = { dachshund: .8, puppy: .4 }, CHEW = 2.6; // seconds a dog needs to break a ball, and a puppy's chew after that. The bulldog can't.
export const SCARE = .6, GHOST = 1.2; // seconds: a caught Mimi stands frightened, then her ghost floats off
const MIMI_SPEED = 5.4, DOG_SPEED = { bulldog: 3, dachshund: 3.4, puppy: 3.4 };
const key = (x, y) => y * W + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

export class Game {
  constructor(index, rnd = Math.random) {
    const L = this.level = LEVELS[index];
    Object.assign(this, { index, rnd, time: 0, score: 0, lives: 3, balls: [], roll: null, events: [], state: 'play', hits: 0, caught: null,
      swish: 0, zoom: 0, safe: 0, hidden: false, critters: [], timers: [], bowl: null, nip: null, bowlIn: 14, nipIn: L.nip ? 18 : Infinity, spawnIn: 0 });
    this.solid = new Set();
    for (const [x, y] of L.blocks) this.solid.add(key(x, y));
    for (let j = 0; j < L.hero.h; j++) for (let i = 0; i < L.hero.w; i++) this.solid.add(key(L.hero.x + i, L.hero.y + j));
    this.boxes = L.boxes.map(([x, y]) => ({ x, y, back: 0, used: 0 }));
    this.mimi = this.actor(...L.mimi, 'mimi');
    this.dogs = L.dogs.map(([kind, x, y]) => Object.assign(this.actor(x, y, kind), { asleep: true, stun: 0, why: '', chase: L.pace.dog.chase, pant: 0, wait: 0, wary: 0, dig: null }));
    this.startWave(0);
  }
  // Each wave lays out its one kind of catch and wakes its dogs, which get up slowly enough to run from.
  startWave(n) {
    const L = this.level, w = L.waves[n];
    this.wave = n;
    this.kind = w.kind; this.left = w.n;
    this.treats = w.kind === 'fish' ? L.treats.map(([x, y]) => ({ x, y })) : [];
    this.toSpawn = w.kind === 'fish' ? 0 : w.n;
    for (const d of this.dogs) if (d.asleep && w.wake.includes(d.kind)) Object.assign(d, { asleep: false, wait: 3, chase: L.pace.dog.chase });
    while (this.critters.length < L.max && this.spawn());
    this.emit('wave', { n, woke: w.wake.length > 0 });
  }
  actor(x, y, kind) { return { x, y, kind, dir: DIRS.down, mv: null, p: 0, walk: 0 }; }
  pos(e) { return { x: e.x + (e.mv ? e.mv.x * e.p : 0), y: e.y + (e.mv ? e.mv.y * e.p : 0) }; }
  tile(e) { const p = this.pos(e); return { x: Math.round(p.x), y: Math.round(p.y) }; }
  open(x, y) { return inside(x, y) && !this.solid.has(key(x, y)); }
  ball(x, y) { return this.balls.find(b => b.x === x && b.y === y); }
  clear(x, y) { return this.open(x, y) && !this.ball(x, y); }
  get wool() { return new Set(this.balls.map(b => key(b.x, b.y))); } // the tiles that yarn is on
  emit(type, data = {}) { this.events.push({ type, ...data }); }
  gap(a, b) { const p = this.pos(a), q = this.pos(b); return Math.hypot(p.x - q.x, p.y - q.y); }

  // How many steps each tile is from tx, ty. With a toll, a ball of yarn on the way counts as that many extra steps.
  distances(tx, ty, blocked, toll = 0) {
    const d = new Int16Array(W * H).fill(-1), q = [[tx, ty]], wool = toll ? this.wool : null;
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
  freeTile(far = 5) {
    let best = null, bd = -1;
    const reach = this.distances(this.mimi.x, this.mimi.y, this.wool); // nothing turns up where yarn shuts Mimi out
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(this.rnd() * W), y = Math.floor(this.rnd() * H);
      if (!this.bare(x, y) || reach[key(x, y)] < 0) continue;
      const d = Math.abs(x - this.mimi.x) + Math.abs(y - this.mimi.y);
      if (d >= far && this.rnd() < .4) return { x, y };
      if (d > bd) { bd = d; best = { x, y }; }
    }
    return best;
  }
  spawn() {
    const t = this.toSpawn && this.freeTile();
    if (!t) return false;
    this.toSpawn--;
    this.critters.push(Object.assign(this.actor(t.x, t.y, this.kind), { breath: this.level.pace.mouse.breath, tired: 0, balk: 0, rest: 0, run: 0, hue: Math.floor(this.rnd() * 3), age: 0 }));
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
      this.swish = SWISH_WAIT; this.emit('swish');
      for (const d of this.dogs) if (this.gap(d, m) < 2.6) { d.stun = Math.max(d.stun, 1.5); d.why ||= 'sneeze'; }
    }
    const back = m.mv && (input.tap || input.dirs[0]);
    if (back && back.x === -m.mv.x && back.y === -m.mv.y) { // turn round mid-step
      m.x += m.mv.x; m.y += m.mv.y; m.mv = m.dir = back; m.p = 1 - m.p; input.tap = null;
    }
    if (input.yarn) this.tapYarn(input.tap || input.dirs[0] || m.dir);
    this.move(m, dt, MIMI_SPEED * (this.zoom ? 1.45 : 1), () => {
      const want = input.tap ? [input.tap, ...input.dirs] : input.dirs;
      input.tap = null;
      for (const v of want) if (this.clear(m.x + v.x, m.y + v.y)) return v;
      if (want[0]) m.dir = want[0];
      return null;
    });
  }
  // One tap: a ball right in front of Mimi brings its row home, otherwise a new row rolls out ahead of her.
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
  // A ball can go on bare floor with no one on it or stepping onto it. Animals in the air don't count, nor does the laser dot, which is only light.
  vacant(x, y) {
    const on = e => (e.x === x && e.y === y) || (e.mv && e.x + e.mv.x === x && e.y + e.mv.y === y);
    return this.bare(x, y) && ![this.bowl, this.nip].some(i => i?.x === x && i.y === y) && !on(this.mimi) && !this.dogs.some(on)
      && !this.critters.some(c => c.kind !== 'dot' && !(c.kind !== 'mouse' && c.mv) && on(c));
  }
  stepRoll(dt) {
    const r = this.roll;
    if (!r) return;
    for (r.wait -= dt; this.roll && r.wait <= 0; r.wait += ROLL) {
      r.n++;
      const x = r.from.x + r.dir.x * r.n, y = r.from.y + r.dir.y * r.n;
      if (!this.vacant(x, y)) { this.roll = null; return; }
      if (this.balls.length >= YARN_MAX) this.home([this.balls[0]]); // out of yarn: the oldest ball comes back to be used again
      this.balls.push({ x, y, at: this.time });
      for (const c of this.critters) if (c.kind === 'dot' && c.x === x && c.y === y) c.rest = 0; // it slips out from under
      this.emit('ball', { n: r.n });
    }
  }
  // These balls roll back to Mimi.
  home(balls) { this.balls = this.balls.filter(b => !balls.includes(b)); this.emit('home', { balls }); }
  // a treat is worth a few points
  eat(f) {
    this.treats.splice(this.treats.indexOf(f), 1); this.left--;
    this.score += 5; this.emit('treat', { x: f.x, y: f.y, points: 5 });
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
  stepCritter(c, dt) {
    const { mouse } = this.level.pace;
    c.age += dt;
    if (!c.mv && c.rest > 0) c.rest -= dt;
    if (c.kind === 'frog') return this.stepFrog(c, dt);
    if (c.kind === 'dot') return this.stepDot(c, dt);
    if (c.kind === 'pigeon') return this.stepPigeon(c, dt);
    c.balk = Math.max(0, c.balk - dt);
    if (c.tired > 0) { c.tired -= dt; if (!c.mv) return; }
    const scared = !this.hidden && this.gap(c, this.mimi) < mouse.sense && c.tired <= 0;
    if (scared) { if ((c.breath -= dt) <= 0) { c.tired = mouse.rest; c.breath = mouse.breath; } } else c.breath = Math.min(mouse.breath, c.breath + dt * .5);
    this.move(c, dt, scared ? mouse.run : mouse.walk, () => {
      const ways = D4.filter(v => this.open(c.x + v.x, c.y + v.y)), o = ways.filter(v => this.clear(c.x + v.x, c.y + v.y)); // mice can't get past yarn
      if (scared) {
        const d = this.distances(this.mimi.x, this.mimi.y), far = l => l.reduce((a, b) => !a || d[key(c.x + b.x, c.y + b.y)] > d[key(c.x + a.x, c.y + a.y)] ? b : a, null), v = far(o);
        if (far(ways) !== v) c.balk = .4;
        return v;
      }
      if (c.tired > 0 || c.rest > 0 || !o.length) return null;
      if (o.includes(c.dir) && this.rnd() < .7) return c.dir;
      return o[Math.floor(this.rnd() * o.length)];
    }, () => { if (!scared && this.rnd() < .3) c.rest = .6; });
  }
  // A pigeon flies straight over yarn and furniture (and on again, if yarn has rolled onto its landing spot) to a bare patch of floor away from Mimi and in plain sight (a block hides the tile above it), then pecks about there for a while.
  stepPigeon(c, dt) {
    const { speed, rest } = this.level.pace.pigeon;
    if (c.mv) {
      c.p += speed * dt / Math.hypot(c.mv.x, c.mv.y);
      if (c.p >= 1) { c.x += c.mv.x; c.y += c.mv.y; c.mv = null; c.p = 0; c.rest = this.ball(c.x, c.y) ? 0 : rest; }
      return;
    }
    if (c.rest > 0) return;
    for (let i = 0; i < 20; i++) { // no spot found: it stays down and looks again on the next step
      const x = Math.floor(this.rnd() * W), y = Math.floor(this.rnd() * H), far = Math.hypot(x - c.x, y - c.y);
      if (far < 2.5 || far > 6 || !this.bare(x, y) || this.solid.has(key(x, y + 1)) || Math.hypot(x - this.mimi.x, y - this.mimi.y) < 3) continue;
      c.mv = { x: x - c.x, y: y - c.y }; c.p = 0;
      if (c.mv.x) c.dir = c.mv.x < 0 ? DIRS.left : DIRS.right;
      return;
    }
  }
  // A frog leaps up to three tiles in a line, clearing yarn and furniture, then (unless it came down on yarn) has to gather itself.
  stepFrog(c, dt) {
    const { speed, sense, rest } = this.level.pace.frog;
    if (c.mv) {
      c.p += speed * dt / Math.hypot(c.mv.x, c.mv.y);
      if (c.p >= 1) { c.x += c.mv.x; c.y += c.mv.y; c.mv = null; c.p = 0; const on = this.ball(c.x, c.y); c.rest = on ? 0 : rest; c.idle = on ? 0 : 1 + this.rnd() * 2; }
      return;
    }
    if (c.rest > 0) return;
    const scared = !this.hidden && this.gap(c, this.mimi) < sense;
    if (!scared && (c.idle = (c.idle ?? 1) - dt) > 0) return;
    const far = this.distances(this.mimi.x, this.mimi.y), leaps = [], look = by => { for (const v of D4) for (const n of by) if (this.clear(c.x + v.x * n, c.y + v.y * n)) { leaps.push([v, n]); break; } };
    look(scared ? [3, 2, 1] : [1]);
    if (!leaps.length) look([2, 3]); // fenced in, so it goes over the top
    if (!leaps.length) return;
    const [v, n] = scared ? leaps.reduce((a, b) => { const at = ([w, k]) => far[key(c.x + w.x * k, c.y + w.y * k)]; return at(b) > at(a) ? b : a; }) : leaps[Math.floor(this.rnd() * leaps.length)];
    c.dir = v; c.mv = { x: v.x * n, y: v.y * n }; c.p = 0;
  }
  // The laser dot zips along the floor, slipping between balls of yarn, then holds still for a moment on clear floor.
  stepDot(c, dt) {
    const { speed, rest } = this.level.pace.dot;
    this.move(c, dt, speed, () => {
      if (c.rest > 0) return null;
      if (c.run <= 0) c.run = 4 + Math.floor(this.rnd() * 4);
      const o = D4.filter(v => this.open(c.x + v.x, c.y + v.y)), on = o.filter(v => v.x !== -c.dir.x || v.y !== -c.dir.y);
      return o.includes(c.dir) && this.rnd() < .8 ? c.dir : on[Math.floor(this.rnd() * on.length)];
    }, () => { if (--c.run <= 0) { if (this.ball(c.x, c.y)) c.run = 1; else c.rest = rest; } });
  }
  stepDog(d, dt) {
    const { speed, chase, rest } = this.level.pace.dog;
    if (d.asleep) return;
    if (d.wait > 0) { d.wait -= dt; return; }
    if (d.stun > 0) { if ((d.stun -= dt) <= 0) { d.stun = 0; d.why = ''; } return; }
    d.wary = Math.max(0, d.wary - dt);
    if (d.dig) return this.stepDig(d, dt);
    if (d.pant > 0) { if ((d.pant -= dt) <= 0) d.chase = chase; return; }
    if (d.kind !== 'bulldog') d.chase -= dt; // the bulldog never tires
    if (!d.mv && d.chase <= 0) { d.pant = rest; return; } // out of breath: it finishes its step, then sits and pants
    this.move(d, dt, DOG_SPEED[d.kind] * speed, () => {
      if (d.chase <= 0) return null;
      const v = this.dogStep(d);
      if (!v || !this.ball(d.x + v.x, d.y + v.y)) return v;
      d.dir = v; d.dig = { x: d.x + v.x, y: d.y + v.y, t: DIG[d.kind] };
      return null;
    });
  }
  // Yarn in a dog's way: the dachshund tears it apart and the puppy sits down to chew it. The bulldog never gets here.
  stepDig(d, dt) {
    const b = this.ball(d.dig.x, d.dig.y);
    if (b && (d.dig.t -= dt) > 0) return;
    d.dig = null;
    if (!b) return;
    this.balls.splice(this.balls.indexOf(b), 1);
    this.emit(d.kind === 'puppy' ? 'bite' : 'burst', { x: b.x, y: b.y });
    if (d.kind === 'puppy') { d.stun = CHEW; d.why = 'chew'; d.wary = 2; }
  }
  dogTarget(d) {
    const m = this.mimi;
    if (this.hidden || this.distances(m.x, m.y)[key(d.x, d.y)] > this.level.pace.dog.sight) return null;
    if (d.kind === 'puppy' && !d.wary) { // yarn is more fun than Mimi, until it has just had some
      const near = this.balls.reduce((a, b) => { const g = Math.abs(b.x - d.x) + Math.abs(b.y - d.y); return g < a.g ? { x: b.x, y: b.y, g } : a; }, { g: 5 });
      if (near.g < 5) return near;
    }
    if (d.kind === 'dachshund' && this.gap(d, m) > 3) {
      let t = { x: m.x, y: m.y };
      for (let i = 0; i < 4 && this.clear(t.x + m.dir.x, t.y + m.dir.y); i++) t = { x: t.x + m.dir.x, y: t.y + m.dir.y };
      if (t.x !== d.x || t.y !== d.y) return t;
    }
    return m.mv ? { x: m.x + m.mv.x, y: m.y + m.mv.y } : m;
  }
  dogStep(d) {
    const ways = D4.filter(v => this.open(d.x + v.x, d.y + v.y)), clear = ways.filter(v => this.clear(d.x + v.x, d.y + v.y)), t = this.dogTarget(d);
    const amble = () => { // nothing to chase, so it strolls without turning back on itself, and leaves yarn alone
      const o = clear.length || !DIG[d.kind] ? clear : ways; // a bulldog with yarn on every side just sits there
      if (o.includes(d.dir) && this.rnd() < .7) return d.dir;
      const on = o.filter(v => v.x !== -d.dir.x || v.y !== -d.dir.y), pick = on.length ? on : o;
      return pick[Math.floor(this.rnd() * pick.length)];
    };
    if (!t) return amble();
    if (t.x === d.x && t.y === d.y) return clear[0];
    const others = new Set(this.dogs.filter(e => e !== d).map(e => key(e.x, e.y)));
    // yarn is a wall to the bulldog; the clever dachshund works out which is quicker, going round or tearing through; the puppy goes straight at it
    const wool = DIG[d.kind] ? [] : this.wool, toll = d.kind === 'dachshund' ? Math.round(DIG.dachshund * DOG_SPEED.dachshund * this.level.pace.dog.speed) : 0;
    for (const block of [new Set([...others, ...wool]), new Set(wool)]) {
      const f = this.distances(t.x, t.y, block, toll), at = v => f[key(d.x + v.x, d.y + v.y)];
      const ok = ways.filter(v => at(v) >= 0 && !block.has(key(d.x + v.x, d.y + v.y)));
      if (ok.length) return ok.reduce((a, b) => at(b) < at(a) ? b : a);
    }
    return amble(); // a bulldog shut off by yarn
  }
  contacts() {
    const m = this.mimi;
    // pigeons, frogs and dots can be pounced on only while they are down and still
    for (const c of [...this.critters]) if ((c.kind === 'mouse' || !c.mv) && this.gap(c, m) < .55) {
      this.take(c); this.score += 10; this.emit('pounce', { ...this.pos(c), points: 10 });
    }
    for (const d of this.dogs) {
      if (d.asleep || d.wait > 0 || d.stun || this.hidden || this.gap(d, m) > .55) continue;
      if (this.zoom) { d.stun = 3; d.why = 'dizzy'; this.score += 30; this.emit('bonk', { ...this.pos(d), points: 30 }); continue; }
      if (this.safe) continue;
      this.lives--; this.hits++; this.safe = 2.2; this.roll = null;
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
          if (item === 'bowl') { this.score += 50; if (this.lives < 3) { this.lives++; this.emit('heal'); } this.emit('bowl', { x: this[item].x, y: this[item].y, points: 50 }); } else { this.zoom = 5; this.emit('nip'); }
          this[item] = null;
        } else if ((this[item].t -= dt) <= 0) this[item] = null;
      } else if ((this[wait] -= dt) <= 0) { const t = this.freeTile(4); if (t) this[item] = { ...t, t: life }; this[wait] = every; }
    }
  }
}
