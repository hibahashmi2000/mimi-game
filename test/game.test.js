import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, enclosed, DIRS } from '../public/src/game.js';
import { LEVELS, W, H } from '../public/src/levels.js';

const { up, down, left, right } = DIRS;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const quiet = i => { const g = new Game(i, rng(7)); g.dogs = []; g.critters = []; g.spawnIn = 1e9; g.goldIn = 1e9; g.fish = []; return g; };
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

test('a dog costs one life, then Mimi is safe for a moment', () => {
  const g = new Game(0, rng(3)); Object.assign(g.dogs[0], { x: g.mimi.x, y: g.mimi.y });
  for (let i = 0; i < 30; i++) g.update(1 / 60, { dirs: [] });
  assert.equal(g.lives, 2);
});

test('a golden fish restores a lost heart but never adds a fourth', () => {
  for (const [had, want] of [[2, 3], [3, 3]]) {
    const g = quiet(0); g.lives = had; g.gold = { x: g.mimi.x, y: g.mimi.y, t: 5 };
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
    for (const [x, y] of L.boxes) assert.ok(g.open(x, y));
    for (const [k, x, y] of L.knocks) assert.ok(!g.open(x, y), `${L.name} ${k} floats`);
    for (const [k, x, y] of L.decor || []) {
      assert.ok(L.blocks.some(b => b[0] === x && b[1] === y), `${L.name} ${k} floats`);
      assert.ok(!L.knocks.some(n => n[1] === x && n[2] === y), `${L.name} ${k} shares a block`);
    }
  });
});
