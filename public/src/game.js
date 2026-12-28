import { LEVELS, DOGS, W, H } from './levels.js';

export const DIRS = { up: { x: 0, y: -1, n: 'up' }, down: { x: 0, y: 1, n: 'down' }, left: { x: -1, y: 0, n: 'left' }, right: { x: 1, y: 0, n: 'right' } };
const D4 = Object.values(DIRS);
export const YARN_MAX = 24, SWISH_WAIT = 6, SCENT = 10; // seconds until Mimi's trail stops smelling
export const SCARE = .6, GHOST = 1.2; // seconds: a caught Mimi stands frightened, then her ghost floats off
const MIMI_SPEED = 5.4;
const key = (x, y) => y * W + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

// Tiles caught by a closed trail: the trail itself plus everything the outside can't reach.
// Returns null when the loop has no middle.
export function enclosed(loop) {
  const wall = new Set(loop.map(t => key(t.x, t.y)));
  const seen = new Set(), todo = [[-1, -1]];
  while (todo.length) {
    const [x, y] = todo.pop();
    if (x < -1 || y < -1 || x > W || y > H) continue;
    const id = (y + 1) * (W + 2) + x + 1;
    if (seen.has(id) || (inside(x, y) && wall.has(key(x, y)))) continue;
    seen.add(id);
    for (const d of D4) todo.push([x + d.x, y + d.y]);
  }
  const area = new Set(wall);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!seen.has((y + 1) * (W + 2) + x + 1)) area.add(key(x, y));
  return area.size > wall.size ? area : null;
}

export class Game {
  constructor(index, rnd = Math.random) {
    const L = this.level = LEVELS[index];
    Object.assign(this, { index, rnd, time: 0, score: 0, lives: 3, yarn: YARN_MAX, trail: [], cut: false, events: [], state: 'play', hits: 0, caught: null,
      path: [], steps: 0, swish: 0, zoom: 0, safe: 0, hidden: false, critters: [], timers: [], bowl: null, nip: null, bowlIn: 14, nipIn: L.nip ? 18 : Infinity, spawnIn: 0 });
    this.solid = new Set();
    for (const [x, y] of L.blocks) this.solid.add(key(x, y));
    for (let j = 0; j < L.hero.h; j++) for (let i = 0; i < L.hero.w; i++) this.solid.add(key(L.hero.x + i, L.hero.y + j));
    this.boxes = L.boxes.map(([x, y]) => ({ x, y, back: 0, used: 0 }));
    this.mimi = this.actor(...L.mimi, 'mimi');
    this.dogs = L.dogs.map(([kind, x, y]) => Object.assign(this.actor(x, y, kind), { wait: 3, stun: 0, why: '', chase: DOGS[kind].chase, pant: 0, alert: 0, wary: 0 })); // they stand still at first, so Mimi gets a head start
    this.freshScent();
    this.startWave(0);
  }
  // Each wave lays out its one kind of catch.
  startWave(n) {
    const L = this.level, w = L.waves[n];
    this.wave = n;
    this.kind = w.kind; this.left = w.n;
    this.treats = w.kind === 'fish' ? L.treats.map(([x, y]) => ({ x, y })) : [];
    this.toSpawn = w.kind === 'fish' ? 0 : w.n;
    while (this.critters.length < L.max && this.spawn());
    this.emit('wave', { n });
  }
  actor(x, y, kind) { return { x, y, kind, dir: DIRS.down, mv: null, p: 0, walk: 0 }; }
  pos(e) { return { x: e.x + (e.mv ? e.mv.x * e.p : 0), y: e.y + (e.mv ? e.mv.y * e.p : 0) }; }
  tile(e) { const p = this.pos(e); return { x: Math.round(p.x), y: Math.round(p.y) }; }
  open(x, y) { return inside(x, y) && !this.solid.has(key(x, y)); }
  strung(x, y) { return this.trail.some(t => t.x === x && t.y === y); }
  emit(type, data = {}) { this.events.push({ type, ...data }); }
  gap(a, b) { const p = this.pos(a), q = this.pos(b); return Math.hypot(p.x - q.x, p.y - q.y); }

  distances(tx, ty, blocked) {
    const d = new Int16Array(W * H).fill(-1), q = [[tx, ty]];
    d[key(tx, ty)] = 0;
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i];
      for (const v of D4) {
        const a = x + v.x, b = y + v.y;
        if (this.open(a, b) && d[key(a, b)] < 0 && !blocked?.has(key(a, b))) { d[key(a, b)] = d[key(x, y)] + 1; q.push([a, b]); }
      }
    }
    return d;
  }
  bare(x, y) { return this.open(x, y) && !this.strung(x, y) && ![...this.boxes, ...this.treats].some(t => t.x === x && t.y === y); }
  freeTile(far = 5) {
    let best = null, bd = -1;
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(this.rnd() * W), y = Math.floor(this.rnd() * H);
      if (!this.bare(x, y)) continue;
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

  // input: { dirs: held directions, newest first; tap: a direction pressed since the last step; yarn; swish }
  update(dt, input) {
    if (this.state !== 'play') return;
    if (this.caught) return this.stepCaught(dt, input);
    this.time += dt;
    for (const k of ['swish', 'zoom', 'safe']) this[k] = Math.max(0, this[k] - dt);
    this.stepMimi(dt, input);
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
  stepCaught(dt, input) {
    const c = this.caught, was = c.t;
    c.t += dt;
    if (!input.yarn) this.spent = false;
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
    if (input.yarn && !this.laying && this.yarn >= 6 && !this.spent) { this.laying = true; this.cut = false; this.trail = [{ x: m.x, y: m.y }]; }
    if (!input.yarn) { if (this.laying) this.dropYarn(); this.spent = false; }
    if (!this.laying) this.yarn = Math.min(YARN_MAX, this.yarn + 6 * dt);
    const back = m.mv && (input.tap || input.dirs[0]);
    if (back && back.x === -m.mv.x && back.y === -m.mv.y) { // turn round mid-step
      m.x += m.mv.x; m.y += m.mv.y; m.mv = m.dir = back; m.p = 1 - m.p; input.tap = null;
    }
    this.move(m, dt, MIMI_SPEED * (this.zoom ? 1.45 : 1), () => {
      const want = input.tap ? [input.tap, ...input.dirs] : input.dirs;
      input.tap = null;
      for (const v of want) if (this.open(m.x + v.x, m.y + v.y)) return v;
      if (want[0]) m.dir = want[0];
      return null;
    }, () => { this.leaveScent(); this.layYarn(); });
    this.path.at(-1).t = this.time; // the tile she is on always smells fresh
    while (this.time - this.path[0].t > SCENT) this.path.shift();
  }
  // The tiles Mimi walked, numbered in order, for a dog that follows its nose.
  leaveScent() { const { x, y } = this.mimi, last = this.path.at(-1); if (!last || last.x !== x || last.y !== y) this.path.push({ x, y, n: ++this.steps, t: this.time }); }
  // Wipes the trail and starts a new one under Mimi. The skipped number keeps a dog from carrying on where it was.
  freshScent() { this.path = []; this.steps++; this.leaveScent(); }
  dropYarn() { this.laying = false; this.trail = []; }
  // A dog on the strand breaks it there: Mimi keeps the piece behind her, the rest is lost.
  snap(d, at, type) {
    this.emit(type, { x: d.x, y: d.y, lost: this.trail.slice(0, at + 1), ball: !this.cut });
    this.trail = this.trail.slice(at + 1); this.cut = true;
  }
  layYarn() {
    if (!this.laying) return;
    const { x, y } = this.mimi, t = this.trail, n = t.length, at = t.findIndex(p => p.x === x && p.y === y);
    if (at === n - 1 && n) return;
    if (at === n - 2 && n > 1) { t.pop(); this.yarn = Math.min(YARN_MAX, this.yarn + 1); return; }
    if (at >= 0) {
      const loop = t.slice(at), area = enclosed(loop);
      if (area) this.closeLoop(loop, area); else this.trail = t.slice(0, at + 1);
      return;
    }
    t.push({ x, y });
    if (--this.yarn <= 0) { this.yarn = 0; this.spent = true; this.dropYarn(); this.emit('empty'); }
  }
  closeLoop(loop, area) {
    const hit = e => { const t = this.tile(e); return area.has(key(t.x, t.y)); };
    const got = this.critters.filter(hit), dogs = this.dogs.filter(hit);
    for (const f of this.treats.filter(f => area.has(key(f.x, f.y)))) this.eat(f);
    for (const d of dogs) { d.stun = 5; d.why = 'yarn'; }
    const points = 10 * got.length * (got.length + 1) + 15 * dogs.length;
    this.score += points;
    for (const c of got) this.take(c);
    this.emit('loop', { loop, area, n: got.length, dogs: dogs.length, points, x: this.mimi.x, y: this.mimi.y });
    this.spent = true; this.dropYarn();
  }
  // a treat is worth a few points and winds back a little yarn
  eat(f) {
    this.treats.splice(this.treats.indexOf(f), 1); this.left--;
    this.score += 5; this.yarn = Math.min(YARN_MAX, this.yarn + 2); this.emit('treat', { x: f.x, y: f.y, points: 5 });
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
      const ways = D4.filter(v => this.open(c.x + v.x, c.y + v.y)), o = ways.filter(v => !this.strung(c.x + v.x, c.y + v.y)); // mice won't cross yarn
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
  // A pigeon flies straight over yarn and furniture to a bare patch of floor away from Mimi and in plain sight (a block hides the tile above it), then pecks about there for a while.
  stepPigeon(c, dt) {
    const { speed, rest } = this.level.pace.pigeon;
    if (c.mv) {
      c.p += speed * dt / Math.hypot(c.mv.x, c.mv.y);
      if (c.p >= 1) { c.x += c.mv.x; c.y += c.mv.y; c.mv = null; c.p = 0; c.rest = rest; }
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
  // A frog leaps up to three tiles in a line, clearing yarn and furniture, then has to gather itself.
  stepFrog(c, dt) {
    const { speed, sense, rest } = this.level.pace.frog;
    if (c.mv) {
      c.p += speed * dt / Math.hypot(c.mv.x, c.mv.y);
      if (c.p >= 1) { c.x += c.mv.x; c.y += c.mv.y; c.mv = null; c.p = 0; c.rest = rest; c.idle = 1 + this.rnd() * 2; }
      return;
    }
    if (c.rest > 0) return;
    const scared = !this.hidden && this.gap(c, this.mimi) < sense;
    if (!scared && (c.idle = (c.idle ?? 1) - dt) > 0) return;
    const far = this.distances(this.mimi.x, this.mimi.y), leaps = [];
    for (const v of D4) for (const n of scared ? [3, 2, 1] : [1]) if (this.open(c.x + v.x * n, c.y + v.y * n)) { leaps.push([v, n]); break; }
    const [v, n] = scared ? leaps.reduce((a, b) => { const at = ([w, k]) => far[key(c.x + w.x * k, c.y + w.y * k)]; return at(b) > at(a) ? b : a; }) : leaps[Math.floor(this.rnd() * leaps.length)];
    c.dir = v; c.mv = { x: v.x * n, y: v.y * n }; c.p = 0;
  }
  // The laser dot zips along the floor, straight under yarn, then holds still for a moment.
  stepDot(c, dt) {
    const { speed, rest } = this.level.pace.dot;
    this.move(c, dt, speed, () => {
      if (c.rest > 0) return null;
      if (c.run <= 0) c.run = 4 + Math.floor(this.rnd() * 4);
      const o = D4.filter(v => this.open(c.x + v.x, c.y + v.y)), on = o.filter(v => v.x !== -c.dir.x || v.y !== -c.dir.y);
      return o.includes(c.dir) && this.rnd() < .8 ? c.dir : on[Math.floor(this.rnd() * on.length)];
    }, () => { if (--c.run <= 0) c.rest = rest; });
  }
  stepDog(d, dt) {
    const B = DOGS[d.kind];
    if (d.wait > 0) { d.wait -= dt; return; }
    if (d.stun > 0) { d.charging = false; d.alert = 0; if ((d.stun -= dt) <= 0) { d.stun = 0; d.why = ''; } return; }
    d.wary = Math.max(0, d.wary - dt);
    if (d.alert > 0) { d.alert -= dt; return; }
    if (d.pant > 0) { if ((d.pant -= dt) <= 0) d.chase = B.chase; return; }
    if (B.chase) d.chase -= dt;
    this.move(d, dt, d.charging ? B.charge : B.speed, () => {
      if (d.stun || d.alert > 0 || d.pant > 0) return null;
      if (d.chase <= 0) { d.pant = B.rest; return null; }
      return this[B.brain](d, D4.filter(v => this.open(d.x + v.x, d.y + v.y)), B);
    }, () => {
      const at = this.trail.findIndex(t => t.x === d.x && t.y === d.y);
      if (at < 0 || at === this.trail.length - 1 || B.hops) return;
      if (d.kind === 'puppy') { this.snap(d, at, 'bite'); d.stun = 2.6; d.why = 'chew'; }
      else if (!d.wary) { this.snap(d, at, 'trip'); d.stun = 1.8; d.why = 'trip'; d.wary = 2; } // then it steps over yarn for a moment, so it can't trip on every tile
    });
  }

  // ---- Dog brains, simplest first. Each gets the open ways out of the dog's tile and picks one, or null to stay put. ----
  // Bulldog: straight on until something is in the way, then any way at all. It never looks for Mimi.
  wander(d, o) { return o.includes(d.dir) ? d.dir : o[Math.floor(this.rnd() * o.length)]; }
  // Puppy: sees Mimi down a clear line and charges until something is in the way, wherever she has gone. Yarn is even better than cats.
  spot(d, o, B) {
    if (d.charging) {
      if (o.includes(d.dir)) return d.dir;
      d.charging = false; d.pant = B.rest; return null;
    }
    if (this.trail.length > 3) {
      const near = this.trail.slice(0, -2).reduce((a, t) => { const g = Math.abs(t.x - d.x) + Math.abs(t.y - d.y); return g < a.g ? { ...t, g } : a; }, { g: 5 });
      if (near.g < 5) return this.toward(d, o, near) || o[0];
    }
    const v = !this.hidden && this.sees(d, this.mimi, B.sight);
    if (!v) return this.amble(d, o);
    d.dir = v; d.charging = true; d.alert = B.alert; this.emit('spot');
    return null;
  }
  // Dachshund: once it finds Mimi's trail it walks the tiles she walked, in her order. Where the trail crosses itself it takes the fresher branch.
  sniff(d, o) {
    const step = t => o.find(v => d.x + v.x === t.x && d.y + v.y === t.y), last = this.path.at(-1);
    if (this.hidden) { d.nose = null; return this.amble(d, o); }
    const here = this.path.findLast(t => t.x === d.x && t.y === d.y);
    if (here && !(here.n <= d.nose)) d.nose = here.n;
    const next = this.path.find(t => t.n === d.nose + 1);
    if (next && step(next)) { d.nose = next.n; return step(next); }
    if (d.nose === last.n && last.x === d.x && last.y === d.y) return o.includes(this.mimi.mv) ? this.mimi.mv : null; // right behind her
    const near = this.path.findLast(step);
    d.nose = near?.n;
    return near ? step(near) : this.amble(d, o);
  }
  // Shepherd: the shortest way to Mimi, wherever she is.
  chase(d, o, B) { return this.after(d, B) ? this.toward(d, o, this.ahead()) : this.amble(d, o); }
  // Collie: runs to where Mimi is going, up to four tiles in front of her, to cut her off.
  herd(d, o, B) {
    if (!this.after(d, B)) return this.amble(d, o);
    const m = this.mimi;
    if (this.gap(d, m) > 3) {
      let t = { x: m.x, y: m.y };
      for (let i = 0; i < 4 && this.open(t.x + m.dir.x, t.y + m.dir.y); i++) t = { x: t.x + m.dir.x, y: t.y + m.dir.y };
      if (t.x !== d.x || t.y !== d.y) return this.toward(d, o, t);
    }
    return this.toward(d, o, this.ahead());
  }
  // Walks about without turning back on itself.
  amble(d, o) {
    if (o.includes(d.dir) && this.rnd() < .7) return d.dir;
    const on = o.filter(v => v.x !== -d.dir.x || v.y !== -d.dir.y), pick = on.length ? on : o;
    return pick[Math.floor(this.rnd() * pick.length)];
  }
  // The way to look from e to t if they share a row or column with nothing in between.
  sees(e, t, far) {
    return D4.find(v => { for (let i = 1; i <= far && this.open(e.x + v.x * i, e.y + v.y * i); i++) if (e.x + v.x * i === t.x && e.y + v.y * i === t.y) return true; });
  }
  after(d, B) { return !this.hidden && this.distances(this.mimi.x, this.mimi.y)[key(d.x, d.y)] <= B.sight; }
  ahead() { const m = this.mimi; return m.mv ? { x: m.x + m.mv.x, y: m.y + m.mv.y } : m; }
  // The first step of the shortest route, round the other dogs if there is a way.
  toward(d, o, t) {
    if (t.x === d.x && t.y === d.y) return null;
    const others = new Set(this.dogs.filter(e => e !== d).map(e => key(e.x, e.y)));
    for (const block of [others, null]) {
      const f = this.distances(t.x, t.y, block), at = v => f[key(d.x + v.x, d.y + v.y)];
      const ok = o.filter(v => at(v) >= 0);
      if (ok.length) return ok.reduce((a, b) => at(b) < at(a) ? b : a);
    }
    return null;
  }
  contacts() {
    const m = this.mimi;
    // pigeons, frogs and dots can be pounced on only while they are down and still; on the move they need a loop
    for (const c of [...this.critters]) if ((c.kind === 'mouse' || !c.mv) && this.gap(c, m) < .55) {
      this.take(c); this.score += 10; this.emit('pounce', { ...this.pos(c), points: 10 });
    }
    for (const d of this.dogs) {
      if (d.wait > 0 || d.stun || this.hidden || this.gap(d, m) > .55) continue;
      if (this.zoom) { d.stun = 3; d.why = 'dizzy'; this.score += 30; this.emit('bonk', { ...this.pos(d), points: 30 }); continue; }
      if (this.safe) continue;
      this.lives--; this.hits++; this.safe = 2.2; this.dropYarn(); this.spent = true; this.freshScent();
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
