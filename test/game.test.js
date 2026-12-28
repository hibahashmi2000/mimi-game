import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, DIRS, SCARE, GHOST, YARN_MAX } from '../public/src/game.js';
import { LEVELS, KINDS, W, H } from '../public/src/levels.js';

const { up, down, left, right } = DIRS;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const quiet = i => { const g = new Game(i, rng(7)); g.dogs = []; g.critters = []; g.treats = []; g.spawnIn = g.bowlIn = 1e9; return g; };
const run = (g, s, input = {}) => { for (let i = 0; i < s * 60; i++) g.update(1 / 60, { dirs: [], ...input }); };
// one tap of the yarn button in a direction, then time for the row to roll out
const roll = (g, dir) => { g.mimi.dir = dir; g.update(1 / 60, { dirs: [], yarn: true }); run(g, .6); };
const empty = (i = 0, x = 4, y = 4) => { const g = quiet(i); g.solid.clear(); Object.assign(g.mimi, { x, y }); g.left = 9; return g; };
const at = g => g.balls.map(b => [b.x, b.y]);
const put = (g, ...tiles) => { for (const [x, y] of tiles) g.balls.push({ x, y, at: 0 }); };
const dog = (g, kind, x, y) => { const d = Object.assign(g.actor(x, y, kind), { asleep: false, stun: 0, why: '', wait: 0, chase: 99, pant: 0, wary: 0, dig: null }); g.dogs.push(d); return d; };
const prey = (g, kind, x, y, more = {}) => { const c = Object.assign(g.actor(x, y, kind), { breath: 1, tired: 0, balk: 0, rest: 99, run: 1, hue: 0, age: 0, ...more }); g.critters.push(c); return c; };

test('one tap rolls a row of yarn to the first thing in the way, and another rolls it back', () => {
  const g = empty(); g.solid.add(4 * W + 9);
  roll(g, right);
  assert.deepEqual(at(g), [[5, 4], [6, 4], [7, 4], [8, 4]]);
  roll(g, right);
  assert.deepEqual(at(g), []);
  assert.deepEqual([g.mimi.x, g.mimi.y], [4, 4]);
});

test('a row stops short of fish, prey on the floor and dogs, but not of a pigeon overhead', () => {
  const g = empty(0, 0, 5); g.stepCritter = g.stepDog = () => {};
  g.treats = [{ x: 3, y: 5 }]; roll(g, right); assert.equal(g.balls.length, 2);
  g.balls = []; g.treats = []; prey(g, 'mouse', 4, 5); roll(g, right); assert.equal(g.balls.length, 3);
  g.balls = []; g.critters = []; dog(g, 'bulldog', 6, 4).mv = down; roll(g, right); assert.equal(g.balls.length, 5); // it is stepping onto the sixth tile
  g.balls = []; g.dogs = []; prey(g, 'pigeon', 4, 5, { mv: { x: 4, y: 0 }, p: .2 }); roll(g, right); assert.equal(g.balls.length, 12);
});

test('yarn stops Mimi, and with a wall in front a tap does nothing', () => {
  const g = empty(0, 0, 4); roll(g, right);
  run(g, .5, { dirs: [right] });
  assert.deepEqual([g.mimi.x, g.mimi.mv], [0, null]);
  const was = g.balls.length; roll(g, left);
  assert.equal(g.balls.length, was);
  assert.ok(g.events.some(e => e.type === 'dud'));
});

test('a tap while running puts the row ahead of the step Mimi is taking', () => {
  const g = empty();
  run(g, .1, { dirs: [right] }); assert.ok(g.mimi.mv);
  g.update(1 / 60, { dirs: [right], yarn: true }); run(g, .5, { dirs: [right] });
  assert.equal(g.mimi.x, 5);
  assert.deepEqual(at(g)[0], [6, 4]);
});

test('yarn never runs out: the oldest balls come back to be used again', () => {
  const g = empty(0, 0, 0); roll(g, right);
  g.mimi.y = 2; roll(g, right);
  assert.equal(g.balls.length, YARN_MAX);
  assert.equal(g.balls.filter(b => b.y === 2).length, 12);
  assert.ok(!g.ball(1, 0) && g.ball(12, 0));
});

test('yarn alone catches nothing: Mimi has to touch her prey', () => {
  const g = empty(0, 3, 0); g.stepCritter = () => {};
  const c = prey(g, 'mouse', 1, 1); put(g, [0, 2], [1, 2], [2, 2]);
  g.solid.add(3 * W + 3); roll(g, down); // the corner is now shut off by yarn and Mimi
  assert.deepEqual([g.critters.length, g.balls.length], [1, 5]);
  run(g, .3, { dirs: [left] }); Object.assign(g.mimi, { x: 1, y: 0, mv: null }); run(g, .3, { dirs: [down] });
  assert.equal(g.critters.includes(c), false);
});

test('mice cannot get past yarn, even when scared', () => {
  const g = empty(4, 3, 5); put(g, [5, 4], [6, 4], [7, 4], [7, 5], [7, 6], [6, 6], [5, 6]);
  const c = prey(g, 'mouse', 6, 5, { rest: 0 });
  let balked = false;
  for (let i = 0; i < 600; i++) { g.stepCritter(c, 1 / 60); balked ||= c.balk > 0; assert.ok(!g.ball(c.x + (c.mv?.x || 0), c.y + (c.mv?.y || 0))); }
  assert.ok(balked);
});

test('yarn is a wall to the bulldog, while the dachshund goes round or tears through, whichever is quicker', () => {
  const cross = (kind, wall) => {
    const g = empty(4, 9, 5); g.mimi.dir = right; put(g, ...wall); const d = dog(g, kind, 5, 5);
    for (let i = 0; i < 1200 && d.x < 8; i++) { const was = g.balls.length; g.stepDog(d, 1 / 60); assert.ok(!g.ball(d.x, d.y)); assert.ok(was - g.balls.length <= 1); }
    assert.equal(d.x, 8);
    return wall.length - g.balls.length;
  };
  const one = [[7, 5]], row = [3, 4, 5, 6, 7].map(y => [7, y]), whole = Array.from({ length: H }, (_, y) => [7, y]);
  assert.equal(cross('bulldog', one), 0);
  assert.equal(cross('bulldog', row), 0);
  assert.equal(cross('dachshund', one), 0);
  assert.equal(cross('dachshund', row), 1);
  assert.equal(cross('dachshund', whole), 1);
});

test('a bulldog shut off by yarn wanders on its own side, and sits still when boxed in', () => {
  const g = empty(4, 9, 5), d = dog(g, 'bulldog', 5, 5), seen = new Set(); put(g, ...Array.from({ length: H }, (_, y) => [7, y]));
  for (let i = 0; i < 3600; i++) { g.stepDog(d, 1 / 60); assert.ok(d.x < 7); seen.add(d.y * W + d.x); }
  assert.ok(seen.size > 8); assert.equal(g.balls.length, H);
  Object.assign(d, { x: 0, y: 0, mv: null, p: 0 }); g.balls = []; put(g, [1, 0], [0, 1]);
  for (let i = 0; i < 600; i++) g.stepDog(d, 1 / 60);
  assert.deepEqual([d.x, d.y, g.balls.length], [0, 0, 2]);
});

test('the puppy leaves Mimi for the nearest ball and sits down to chew it', () => {
  const g = empty(3, 9, 5), d = dog(g, 'puppy', 6, 5); put(g, [4, 5]);
  for (let i = 0; i < 120 && !d.stun; i++) g.stepDog(d, 1 / 60);
  assert.deepEqual([d.x, d.why, g.balls.length], [5, 'chew', 0]);
});

test('the dachshund and the puppy run for a while, then stop to pant, at every pace', () => {
  LEVELS.forEach((L, i) => {
    const g = quiet(i), { chase, rest } = L.pace.dog, d = dog(g, i % 2 ? 'puppy' : 'dachshund', ...L.dogs[0].slice(1)), spells = []; d.chase = chase;
    for (let n = 0, was = null; n < 60 * 40; n++) {
      const { x, y, p } = d; g.stepDog(d, 1 / 60);
      const still = d.pant > 0; if (still && was) assert.deepEqual([d.x, d.y, d.p, d.mv], [x, y, p, null]);
      if (still !== was) spells.push([still, 0]); spells.at(-1)[1] += 1 / 60; was = still;
    }
    assert.ok(spells.length > 5, `${L.name} dog never rests`);
    for (const [still, s] of spells.slice(0, -1)) assert.ok(Math.abs(s - (still ? rest : chase)) < .6, `${L.name} ${still ? 'rest' : 'run'} of ${s}`);
  });
});

test('the bulldog never rests', () => {
  LEVELS.forEach((L, i) => {
    const g = quiet(i), d = dog(g, 'bulldog', ...L.dogs[0].slice(1)); d.chase = L.pace.dog.chase;
    for (let n = 0; n < 60 * 40; n++) { g.stepDog(d, 1 / 60); assert.equal(d.pant, 0); }
  });
});

test('nothing new turns up where yarn shuts Mimi out', () => {
  const g = empty(0, 6, 5); put(g, ...Array.from({ length: W }, (_, x) => [x, 3]));
  for (let i = 0; i < 300; i++) assert.ok(g.freeTile().y > 3);
});

const pounced = lives => { const g = new Game(0, rng(3)); g.lives = lives; Object.assign(g.dogs[0], { x: g.mimi.x, y: g.mimi.y, asleep: false }); g.update(1 / 60, { dirs: [] }); return g; };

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
    for (const [x, y] of L.treats) { assert.ok(g.open(x, y)); assert.ok(L.map[y][W - 1 - x] === L.map[y][x], `${L.name} fish are not symmetrical at ${x},${y}`); assert.ok(L.map[y + 1]?.[x] !== '#', `${L.name} fish at ${x},${y} is hidden by a block`); }
    for (const [x, y] of L.boxes) assert.ok(g.open(x, y));
  });
});

test('the first room opens with still treats only, and its dog sleeps until the second wave', () => {
  const g = new Game(0, rng(9)), d = g.dogs[0], at = [d.x, d.y];
  assert.equal(g.critters.length, 0);
  assert.deepEqual([g.kind, g.left], ['fish', g.treats.length]);
  for (let i = 0; i < 600; i++) g.update(1 / 60, { dirs: [] });
  assert.deepEqual([d.asleep, d.x, d.y, g.wave], [true, ...at, 0]);
  Object.assign(g.mimi, { x: d.x, y: d.y }); g.update(1 / 60, { dirs: [] });
  assert.equal(g.lives, 3); // a sleeping dog is harmless
  for (const f of [...g.treats]) g.eat(f);
  g.update(1 / 60, { dirs: [] });
  assert.deepEqual([g.wave, d.asleep, g.state], [1, false, 'play']);
});

test('clearing the last wave wins the room', () => {
  const g = quiet(4); g.wave = LEVELS[4].waves.length - 1; g.left = 0;
  g.update(1 / 60, { dirs: [] });
  assert.equal(g.state, 'won');
});

test('prey and dogs get harder from room to room and from wave to wave', () => {
  const awake = L => L.waves.map((_, n) => L.waves.slice(0, n + 1).flatMap(w => w.wake).length);
  const prey = L => L.waves.reduce((n, w) => n + (w.kind === 'fish' ? 0 : w.n), 0);
  LEVELS.forEach((L, i) => {
    assert.equal(awake(L).at(-1), L.dogs.length, `${L.name} has a dog that never wakes`);
    const order = L.waves.map(w => KINDS.indexOf(w.kind));
    assert.ok(order.every((k, n) => !n || k > order[n - 1]), `${L.name} does not go from easy to hard, one kind a wave`);
    assert.ok(order.length <= 3, `${L.name} has more than three kinds`);
    assert.equal(L.treats.length > 0, order[0] === 0, `${L.name} has fish on the map but no fish wave, or the other way round`);
    if (!i) return;
    const P = LEVELS[i - 1], a = P.pace, b = L.pace;
    for (const [k, f] of [['mouse', 'walk'], ['mouse', 'run'], ['mouse', 'sense'], ['mouse', 'breath'], ['pigeon', 'speed'], ['dog', 'speed'], ['dog', 'sight'], ['dog', 'chase']]) assert.ok(b[k][f] > a[k][f], `${L.name} ${k} ${f}`);
    for (const k of ['mouse', 'pigeon', 'dog']) assert.ok(b[k].rest < a[k].rest, `${L.name} ${k} rest`);
    for (const k of ['frog', 'dot']) { // these come later and may skip a room
      assert.equal(!!b[k], L.waves.some(w => w.kind === k), `${L.name} ${k} pace`);
      const seen = LEVELS.slice(0, i).findLast(R => R.pace[k])?.pace[k];
      if (b[k] && seen) assert.ok(b[k].speed > seen.speed && b[k].rest < seen.rest, `${L.name} ${k}`);
    }
    const mix = R => R.waves.reduce((t, w) => t + KINDS.indexOf(w.kind), 0) / R.waves.length;
    assert.ok(mix(L) > mix(P), `${L.name} has an easier mix than ${P.name}`);
    assert.ok(prey(L) > prey(P) && L.dogs.length >= P.dogs.length, `${L.name} is no harder than ${P.name}`);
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
  const g = quiet(3); g.solid.clear(); g.solid.add(5 * W + 7); Object.assign(g.mimi, { x: 5, y: 5 }); g.left = 2;
  for (const [x, y] of [[6, 4], [6, 6], [5, 4], [5, 6]]) g.solid.add(y * W + x);
  put(g, [8, 5]);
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
  const g = quiet(2), c = Object.assign(g.actor(...g.level.mimi, 'dot'), { rest: 0, run: 0, age: 0 }); g.critters.push(c); g.left = 2;
  g.stepCritter(c, 1 / 60); assert.ok(c.mv);
  g.contacts(); assert.equal(g.left, 2);
  let stops = 0;
  for (let i = 0; i < 3000; i++) { const was = c.rest; g.stepCritter(c, 1 / 60); assert.ok(g.open(c.x, c.y)); if (c.rest > was) stops++; }
  assert.ok(stops > 5);
  for (let i = 0; i < 300 && !(c.rest > 0); i++) g.stepCritter(c, 1 / 60);
  Object.assign(g.mimi, { x: c.x, y: c.y }); g.contacts();
  assert.equal(g.left, 1);
});

test('a pigeon is out of reach in the air and can be walked into once it lands on open floor', () => {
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

test('a frog that comes down on yarn leaps straight on, and one fenced in goes over the top', () => {
  const g = empty(3, 12, 10), c = prey(g, 'frog', 3, 5, { mv: { x: 2, y: 0 }, p: .99 }); put(g, [5, 5]);
  g.stepFrog(c, 1 / 60); assert.deepEqual([c.x, c.rest], [5, 0]);
  g.stepFrog(c, 1 / 60); assert.ok(c.mv && !g.ball(c.x + c.mv.x, c.y + c.mv.y));
  Object.assign(c, { x: 5, y: 5, mv: null, p: 0, rest: 0, idle: 0 }); g.balls = []; put(g, [4, 5], [6, 5], [5, 4], [5, 6]);
  g.stepFrog(c, 1 / 60); assert.equal(Math.hypot(c.mv.x, c.mv.y), 2);
});

test('the laser dot slips between balls but never stops under one', () => {
  const g = empty(2, 0, 10), c = prey(g, 'dot', 6, 5, { rest: 0, run: 0 }); let under = 0;
  put(g, ...Array.from({ length: H }, (_, y) => [6 + y % 2, y]));
  for (let i = 0; i < 4000; i++) { g.stepCritter(c, 1 / 60); if (g.ball(c.x, c.y)) { under++; assert.ok(!(c.rest > 0)); } }
  assert.ok(under > 20);
});

// Random play: whatever is tapped, nobody ends up standing in a ball and Mimi is never stuck.
test('yarn never lands on anyone, in any room', () => {
  LEVELS.forEach((L, i) => {
    const rnd = rng(21 + i), g = new Game(i, rnd); let dirs = [];
    for (const d of g.dogs) d.asleep = false;
    for (let n = 0; n < 12000; n++) {
      if (rnd() < .06) dirs = [Object.values(DIRS)[Math.floor(rnd() * 4)]];
      g.lives = 3; g.left = Math.max(g.left, 1); if (!g.critters.length) g.toSpawn = Math.max(g.toSpawn, 1);
      g.update(1 / 60, { dirs, yarn: rnd() < .04 });
      assert.ok(g.balls.length <= YARN_MAX && new Set(g.balls.map(b => b.y * W + b.x)).size === g.balls.length);
      for (const e of [g.mimi, ...g.dogs, ...g.critters.filter(c => c.kind === 'mouse')]) assert.ok(!g.ball(e.x, e.y) && !(e.mv && g.ball(e.x + e.mv.x, e.y + e.mv.y)), `${L.name} ${e.kind} in yarn`);
    }
  });
});
