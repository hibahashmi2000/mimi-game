import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, enclosed, DIRS, SCARE, GHOST } from '../public/src/game.js';
import { LEVELS, KINDS, DOGS, W, H } from '../public/src/levels.js';
import { LESSONS, Lesson } from '../public/src/lessons.js';
import { upgrade, isOpen } from '../public/src/save.js';

const { up, down, left, right } = DIRS;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const quiet = i => { const g = new Game(i, rng(7)); g.dogs = []; g.critters = []; g.treats = []; g.spawnIn = g.bowlIn = 1e9; return g; };
const walk = (g, path, yarn = true) => { for (const v of path) { const m = g.mimi, to = [m.x + v.x, m.y + v.y]; for (let i = 0; i < 60 && (m.x !== to[0] || m.y !== to[1] || m.mv); i++) g.update(1 / 60, { dirs: m.mv ? [] : [v], yarn }); } };

test('a ring encloses its middle and a 2x2 square encloses nothing', () => {
  const ring = [[1, 1], [2, 1], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [1, 2]].map(([x, y]) => ({ x, y }));
  assert.equal(enclosed(ring).size, 9);
  assert.equal(enclosed([[1, 1], [2, 1], [2, 2], [1, 2]].map(([x, y]) => ({ x, y }))), null);
});

test('closing a loop catches critters and tangles dogs inside', () => {
  const g = quiet(0);
  g.solid.clear(); Object.assign(g.mimi, { x: 4, y: 4 });
  const c = Object.assign(g.actor(5, 5, 'pigeon'), { age: 0 }); g.stepCritter = () => {};
  g.critters.push(c); g.left = 2;
  const d = Object.assign(g.actor(5, 5, 'bulldog'), { stun: 0, why: '', wait: 99, chase: 9, pant: 0 }); g.dogs.push(d);
  walk(g, [right, right, down, down, left, left, up, up]);
  assert.equal(g.critters.length, 0);
  assert.equal(g.left, 1);
  assert.equal(d.why, 'yarn');
  assert.equal(g.trail.length, 0);
});

test('stepping back rewinds yarn instead of closing a loop', () => {
  const g = quiet(0); g.solid.clear(); Object.assign(g.mimi, { x: 4, y: 4 });
  walk(g, [right, right, left]);
  assert.equal(g.trail.length, 2);
});

test('yarn runs out', () => {
  const g = quiet(0); g.solid.clear(); Object.assign(g.mimi, { x: 0, y: 0 });
  walk(g, [...Array(12).fill(right), down, ...Array(12).fill(left)]);
  assert.equal(g.laying, false);
  assert.ok(g.events.some(e => e.type === 'empty'));
});

test('mice will not cross the yarn, even when scared', () => {
  const g = quiet(4); g.solid.clear(); Object.assign(g.mimi, { x: 3, y: 5 });
  g.trail = [[5, 4], [6, 4], [7, 4], [7, 5], [7, 6], [6, 6], [5, 6]].map(([x, y]) => ({ x, y })); g.laying = true;
  const c = Object.assign(g.actor(6, 5, 'mouse'), { breath: 1.2, tired: 0, rest: 0, balk: 0, age: 0 }); g.critters.push(c); g.left = 1;
  let balked = false;
  for (let i = 0; i < 600; i++) { g.stepCritter(c, 1 / 60); balked ||= c.balk > 0; assert.ok(!g.strung(c.x + (c.mv?.x || 0), c.y + (c.mv?.y || 0))); }
  assert.ok(balked);
  g.trail.push({ x: 5, y: 5 }); // shut in on all four sides
  if (c.x === 6 && c.y === 5 && !c.mv) { g.stepCritter(c, 1 / 60); assert.equal(c.mv, null); }
});

test('a dog trips on the yarn and snaps it, then watches its step', () => {
  const g = quiet(0); g.solid.clear(); Object.assign(g.mimi, { x: 9, y: 5 });
  g.trail = [4, 5, 6, 7, 8, 9].map(x => ({ x, y: 5 })); g.laying = true;
  const d = Object.assign(g.actor(5, 4, 'shepherd'), { stun: 0, why: '', wait: 0, chase: 99, pant: 0, wary: 0, mv: down }); g.dogs.push(d);
  for (let i = 0; i < 30; i++) g.stepDog(d, 1 / 60);
  assert.equal(d.why, 'trip');
  assert.deepEqual(g.trail.map(t => t.x), [6, 7, 8, 9]);
  assert.deepEqual(g.events.find(e => e.type === 'trip').lost.map(t => t.x), [4, 5]);
  for (let i = 0; i < 400 && d.x < 7; i++) g.stepDog(d, 1 / 60);
  assert.equal(d.x, 7);
  assert.equal(g.trail.length, 4);
});

const pounced = lives => { const g = new Game(0, rng(3)); g.lives = lives; Object.assign(g.dogs[0], { x: g.mimi.x, y: g.mimi.y, wait: 0 }); g.update(1 / 60, { dirs: [] }); return g; };
const run = (g, s, input = {}) => { for (let i = 0; i < s * 60; i++) g.update(1 / 60, { dirs: [], ...input }); };

test('a dog costs one life: the room waits for the ghost, then Mimi is safe for a moment', () => {
  const g = pounced(3), { x, y } = g.mimi, { time } = g;
  assert.equal(g.lives, 2);
  run(g, SCARE + GHOST - .1, { dirs: [up, down, left, right] });
  assert.ok(g.caught);
  assert.deepEqual([g.mimi.x, g.mimi.y, g.mimi.mv, g.time], [x, y, null, time]);
  assert.equal(g.events.filter(e => e.type === 'ghost').length, 1);
  run(g, .5);
  assert.deepEqual([g.caught, g.state, g.lives], [null, 'play', 2]);
  assert.ok(g.safe > 1);
});

test('losing the last life ends the room only after the ghost has gone', () => {
  const g = pounced(1);
  run(g, SCARE + GHOST - .1);
  assert.equal(g.state, 'play');
  run(g, .2);
  assert.equal(g.state, 'lost');
  assert.ok(g.caught); // she does not come back
});

test('a full bowl restores a lost heart but never adds a fourth', () => {
  for (const [had, want] of [[2, 3], [3, 3]]) {
    const g = quiet(0); g.lives = had; g.bowl = { x: g.mimi.x, y: g.mimi.y, t: 5 };
    g.update(1 / 60, { dirs: [] });
    assert.equal(g.lives, want);
  }
});

test('every room is fully reachable with no dead ends, and everything starts on open floor', () => {
  LEVELS.forEach((L, i) => {
    const g = new Game(i, rng(5)), d = g.distances(...L.mimi);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g.open(x, y)) {
      assert.ok(d[y * W + x] >= 0, `${L.name} ${x},${y} is cut off`);
      assert.ok(Object.values(DIRS).filter(v => g.open(x + v.x, y + v.y)).length > 1, `${L.name} ${x},${y} is a dead end`);
    }
    assert.ok(L.map.length === H && L.map.every(r => r.length === W), `${L.name} is off the grid`);
    for (const [x, y] of L.blocks) assert.ok(L.map[y][W - 1 - x] === '#', `${L.name} is not symmetrical at ${x},${y}`);
    for (const [, x, y] of L.dogs) assert.ok(g.open(x, y));
    for (const [x, y] of L.treats) { assert.ok(g.open(x, y)); assert.ok(L.map[y][W - 1 - x] === L.map[y][x], `${L.name} fish are not symmetrical at ${x},${y}`); assert.ok(!'#H'.includes(L.map[y + 1]?.[x] ?? ' '), `${L.name} fish at ${x},${y} is hidden by furniture`); }
    assert.deepEqual([L.hero.w, L.hero.h], [3, 3], `${L.name} centrepiece`);
    for (const [x, y] of L.boxes) assert.ok(g.open(x, y));
  });
});

test('every dog is up from the start, but stands still for three seconds and well away from Mimi', () => {
  LEVELS.forEach((L, i) => {
    const g = new Game(i, rng(9)), far = g.distances(...L.mimi), at = g.dogs.map(d => [d.x, d.y]);
    for (const [x, y] of at) assert.ok(far[y * W + x] >= 6, `${L.name} has a dog ${far[y * W + x]} steps from Mimi`);
    run(g, 2.8);
    assert.deepEqual(g.dogs.map(d => [d.x, d.y, d.mv]), at.map(q => [...q, null]));
    run(g, 1);
    assert.ok(g.dogs.every(d => d.mv || d.alert > 0), `${L.name} has a dog that does not get going`);
  });
});

test('clearing the last wave wins the room', () => {
  const g = quiet(9); g.wave = LEVELS[9].waves.length - 1; g.left = 0;
  g.update(1 / 60, { dirs: [] });
  assert.equal(g.state, 'won');
});

test('a loop gathers the fish inside it', () => {
  const g = quiet(0); g.solid.clear(); Object.assign(g.mimi, { x: 4, y: 4 });
  g.treats = [{ x: 5, y: 5 }]; g.left = 2;
  walk(g, [right, right, down, down, left, left, up, up]);
  assert.deepEqual([g.treats.length, g.left], [0, 1]);
});

test('prey gets harder from room to room and from wave to wave', () => {
  const prey = L => L.waves.reduce((n, w) => n + (w.kind === 'fish' ? 0 : w.n), 0);
  LEVELS.forEach((L, i) => {
    const order = L.waves.map(w => KINDS.indexOf(w.kind));
    assert.ok(order.every((k, n) => !n || k > order[n - 1]), `${L.name} does not go from easy to hard, one kind a wave`);
    assert.ok(order.length <= 3, `${L.name} has more than three kinds`);
    assert.equal(L.treats.length > 0, order[0] === 0, `${L.name} has fish on the map but no fish wave, or the other way round`);
    if (!i) return;
    const P = LEVELS[i - 1], a = P.pace, b = L.pace;
    for (const [k, f] of [['mouse', 'walk'], ['mouse', 'run'], ['mouse', 'sense'], ['mouse', 'breath'], ['pigeon', 'speed']]) assert.ok(b[k][f] > a[k][f], `${L.name} ${k} ${f}`);
    for (const k of ['mouse', 'pigeon']) assert.ok(b[k].rest < a[k].rest, `${L.name} ${k} rest`);
    for (const k of ['frog', 'dot']) { // these come later and may skip a room
      assert.equal(!!b[k], L.waves.some(w => w.kind === k), `${L.name} ${k} pace`);
      const seen = LEVELS.slice(0, i).findLast(R => R.pace[k])?.pace[k];
      if (b[k] && seen) assert.ok(b[k].speed > seen.speed && b[k].rest < seen.rest, `${L.name} ${k}`);
    }
    const mix = R => R.waves.reduce((t, w) => t + KINDS.indexOf(w.kind), 0) / R.waves.length;
    assert.ok(i % 2 ? mix(L) === mix(P) : mix(L) > mix(P), `${L.name} has the wrong mix after ${P.name}`); // new kinds come with a new place
    assert.ok(prey(L) > prey(P), `${L.name} is no harder than ${P.name}`);
  });
});

test('only one kind of catch is out at a time, and the next comes when it is all gone', () => {
  LEVELS.forEach((L, i) => {
    const g = new Game(i, rng(11)); g.dogs = [];
    for (const w of L.waves) {
      assert.deepEqual([g.kind, g.left], [w.kind, w.n]);
      for (let n = 0; g.level.waves[g.wave] === w && g.state === 'play' && n < 5000; n++) {
        assert.ok(g.critters.every(c => c.kind === w.kind) && (w.kind === 'fish' || !g.treats.length));
        if (g.treats[0]) g.eat(g.treats[0]); else if (g.critters[0]) g.take(g.critters[0]);
        g.update(1 / 60, { dirs: [] });
      }
    }
    assert.equal(g.state, 'won');
  });
});

test('a frog leaps clear over yarn and furniture, and can be pounced on once it lands', () => {
  const g = quiet(6); g.solid.clear(); g.solid.add(5 * W + 7); Object.assign(g.mimi, { x: 5, y: 5 }); g.left = 2;
  for (const [x, y] of [[6, 4], [6, 6], [5, 4], [5, 6]]) g.solid.add(y * W + x);
  g.trail = [{ x: 8, y: 5 }];
  const c = Object.assign(g.actor(6, 5, 'frog'), { rest: 0 }); g.critters.push(c);
  g.stepFrog(c, 1 / 60);
  assert.deepEqual([c.mv.x, c.mv.y], [3, 0]);
  Object.assign(g.mimi, { x: 7, y: 5 }); c.p = .33; g.contacts();
  assert.equal(g.left, 2); // out of reach in the air
  for (let i = 0; i < 60 && c.mv; i++) g.stepFrog(c, 1 / 60);
  assert.deepEqual([c.x, c.y, c.rest > 0], [9, 5, true]);
  Object.assign(g.mimi, { x: 9, y: 5 }); g.contacts();
  assert.equal(g.left, 1);
});

test('the laser dot stays on open floor, slips past a paw on the move and is caught when it stops', () => {
  const g = quiet(4), c = Object.assign(g.actor(...g.level.mimi, 'dot'), { rest: 0, run: 0, age: 0 }); g.critters.push(c); g.left = 2;
  g.stepCritter(c, 1 / 60); assert.ok(c.mv);
  g.contacts(); assert.equal(g.left, 2);
  let stops = 0;
  for (let i = 0; i < 3000; i++) { const was = c.rest; g.stepCritter(c, 1 / 60); assert.ok(g.open(c.x, c.y)); if (c.rest > was) stops++; }
  assert.ok(stops > 5);
  for (let i = 0; i < 300 && !(c.rest > 0); i++) g.stepCritter(c, 1 / 60);
  Object.assign(g.mimi, { x: c.x, y: c.y }); g.contacts();
  assert.equal(g.left, 1);
});

test('each place brings one cleverer dog, then one dog more', () => {
  const breeds = Object.keys(DOGS), smart = L => Math.max(...L.dogs.map(([k]) => breeds.indexOf(k)));
  assert.equal(LEVELS.length, breeds.length * 2);
  LEVELS.forEach((L, i) => {
    assert.equal(smart(L), i >> 1, `${L.name} has the wrong lead dog`);
    assert.equal(L.dogs.length, 1 + i % 2, `${L.name} has the wrong number of dogs`);
  });
});

// A bare room with one dog that is ready to go, and only that dog's rules running.
const pen = (kind, x, y, mimi) => {
  const g = quiet(0); g.solid.clear(); Object.assign(g.mimi, mimi); g.freshScent();
  const d = Object.assign(g.actor(x, y, kind), { wait: 0, stun: 0, why: '', chase: DOGS[kind].chase, pant: 0, alert: 0, wary: 0 }); g.dogs.push(d);
  return [g, d];
};
const paws = (g, d, s, each) => { const seen = [[d.x, d.y]]; for (let i = 0; i < s * 60; i++) { g.time += 1 / 60; g.stepDog(d, 1 / 60); each?.(); if (d.x !== seen.at(-1)[0] || d.y !== seen.at(-1)[1]) seen.push([d.x, d.y]); } return seen; };

test('the bulldog turns only when something is in the way, and takes no notice of Mimi', () => {
  const [g, d] = pen('bulldog', 3, 0, { x: 4, y: 3 });
  const seen = paws(g, d, 40);
  assert.deepEqual(seen.slice(0, 11), Array.from({ length: 11 }, (_, y) => [3, y])); // straight past her
  let turns = 0;
  seen.slice(1, -1).forEach(([x, y], i) => {
    const [a, b] = seen[i], [e, f] = seen[i + 2];
    if (e - x === x - a && f - y === y - b) return;
    turns++; assert.ok(!g.open(2 * x - a, 2 * y - b), `turned in the open at ${x},${y}`);
  });
  assert.ok(turns > 3);
});

test('bulldogs get into the middle of their rooms instead of circling the edge', () => {
  LEVELS.forEach((L, i) => L.dogs.filter(([k]) => k === 'bulldog').forEach(([, x, y]) => {
    let edge = 0, late = 0, share = 0;
    for (let n = 1; n <= 40; n++) {
      const g = quiet(i); g.rnd = rng(n * 997); g.trail = [];
      const d = Object.assign(g.actor(x, y, 'bulldog'), { wait: 0, stun: 0, pant: 0, wary: 0 }), seen = paws(g, d, 85), end = seen.slice(100);
      late += end.length; edge += end.filter(([a, b]) => !a || !b || a === W - 1 || b === H - 1).length;
      share += new Set(seen.map(String)).size / (W * H - g.solid.size) / 40;
    }
    assert.ok(edge / late <= .65, `${L.name}: ${Math.round(100 * edge / late)}% of the time on the edge`);
    assert.ok(share >= .5, `${L.name}: only ${Math.round(100 * share)}% of the floor`);
  }));
});

test('the puppy charges to the end of the line where it saw Mimi, then has to catch its breath', () => {
  const [g, d] = pen('puppy', 2, 5, { x: 6, y: 5 }); g.solid.add(5 * W + 11);
  g.stepDog(d, 1 / 60);
  assert.ok(d.alert > 0 && !d.mv); // a warning first
  assert.ok(g.events.some(e => e.type === 'spot'));
  Object.assign(g.mimi, { x: 6, y: 9 }); // she steps out of the way, and it runs on past
  const seen = paws(g, d, 2.5);
  assert.deepEqual(seen, [2, 3, 4, 5, 6, 7, 8, 9, 10].map(x => [x, 5]));
  assert.ok(d.pant > 0);
});

test('the puppy does not see Mimi round a corner, past furniture, too far off or in a box', () => {
  for (const [mimi, change] of [[{ x: 8, y: 6 }], [{ x: 8, y: 5 }, g => g.solid.add(5 * W + 5)], [{ x: 10, y: 5 }], [{ x: 8, y: 5 }, g => { g.hidden = true; }]]) {
    const [g, d] = pen('puppy', 2, 5, mimi); change?.(g);
    g.stepDog(d, 1 / 60);
    assert.ok(!d.charging && d.mv);
  }
});

test('the puppy goes for the yarn even when it can see Mimi', () => {
  const [g, d] = pen('puppy', 5, 7, { x: 9, y: 7 });
  g.trail = [[5, 5], [6, 5], [7, 5], [8, 5], [9, 5], [9, 6], [9, 7]].map(([x, y]) => ({ x, y })); g.laying = true;
  paws(g, d, 1.5);
  assert.equal(d.why, 'chew');
});

test('the dachshund walks the path Mimi took, and loses it when she swishes', () => {
  const [g, d] = pen('dachshund', 1, 0, { x: 1, y: 1 }), path = [right, right, right, down, down, left, left, down, down, right, right, right];
  g.dogs = []; walk(g, path, false); g.dogs = [d];
  const tiles = path.reduce((l, v) => [...l, [l.at(-1)[0] + v.x, l.at(-1)[1] + v.y]], [[1, 1]]);
  assert.deepEqual(paws(g, d, 5), [[1, 0], ...tiles]); // no short cuts
  Object.assign(d, { x: 3, y: 1, mv: null, nose: null });
  g.stepDog(d, 1 / 60); assert.ok(d.nose);
  g.swish = 0; g.update(1 / 60, { dirs: [], swish: true }); Object.assign(d, { stun: 0, mv: null, x: 3, y: 1 });
  g.stepDog(d, 1 / 60); assert.equal(d.nose, undefined);
});

test('the dachshund leaves out a loop in the path', () => {
  const [g, d] = pen('dachshund', 1, 4, { x: 2, y: 4 });
  g.dogs = []; walk(g, [right, right, right, up, up, left, left, down, down, down, down], false); g.dogs = [d]; // round and back over 3,4
  assert.deepEqual(paws(g, d, 4), [[1, 4], [2, 4], [3, 4], [3, 5], [3, 6]]);
});

test('the scent fades, but not under Mimi herself', () => {
  const g = quiet(0); g.solid.clear(); Object.assign(g.mimi, { x: 1, y: 1 }); g.freshScent();
  walk(g, [right, right, right], false);
  assert.equal(g.path.length, 4);
  run(g, 10.5);
  assert.deepEqual(g.path.map(t => [t.x, t.y]), [[4, 1]]);
});

test('the shepherd takes a shortest way round, and rests between chases', () => {
  const [g, d] = pen('shepherd', 1, 5, { x: 9, y: 5 });
  for (const y of [3, 4, 5, 6]) g.solid.add(y * W + 5);
  const far = g.distances(9, 5)[5 * W + 1], seen = paws(g, d, 5);
  assert.deepEqual(seen.at(-1), [9, 5]);
  assert.equal(seen.length - 1, far);
  const [h, e] = pen('shepherd', 0, 0, { x: 12, y: 10 }), { chase, rest: pause } = DOGS.shepherd; let rest = 0;
  paws(h, e, 3 * (chase + pause), () => { if (e.pant > 0) rest++; if (e.x + e.y > 18) Object.assign(h.mimi, { x: 0, y: 0 }); else if (e.x + e.y < 4) Object.assign(h.mimi, { x: 12, y: 10 }); });
  assert.ok(Math.abs(rest / 60 - 3 * pause) < 1, `rested ${rest / 60} s in three rounds`);
});

test('the collie runs to where Mimi is going, and over her yarn without snapping it', () => {
  const [g, d] = pen('collie', 6, 9, { x: 2, y: 1 }); g.mimi.dir = right;
  assert.deepEqual(g.herd(d, Object.values(DIRS), DOGS.collie), up); // four tiles in front of her is straight up
  g.trail = [2, 3, 4, 5, 6, 7, 8].map(x => ({ x, y: 6 })); g.laying = true;
  paws(g, d, 1.6);
  assert.ok(d.y < 6);
  assert.deepEqual([g.trail.length, d.stun], [7, 0]);
});

test('stars from the five-room version move to the first room of each place, once', () => {
  const s = upgrade({ stars: { 0: 3, 1: 2 }, best: { 0: 400, 1: 90 }, muted: true });
  assert.deepEqual(s, { stars: { 0: 3, 2: 2 }, best: { 0: 400, 2: 90 }, muted: true, rooms: 10 });
  assert.equal(upgrade(s), s);
  assert.deepEqual([0, 1, 2, 3, 4].map(i => isOpen(s, i)), [true, true, true, true, false]);
});

test('a pigeon needs a loop in the air and can be walked into once it lands on open floor', () => {
  LEVELS.forEach((L, i) => { if (!L.waves.some(w => w.kind === 'pigeon')) return;
  const g = quiet(i), c = Object.assign(g.actor(6, 8, 'pigeon'), { rest: 0, age: 0 }); g.critters.push(c); g.left = 2;
  g.stepCritter(c, 1 / 60); assert.ok(c.mv);
  const over = g.pos(c); Object.assign(g.mimi, over); g.contacts();
  assert.equal(g.left, 2); // out of reach overhead
  Object.assign(g.mimi, { x: 6, y: 10 });
  let landings = 0;
  for (let i = 0; i < 6000; i++) { const flying = !!c.mv; g.stepCritter(c, 1 / 60); if (flying && !c.mv) { landings++; assert.ok(g.bare(c.x, c.y) && !g.solid.has((c.y + 1) * W + c.x)); assert.ok(c.rest > 0); } }
  assert.ok(landings > 10);
  while (c.mv || c.rest <= 0) g.stepCritter(c, 1 / 60);
  Object.assign(g.mimi, { x: c.x, y: c.y }); g.contacts();
  assert.deepEqual([g.left, g.critters.length], [1, 0]);
  });
});

test('a loop catches a pigeon flying over it', () => {
  const g = quiet(1); g.solid.clear(); Object.assign(g.mimi, { x: 4, y: 4 }); g.left = 2; g.stepCritter = () => {};
  g.critters.push(Object.assign(g.actor(3, 5, 'pigeon'), { mv: { x: 4, y: 0 }, p: .5, rest: 0, age: 0 }));
  walk(g, [right, right, down, down, left, left, up, up]);
  assert.deepEqual([g.left, g.critters.length], [1, 0]);
});

test('every how-to-play scene shows what its words promise', () => {
  const promised = [['treat'], [], ['loop'], ['trip'], ['spot'], ['swish', 'sneeze'], ['pounce'], ['heal', 'nip', 'bonk', 'hide']];
  LESSONS.forEach((lesson, i) => {
    const l = new Lesson(i), seen = {}, first = l.game;
    let longest = 0;
    for (let n = 0; n < 60 * 20 && l.game === first; n++) { for (const e of l.step(1 / 60)) (seen[e.type] ??= []).push(e); if (l.game.dogs[0]?.why === 'sneeze') seen.sneeze = true; longest = Math.max(longest, l.game.trail.length); }
    assert.notEqual(l.game, first, `${lesson.title} never ends`);
    assert.ok(!seen.hit, `${lesson.title} costs Mimi a heart`);
    if (i === 1) { assert.ok(longest > 8); assert.ok(!seen.empty && !seen.loop); } else for (const type of promised[i]) assert.ok(seen[type], `${lesson.title}: no ${type}`);
    if (i === 0) assert.equal(seen.treat.length, lesson.room.treats.length);
    if (i === 2) assert.equal(seen.loop[0].n, 2);
    if (i === 6) assert.equal(seen.pounce.length, 3);
  });
});
