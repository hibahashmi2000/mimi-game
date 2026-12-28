import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, DIRS, SCARE, GHOST, TURN, SAT, MIMI_SPEED } from '../public/src/game.js';
import { LEVELS, KINDS, STILL, PACE, DOGS, W, H } from '../public/src/levels.js';
import { LESSONS, Lesson } from '../public/src/lessons.js';
import { upgrade, isOpen } from '../public/src/save.js';
import { TUNES, band, chord } from '../public/src/music.js';
import { CATCH } from '../public/src/audio.js';

const { up, down, left, right } = DIRS;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const quiet = i => { const g = new Game(i, rng(7)); g.dogs = []; g.critters = []; g.treats = []; g.balls = []; g.spawnIn = g.bowlIn = 1e9; return g; };
const walk = (g, path) => { for (const v of path) { const m = g.mimi, to = [m.x + v.x, m.y + v.y]; for (let i = 0; i < 60 && (m.x !== to[0] || m.y !== to[1] || m.mv); i++) g.update(1 / 60, { dirs: m.mv ? [] : [v] }); } };

const packed = L => L.yarn.length > 40; // Mimi has to clear her way through these rooms
const run = (g, s, input = {}) => { for (let i = 0; i < s * 60; i++) g.update(1 / 60, { dirs: [], ...input }); };
// one tap of the yarn button in a direction, then time for the row to roll out
const roll = (g, dir) => { g.mimi.dir = dir; g.update(1 / 60, { dirs: [], yarn: true }); run(g, .6); };
const empty = (i = 0, x = 4, y = 4) => { const g = quiet(i); g.solid.clear(); Object.assign(g.mimi, { x, y }); g.left = 9; return g; };
const at = g => g.balls.map(b => [b.x, b.y]);
const put = (g, ...tiles) => { for (const [x, y] of tiles) g.balls.push({ x, y, at: 0 }); };
const dog = (g, kind, x, y) => { const d = Object.assign(g.actor(x, y, kind), { wait: 0, stun: 0, why: '', chase: 99, pant: 0, alert: 0, wary: 0, dig: null, hop: null }); g.dogs.push(d); return d; };
const prey = (g, kind, x, y, more = {}) => { const c = Object.assign(g.actor(x, y, kind), { balk: 0, rest: 99, due: 99, gone: 0, hue: 0, ...more }); g.critters.push(c); return c; };

const pounced = lives => { const g = new Game(0, rng(3)); g.lives = lives; Object.assign(g.dogs[0], { x: g.mimi.x, y: g.mimi.y, wait: 0 }); g.update(1 / 60, { dirs: [] }); return g; };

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
    const g = new Game(i, rng(5)), yarn = g.balls;
    for (const balls of packed(L) ? [[]] : [yarn, []]) { // with the yarn it starts with, unless that is there to be cleared, and once it is gone
      g.balls = balls;
      const d = g.distances(...L.mimi, new Set(balls.map(b => b.y * W + b.x)));
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g.clear(x, y)) {
        assert.ok(d[y * W + x] >= 0, `${L.name} ${x},${y} is cut off`);
        assert.ok(Object.values(DIRS).filter(v => g.clear(x + v.x, y + v.y)).length > 1, `${L.name} ${x},${y} is a dead end`);
      }
    }
    for (const [x, y] of L.yarn) { assert.ok(L.map[y][W - 1 - x] === 'o', `${L.name} yarn is not symmetrical at ${x},${y}`); assert.ok(!'#H'.includes(L.map[y + 1]?.[x] ?? ' '), `${L.name} yarn at ${x},${y} is hidden by furniture`); }
    assert.ok(L.map.length === H && L.map.every(r => r.length === W), `${L.name} is off the grid`);
    for (const [x, y] of L.blocks) assert.ok(L.map[y][W - 1 - x] === '#', `${L.name} is not symmetrical at ${x},${y}`);
    for (const [, x, y] of L.dogs) assert.ok(g.open(x, y));
    for (const [x, y] of L.treats) { assert.ok(g.open(x, y)); assert.ok(L.map[y][W - 1 - x] === L.map[y][x], `${L.name} fish are not symmetrical at ${x},${y}`); assert.ok(!'#H'.includes(L.map[y + 1]?.[x] ?? ' '), `${L.name} fish at ${x},${y} is hidden by furniture`); }
    assert.deepEqual([L.hero.w, L.hero.h], [3, 3], `${L.name} centrepiece`);
    for (const [x, y] of L.boxes) assert.ok(g.open(x, y));
  });
});

test('every room is kept open and starts with some yarn, except the party rooms, which are full of furniture', () => {
  LEVELS.forEach(L => {
    const airy = L.theme !== 'party';
    assert.equal(L.blocks.length <= 11, airy, `${L.name} has ${L.blocks.length} blocks`);
    assert.equal(L.yarn.length > 0, airy, `${L.name} starts with ${L.yarn.length} balls`);
  });
});

test('the yarn a room starts with lies there from the first moment, and one tap rolls a row of it back', () => {
  const g = new Game(0, rng(7)); g.dogs = []; g.critters = []; g.treats = [];
  assert.deepEqual(at(g), LEVELS[0].yarn);
  Object.assign(g.mimi, { x: 5, y: 7 }); const was = g.balls.length;
  roll(g, left); // two balls lie to her left
  assert.equal(g.balls.length, was - 2); assert.ok(!g.ball(4, 7) && !g.ball(3, 7));
});

test('Bedroom 2 and Garden 2 are packed with yarn: Mimi starts shut in, and one tap opens a way out', () => {
  assert.deepEqual(LEVELS.filter(packed).map(L => L.name), ['Bedroom 2', 'Garden 2']);
  LEVELS.forEach((L, i) => { if (!packed(L)) return;
    const ways = g => Object.values(DIRS).filter(v => g.clear(g.mimi.x + v.x, g.mimi.y + v.y)), fresh = () => { const g = new Game(i, rng(7)); g.dogs = []; g.critters = []; g.spawnIn = 1e9; return g; };
    for (const v of [up, left, right]) {
      const g = fresh(); assert.equal(ways(g).length, 0, `${L.name} lets Mimi out`);
      roll(g, v); assert.deepEqual(ways(g), [v]);
    }
  });
});

test('a still catch scores 5 and prey 10', () => {
  const g = quiet(0), { x, y } = g.mimi; g.left = 9;
  g.treats = [{ x, y, kind: 'bell' }]; g.update(1 / 60, { dirs: [] }); assert.equal(g.score, 5);
  prey(g, 'mouse', x, y); g.update(1 / 60, { dirs: [] }); assert.equal(g.score, 15);
});

test('every dog gets going at once, but starts well away from Mimi', () => {
  LEVELS.forEach((L, i) => {
    const g = new Game(i, rng(9)), far = g.distances(...L.mimi);
    for (const { x, y } of g.dogs) assert.ok(far[y * W + x] >= 6, `${L.name} has a dog ${far[y * W + x]} steps from Mimi`);
    run(g, .1);
    assert.ok(g.dogs.every(d => d.mv || d.alert > 0), `${L.name} has a dog that does not get going`);
  });
});

test('clearing the last wave wins the room', () => {
  const g = quiet(9); g.wave = LEVELS[9].waves.length - 1; g.left = 0;
  g.update(1 / 60, { dirs: [] });
  assert.equal(g.state, 'won');
});

test('there is more prey from room to room, of harder kinds, and each kind has one pace everywhere', () => {
  const prey = L => L.waves.reduce((n, w) => n + (STILL.includes(w.kind) ? 0 : w.n), 0);
  LEVELS.forEach((L, i) => {
    const order = L.waves.map(w => KINDS.indexOf(w.kind));
    assert.ok(order.every((k, n) => k >= 0 && (!n || k > order[n - 1])), `${L.name} does not go from easy to hard, one kind a wave`);
    assert.ok(order.length <= 3, `${L.name} has more than three kinds`);
    assert.equal(L.treats.length > 0, STILL.includes(L.waves[0].kind), `${L.name} has still catches on the map but no wave of them, or the other way round`);
    assert.ok(L.waves.every(w => STILL.includes(w.kind) || PACE[w.kind]), `${L.name} has prey without a pace`);
    if (!i) return;
    const P = LEVELS[i - 1];
    const mix = R => R.waves.reduce((t, w) => t + KINDS.indexOf(w.kind), 0) / R.waves.length;
    assert.ok(i % 2 ? mix(L) === mix(P) : mix(L) > mix(P), `${L.name} has the wrong mix after ${P.name}`); // new kinds come with a new place
    assert.ok(prey(L) > prey(P), `${L.name} is no harder than ${P.name}`);
  });
  assert.deepEqual(new Set(LEVELS.flatMap(L => L.waves.map(w => w.kind))), new Set(KINDS));
});

test('only one kind of catch is out at a time, and the next comes when it is all gone', () => {
  LEVELS.forEach((L, i) => {
    const g = new Game(i, rng(11)); g.dogs = [];
    for (const w of L.waves) {
      assert.deepEqual([g.kind, g.left], [w.kind, w.n]);
      for (let n = 0; g.level.waves[g.wave] === w && g.state === 'play' && n < 5000; n++) {
        assert.ok(g.critters.every(c => c.kind === w.kind) && g.treats.every(t => t.kind === w.kind));
        if (g.treats[0]) g.eat(g.treats[0]); else if (g.critters[0]) g.take(g.critters[0]);
        g.update(1 / 60, { dirs: [] });
      }
    }
    assert.equal(g.state, 'won');
  });
});

test('still catches come in three colours, the same on the left as on the right', () => {
  LEVELS.forEach((L, i) => {
    const { treats } = new Game(i, rng(3)); if (!treats.length) return;
    assert.equal(new Set(treats.map(t => t.hue)).size, 3, L.name);
    for (const t of treats) assert.equal(treats.find(o => o.x === W - 1 - t.x && o.y === t.y).hue, t.hue, L.name);
  });
});

test('the laser dot holds still, then turns up on open floor in plain sight, away from Mimi', () => {
  LEVELS.forEach((L, i) => { if (!L.waves.some(w => w.kind === 'dot')) return;
    const g = new Game(i, rng(7)), c = prey(g, 'dot', 6, 9, { rest: PACE.dot.rest }); g.balls = g.balls.filter(b => b.x !== 6 || b.y !== 9);
    let jumps = 0, held = 0;
    for (let n = 0; n < 6000; n++) {
      const was = [c.x, c.y].join(), gone = c.gone > 0; g.stepCritter(c, 1 / 60);
      if (!gone) { held += 1 / 60; assert.equal([c.x, c.y].join(), was); continue; }
      if (c.gone > 0) continue;
      assert.ok(jumps < 1 || Math.abs(held - PACE.dot.rest) < .1, `held still for ${held}`);
      jumps++; held = 0; assert.ok(g.plain(c.x, c.y) && g.gap(c, g.mimi) >= 3);
    }
    assert.ok(jumps > 25);
  });
});

test('the laser dot is caught while it is there, not while it is gone', () => {
  const g = empty(), c = prey(g, 'dot', 4, 4, { gone: .1 });
  g.contacts(); assert.equal(g.left, 9);
  c.gone = 0; g.contacts(); assert.equal(g.left, 8);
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
      const g = quiet(i); g.rnd = rng(n * 997); if (!packed(L)) g.balls = L.yarn.map(([x, y]) => ({ x, y, at: 0 }));
      const d = Object.assign(g.actor(x, y, 'bulldog'), { wait: 0, stun: 0, pant: 0, wary: 0 }), seen = paws(g, d, 85), end = seen.slice(100);
      late += end.length; edge += end.filter(([a, b]) => !a || !b || a === W - 1 || b === H - 1).length;
      share += new Set(seen.map(String)).size / (W * H - g.solid.size - g.balls.length) / 40;
    }
    assert.ok(edge / late <= .65, `${L.name}: ${Math.round(100 * edge / late)}% of the time on the edge`);
    assert.ok(share >= .5, `${L.name}: only ${Math.round(100 * share)}% of the floor`);
  }));
});

test('the puppy charges to the end of the line where it saw Mimi, then goes on without a rest', () => {
  const [g, d] = pen('puppy', 2, 5, { x: 6, y: 5 }); g.solid.add(5 * W + 11);
  g.stepDog(d, 1 / 60);
  assert.ok(d.alert > 0 && !d.mv); // a warning first
  assert.ok(g.events.some(e => e.type === 'spot'));
  Object.assign(g.mimi, { x: 6, y: 9 }); // she steps out of the way, and it runs on past
  const seen = paws(g, d, 2.5);
  assert.deepEqual(seen.slice(0, 9), [2, 3, 4, 5, 6, 7, 8, 9, 10].map(x => [x, 5]));
  assert.ok(!d.charging && !d.pant && d.mv);
  // blocked right where it sees her another way, it barks and is off again
  const [h, e] = pen('puppy', 10, 5, { x: 10, y: 9 }); h.solid.add(5 * W + 11); Object.assign(e, { dir: right, charging: true });
  h.stepDog(e, 1 / 60);
  assert.ok(e.charging && e.alert > 0 && e.dir === down);
});

test('the puppy does not see Mimi round a corner, past furniture, too far off or in a box', () => {
  for (const [mimi, change] of [[{ x: 8, y: 6 }], [{ x: 8, y: 5 }, g => g.solid.add(5 * W + 5)], [{ x: 10, y: 5 }], [{ x: 8, y: 5 }, g => { g.hidden = true; }]]) {
    const [g, d] = pen('puppy', 2, 5, mimi); change?.(g);
    g.stepDog(d, 1 / 60);
    assert.ok(!d.charging && d.mv);
  }
});

test('the dachshund walks the path Mimi took, and loses it when she swishes', () => {
  const [g, d] = pen('dachshund', 1, 0, { x: 1, y: 1 }), path = [right, right, right, down, down, left, left, down, down, right, right, right];
  g.dogs = []; walk(g, path); g.dogs = [d];
  const tiles = path.reduce((l, v) => [...l, [l.at(-1)[0] + v.x, l.at(-1)[1] + v.y]], [[1, 1]]);
  assert.deepEqual(paws(g, d, 5), [[1, 0], ...tiles]); // no short cuts
  Object.assign(d, { x: 3, y: 1, mv: null, nose: null });
  g.stepDog(d, 1 / 60); assert.ok(d.nose);
  g.swish = 0; g.update(1 / 60, { dirs: [], swish: true }); Object.assign(d, { stun: 0, mv: null, x: 3, y: 1 });
  g.stepDog(d, 1 / 60); assert.equal(d.nose, undefined);
});

test('the dachshund leaves out a loop in the path', () => {
  const [g, d] = pen('dachshund', 1, 4, { x: 2, y: 4 });
  g.dogs = []; walk(g, [right, right, right, up, up, left, left, down, down, down, down]); g.dogs = [d]; // round and back over 3,4
  assert.deepEqual(paws(g, d, 4), [[1, 4], [2, 4], [3, 4], [3, 5], [3, 6]]);
});

test('the scent fades, but not under Mimi herself', () => {
  const g = quiet(0); g.solid.clear(); Object.assign(g.mimi, { x: 1, y: 1 }); g.freshScent();
  walk(g, [right, right, right]);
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
  g.balls = []; g.dogs = []; const c = prey(g, 'pigeon', 4, 5, { mv: { x: 2, y: 0 }, p: .2, fly: true }); roll(g, right); assert.equal(g.balls.length, 12);
  g.balls = []; c.fly = false; roll(g, right); assert.equal(g.balls.length, 3); // on foot it is in the way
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

test('a wind-up chick keeps to its line, turns only when something is in the way, and never notices Mimi', () => {
  const trail = near => { const g = empty(0, ...near), c = prey(g, 'chick', 2, 5, { rest: 0, dir: right }); put(g, [9, 5]); g.contacts = () => {}; const t = []; for (let i = 0; i < 1500; i++) { g.stepCritter(c, 1 / 60); t.push([c.x, c.y].join()); assert.ok(!g.ball(c.x, c.y)); } return t; };
  const far = trail([12, 10]);
  assert.deepEqual([...new Set(far)].slice(0, 7), ['2,5', '3,5', '4,5', '5,5', '6,5', '7,5', '8,5']);
  assert.deepEqual(trail([4, 6]), far);
});

test('a pigeon flutters over one ball or block when it is due, but never over two', () => {
  const shut = (wide, block) => { // a wall across the room, one or two tiles thick
    const g = empty(0, 12, 0), c = prey(g, 'pigeon', 2, 5, { rest: 0, due: 0 });
    for (let y = 0; y < H; y++) for (let x = 5; x < 5 + wide; x++) if (block) g.solid.add(y * W + x); else put(g, [x, y]);
    let over = false;
    for (let i = 0; i < 6000; i++) { g.stepCritter(c, 1 / 60); assert.ok(c.fly || g.clear(c.x, c.y)); over ||= c.x > 5; }
    return over;
  };
  for (const block of [false, true]) assert.deepEqual([shut(1, block), shut(2, block)], [true, false]);
});

test('a pigeon stays on foot until it is due, minds yarn on its landing spot, and is out of reach only in the air', () => {
  const g = empty(0, 5, 5), c = prey(g, 'pigeon', 4, 5, { rest: 0, due: 1 }); put(g, [5, 5], [4, 4], [4, 6], [3, 5]);
  g.stepCritter(c, .5); assert.ok(!c.mv);
  for (let i = 0; i < 60 && !c.fly; i++) g.stepCritter(c, 1 / 60);
  assert.ok(c.fly); Object.assign(g.mimi, g.pos(c)); g.contacts(); assert.equal(g.left, 9);
  const to = { x: c.x + c.mv.x, y: c.y + c.mv.y }; put(g, [to.x, to.y]);
  for (let i = 0; i < 200 && (c.fly || g.ball(c.x, c.y)); i++) g.stepCritter(c, 1 / 60);
  assert.ok(g.clear(c.x, c.y) && !c.fly);
  Object.assign(g.mimi, g.pos(c)); g.contacts(); assert.equal(g.left, 8);
});

test('pigeons in every room land and peck only in plain sight', () => {
  LEVELS.forEach((L, i) => { if (!L.waves.some(w => w.kind === 'pigeon')) return;
    const g = new Game(i, rng(5)), at = g.freeTile(5), c = prey(g, 'pigeon', at.x, at.y, { rest: 0, due: 0 }); let landings = 0;
    for (let n = 0; n < 20000; n++) { const { fly } = c; g.stepCritter(c, 1 / 60); if (fly && !c.fly) landings++; if (!c.mv && c.rest > 0) assert.ok(g.plain(c.x, c.y), L.name); }
    assert.ok(landings > 5 || packed(L), `${L.name}: ${landings} landings`);
  });
});

// how far prey gets from a Mimi who stays right behind it, in tiles a second
const flight = kind => { const g = empty(9, 0, 5), c = prey(g, kind, 1, 5, { rest: 0 }); for (let x = 0; x < W; x++) for (const y of [4, 6]) g.solid.add(y * W + x); let t = 0; for (; c.x < 11 && t < 20; t += 1 / 240) { g.mimi.x = c.x - 1; g.stepCritter(c, 1 / 240); } return 10 / t; };

test('a scared frog is faster than a chick and slower than Mimi, and a mouse is exactly as fast as she is', () => {
  assert.ok(flight('frog') > PACE.chick.speed * 1.5 && flight('frog') < MIMI_SPEED * .9, `${flight('frog')}`);
  assert.ok(Math.abs(flight('mouse') - MIMI_SPEED) < .1, `${flight('mouse')}`);
});

test('a frog sits calmly until Mimi is near, and cannot get past yarn', () => {
  const g = empty(6, 12, 10), c = prey(g, 'frog', 2, 2, { rest: 0 }); let hops = 0;
  for (let i = 0; i < 600; i++) { const was = c.mv; g.stepCritter(c, 1 / 60); if (!was && c.mv) hops++; }
  assert.ok(hops >= 3 && hops <= 9, `${hops} lazy hops in ten seconds`);
  Object.assign(c, { x: 2, y: 2, mv: null, p: 0, rest: 9, lazy: true }); Object.assign(g.mimi, { x: 1, y: 2 });
  for (let i = 0; i < 12; i++) g.stepCritter(c, 1 / 60);
  assert.ok(c.mv && c.mv !== left, 'it is off as soon as she is near');
  Object.assign(c, { x: 2, y: 2, mv: null, p: 0, rest: 0 }); put(g, [3, 2], [2, 1], [2, 3]); Object.assign(g.mimi, { x: 0, y: 2 });
  for (let i = 0; i < 600; i++) { g.stepCritter(c, 1 / 60); assert.ok(g.clear(c.x, c.y)); }
});

test('a mouse gets away in the open, but not from a pocket of yarn', () => {
  const hunt = shut => {
    const g = empty(9, 0, 5), c = prey(g, 'mouse', 3, 5, { rest: 0 }); g.mimi.dir = right;
    if (shut) put(g, ...[1, 2, 3, 4, 5, 6].flatMap(x => [[x, 4], [x, 6]]), [7, 5]);
    for (let n = 0; n < 60 * 8 && g.critters.length; n++) { const d = g.distances(c.x, c.y), m = g.mimi, o = Object.values(DIRS).filter(v => g.clear(m.x + v.x, m.y + v.y)), at = v => d[(m.y + v.y) * W + m.x + v.x]; g.update(1 / 60, { dirs: [o.reduce((a, b) => at(b) < at(a) ? b : a)] }); }
    return !g.critters.length;
  };
  assert.deepEqual([hunt(false), hunt(true)], [false, true]);
});

test('the laser dot slips out from under yarn at once and never ends up under it', () => {
  const g = empty(0, 0, 5), c = prey(g, 'dot', 4, 5); g.stepCritter = () => {};
  roll(g, right); assert.equal(g.balls.length, 12); assert.ok(c.gone > 0);
  delete g.stepCritter; run(g, 1); assert.ok(!c.gone || c.gone <= 0); assert.ok(g.clear(c.x, c.y));
});

test('yarn has no limit, and none of it comes back without a tap', () => {
  const g = empty(0, 0, 0);
  for (let y = 0; y < H; y += 2) { Object.assign(g.mimi, { x: 0, y, mv: null }); roll(g, right); }
  assert.equal(g.balls.length, 6 * 12);
  run(g, 30); assert.equal(g.balls.length, 6 * 12);
  roll(g, right); assert.equal(g.balls.length, 5 * 12); // only the row she faces
});

test('Mimi can always get out of her own yarn: she faces a row and taps', () => {
  for (const [n, v] of Object.entries(DIRS)) {
    const g = empty(0, 6, 5); for (const w of [up, down, left, right]) roll(g, w);
    assert.equal(g.balls.length, 5 + 5 + 6 + 6);
    run(g, .5, { dirs: [v] }); assert.deepEqual([g.mimi.x, g.mimi.y, g.mimi.dir], [6, 5, v], `${n} is blocked`);
    roll(g, v); run(g, .5, { dirs: [v] });
    assert.ok(g.mimi.x !== 6 || g.mimi.y !== 5, `${n} is open again`);
  }
});

test('prey still turns up when Mimi has walled herself in', () => {
  const g = empty(0, 6, 5); put(g, [5, 5], [7, 5], [6, 4], [6, 6]); g.kind = 'chick'; g.toSpawn = 3; g.spawnIn = 0;
  run(g, 5); assert.ok(g.critters.length > 0);
});

// The board as rows of text: # furniture, o yarn, . floor. Returns the game with a dog and Mimi on it.
const board = (kind, rows) => {
  const g = empty(0, 0, 0), find = c => { const y = rows.findIndex(r => r.includes(c)); return [rows[y].indexOf(c), y]; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = rows[y]?.[x] ?? '#'; if (c === '#') g.solid.add(y * W + x); if (c === 'o') put(g, [x, y]); }
  const [mx, my] = find('M'); Object.assign(g.mimi, { x: mx, y: my, dir: right }); g.freshScent();
  g.safe = 1e9;
  return [g, dog(g, kind, ...find('D'))];
};
// Lets the dog loose until it reaches Mimi. Returns the seconds it took, or Infinity.
const chase = (g, d, s = 20) => { for (let i = 0; i < s * 60; i++) { g.stepDog(d, 1 / 60); if (g.gap(d, g.mimi) < .3) return i / 60; } return Infinity; };
const never = d => { d.chase = 1e9; return d; };

test('the bulldog takes yarn for a wall, and sits still when it is boxed in', () => {
  const [g, d] = board('bulldog', ['Do........M', 'o..........']);
  for (let i = 0; i < 600; i++) g.stepDog(d, 1 / 60);
  assert.deepEqual([d.x, d.y, g.balls.length], [0, 0, 2]);
  const [h, e] = board('bulldog', ['D...o....M.', '....o......', '....o......']);
  for (let i = 0; i < 3600; i++) { h.stepDog(e, 1 / 60); assert.ok(e.x < 4); }
  assert.equal(h.balls.length, 3);
});

test('a charging puppy bursts through every row in its line without slowing down', () => {
  const [g, d] = board('puppy', ['D.........M']);
  Object.assign(g.mimi, { x: 6 }); g.stepDog(d, 1 / 60); assert.ok(d.charging);
  Object.assign(g.mimi, { x: 10 }); put(g, [2, 0], [4, 0], [5, 0], [7, 0]);
  const t = chase(g, d); assert.ok(t < DOGS.puppy.alert + 10 / DOGS.puppy.charge + .2, `${t} s`);
  assert.deepEqual([g.balls.length, g.events.filter(e => e.type === 'burst').length], [0, 4]);
});

test('the puppy cannot see Mimi through yarn, and stops to chew it instead', () => {
  const [g, d] = board('puppy', ['D..o..M']);
  for (let i = 0; i < 120 && !d.stun; i++) g.stepDog(d, 1 / 60);
  assert.deepEqual([d.why, d.stun, g.balls.length, d.x], ['chew', DOGS.puppy.chew, 0, 2]);
});

test('the dachshund tears up the yarn that lies on the trail, one ball at a time', () => {
  const g = empty(0, 3, 4), d = dog(g, 'dachshund', 2, 4); g.freshScent(); g.dogs = [];
  run(g, .9, { dirs: [right] }); g.dogs = [d]; // she has walked right along row 4
  assert.ok(g.mimi.x > 6); put(g, [4, 4], [5, 4], [4, 5], [4, 3]);
  for (let i = 0; i < 400 && g.gap(d, g.mimi) > 1.1; i++) g.stepDog(d, 1 / 60);
  assert.deepEqual(at(g), [[4, 5], [4, 3]]);
  assert.equal(g.events.filter(e => e.type === 'burst').length, 2);
});

test('the shepherd rips a whole row, or goes round a short one', () => {
  const [g, d] = board('shepherd', ['.....o.....', '.....o.....', 'D....o....M', '.....o.....', '.....o.....']); never(d);
  let held = 0; for (let i = 0; i < 600 && g.balls.length; i++) { g.stepDog(d, 1 / 60); if (d.dig) held += 1 / 60; }
  assert.deepEqual([g.balls.length, g.events.filter(e => e.type === 'rip').length], [0, 1]);
  assert.ok(Math.abs(held - DOGS.shepherd.tear) < .1);
  const [h, e] = board('shepherd', ['...........', 'D....o....M', '...........']); never(e);
  assert.ok(chase(h, e) < 6); assert.equal(h.balls.length, 1);
});

test('the shepherd rips only the row in its way, not one that crosses it', () => {
  const [g] = board('shepherd', ['..o........', '..o........', 'DoooooM....', '..o........', '..o........', '..o........']);
  assert.deepEqual(g.row(g.ball(4, 2)).map(b => b.y), [2, 2, 2, 2, 2]);
  assert.equal(g.row(g.ball(2, 0)).length, 6);
});

test('the collie runs to where Mimi is going, and hops over a single row without touching it', () => {
  const [g, d] = pen('collie', 6, 9, { x: 2, y: 1 }); g.mimi.dir = right;
  assert.deepEqual(g.herd(d, Object.values(DIRS), DOGS.collie, Object.values(DIRS)), up); // four tiles in front of her is straight up
  put(g, ...Array.from({ length: W }, (_, x) => [x, 6]));
  for (let i = 0; i < 100; i++) { g.stepDog(d, 1 / 60); if (g.ball(d.x, d.y)) assert.ok(d.hop && !d.pant); }
  assert.ok(d.y < 6);
  assert.deepEqual([g.balls.length, d.stun], [W, 0]);
});

test('a collie shut in by yarn smashes everything around it', () => {
  const tight = ['ooo........', 'oDo.......M', 'ooo........'], double = ['..oo.......', 'D.oo......M', '..oo.......'], pen = ['ooooooo....', '.....oo....', '.D...oo...M', '.....oo....', 'ooooooo....'], wall = ['.o#........', 'Do#.......M', '.oo........', '##.........'];
  for (const rows of [double, pen, wall]) {
    const [g, d] = board('collie', rows); never(d);
    assert.ok(chase(g, d) < 8, rows.join('/')); assert.ok(g.events.some(e => e.type === 'smash'));
  }
  // a tight box of single balls is no trouble: it hops out. With furniture behind the balls it has to smash all eight.
  const [h, e] = board('collie', tight); never(e); assert.ok(chase(h, e) < 6); assert.equal(h.balls.length, 8);
  const [k, f] = board('collie', ['#####......', '#ooo#......', '#oDo#.....M', '#ooo#......', '#####......']); never(f); k.solid.delete(2 * W + 4); put(k, [4, 2]);
  let held = 0; for (let i = 0; i < 300 && k.balls.length > 1; i++) { k.stepDog(f, 1 / 60); if (f.dig) held += 1 / 60; }
  assert.equal(k.balls.length, 1); assert.ok(Math.abs(held - DOGS.collie.tear) < .1);
  assert.ok(chase(k, f) < 8);
});

test('a swish stops a dog that is about to break yarn', () => {
  const [g, d] = board('shepherd', ['.....o.....', 'D....o....M', '.....o.....']); never(d); g.safe = 1e9;
  for (let i = 0; i < 300 && !d.dig; i++) g.stepDog(d, 1 / 60);
  d.stun = 1.5; g.stepDog(d, 1 / 60);
  assert.deepEqual([d.dig, g.balls.length], [null, 3]);
});

// Random play in every room: nobody ends up standing in yarn, except a collie in mid-hop.
test('yarn never lands on anyone, in any room', () => {
  LEVELS.forEach((L, i) => {
    const rnd = rng(21 + i), g = new Game(i, rnd); let dirs = [];
    for (let n = 0; n < 12000; n++) {
      if (rnd() < .06) dirs = [Object.values(DIRS)[Math.floor(rnd() * 4)]];
      if (n % 3000 === 0) { g.critters = []; g.startWave(n / 3000 % L.waves.length); }
      g.lives = 3; g.left = Math.max(g.left, 1); if (!g.critters.length && !STILL.includes(g.kind)) g.toSpawn = Math.max(g.toSpawn, 1);
      g.update(1 / 60, { dirs, yarn: rnd() < .04, swish: rnd() < .002 });
      assert.equal(new Set(g.balls.map(b => b.y * W + b.x)).size, g.balls.length);
      for (const e of [g.mimi, ...g.dogs, ...g.critters.filter(c => !c.gone && !(c.kind === 'pigeon' && (c.fly || c.due <= 0 && g.ball(c.x, c.y))))]) if (!e.hop) assert.ok(!g.ball(e.x, e.y) && !(e.mv && g.ball(e.x + e.mv.x, e.y + e.mv.y)), `${L.name} ${e.kind} in yarn`);
      for (const d of g.dogs) if (d.hop) assert.ok(!g.ball(d.hop.x, d.hop.y), `${L.name}: yarn where the collie lands`);
    }
  });
});

test('stars from the five-room version move to the first room of each place, once', () => {
  const s = upgrade({ stars: { 0: 3, 1: 2 }, best: { 0: 400, 1: 90 }, muted: true });
  assert.deepEqual(s, { stars: { 0: 3, 2: 2 }, best: { 0: 400, 2: 90 }, music: false, sound: false, rooms: 10 });
  assert.deepEqual(upgrade(s), s);
  assert.deepEqual(upgrade({ stars: {}, best: {}, muted: false, rooms: 10 }), { stars: {}, best: {}, rooms: 10 }); // the switches keep their default, on
  assert.deepEqual([0, 1, 2, 3, 4].map(i => isOpen(s, i)), [true, true, true, true, false]);
});

test('every how-to-play scene shows what its words promise', () => {
  const promised = [[], ['swish', 'sneeze'], ['ball', 'wind'], ['spot'], ['treat', 'pounce', 'win']];
  LESSONS.forEach((lesson, i) => {
    const l = new Lesson(i), seen = {}, first = l.game;
    const ways = new Set(); let turned = false;
    for (let n = 0; n < 60 * 20 && l.game === first; n++) { for (const e of l.step(1 / 60)) (seen[e.type] ??= []).push(e); if (l.game.dogs[0]?.why === 'sneeze') seen.sneeze = true; if (l.game.mimi.mv) ways.add(l.game.mimi.dir.n); const d = l.game.dogs[0]; if (d && l.game.ball(d.x, d.y + 1) && d.mv?.x) turned = true; }
    assert.notEqual(l.game, first, `${lesson.title} never ends`);
    assert.ok(!seen.hit, `${lesson.title} costs Mimi a heart`);
    assert.ok(lesson.text.length <= 70, `${lesson.title}: too many words`);
    for (const type of promised[i]) assert.ok(seen[type], `${lesson.title}: no ${type}`);
    if (i === 0) assert.equal(ways.size, 4);
    if (i === 2) assert.ok(seen.ball.length > 4 && turned, 'the bulldog does not turn at the yarn');
  });
});

test('every place and the menus have a tune of their own, with whole bars, in key and in a comfortable range', () => {
  assert.deepEqual(new Set(Object.keys(TUNES)), new Set(['menu', ...LEVELS.map(L => L.theme)]));
  for (const [name, T] of Object.entries(TUNES)) {
    const size = T.parts.a[1].split('|')[0].trim().split(/\s+/).length, { notes, length, bar } = band(T);
    assert.ok(length >= 20 && length <= 45, `${name} lasts ${length} seconds`);
    for (const k of ['bass', 'chords', 'kick', 'snare', 'hat']) if (T[k]) assert.ok([size, size * 2].includes(T[k].length), `${name} ${k}`);
    if (name !== 'menu') assert.ok(T.bpm >= 150 && T.kick && T.snare && T.hat, `${name} is fast, with a full beat`);
    for (const [k, [chords, lead]] of Object.entries(T.parts)) {
      const bars = lead.split('|').map(b => b.trim().split(/\s+/));
      assert.equal(bars.length, chords.split('|').length, `${name} ${k}`);
      bars.forEach((b, i) => assert.equal(b.length, size, `${name} ${k}, bar ${i + 1}`));
      // the note a bar starts on belongs to its chord, or the tune sounds wrong
      chords.split('|').forEach((c, i) => { const [first] = bars[i], at = '1 2 3 4 5 6 7'.split(' ').indexOf(first[0]), n = [0, 2, 4, 5, 7, 9, 11][at] + ({ b: -1, '#': 1 }[first[1]] || 0); assert.ok(chord(c.trim().split('/')[0]).some(m => (m - n) % 12 === 0), `${name} ${k}, bar ${i + 1} starts on ${first}`); });
    }
    assert.match(T.parts.a[1].replace(/[-. ]/g, ''), /^5351'/, `${name} opens with Mimi's call`);
    for (const e of notes) {
      assert.ok(e.t >= 0 && e.t < length && e.len > 0 && e.t + (e.v === 'lead' ? e.len : 0) <= length + 1e-9);
      if (e.v === 'lead') assert.ok(e.n >= 62 && e.n <= 89, `${name}: ${e.n}`);
      if (e.v === 'bass') assert.ok(e.n >= 41 && e.n <= 64, `${name}: ${e.n}`);
    }
    assert.ok(notes.every((e, i) => !i || e.t >= notes[i - 1].t) && bar > 1);
  }
});

test('every kind of catch has a sound of its own, and a catch says which kind it was', () => {
  assert.deepEqual(Object.keys(CATCH), KINDS);
  for (const kind of KINDS.filter(k => !STILL.includes(k))) {
    const g = empty(); g.critters.push(Object.assign(g.actor(4, 4, kind), { rest: 9 })); g.contacts();
    assert.equal(g.events.find(e => e.type === 'pounce').kind, kind);
  }
});

// presses a direction and holds it for s seconds, as the keyboard does
const press = (g, v, s) => { const input = { dirs: [v], tap: v }; for (let i = 0; i < Math.round(s * 60); i++) g.update(1 / 60, input); };
const spot = g => [g.mimi.x, g.mimi.y, g.mimi.dir.n];

test('a short press turns a sitting Mimi, and a second or longer one moves her', () => {
  const g = empty(); g.mimi.dir = down;
  press(g, right, TURN - .05); run(g, .5); assert.deepEqual(spot(g), [4, 4, 'right'], 'turned only');
  press(g, right, .05); run(g, .5); assert.deepEqual(spot(g), [5, 4, 'right'], 'the second press moves her');
  press(g, up, TURN + .1); run(g, .5); assert.deepEqual(spot(g), [5, 3, 'up'], 'a longer press turns and moves her');
  press(g, left, .05); run(g, .03); press(g, left, .05); run(g, .5); assert.deepEqual(spot(g), [4, 3, 'left'], 'two quick presses');
  press(g, up, .05); press(g, right, .05); run(g, .5); assert.deepEqual(spot(g), [4, 3, 'right'], 'two short presses in two directions');
});

test('Mimi turns corners without a pause while she walks', () => {
  const g = empty(); g.mimi.dir = right;
  press(g, right, .1); assert.ok(g.mimi.mv);
  const input = { dirs: [down, right], tap: down };
  while (g.mimi.x === 4) g.update(1 / 60, input);
  assert.deepEqual([g.mimi.mv, g.mimi.y], [down, 4], 'pressed mid-step');
  run(g, .25); press(g, left, .05); assert.equal(g.mimi.mv, left, `pressed less than ${SAT} seconds after she stopped`);
});

test('after a short press, yarn rolls the way Mimi has turned', () => {
  const g = empty(); g.mimi.dir = down;
  press(g, right, .05); g.update(1 / 60, { dirs: [], yarn: true }); run(g, .6);
  assert.deepEqual(spot(g), [4, 4, 'right']); assert.deepEqual(at(g)[0], [5, 4]);
  press(g, up, .05); g.update(1 / 60, { dirs: [down], tap: down, yarn: true }); run(g, .6);
  assert.deepEqual(spot(g), [4, 4, 'down']); assert.ok(g.ball(4, 5), 'both keys at once');
});
