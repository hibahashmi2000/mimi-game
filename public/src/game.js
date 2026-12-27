import { LEVELS, W, H } from './levels.js';

export const DIRS = { up: { x: 0, y: -1, n: 'up' }, down: { x: 0, y: 1, n: 'down' }, left: { x: -1, y: 0, n: 'left' }, right: { x: 1, y: 0, n: 'right' } };
const D4 = Object.values(DIRS);
export const YARN_MAX = 24, SWISH_WAIT = 6;
const MIMI_SPEED = 5.4, DOG_SPEED = { bulldog: 3, dachshund: 3.4, puppy: 3.4 };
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
    Object.assign(this, { index, rnd, time: 0, score: 0, lives: 3, yarn: YARN_MAX, trail: [], cut: false, events: [], state: 'play', hits: 0,
      swish: 0, zoom: 0, safe: 0, hidden: false, critters: [], timers: [], gold: null, nip: null, goldIn: 9, nipIn: L.nip ? 18 : Infinity,
      left: { mouse: L.mice, fly: L.flies }, toSpawn: { mouse: L.mice, fly: L.flies }, spawnIn: 0, noise: null });
    this.solid = new Set();
    for (const [x, y] of L.blocks) this.solid.add(key(x, y));
    for (let j = 0; j < L.hero.h; j++) for (let i = 0; i < L.hero.w; i++) this.solid.add(key(L.hero.x + i, L.hero.y + j));
    this.fish = L.fish.map(([x, y]) => ({ x, y }));
    this.knocks = L.knocks.map(([x, y]) => ({ x, y, down: false }));
    this.boxes = L.boxes.map(([x, y]) => ({ x, y, back: 0, used: 0 }));
    this.mimi = this.actor(...L.mimi, 'mimi');
    this.dogs = L.dogs.map(([kind, x, y], i) => Object.assign(this.actor(x, y, kind), { stun: 0, why: '', chase: 7 + i * 2, pant: 0, wait: 2.5 + i * 9, wary: 0 }));
    while (this.critters.length < L.max && this.spawn());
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
  freeTile(far = 5) {
    let best = null, bd = -1;
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(this.rnd() * W), y = Math.floor(this.rnd() * H);
      if (!this.open(x, y) || this.strung(x, y) || this.boxes.some(b => b.x === x && b.y === y) || this.fish.some(f => f.x === x && f.y === y)) continue;
      const d = Math.abs(x - this.mimi.x) + Math.abs(y - this.mimi.y);
      if (d >= far && this.rnd() < .4) return { x, y };
      if (d > bd) { bd = d; best = { x, y }; }
    }
    return best;
  }
  spawn() {
    const { mouse, fly } = this.toSpawn;
    if (!mouse && !fly) return false;
    const kind = this.rnd() * (mouse + fly) < fly ? 'fly' : 'mouse', t = this.freeTile();
    if (!t) return false;
    this.toSpawn[kind]--;
    this.critters.push(Object.assign(this.actor(t.x, t.y, kind), { breath: 1.2, tired: 0, balk: 0, rest: 0, hue: Math.floor(this.rnd() * 3), age: 0 }));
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
    this.time += dt;
    for (const k of ['swish', 'zoom', 'safe']) this[k] = Math.max(0, this[k] - dt);
    if (this.noise && (this.noise.t -= dt) <= 0) this.noise = null;
    this.stepMimi(dt, input);
    this.stepBoxes(dt);
    for (const c of this.critters) this.stepCritter(c, dt);
    for (const d of this.dogs) this.stepDog(d, dt);
    this.contacts();
    this.extras(dt);
    if (this.state === 'play' && !this.left.mouse && !this.left.fly) {
      this.state = 'won';
      const quick = this.time <= this.level.par;
      this.stars = 1 + (this.hits === 0) + quick;
      this.bonus = Math.max(0, Math.round((this.level.par - this.time) * 2));
      this.score += this.bonus;
      this.emit('win');
    }
  }
  stepMimi(dt, input) {
    const m = this.mimi;
    if (input.swish && !this.swish) {
      this.swish = SWISH_WAIT; this.emit('swish');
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
      if (want[0]) { m.dir = want[0]; this.bump(m.x + m.dir.x, m.y + m.dir.y); }
      return null;
    }, () => this.layYarn());
  }
  bump(x, y) {
    const k = this.knocks.find(k => !k.down && k.x === x && k.y === y);
    if (!k) return;
    k.down = true; this.score += 5; this.noise = { x: this.mimi.x, y: this.mimi.y, t: 4 };
    this.emit('crash', { x, y });
  }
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
    for (const d of dogs) { d.stun = 5; d.why = 'yarn'; }
    const points = 10 * got.length * (got.length + 1) + 15 * dogs.length;
    this.score += points;
    for (const c of got) this.take(c);
    this.emit('loop', { loop, area, n: got.length, dogs: dogs.length, points, x: this.mimi.x, y: this.mimi.y });
    this.spent = true; this.dropYarn();
  }
  take(c) { this.critters.splice(this.critters.indexOf(c), 1); this.left[c.kind]--; this.spawnIn = Math.max(this.spawnIn, 1); }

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
    c.age += dt;
    if (!c.mv && c.rest > 0) c.rest -= dt;
    if (c.kind === 'fly') {
      this.move(c, dt, 2.4, () => { if (c.rest > 0) return null; const o = D4.filter(v => inside(c.x + v.x, c.y + v.y)); return o[Math.floor(this.rnd() * o.length)]; }, () => { c.rest = .35; });
      return;
    }
    c.balk = Math.max(0, c.balk - dt);
    if (c.tired > 0) { c.tired -= dt; if (!c.mv) return; }
    const scared = !this.hidden && this.gap(c, this.mimi) < 3.6 && c.tired <= 0;
    if (scared) { if ((c.breath -= dt) <= 0) { c.tired = 1.2; c.breath = 1.3; } } else c.breath = Math.min(1.3, c.breath + dt * .5);
    this.move(c, dt, scared ? 5.6 : 2, () => {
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
  stepDog(d, dt) {
    if (d.wait > 0) { d.wait -= dt; return; }
    if (d.stun > 0) { if ((d.stun -= dt) <= 0) { d.stun = 0; d.why = ''; } return; }
    d.wary = Math.max(0, d.wary - dt);
    if (d.pant > 0) { if ((d.pant -= dt) <= 0) d.chase = 6.5; return; }
    if (!d.mv && (d.chase -= dt) <= 0) { d.pant = 2.5; return; }
    this.move(d, dt, DOG_SPEED[d.kind], () => (d.stun ? null : this.dogStep(d)), () => {
      const at = this.trail.findIndex(t => t.x === d.x && t.y === d.y);
      if (at < 0 || at === this.trail.length - 1) return;
      if (d.kind === 'puppy') { this.snap(d, at, 'bite'); d.stun = 2.6; d.why = 'chew'; }
      else if (!d.wary) { this.snap(d, at, 'trip'); d.stun = 1.8; d.why = 'trip'; d.wary = 2; } // then it steps over yarn for a moment, so it can't trip on every tile
    });
  }
  dogTarget(d) {
    const m = this.mimi;
    if (this.noise) return this.noise;
    if (this.hidden) return null;
    if (d.kind === 'puppy' && this.trail.length > 3) {
      const near = this.trail.slice(0, -2).reduce((a, t) => { const g = Math.abs(t.x - d.x) + Math.abs(t.y - d.y); return g < a.g ? { ...t, g } : a; }, { g: 5 });
      if (near.g < 5) return near;
    }
    if (d.kind === 'dachshund' && this.gap(d, m) > 3) {
      let t = { x: m.x, y: m.y };
      for (let i = 0; i < 4 && this.open(t.x + m.dir.x, t.y + m.dir.y); i++) t = { x: t.x + m.dir.x, y: t.y + m.dir.y };
      if (t.x !== d.x || t.y !== d.y) return t;
    }
    return m.mv ? { x: m.x + m.mv.x, y: m.y + m.mv.y } : m;
  }
  dogStep(d) {
    const o = D4.filter(v => this.open(d.x + v.x, d.y + v.y)), t = this.dogTarget(d);
    if (!t) return o[Math.floor(this.rnd() * o.length)];
    if (t.x === d.x && t.y === d.y) return this.noise ? null : o[0];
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
    for (const c of [...this.critters]) if (c.kind === 'mouse' && this.gap(c, m) < .55) {
      this.take(c); this.score += 10; this.emit('pounce', { ...this.pos(c), points: 10 });
    }
    for (const d of this.dogs) {
      if (d.stun || this.hidden || this.gap(d, m) > .55) continue;
      if (this.zoom) { d.stun = 3; d.why = 'dizzy'; this.score += 30; this.emit('bonk', { ...this.pos(d), points: 30 }); continue; }
      if (this.safe) continue;
      this.lives--; this.hits++; this.safe = 2.2; this.dropYarn(); this.spent = true;
      for (const e of this.dogs) { e.stun = Math.max(e.stun, 1.5); e.why ||= 'proud'; }
      this.emit('hit');
      if (this.lives <= 0) { this.state = 'lost'; this.emit('lose'); }
      return;
    }
  }
  extras(dt) {
    const bite = this.fish.findIndex(f => this.gap(f, this.mimi) < .5);
    if (bite >= 0) { // a treat is worth a few points and winds back a little yarn
      const [f] = this.fish.splice(bite, 1);
      this.score += 5; this.yarn = Math.min(YARN_MAX, this.yarn + 2); this.emit('fish', { x: f.x, y: f.y, points: 5 });
    }
    if ((this.spawnIn -= dt) <= 0 && this.critters.length < this.level.max) { this.spawn(); this.spawnIn = .7; }
    for (const [item, wait, every, life] of [['gold', 'goldIn', 14, 6.5], ['nip', 'nipIn', 26, 9]]) {
      if (this[item]) {
        if (this.gap(this[item], this.mimi) < .6) {
          if (item === 'gold') { this.score += 50; if (this.lives < 3) { this.lives++; this.emit('heal'); } this.emit('gold', { x: this[item].x, y: this[item].y, points: 50 }); } else { this.zoom = 5; this.emit('nip'); }
          this[item] = null;
        } else if ((this[item].t -= dt) <= 0) this[item] = null;
      } else if ((this[wait] -= dt) <= 0) { const t = this.freeTile(4); if (t) this[item] = { ...t, t: life }; this[wait] = every; }
    }
  }
}
