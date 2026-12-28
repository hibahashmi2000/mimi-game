import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, DIRS, SCARE, GHOST, TURN, SAT } from '../public/src/game.js';
import { LEVELS, KINDS, STILL, PACE, DOGS, MIMI, W, H, swapDogs, ROOMS, build, ROW, SIZE, PIECES } from '../public/src/levels.js';
import { LESSONS, Lesson } from '../public/src/lessons.js';
import { upgrade, isOpen } from '../public/src/save.js';
import { TUNES, band, chord } from '../public/src/music.js';
import { CATCH } from '../public/src/audio.js';
import { open, close, text, put as place, find, resize, renew, move, click, settle, PLACES } from '../public/src/draft.js';
import { score, check, threat } from '../public/src/rules.js';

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
const dog = (g, kind, x, y) => { const d = g.dog(kind, x, y); g.dogs.push(d); return d; };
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

test('no room has boxes, bowls or catnip for now, but a room can still ask for them', () => {
  const found = L => { const g = new Game(0, rng(3), { ...L, dogs: [], max: 0 }), seen = new Set(g.boxes.length ? ['box'] : []); for (let i = 0; i < 60 * 60; i++) { g.update(1 / 60, { dirs: [] }); for (const k of ['bowl', 'nip']) if (g[k]) seen.add(k); } return [...seen].sort(); };
  for (const L of LEVELS) assert.deepEqual(found(L), [], L.name);
  assert.deepEqual(found({ ...LEVELS[0], bowl: true, nip: true, boxes: [[2, 6]] }), ['bowl', 'box', 'nip']);
});

test('every room is fully reachable with no dead ends, and everything starts on open floor', () => {
  LEVELS.forEach((L, i) => {
    const g = new Game(i, rng(5)), yarn = g.balls, { w: W, h: H } = L;
    for (const balls of packed(L) ? [[]] : [yarn, []]) { // with the yarn it starts with, unless that is there to be cleared, and once it is gone
      g.balls = balls;
      const d = g.distances(...L.mimi, new Set(balls.map(b => b.y * ROW + b.x)));
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g.clear(x, y)) {
        assert.ok(d[y * ROW + x] >= 0, `${L.name} ${x},${y} is cut off`);
        assert.ok(Object.values(DIRS).filter(v => g.clear(x + v.x, y + v.y)).length > 1, `${L.name} ${x},${y} is a dead end`);
      }
    }
    for (const [x, y] of L.yarn) { assert.ok(L.map[y][W - 1 - x] === 'o', `${L.name} yarn is not symmetrical at ${x},${y}`); assert.ok(!'#TCDFW'.includes(L.map[y + 1]?.[x] ?? ' '), `${L.name} yarn at ${x},${y} is hidden by furniture`); }
    assert.ok(SIZE.includes(W) && SIZE.includes(H) && L.map.every(r => r.length === W), `${L.name} is off the grid`);
    for (const [x, y] of L.blocks) assert.ok(L.map[y][W - 1 - x] === '#', `${L.name} is not symmetrical at ${x},${y}`);
    for (const [, x, y] of L.dogs) assert.ok(g.open(x, y));
    for (const [x, y] of L.treats) { assert.ok(g.open(x, y)); assert.ok(L.map[y][W - 1 - x] === L.map[y][x], `${L.name} fish are not symmetrical at ${x},${y}`); assert.ok(!'#TCDFW'.includes(L.map[y + 1]?.[x] ?? ' '), `${L.name} fish at ${x},${y} is hidden by furniture`); }
    assert.equal(L.heroes.length, 1, `${L.name} centrepiece`);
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
    for (const { x, y } of g.dogs) assert.ok(far[y * ROW + x] >= 6, `${L.name} has a dog ${far[y * ROW + x]} steps from Mimi`);
    run(g, .1);
    assert.ok(g.dogs.every(d => d.mv || d.alert > 0 || d.under), `${L.name} has a dog that does not get going`);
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
    for (const t of treats) assert.equal(treats.find(o => o.x === L.w - 1 - t.x && o.y === t.y).hue, t.hue, L.name);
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

test('each place brings one new dog, then one dog more', () => {
  const lead = ['bulldog', 'puppy', 'dachshund', 'shepherd', 'collie'];
  LEVELS.forEach((L, i) => {
    assert.ok(L.dogs.some(([k]) => k === lead[i >> 1]), `${L.name} has the wrong lead dog`);
    assert.equal(L.dogs.length, 1 + i % 2, `${L.name} has the wrong number of dogs`);
  });
});

test('every breed has its own key, a brain, and yarn rules that fit together', () => {
  assert.equal(new Set(Object.values(DOGS).map(d => d.key)).size, Object.keys(DOGS).length);
  for (const [kind, B] of Object.entries(DOGS)) {
    assert.ok(/^[1-9ab]$/.test(B.key) && typeof Game.prototype[B.brain] === 'function' && B.speed < 1, kind);
    assert.ok(B.tear || !(B.tears || B.digs), kind);
  }
  const L = swapDogs(LEVELS[1], ['pug', 'terrier', 'beagle']);
  assert.deepEqual(L.dogs, [['pug', 0, 0], ['terrier', 12, 0], ['beagle', 0, 0]]); assert.equal(LEVELS[1].dogs[0][0], 'bulldog');
});

// A bare room with one dog that is ready to go, and only that dog's rules running.
const pen = (kind, x, y, mimi) => { const g = quiet(0); g.solid.clear(); Object.assign(g.mimi, mimi); return [g, dog(g, kind, x, y)]; };
const paws = (g, d, s, each) => { const seen = [[d.x, d.y]]; for (let i = 0; i < s * 60; i++) { g.time += 1 / 60; g.stepDog(d, 1 / 60); each?.(); if (d.x !== seen.at(-1)[0] || d.y !== seen.at(-1)[1]) seen.push([d.x, d.y]); } return seen; };
// The turns in a path: [x, y, was the way straight on open?]
const turns = (g, seen) => seen.slice(1, -1).flatMap(([x, y], i) => { const [a, b] = seen[i], [e, f] = seen[i + 2]; return e - x === x - a && f - y === y - b ? [] : [[x, y, g.clear(2 * x - a, 2 * y - b)]]; });

test('Mimi and every dog move at the speed they should', () => {
  const g = empty(0, 0, 5); let n = 0; g.dogs = []; while (g.mimi.x < 10) { g.update(1 / 60, { dirs: [right] }); n++; }
  assert.ok(Math.abs(10 / (n / 60) - MIMI) < .1 && MIMI === 5);
  for (const [kind, share] of Object.entries({ bulldog: .85, puppy: .6, pug: .65, dalmatian: .9, dachshund: .6, shepherd: .7, collie: .85, beagle: .6, greyhound: .7, poodle: .5, terrier: .65 })) {
    const [h, d] = pen(kind, 1, 0, { x: 12, y: 10 }); d.dir = right; h.stepDog(d, 1 / 60); let t = 0; const was = d.walk;
    for (; t < 1; t += 1 / 60) h.stepDog(d, 1 / 60);
    assert.ok(Math.abs((d.walk - was) / t - share * MIMI) < .05, `${kind} does ${(d.walk - was) / t} tiles a second`);
  }
});

test('the bulldog turns right, and only when something is in the way, and takes no notice of Mimi', () => {
  const [g, d] = pen('bulldog', 3, 0, { x: 4, y: 3 });
  const seen = paws(g, d, 40);
  assert.deepEqual(seen.slice(0, 11), Array.from({ length: 11 }, (_, y) => [3, y])); // straight past her
  assert.ok(turns(g, seen).length > 3 && turns(g, seen).every(t => !t[2]));
  assert.deepEqual(turns(g, seen).slice(0, 5).map(t => t.slice(0, 2)), [[3, 10], [0, 10], [0, 0], [12, 0], [12, 10]]); // clockwise
});

test('bulldogs get into the middle of their rooms instead of circling the edge', () => {
  LEVELS.forEach((L, i) => { if (!packed(L)) L.dogs.filter(([k]) => k === 'bulldog').forEach(([, x, y]) => {
    const g = quiet(i); g.balls = L.yarn.map(([x, y]) => ({ x, y, at: 0 }));
    const end = paws(g, dog(g, 'bulldog', x, y), 85).slice(100), edge = end.filter(([a, b]) => !a || !b || a === L.w - 1 || b === L.h - 1).length;
    assert.ok(edge / end.length <= .65, `${L.name}: ${Math.round(100 * edge / end.length)}% of the time on the edge`);
  }); });
});

test('the puppy wanders: it turns only when something is in the way, to any side, and takes no notice of Mimi', () => {
  const ends = new Set();
  for (let n = 1; n < 20; n++) {
    const [g, d] = pen('puppy', 3, 5, { x: 3, y: 8 }); g.rnd = rng(n * 7654321);
    const seen = paws(g, d, 12); assert.deepEqual(seen[5], [3, 10]); assert.ok(turns(g, seen).every(t => !t[2])); ends.add(String(seen[6]));
  }
  assert.equal(ends.size, 3); // left, right and back
});

test('the greyhound patrols like the puppy, charges in the line where it saw Mimi, and stands still after the impact', () => {
  const [g, d] = pen('greyhound', 2, 5, { x: 6, y: 5 }); g.solid.add(5 * ROW + 11);
  g.stepDog(d, 1 / 60);
  assert.ok(d.alert > 0 && !d.mv && g.events.some(e => e.type === 'spot')); // a warning first
  Object.assign(g.mimi, { x: 6, y: 9 }); // she steps out of the way, and it runs on past
  let t = 0; for (; d.x < 10 && t < 5; t += 1 / 60) g.stepDog(d, 1 / 60);
  assert.ok(Math.abs(t - DOGS.greyhound.alert - 8 / (DOGS.greyhound.charge * MIMI)) < .05, `${t} s`);
  assert.deepEqual([d.x, d.y], [10, 5]);
  Object.assign(g.mimi, { x: 10, y: 9 }); g.events = []; // right in line, but it is dazed
  let still = 0; for (; !d.mv && still < 2; still += 1 / 60) g.stepDog(d, 1 / 60);
  assert.ok(still >= DOGS.greyhound.pause && still < DOGS.greyhound.pause + .1, `${still} s`);
  assert.ok(!d.charging && !g.events.some(e => e.type === 'spot')); // it walks first
  const seen = paws(...pen('greyhound', 3, 5, { x: 4, y: 20 }), 20), [h] = pen('greyhound', 3, 5, {}); assert.ok(turns(h, seen).length > 2 && turns(h, seen).every(t => !t[2]));
});

test('the greyhound does not see Mimi round a corner, past furniture or yarn, or in a box', () => {
  for (const [mimi, change] of [[{ x: 8, y: 6 }], [{ x: 8, y: 5 }, g => g.solid.add(5 * ROW + 5)], [{ x: 8, y: 5 }, g => put(g, [5, 5])], [{ x: 8, y: 5 }, g => { g.hidden = true; }]]) {
    const [g, d] = pen('greyhound', 2, 5, mimi); change?.(g);
    g.stepDog(d, 1 / 60);
    assert.ok(!d.charging && d.mv);
  }
});

test('pug, dalmatian, shepherd and terrier take a shortest open way round, without a rest', () => {
  for (const kind of ['pug', 'dalmatian', 'shepherd', 'terrier']) {
    const [g, d] = pen(kind, 1, 5, { x: 9, y: 5 });
    for (const y of [3, 4]) g.solid.add(y * ROW + 5); put(g, [5, 5], [5, 6]);
    const far = g.distances(9, 5, g.wool())[5 * ROW + 1], seen = paws(g, d, 5);
    assert.deepEqual(seen.at(-1), [9, 5], kind); assert.equal(seen.length - 1, far, kind); assert.equal(g.balls.length, 2, kind);
  }
});

test('the beagle wanders, then chases with its tail up, over and over', () => {
  const [g, d] = pen('beagle', 0, 0, { x: 12, y: 10 }), { mood } = DOGS.beagle, log = [];
  paws(g, d, mood * 4 - .5, () => log.push(d.chasing));
  for (const [t, on] of [[1, false], [mood - .1, false], [mood + .1, true], [2 * mood - .1, true], [2 * mood + .1, false], [3 * mood + .1, true]]) assert.equal(log[Math.round(t * 60)], on, `${t} s`);
  assert.equal(g.events.filter(e => e.type === 'scent').length, 2);
  const [h, e] = pen('beagle', 0, 0, { x: 12, y: 10 }); e.chasing = true;
  assert.ok(chase(h, e) < 22 / (DOGS.beagle.chase * MIMI) + .1);
});

test('one tap rolls a row of yarn to the first thing in the way, and another rolls it back', () => {
  const g = empty(); g.solid.add(4 * ROW + 9);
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
  g.solid.add(3 * ROW + 3); roll(g, down); // the corner is now shut off by yarn and Mimi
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
    for (let y = 0; y < H; y++) for (let x = 5; x < 5 + wide; x++) if (block) g.solid.add(y * ROW + x); else put(g, [x, y]);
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
const flight = kind => { const g = empty(9, 0, 5), c = prey(g, kind, 1, 5, { rest: 0 }); for (let x = 0; x < W; x++) for (const y of [4, 6]) g.solid.add(y * ROW + x); let t = 0; for (; c.x < 11 && t < 20; t += 1 / 240) { g.mimi.x = c.x - 1; g.stepCritter(c, 1 / 240); } return 10 / t; };

test('a scared frog is faster than a chick and slower than Mimi, and a mouse is exactly as fast as she is', () => {
  assert.ok(flight('frog') > PACE.chick.speed * 1.5 && flight('frog') < MIMI * .9, `${flight('frog')}`);
  assert.ok(Math.abs(flight('mouse') - MIMI) < .1, `${flight('mouse')}`);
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
    for (let n = 0; n < 60 * 8 && g.critters.length; n++) { const d = g.distances(c.x, c.y), m = g.mimi, o = Object.values(DIRS).filter(v => g.clear(m.x + v.x, m.y + v.y)), at = v => d[(m.y + v.y) * ROW + m.x + v.x]; g.update(1 / 60, { dirs: [o.reduce((a, b) => at(b) < at(a) ? b : a)] }); }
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
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = rows[y]?.[x] ?? '#'; if (c === '#') g.solid.add(y * ROW + x); if (c === 'o') put(g, [x, y]); }
  const [mx, my] = find('M'); Object.assign(g.mimi, { x: mx, y: my, dir: right });
  g.safe = 1e9;
  return [g, dog(g, kind, ...find('D'))];
};
// Lets the dog loose until it reaches Mimi. Returns the seconds it took, or Infinity.
const chase = (g, d, s = 20) => { for (let i = 0; i < s * 60; i++) { g.stepDog(d, 1 / 60); if (g.gap(d, g.mimi) < .3) return i / 60; } return Infinity; };

test('dogs that cannot break yarn are held by it, and sit still when they are boxed in', () => {
  for (const kind of ['bulldog', 'puppy', 'pug', 'dalmatian', 'beagle', 'greyhound', 'poodle']) {
    const [g, d] = board(kind, ['Doo.......M', 'oo.........', 'o..........']);
    for (let i = 0; i < 900; i++) g.stepDog(d, 1 / 60);
    assert.deepEqual([d.x, d.y, g.balls.length], [0, 0, 5], kind);
    const [h, e] = board(kind, ['D...oo...M.', '....oo.....', '....oo.....']); let went = false;
    for (let i = 0; i < 3600; i++) { h.stepDog(e, 1 / 60); assert.ok(e.x < 4, kind); went ||= !!e.mv; }
    assert.ok(went && h.balls.length === 6, kind);
  }
});

test('yarn stops a charging greyhound', () => {
  const [g, d] = board('greyhound', ['D.........M']); Object.assign(g.mimi, { x: 6 }); g.stepDog(d, 1 / 60); assert.ok(d.charging);
  put(g, [4, 0]); for (let i = 0; i < 300 && d.charging; i++) g.stepDog(d, 1 / 60);
  assert.deepEqual([d.x, g.balls.length, d.pause], [3, 1, DOGS.greyhound.pause]);
});

test('the dachshund goes straight for Mimi and has each ball in its way on the third go', () => {
  const [g, d] = board('dachshund', ['...........', 'D..oo.....M', '...........']), at = []; let t = 0;
  for (; t < 20 && g.gap(d, g.mimi) > .3; t += 1 / 60) { g.stepDog(d, 1 / 60); for (const e of g.events.splice(0)) if (['scratch', 'burst'].includes(e.type)) at.push([e.type, t]); }
  assert.deepEqual(at.map(e => e[0]), ['scratch', 'scratch', 'burst', 'scratch', 'scratch', 'burst']); assert.equal(d.y, 1);
  assert.ok(Math.abs(at[1][1] - at[0][1] - .5) < .04 && Math.abs(at[2][1] - at[1][1] - .5) < .04);
  assert.ok(Math.abs(t - 10 / (DOGS.dachshund.speed * MIMI) - 3) < .15, `${t} s`);
});

test('the shepherd smashes everything around it when it is shut off, and then needs a moment', () => {
  const [g, d] = board('shepherd', ['...oo......', 'D..oo.....M', '...oo......']);
  let held = 0, stood = 0, hit = 0; for (let i = 0; i < 1200 && g.gap(d, g.mimi) > .3; i++) { g.stepDog(d, 1 / 60); if (d.dig) held += 1 / 60; if (d.pause > 0) stood += 1 / 60; if (!hit && g.balls.length < 6) { hit = 1; assert.equal(g.balls.length, 3); } }
  const n = g.events.filter(e => e.type === 'smash').length; assert.ok(g.gap(d, g.mimi) <= .3);
  assert.equal(g.events.filter(e => e.type === 'warn').length, n); assert.equal(n, 2);
  assert.ok(Math.abs(held - n * DOGS.shepherd.tear) < .1 && Math.abs(stood - n * DOGS.shepherd.pause) < .1, `${held} ${stood}`);
  const [k, f] = board('shepherd', ['ooo........', 'oDo.......M', 'ooo........']); for (let i = 0; i < 90; i++) k.stepDog(f, 1 / 60); assert.equal(k.balls.length, 0);
});

test('the collie goes straight for Mimi and destroys the whole row in its way, but not one that crosses it', () => {
  const [g, d] = board('collie', ['.....o.....', 'D....o....M', '.....o.....', '...........']);
  let held = 0, stood = 0; for (let i = 0; i < 600 && g.gap(d, g.mimi) > .3; i++) { g.stepDog(d, 1 / 60); if (d.dig) held += 1 / 60; if (d.pause > 0) stood += 1 / 60; }
  assert.deepEqual([g.balls.length, g.events.filter(e => e.type === 'rip').length, d.y], [0, 1, 1]);
  assert.ok(Math.abs(held - DOGS.collie.tear) < .1 && Math.abs(stood - DOGS.collie.pause) < .1);
  const [h] = board('collie', ['..o........', '..o........', 'DoooooM....', '..o........', '..o........', '..o........']);
  assert.deepEqual(h.row(h.ball(4, 2)).map(b => b.y), [2, 2, 2, 2, 2]); assert.equal(h.row(h.ball(2, 0)).length, 6);
});

test('the poodle jumps over single balls, quickly, and never touches them', () => {
  const [g, d] = board('poodle', ['D..o..o...M']); let air = 0;
  for (let i = 0; i < 1200 && g.gap(d, g.mimi) > .3; i++) { g.stepDog(d, 1 / 60); if (d.hop) air += 1 / 60; if (g.ball(d.x, d.y)) assert.ok(d.hop); }
  assert.ok(g.gap(d, g.mimi) <= .3); assert.equal(g.balls.length, 2);
  assert.ok(Math.abs(air - 4 / (DOGS.poodle.jump * MIMI)) < .1, `${air} s in the air`);
});

test('the terrier tunnels when it is shut off, and the floor shakes before it comes up', () => {
  const rows = ['.....o......', 'D....o....M.', '.....o......', '.....o......'], { down: dig, up: shake, sat, tunnel } = DOGS.terrier;
  for (const sits of [false, true]) {
    const [g, d] = board('terrier', rows), log = []; let t = 0; g.safe = 0; g.events = [];
    for (; t < 12 && d.again <= 0; t += 1 / 60) {
      g.mimi.still = sits ? sat + 1 : 0; g.stepDog(d, 1 / 60);
      for (const e of g.events.splice(0)) log.push([e.type, t]);
      if (g.below(d)) { g.contacts(); assert.equal(g.lives, 3); assert.ok(g.open(d.x, d.y)); }
    }
    assert.deepEqual(log.map(e => e[0]), ['dig', 'dive', 'rumble', 'pop']);
    assert.ok(Math.abs(log[1][1] - log[0][1] - dig) < .05 && Math.abs(log[3][1] - log[2][1] - shake) < .05);
    const by = Math.abs(d.x - g.mimi.x) + Math.abs(d.y - g.mimi.y); assert.ok(sits ? by === 0 : by === 2 || by === 3, `${by} tiles from her`);
    assert.ok(Math.abs(log[2][1] - log[1][1] - (sits ? 10 : 7) / (tunnel * MIMI)) < .1, 'speed below ground'); assert.equal(g.balls.length, 4); assert.ok(g.clear(d.x, d.y));
  }
});

test('the terrier finds a Mimi who sits walled in, and once the floor shakes its spot is fixed', () => {
  const [g, d] = board('terrier', ['D........o..', '........oMo.', '.........o..']); g.mimi.still = 9; const m = g.mimi;
  for (let i = 0; i < 900 && d.under?.at !== 'up'; i++) g.stepDog(d, 1 / 60);
  assert.deepEqual([d.x, d.y], [9, 1]);
  g.balls = []; Object.assign(m, { x: 6, still: 0 }); for (let i = 0; i < 60 && d.under; i++) g.stepDog(d, 1 / 60);
  assert.deepEqual([d.x, d.y, d.under], [9, 1, null]);
});

test('no yarn lands where the terrier is coming up, but it can lie over a running one, and a swish does not reach it', () => {
  const g = empty(0, 0, 5), d = dog(g, 'terrier', 3, 5);
  g.stepDog = () => {}; d.under = { at: 'up', t: 1 }; roll(g, right); assert.equal(g.balls.length, 2);
  g.balls = []; d.under = { at: 'run' }; roll(g, right); assert.equal(g.balls.length, 12);
  Object.assign(d, { x: 1 }); g.update(1 / 60, { dirs: [], swish: true }); assert.equal(d.stun, 0);
  d.under = null; g.swish = 0; g.update(1 / 60, { dirs: [], swish: true }); assert.ok(d.stun > 0);
});

test('a swish stops a dog that is about to break yarn or dig in', () => {
  for (const kind of ['shepherd', 'collie', 'dachshund', 'terrier']) {
    const [g, d] = board(kind, ['.....o.....', 'D....o....M', '.....o.....']);
    for (let i = 0; i < 300 && !d.dig && !d.under; i++) g.stepDog(d, 1 / 60);
    d.stun = 1.5; g.stepDog(d, 1 / 60);
    assert.deepEqual([d.dig, d.under, g.balls.length], [null, null, 3], kind);
  }
});

// Random play in every room, with its own dogs and with every breed: nobody ends up standing in yarn, except a poodle in mid-jump and a terrier below ground.
test('yarn never lands on anyone, in any room', () => {
  const breeds = Object.keys(DOGS), rounds = LEVELS.flatMap((L, i) => [[L, i], ...[0, 2, 4, 6, 8, 10].map(n => [swapDogs(L, breeds.slice(n, n + 2)), i])]);
  rounds.forEach(([L, i], k) => {
    const rnd = rng(21 + k), g = new Game(i, rnd, L); let dirs = [];
    for (let n = 0; n < 5000; n++) {
      if (rnd() < .06) dirs = [Object.values(DIRS)[Math.floor(rnd() * 4)]];
      if (n % 3000 === 0) { g.critters = []; g.startWave(n / 3000 % L.waves.length); }
      g.lives = 3; g.left = Math.max(g.left, 1); if (!g.critters.length && !STILL.includes(g.kind)) g.toSpawn = Math.max(g.toSpawn, 1);
      g.update(1 / 60, { dirs, yarn: rnd() < .04, swish: rnd() < .002 });
      assert.equal(new Set(g.balls.map(b => b.y * ROW + b.x)).size, g.balls.length);
      for (const e of [g.mimi, ...g.dogs, ...g.critters.filter(c => !c.gone && !(c.kind === 'pigeon' && (c.fly || c.due <= 0 && g.ball(c.x, c.y))))]) if (!e.hop && e.under?.at !== 'run') assert.ok(!g.ball(e.x, e.y) && !(e.mv && g.ball(e.x + e.mv.x, e.y + e.mv.y)), `${L.name} ${e.kind} in yarn`);
      for (const d of g.dogs) if (d.hop) assert.ok(!g.ball(d.hop.x, d.hop.y), `${L.name}: yarn where the poodle lands`);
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
  const promised = [[], ['swish', 'sneeze'], ['ball', 'wind'], ['near'], ['treat', 'pounce', 'win']];
  LESSONS.forEach((lesson, i) => {
    const l = new Lesson(i), seen = {}, first = l.game;
    const ways = new Set(); let turned = false;
    for (let n = 0; n < 60 * 20 && l.game === first; n++) { for (const e of l.step(1 / 60)) (seen[e.type] ??= []).push(e); if (l.game.dogs[0]?.why === 'sneeze') seen.sneeze = true; if (l.game.dogs[0] && l.game.gap(l.game.dogs[0], l.game.mimi) < 2) seen.near = true; if (l.game.mimi.mv) ways.add(l.game.mimi.dir.n); const d = l.game.dogs[0]; if (d && l.game.ball(d.x, d.y + 1) && d.mv?.x) turned = true; }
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
  press(g, right, TURN - .02); run(g, .5); assert.deepEqual(spot(g), [4, 4, 'right'], 'turned only');
  press(g, right, .05); run(g, .5); assert.deepEqual(spot(g), [5, 4, 'right'], 'the second press moves her');
  press(g, up, TURN + .1); run(g, .5); assert.deepEqual(spot(g), [5, 3, 'up'], 'a longer press turns and moves her');
  press(g, left, .05); run(g, .03); press(g, left, .05); run(g, .5); assert.deepEqual(spot(g), [4, 3, 'left'], 'two quick presses');
  press(g, up, .05); press(g, right, .05); run(g, .5); assert.deepEqual(spot(g), [4, 3, 'right'], 'two short presses in two directions');
});

test('a held key walks Mimi on right after the turn, at her usual speed from the first tile', () => {
  const g = empty(); g.mimi.dir = down;
  const input = { dirs: [right], tap: right }, t = [];
  for (let i = 1, x = g.mimi.x; t.length < 3; i++) { g.update(1 / 60, input); if (g.mimi.x !== x) { x = g.mimi.x; t.push(i / 60); } }
  t.forEach((s, i) => assert.ok(Math.abs(s - TURN - (i + 1) / MIMI) < .04, `tile ${i + 1} after ${s} s`)); // two frames at most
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

test('catches with a place of their own all start there, and one whose place is taken goes elsewhere', () => {
  const at = [[2, 2], [10, 2], [0, 9]], L = build({ ...ROOMS[0], map: LEVELS[0].map.map((r, y) => y === 2 ? '             ' : r), waves: [{ kind: 'bell', at: [[3, 6], [9, 6]] }, { kind: 'mouse', at }] });
  assert.deepEqual(L.waves.map(w => w.n), [2, 3]);
  const g = new Game(0, rng(5), L); g.dogs = [];
  assert.deepEqual(g.treats.map(t => [t.x, t.y, t.kind]), [[3, 6, 'bell'], [9, 6, 'bell']]);
  put(g, [2, 2]); Object.assign(g.mimi, { x: 0, y: 9 }); g.treats = []; g.startWave(1);
  assert.deepEqual([g.critters.length, g.toSpawn, g.left], [3, 0, 3]); // more than L.max at once
  const spots = g.critters.map(c => [c.x, c.y]);
  assert.ok(spots.some(([x, y]) => x === 10 && y === 2) && spots.every(([x, y]) => g.open(x, y) && !g.ball(x, y) && !(x === 0 && y === 9)));
});

test('the studio opens and closes every room without changing it, and its text can be put in levels.js as it is', () => {
  for (const r of ROOMS) { assert.deepEqual(close(open(r)), r); assert.deepEqual(Function(`return [${text(open(r))}]`)(), [r]); }
  const d = open(ROOMS[1]); place(d, 'terrier', 6, 7); place(d, 'catch', 3, 1, 1); place(d, 'catch', 9, 1, 1); d.nip = true;
  const [r] = Function(`return [${text(d)}]`)(), L = build(r);
  assert.deepEqual(r.waves, [{ kind: 'fish' }, { kind: 'chick', at: [[3, 1], [9, 1]] }]); assert.equal(r.nip, true);
  assert.ok(L.dogs.some(d => d.join() === 'terrier,6,7')); assert.equal(L.treats.length, LEVELS[1].treats.length - 1); // the dog took the place of a fish
  assert.deepEqual(open(r), open(close(open(r))));
});

test('two waves of still catches in one room keep their own places', () => {
  const d = open(ROOMS[0]); d.waves = [{ kind: 'fish', at: [[2, 6]] }, { kind: 'bell', at: [[2, 6], [10, 6]] }];
  const L = build(close(d)), g = new Game(0, rng(3), L);
  assert.equal(g.treats.length, 1); g.startWave(1); assert.deepEqual(g.treats.map(t => [t.x, t.y]), [[2, 6], [10, 6]]);
});

test('in the studio a tile holds one piece, and nothing covers Mimi or a set piece', () => {
  const d = open(ROOMS[0]), [mx, my] = d.mimi;
  for (const piece of ['block', 'erase', 'pug', 'catch']) { assert.equal(place(d, piece, mx, my), false); } for (const piece of ['block', 'pug', 'catch', 'mimi']) assert.equal(place(d, piece, d.heroes[0].x + 1, d.heroes[0].y), false);
  assert.ok(place(d, 'block', 0, 0)); assert.equal(find(d, 0, 0, 0), 'block'); assert.ok(!d.waves[0].at.some(([x, y]) => !x && !y));
  assert.ok(place(d, 'yarn', 0, 0)); assert.ok(!d.blocks.some(([x, y]) => !x && !y)); assert.ok(place(d, 'erase', 0, 0)); assert.equal(find(d, 0, 0, 0), null);
  assert.equal(place(d, 'yarn', 13, 0), false); assert.ok(place(d, 'erase', 7, 5)); assert.deepEqual(d.heroes, []); // the whole piece
  assert.ok(place(d, 'mimi', 6, 5)); assert.deepEqual(d.mimi, [6, 5]);
});

test('the difficulty score rises with every catch and dog, and with harder ones', () => {
  LEVELS.forEach(L => { const s = score(L); assert.ok(s.total >= 1 && s.total <= 100 && s.total === s.parts.catches + s.parts.dogs + s.parts.layout, L.name); });
  assert.ok(score(LEVELS[9]).total > score(LEVELS[0]).total * 2 - 10);
  for (let i = 0; i < 8; i++) assert.ok(score(LEVELS[i + 2]).total >= score(LEVELS[i]).total, `${LEVELS[i + 2].name} is easier than ${LEVELS[i].name}`);
  const L = LEVELS[0], wave = (kind, n) => score({ ...L, waves: [{ kind, n }] }).parts.catches, dogs = (...l) => score({ ...L, dogs: l.map((k, i) => [k, i, 0]) }).parts.dogs;
  assert.ok(wave('mouse', 4) > wave('mouse', 2)); KINDS.slice(1).forEach((k, i) => assert.ok(wave(k, 20) > wave(KINDS[i], 20), k));
  assert.ok(dogs('pug', 'pug') > dogs('pug') && dogs('dalmatian') > dogs('pug') && dogs('pug') > dogs('puppy') && !dogs());
  for (const k of Object.keys(DOGS)) assert.ok(threat(k) > 0, k);
});

test('the check finds what is wrong with a room, and nothing in the rooms of the game', () => {
  LEVELS.forEach((L, i) => assert.deepEqual(check(L), [], L.name));
  const said = f => { const d = open(ROOMS[0]); f(d); return check(build(close(d))); }, finds = (f, words, bad = false) => { const l = said(f); assert.ok(l.some(q => q.text.includes(words) && q.bad === bad), `${words}: ${l.map(q => q.text)}`); };
  finds(d => { d.waves = [{ kind: 'mouse', at: [] }]; }, 'nothing to catch', true);
  finds(d => { place(d, 'block', 0, 1); place(d, 'block', 1, 0); }, 'can’t reach', true);
  finds(d => { d.waves[1] = { kind: 'dot', at: [] }; }, 'is empty');
  finds(d => { d.waves.reverse(); }, 'easy to hard');
  finds(d => { place(d, 'block', 1, 0); }, 'Dead end');
  finds(d => { place(d, 'block', 2, 6); }, 'left and the right');
  finds(d => { place(d, 'catch', 4, 9); }, 'hides');
  finds(d => { for (let x = 0; x < 13; x += 2) place(d, 'block', x, 7); }, '11 at most');
  finds(d => { place(d, 'pug', 6, 8); }, 'less than 6 steps');
  finds(d => { d.dogs = []; }, 'no dog');
  finds(d => { place(d, 'pug', 0, 2); place(d, 'pug', 12, 2); }, 'two at most');
  assert.ok(check(LEVELS[0], LEVELS[9]).some(f => f.text.includes('Easier')));
});

test('a room can have another size: its middle stays the middle, and only what stood on a lost tile goes', () => {
  const d = open(ROOMS[0]); resize(d, 15, 16);
  assert.deepEqual([d.heroes[0].x, d.heroes[0].y, d.mimi], [6, 3, [7, 10]]); assert.equal(d.blocks.length, LEVELS[0].blocks.length);
  resize(d, 13, 11); assert.deepEqual(close(d), ROOMS[0]);
  for (const r of ROOMS) for (const w of SIZE) for (const h of SIZE) {
    const d = open(r); resize(d, w, h); const L = build(close(d)), all = [...L.blocks, ...L.yarn, ...L.treats, ...L.dogs.map(q => q.slice(1)), L.mimi];
    assert.deepEqual([L.w, L.h, L.heroes.length], [w, h, 1]); assert.ok(Math.abs(L.heroes[0].x * 2 + 3 - w) <= 1 && all.flat().every(Number.isInteger));
    assert.ok(all.every(([x, y]) => x >= 0 && y >= 0 && x < w && y < h && !L.heroes.some(q => x >= q.x && x < q.x + 3 && y >= q.y && y < q.y + 3)));
    assert.equal(new Set(all.map(String)).size, all.length); assert.deepEqual(open(close(d)), open(close(open(close(d)))));
    const s = score(L); assert.ok(s.total >= 1 && s.total <= 100); check(L);
  }
});

test('the largest and the smallest room play by the same rules, out to their edges', () => {
  for (const [w, h] of [[16, 16], [16, 7], [7, 7]]) {
    const d = open(ROOMS[0]); resize(d, w, h); Object.assign(d, { blocks: [], yarn: [], dogs: [] }); const g = new Game(0, rng(3), build(close(d)));
    g.treats = []; g.left = 9; Object.assign(g.mimi, { x: 0, y: h - 1 });
    roll(g, right); assert.equal(g.balls.length, w - 1); g.balls = [];
    assert.equal(g.distances(0, 0)[(h - 1) * ROW + w - 1], w + h - 2);
    assert.ok(g.open(w - 1, h - 1) && !g.open(w, 0) && !g.open(0, h));
    for (const k of Object.keys(DOGS)) dog(g, k, w - 1, 0);
    for (const k of KINDS.slice(2)) prey(g, k, w - 1, 2, { rest: 0, due: 0, gone: 0 });
    let wide = 0; for (let i = 0; i < 60 * 40; i++) { g.safe = 9; g.left = 9; g.update(1 / 60, { dirs: [] }); for (const e of [...g.dogs, ...g.critters]) { assert.ok(g.open(e.x, e.y), `${e.kind} at ${e.x},${e.y}`); wide = Math.max(wide, e.x); } }
    assert.equal(wide, w - 1);
  }
});

test('a smaller room with the same dog is harder to get about in', () => {
  const at = (w, h) => { const d = open(ROOMS[6]); resize(d, w, h); return score(build(close(d))).parts.layout; };
  assert.ok(at(7, 7) > at(13, 11));
});

// An empty room with these set pieces
const bare = (...heroes) => ({ ...open(ROOMS[0]), blocks: [], yarn: [], dogs: [], waves: [{ kind: 'chick', at: [[6, 9]] }], heroes: heroes.map(([kind, x, y]) => ({ kind, x, y })) });

test('a room can have no set piece, one or several of any kind, touching ones too, and all of them block the way', () => {
  const kinds = Object.keys(PIECES);
  for (const list of [[], [['bed', 0, 0]], [['bed', 0, 0], ['bed', 3, 0], ['bed', 1, 3], ['bed', 4, 3]], kinds.slice(0, 4).map((k, i) => [k, i * 3, 0]), [['tower', 5, 6], ['table', 8, 5], ['table', 5, 3]]]) {
    const d = bare(...list), r = close(d), L = build(r), g = new Game(0, rng(3), L), sort = l => l.map(h => [h.kind, h.x, h.y].join()).sort();
    assert.deepEqual(sort(L.heroes), sort(d.heroes)); assert.equal(g.solid.size, list.length * 9);
    assert.deepEqual(Function(`return [${text(d)}]`)(), [r]); score(L); check(L);
    for (let i = 0; i < 60 * 5; i++) g.update(1 / 60, { dirs: [up] });
  }
  assert.throws(() => build({ ...ROOMS[0], map: LEVELS[0].map.map((m, y) => y === 5 ? m.replace('TTT', 'TT ') : m) }), /3 x 3/);
});

test('set pieces are placed, mirrored, swapped, moved and taken away in the studio', () => {
  const at = d => d.heroes.map(h => [h.kind, h.x, h.y]), d = bare(); d.mimi = [6, 10];
  assert.ok(click(d, 'bed', 1, 1, true)); assert.deepEqual(at(d), [['bed', 0, 0], ['bed', 10, 0]]);
  assert.ok(click(d, 'chair', 0, 2, true)); assert.deepEqual(at(d), [['chair', 0, 0], ['chair', 10, 0]]);
  assert.ok(click(d, 'table', 5, 5, true)); assert.deepEqual(at(d).slice(2), [['table', 4, 4]]); // too near the middle for two
  assert.ok(click(d, 'tower', 3, 1, false)); assert.deepEqual(at(d).at(-1), ['tower', 3, 0]); // makes room for its neighbour
  assert.ok(click(d, 'chair', 11, 1, false)); assert.equal(d.heroes.length, 3);
  place(d, 'yarn', 9, 9); place(d, 'yarn', 11, 5); assert.ok(move(d, d.heroes[0], 11, 9)); assert.deepEqual(at(d)[0], ['chair', 10, 8]); assert.deepEqual(d.yarn, [[9, 9], [11, 5]]);
  assert.ok(move(d, d.heroes[0], 9, 9)); assert.deepEqual(d.yarn, [[11, 5]]); // only what lies under it goes
  assert.ok(click(d, 'bed', 6, 9, false)); assert.ok(at(d).at(-1)[2] === 7); // never on Mimi
  for (const h of d.heroes) for (const o of d.heroes) assert.ok(h === o || Math.abs(h.x - o.x) > 2 || Math.abs(h.y - o.y) > 2);
  const full = bare(...[0, 3].flatMap(y => [0, 3].map(x => ['bed', x, y]))); full.mimi = [6, 0]; resize(full, 7, 7);
  assert.ok(full.heroes.length < 4 && full.heroes.length > 0); build(close(full));
});

test('another setting changes how a room looks and sounds and what it is called, and nothing else', () => {
  assert.deepEqual(new Set(Object.keys(PLACES)), new Set(LEVELS.map(L => L.theme)));
  for (const theme of Object.keys(PLACES)) {
    const d = open(ROOMS[0]); settle(d, theme, ROOMS[0], 0); const { theme: t, name, ...rest } = close(d), { theme: _, name: was, ...same } = ROOMS[0];
    assert.equal(t, theme); assert.deepEqual(rest, same); assert.equal(name === was, theme === 'kitchen');
    assert.equal(score(build(close(d))).total, score(LEVELS[0]).total); assert.ok(TUNES[theme]);
  }
});

test('a draft from an older studio is carried over', () => {
  const { w, h, heroes, ...old } = open(ROOMS[2]); assert.deepEqual(renew({ ...old, hero: heroes[0] }), open(ROOMS[2]));
  assert.deepEqual(renew(open(ROOMS[2])), open(ROOMS[2])); assert.deepEqual(renew(bare()).heroes, []);
});

test('a room can be an even number of tiles wide, and it makes no difference in how many steps it gets there', () => {
  assert.deepEqual([SIZE[0], SIZE.at(-1), SIZE.length], [7, 16, 10]);
  const to = (...w) => { const d = open(ROOMS[0]); for (const n of w) resize(d, n, 11); return close(d); };
  assert.deepEqual(to(14, 15, 16), to(16)); assert.deepEqual(to(14, 15), to(15)); assert.deepEqual(to(14, 13), ROOMS[0]); assert.deepEqual(to(16, 13), ROOMS[0]);
  assert.deepEqual(to(14).map, ROOMS[0].map.map(r => r + ' ')); assert.deepEqual(to(15).map, ROOMS[0].map.map(r => ` ${r} `));
  const uneven = (x, w) => { const d = bare(['bed', x, 0]); d.w = w; return check(build(close(d))).some(f => /left and the right/.test(f.text)); };
  assert.deepEqual([4, 5, 6, 7].map(x => uneven(x, 14)), [true, false, false, true]); assert.deepEqual([4, 5, 6].map(x => uneven(x, 13)), [true, false, true]);
});
