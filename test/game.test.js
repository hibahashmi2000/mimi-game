import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, enclosed, DIRS, SCARE, GHOST } from '../public/src/game.js';
import { LEVELS, W, H } from '../public/src/levels.js';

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
  const c = Object.assign(g.actor(5, 5, 'fly'), { age: 0 }); g.stepCritter = () => {};
  g.critters.push(c); g.left.fly = 1;
  const d = Object.assign(g.actor(5, 5, 'bulldog'), { stun: 0, why: '', wait: 99, chase: 9, pant: 0 }); g.dogs.push(d);
  walk(g, [right, right, down, down, left, left, up, up]);
  assert.equal(g.critters.length, 0);
  assert.equal(g.left.fly, 0);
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
  const c = Object.assign(g.actor(6, 5, 'mouse'), { breath: 1.2, tired: 0, rest: 0, balk: 0, age: 0 }); g.critters.push(c); g.left.mouse = 1;
  let balked = false;
  for (let i = 0; i < 600; i++) { g.stepCritter(c, 1 / 60); balked ||= c.balk > 0; assert.ok(!g.strung(c.x + (c.mv?.x || 0), c.y + (c.mv?.y || 0))); }
  assert.ok(balked);
  g.trail.push({ x: 5, y: 5 }); // shut in on all four sides
  if (c.x === 6 && c.y === 5 && !c.mv) { g.stepCritter(c, 1 / 60); assert.equal(c.mv, null); }
});

test('a dog trips on the yarn and snaps it, then watches its step', () => {
  const g = quiet(0); g.solid.clear(); Object.assign(g.mimi, { x: 9, y: 5 });
  g.trail = [4, 5, 6, 7, 8, 9].map(x => ({ x, y: 5 })); g.laying = true;
  const d = Object.assign(g.actor(5, 4, 'bulldog'), { stun: 0, why: '', wait: 0, chase: 99, pant: 0, wary: 0, mv: down }); g.dogs.push(d);
  for (let i = 0; i < 30; i++) g.stepDog(d, 1 / 60);
  assert.equal(d.why, 'trip');
  assert.deepEqual(g.trail.map(t => t.x), [6, 7, 8, 9]);
  assert.deepEqual(g.events.find(e => e.type === 'trip').lost.map(t => t.x), [4, 5]);
  for (let i = 0; i < 400 && d.x < 7; i++) g.stepDog(d, 1 / 60);
  assert.equal(d.x, 7);
  assert.equal(g.trail.length, 4);
});

const pounced = lives => { const g = new Game(0, rng(3)); g.lives = lives; Object.assign(g.dogs[0], { x: g.mimi.x, y: g.mimi.y, asleep: false }); g.update(1 / 60, { dirs: [] }); return g; };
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
    for (const [x, y] of L.treats.flat()) { assert.ok(g.open(x, y)); assert.ok(L.map[y][W - 1 - x] === L.map[y][x], `${L.name} fish are not symmetrical at ${x},${y}`); assert.ok(L.map[y + 1]?.[x] !== '#', `${L.name} fish at ${x},${y} is hidden by a block`); }
    for (const [x, y] of L.boxes) assert.ok(g.open(x, y));
  });
});

test('the first room opens with still treats only, and its dog sleeps until the second wave', () => {
  const g = new Game(0, rng(9)), d = g.dogs[0], at = [d.x, d.y];
  assert.equal(g.critters.length, 0);
  assert.ok(g.left.treat > 0);
  for (let i = 0; i < 600; i++) g.update(1 / 60, { dirs: [] });
  assert.deepEqual([d.asleep, d.x, d.y, g.wave], [true, ...at, 0]);
  Object.assign(g.mimi, { x: d.x, y: d.y }); g.update(1 / 60, { dirs: [] });
  assert.equal(g.lives, 3); // a sleeping dog is harmless
  for (const f of [...g.treats]) g.eat(f);
  g.update(1 / 60, { dirs: [] });
  assert.deepEqual([g.wave, d.asleep, g.state], [1, false, 'play']);
});

test('clearing the last wave wins the room', () => {
  const g = quiet(4); g.wave = 2; g.left = { treat: 0, mouse: 0, fly: 0 };
  g.update(1 / 60, { dirs: [] });
  assert.equal(g.state, 'won');
});

test('a loop gathers the fish inside it', () => {
  const g = quiet(0); g.solid.clear(); Object.assign(g.mimi, { x: 4, y: 4 });
  g.treats = [{ x: 5, y: 5 }]; g.left.treat = 2;
  walk(g, [right, right, down, down, left, left, up, up]);
  assert.deepEqual([g.treats.length, g.left.treat], [0, 1]);
});

test('prey and dogs get harder from room to room and from wave to wave', () => {
  const awake = L => L.waves.map((_, n) => L.waves.slice(0, n + 1).flatMap(w => w.wake).length);
  const prey = L => L.waves.reduce((n, w) => n + w.mice + w.flies, 0);
  LEVELS.forEach((L, i) => {
    assert.equal(awake(L).at(-1), L.dogs.length, `${L.name} has a dog that never wakes`);
    const last = L.waves.at(-1), first = L.waves[0];
    assert.ok(last.mice + last.flies > first.mice + first.flies, `${L.name} does not build up`);
    if (!i) return;
    const P = LEVELS[i - 1], a = P.pace, b = L.pace;
    for (const [k, f] of [['mouse', 'walk'], ['mouse', 'run'], ['mouse', 'sense'], ['mouse', 'breath'], ['fly', 'speed'], ['dog', 'speed'], ['dog', 'sight'], ['dog', 'chase']]) assert.ok(b[k][f] > a[k][f], `${L.name} ${k} ${f}`);
    for (const k of ['mouse', 'fly', 'dog']) assert.ok(b[k].rest < a[k].rest, `${L.name} ${k} rest`);
    assert.ok(prey(L) > prey(P) && L.dogs.length >= P.dogs.length, `${L.name} is no harder than ${P.name}`);
  });
});
