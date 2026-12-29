import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, DIRS, SCARE, GHOST, TURN, SAT, BURN, EMBERS, VENT } from '../public/src/game.js';
import { LEVELS, SAMPLES, KINDS, STILL, PACE, DOGS, PIECES, MIMI, W, H, swapDogs, build } from '../public/src/levels.js';
import { LESSONS, Lesson } from '../public/src/lessons.js';
import { upgrade, isOpen } from '../public/src/save.js';
import { TUNES, band, chord } from '../public/src/music.js';
import { CATCH } from '../public/src/audio.js';

const { up, down, left, right } = DIRS;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const quiet = i => { const g = new Game(i, rng(7)); g.dogs = []; g.critters = []; g.treats = []; g.boxes = []; g.spawnIn = g.bowlIn = 1e9; return g; };
const walk = (g, path) => { for (const v of path) { const m = g.mimi, to = [m.x + v.x, m.y + v.y]; for (let i = 0; i < 60 && (m.x !== to[0] || m.y !== to[1] || m.mv); i++) g.update(1 / 60, { dirs: m.mv ? [] : [v] }); } };

const packed = L => L.boxes.length > 40; // Mimi has to clear her way through these rooms
const run = (g, s, input = {}) => { for (let i = 0; i < s * 60; i++) g.update(1 / 60, { dirs: [], ...input }); };
// one tap of the box button in a direction, then time for the row to be laid
const lay = (g, dir) => { g.mimi.dir = dir; g.update(1 / 60, { dirs: [], box: true }); run(g, .6); };
const empty = (i = 0, x = 4, y = 4) => { const g = quiet(i); g.solid.clear(); Object.assign(g.mimi, { x, y }); g.left = 9; return g; };
const at = g => g.boxes.map(b => [b.x, b.y]);
const put = (g, ...tiles) => { for (const [x, y] of tiles) g.boxes.push({ x, y, at: 0 }); };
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

test('no room has bowls or catnip for now, but a room can still ask for them', () => {
  const found = L => { const g = new Game(0, rng(3), { ...L, dogs: [], max: 0 }), seen = new Set(); for (let i = 0; i < 60 * 60; i++) { g.update(1 / 60, { dirs: [] }); for (const k of ['bowl', 'nip']) if (g[k]) seen.add(k); } return [...seen].sort(); };
  for (const L of LEVELS) assert.deepEqual(found(L), [], L.name);
  assert.deepEqual(found({ ...LEVELS[0], bowl: true, nip: true }), ['bowl', 'nip']);
});

test('every room is fully reachable with no dead ends, and everything starts on open floor', () => {
  [...LEVELS, ...SAMPLES].forEach(L => {
    const g = new Game(0, rng(5), L), laid = g.boxes, even = !SAMPLES.includes(L); // the sample rooms only show the pieces, so they need not be symmetrical
    for (const boxes of packed(L) ? [[]] : [laid, []]) { // with the boxes it starts with, unless those are there to be cleared, and once they are gone
      g.boxes = boxes;
      const all = Array.from({ length: W * H }, (_, k) => [k % W, Math.floor(k / W)]).filter(([x, y]) => g.walk(x, y)), start = L.mimi[1] * W + L.mimi[0];
      const ways = (x, y) => Object.values(DIRS).filter(v => g.walk(x + v.x, y + v.y)), steps = (x, y) => { const v = g.carried(Object.assign(g.mimi, { x, y })); return v ? [v] : ways(x, y); }; // from an arrow there is one way on
      const next = new Map(all.map(([x, y]) => [y * W + x, steps(x, y).map(v => (y + v.y) * W + x + v.x)])), back = new Map(all.map(([x, y]) => [y * W + x, []]));
      for (const [k, l] of next) for (const n of l) back.get(n).push(k);
      const flood = m => { const seen = new Set([start]); for (const k of seen) for (const n of m.get(k)) seen.add(n); return seen; }, there = flood(next), home = flood(back);
      for (const [x, y] of all) {
        assert.ok(there.has(y * W + x), `${L.name} ${x},${y} is cut off`); assert.ok(home.has(y * W + x), `${L.name} ${x},${y} is a trap`);
        assert.ok(ways(x, y).length > 1, `${L.name} ${x},${y} is a dead end`);
      }
    }
    const hidden = (x, y) => g.solid.has((y + 1) * W + x);
    for (const [x, y] of L.boxes) { assert.ok(!even || L.map[y][W - 1 - x] === 'o', `${L.name} boxes are not symmetrical at ${x},${y}`); assert.ok(!hidden(x, y), `${L.name} box at ${x},${y} is hidden by furniture`); }
    assert.ok(L.map.length === H && L.map.every(r => r.length === W), `${L.name} is off the grid`);
    for (const [x, y] of L.blocks) assert.ok(!even || L.map[y][W - 1 - x] === '#', `${L.name} is not symmetrical at ${x},${y}`);
    for (const [, x, y] of L.dogs) assert.ok(g.open(x, y));
    for (const [x, y] of L.treats) { assert.ok(g.open(x, y)); assert.ok(!even || L.map[y][W - 1 - x] === L.map[y][x], `${L.name} fish are not symmetrical at ${x},${y}`); assert.ok(!hidden(x, y), `${L.name} fish at ${x},${y} is hidden by furniture`); }
  });
});

test('every room is kept open and starts with some boxes, except the party rooms, which are full of furniture', () => {
  LEVELS.forEach(L => {
    const airy = L.theme !== 'party';
    assert.equal(L.blocks.length <= 11, airy, `${L.name} has ${L.blocks.length} blocks`);
    assert.equal(L.boxes.length > 0, airy, `${L.name} starts with ${L.boxes.length} boxes`);
  });
});

test('the boxes a room starts with stand there from the first moment, and one tap takes a row of them back', () => {
  const g = new Game(0, rng(7)); g.dogs = []; g.critters = []; g.treats = [];
  assert.deepEqual(at(g), LEVELS[0].boxes);
  Object.assign(g.mimi, { x: 5, y: 7 }); const was = g.boxes.length;
  lay(g, left); // two boxes stand to her left
  assert.equal(g.boxes.length, was - 2); assert.ok(!g.box(4, 7) && !g.box(3, 7));
});

test('Bedroom 2 and Garden 2 are packed with boxes: Mimi starts shut in, and one tap opens a way out', () => {
  assert.deepEqual(LEVELS.filter(packed).map(L => L.name), ['Bedroom 2', 'Garden 2']);
  LEVELS.forEach((L, i) => { if (!packed(L)) return;
    const ways = g => Object.values(DIRS).filter(v => g.clear(g.mimi.x + v.x, g.mimi.y + v.y)), fresh = () => { const g = new Game(i, rng(7)); g.dogs = []; g.critters = []; g.spawnIn = 1e9; return g; };
    for (const v of [up, left, right]) {
      const g = fresh(); assert.equal(ways(g).length, 0, `${L.name} lets Mimi out`);
      lay(g, v); assert.deepEqual(ways(g), [v]);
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
    for (const t of treats) assert.equal(treats.find(o => o.x === W - 1 - t.x && o.y === t.y).hue, t.hue, L.name);
  });
});

test('the laser dot holds still, then turns up on open floor in plain sight, away from Mimi', () => {
  LEVELS.forEach((L, i) => { if (!L.waves.some(w => w.kind === 'dot')) return;
    const g = new Game(i, rng(7)), c = prey(g, 'dot', 6, 9, { rest: PACE.dot.rest }); g.boxes = g.boxes.filter(b => b.x !== 6 || b.y !== 9);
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

test('every breed has its own key, a brain, and box rules that fit together', () => {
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
    const g = quiet(i); g.boxes = L.boxes.map(([x, y]) => ({ x, y, at: 0 }));
    const end = paws(g, dog(g, 'bulldog', x, y), 85).slice(100), edge = end.filter(([a, b]) => !a || !b || a === W - 1 || b === H - 1).length;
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
  const [g, d] = pen('greyhound', 2, 5, { x: 6, y: 5 }); g.solid.add(5 * W + 11);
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

test('the greyhound does not see Mimi round a corner, or past furniture or boxes', () => {
  for (const [mimi, change] of [[{ x: 8, y: 6 }], [{ x: 8, y: 5 }, g => g.solid.add(5 * W + 5)], [{ x: 8, y: 5 }, g => put(g, [5, 5])]]) {
    const [g, d] = pen('greyhound', 2, 5, mimi); change?.(g);
    g.stepDog(d, 1 / 60);
    assert.ok(!d.charging && d.mv);
  }
});

test('pug, dalmatian, shepherd and terrier take a shortest open way round, without a rest', () => {
  for (const kind of ['pug', 'dalmatian', 'shepherd', 'terrier']) {
    const [g, d] = pen(kind, 1, 5, { x: 9, y: 5 });
    for (const y of [3, 4]) g.solid.add(y * W + 5); put(g, [5, 5], [5, 6]);
    const far = g.distances(9, 5, g.laid())[5 * W + 1], seen = paws(g, d, 5);
    assert.deepEqual(seen.at(-1), [9, 5], kind); assert.equal(seen.length - 1, far, kind); assert.equal(g.boxes.length, 2, kind);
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

test('one tap lays a row of boxes up to the first thing in the way, and another takes it back', () => {
  const g = empty(); g.solid.add(4 * W + 9);
  lay(g, right);
  assert.deepEqual(at(g), [[5, 4], [6, 4], [7, 4], [8, 4]]);
  lay(g, right);
  assert.deepEqual(at(g), []);
  assert.deepEqual([g.mimi.x, g.mimi.y], [4, 4]);
});

test('a row stops short of fish, prey on the floor and dogs, but not of a pigeon overhead', () => {
  const g = empty(0, 0, 5); g.stepCritter = g.stepDog = () => {};
  g.treats = [{ x: 3, y: 5 }]; lay(g, right); assert.equal(g.boxes.length, 2);
  g.boxes = []; g.treats = []; prey(g, 'mouse', 4, 5); lay(g, right); assert.equal(g.boxes.length, 3);
  g.boxes = []; g.critters = []; dog(g, 'bulldog', 6, 4).mv = down; lay(g, right); assert.equal(g.boxes.length, 5); // it is stepping onto the sixth tile
  g.boxes = []; g.dogs = []; const c = prey(g, 'pigeon', 4, 5, { mv: { x: 2, y: 0 }, p: .2, fly: true }); lay(g, right); assert.equal(g.boxes.length, 12);
  g.boxes = []; c.fly = false; lay(g, right); assert.equal(g.boxes.length, 3); // on foot it is in the way
});

test('boxes stop Mimi, and with a wall in front a tap does nothing', () => {
  const g = empty(0, 0, 4); lay(g, right);
  run(g, .5, { dirs: [right] });
  assert.deepEqual([g.mimi.x, g.mimi.mv], [0, null]);
  const was = g.boxes.length; lay(g, left);
  assert.equal(g.boxes.length, was);
  assert.ok(g.events.some(e => e.type === 'dud'));
});

test('a tap while running puts the row ahead of the step Mimi is taking', () => {
  const g = empty();
  run(g, .1, { dirs: [right] }); assert.ok(g.mimi.mv);
  g.update(1 / 60, { dirs: [right], box: true }); run(g, .5, { dirs: [right] });
  assert.equal(g.mimi.x, 5);
  assert.deepEqual(at(g)[0], [6, 4]);
});

test('boxes alone catch nothing: Mimi has to touch her prey', () => {
  const g = empty(0, 3, 0); g.stepCritter = () => {};
  const c = prey(g, 'mouse', 1, 1); put(g, [0, 2], [1, 2], [2, 2]);
  g.solid.add(3 * W + 3); lay(g, down); // the corner is now shut off by boxes and Mimi
  assert.deepEqual([g.critters.length, g.boxes.length], [1, 5]);
  run(g, .3, { dirs: [left] }); Object.assign(g.mimi, { x: 1, y: 0, mv: null }); run(g, .3, { dirs: [down] });
  assert.equal(g.critters.includes(c), false);
});

test('mice cannot get past boxes, even when scared', () => {
  const g = empty(4, 3, 5); put(g, [5, 4], [6, 4], [7, 4], [7, 5], [7, 6], [6, 6], [5, 6]);
  const c = prey(g, 'mouse', 6, 5, { rest: 0 });
  let balked = false;
  for (let i = 0; i < 600; i++) { g.stepCritter(c, 1 / 60); balked ||= c.balk > 0; assert.ok(!g.box(c.x + (c.mv?.x || 0), c.y + (c.mv?.y || 0))); }
  assert.ok(balked);
});

test('a wind-up chick keeps to its line, turns only when something is in the way, and never notices Mimi', () => {
  const trail = near => { const g = empty(0, ...near), c = prey(g, 'chick', 2, 5, { rest: 0, dir: right }); put(g, [9, 5]); g.contacts = () => {}; const t = []; for (let i = 0; i < 1500; i++) { g.stepCritter(c, 1 / 60); t.push([c.x, c.y].join()); assert.ok(!g.box(c.x, c.y)); } return t; };
  const far = trail([12, 10]);
  assert.deepEqual([...new Set(far)].slice(0, 7), ['2,5', '3,5', '4,5', '5,5', '6,5', '7,5', '8,5']);
  assert.deepEqual(trail([4, 6]), far);
});

test('a pigeon flutters over one box or block when it is due, but never over two', () => {
  const shut = (wide, block) => { // a wall across the room, one or two tiles thick
    const g = empty(0, 12, 0), c = prey(g, 'pigeon', 2, 5, { rest: 0, due: 0 });
    for (let y = 0; y < H; y++) for (let x = 5; x < 5 + wide; x++) if (block) g.solid.add(y * W + x); else put(g, [x, y]);
    let over = false;
    for (let i = 0; i < 6000; i++) { g.stepCritter(c, 1 / 60); assert.ok(c.fly || g.clear(c.x, c.y)); over ||= c.x > 5; }
    return over;
  };
  for (const block of [false, true]) assert.deepEqual([shut(1, block), shut(2, block)], [true, false]);
});

test('a pigeon stays on foot until it is due, minds a box on its landing spot, and is out of reach only in the air', () => {
  const g = empty(0, 5, 5), c = prey(g, 'pigeon', 4, 5, { rest: 0, due: 1 }); put(g, [5, 5], [4, 4], [4, 6], [3, 5]);
  g.stepCritter(c, .5); assert.ok(!c.mv);
  for (let i = 0; i < 60 && !c.fly; i++) g.stepCritter(c, 1 / 60);
  assert.ok(c.fly); Object.assign(g.mimi, g.pos(c)); g.contacts(); assert.equal(g.left, 9);
  const to = { x: c.x + c.mv.x, y: c.y + c.mv.y }; put(g, [to.x, to.y]);
  for (let i = 0; i < 200 && (c.fly || g.box(c.x, c.y)); i++) g.stepCritter(c, 1 / 60);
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
  assert.ok(flight('frog') > PACE.chick.speed * 1.5 && flight('frog') < MIMI * .9, `${flight('frog')}`);
  assert.ok(Math.abs(flight('mouse') - MIMI) < .1, `${flight('mouse')}`);
});

test('a frog sits calmly until Mimi is near, and cannot get past boxes', () => {
  const g = empty(6, 12, 10), c = prey(g, 'frog', 2, 2, { rest: 0 }); let hops = 0;
  for (let i = 0; i < 600; i++) { const was = c.mv; g.stepCritter(c, 1 / 60); if (!was && c.mv) hops++; }
  assert.ok(hops >= 3 && hops <= 9, `${hops} lazy hops in ten seconds`);
  Object.assign(c, { x: 2, y: 2, mv: null, p: 0, rest: 9, lazy: true }); Object.assign(g.mimi, { x: 1, y: 2 });
  for (let i = 0; i < 12; i++) g.stepCritter(c, 1 / 60);
  assert.ok(c.mv && c.mv !== left, 'it is off as soon as she is near');
  Object.assign(c, { x: 2, y: 2, mv: null, p: 0, rest: 0 }); put(g, [3, 2], [2, 1], [2, 3]); Object.assign(g.mimi, { x: 0, y: 2 });
  for (let i = 0; i < 600; i++) { g.stepCritter(c, 1 / 60); assert.ok(g.clear(c.x, c.y)); }
});

test('a mouse gets away in the open, but not from a pocket of boxes', () => {
  const hunt = shut => {
    const g = empty(9, 0, 5), c = prey(g, 'mouse', 3, 5, { rest: 0 }); g.mimi.dir = right;
    if (shut) put(g, ...[1, 2, 3, 4, 5, 6].flatMap(x => [[x, 4], [x, 6]]), [7, 5]);
    for (let n = 0; n < 60 * 8 && g.critters.length; n++) { const d = g.distances(c.x, c.y), m = g.mimi, o = Object.values(DIRS).filter(v => g.clear(m.x + v.x, m.y + v.y)), at = v => d[(m.y + v.y) * W + m.x + v.x]; g.update(1 / 60, { dirs: [o.reduce((a, b) => at(b) < at(a) ? b : a)] }); }
    return !g.critters.length;
  };
  assert.deepEqual([hunt(false), hunt(true)], [false, true]);
});

test('the laser dot slips out from under a box at once and never ends up under one', () => {
  const g = empty(0, 0, 5), c = prey(g, 'dot', 4, 5); g.stepCritter = () => {};
  lay(g, right); assert.equal(g.boxes.length, 12); assert.ok(c.gone > 0);
  delete g.stepCritter; run(g, 1); assert.ok(!c.gone || c.gone <= 0); assert.ok(g.clear(c.x, c.y));
});

test('boxes have no limit, and none of them comes back without a tap', () => {
  const g = empty(0, 0, 0);
  for (let y = 0; y < H; y += 2) { Object.assign(g.mimi, { x: 0, y, mv: null }); lay(g, right); }
  assert.equal(g.boxes.length, 6 * 12);
  run(g, 30); assert.equal(g.boxes.length, 6 * 12);
  lay(g, right); assert.equal(g.boxes.length, 5 * 12); // only the row she faces
});

test('Mimi can always get out of her own boxes: she faces a row and taps', () => {
  for (const [n, v] of Object.entries(DIRS)) {
    const g = empty(0, 6, 5); for (const w of [up, down, left, right]) lay(g, w);
    assert.equal(g.boxes.length, 5 + 5 + 6 + 6);
    run(g, .5, { dirs: [v] }); assert.deepEqual([g.mimi.x, g.mimi.y, g.mimi.dir], [6, 5, v], `${n} is blocked`);
    lay(g, v); run(g, .5, { dirs: [v] });
    assert.ok(g.mimi.x !== 6 || g.mimi.y !== 5, `${n} is open again`);
  }
});

test('prey still turns up when Mimi has walled herself in', () => {
  const g = empty(0, 6, 5); put(g, [5, 5], [7, 5], [6, 4], [6, 6]); g.kind = 'chick'; g.toSpawn = 3; g.spawnIn = 0;
  run(g, 5); assert.ok(g.critters.length > 0);
});

// The board as rows of text: # furniture, o box, . floor. Returns the game with a dog and Mimi on it.
const board = (kind, rows) => {
  const g = empty(0, 0, 0), find = c => { const y = rows.findIndex(r => r.includes(c)); return [rows[y].indexOf(c), y]; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = rows[y]?.[x] ?? '#'; if (c === '#') g.solid.add(y * W + x); if (c === 'o') put(g, [x, y]); }
  const [mx, my] = find('M'); Object.assign(g.mimi, { x: mx, y: my, dir: right });
  g.safe = 1e9;
  return [g, dog(g, kind, ...find('D'))];
};
// Lets the dog loose until it reaches Mimi. Returns the seconds it took, or Infinity.
const chase = (g, d, s = 20) => { for (let i = 0; i < s * 60; i++) { g.stepDog(d, 1 / 60); if (g.gap(d, g.mimi) < .3) return i / 60; } return Infinity; };

test('dogs that cannot break boxes are held by them, and sit still when they are shut in', () => {
  for (const kind of ['bulldog', 'puppy', 'pug', 'dalmatian', 'beagle', 'greyhound', 'poodle']) {
    const [g, d] = board(kind, ['Doo.......M', 'oo.........', 'o..........']);
    for (let i = 0; i < 900; i++) g.stepDog(d, 1 / 60);
    assert.deepEqual([d.x, d.y, g.boxes.length], [0, 0, 5], kind);
    const [h, e] = board(kind, ['D...oo...M.', '....oo.....', '....oo.....']); let went = false;
    for (let i = 0; i < 3600; i++) { h.stepDog(e, 1 / 60); assert.ok(e.x < 4, kind); went ||= !!e.mv; }
    assert.ok(went && h.boxes.length === 6, kind);
  }
});

test('boxes stop a charging greyhound', () => {
  const [g, d] = board('greyhound', ['D.........M']); Object.assign(g.mimi, { x: 6 }); g.stepDog(d, 1 / 60); assert.ok(d.charging);
  put(g, [4, 0]); for (let i = 0; i < 300 && d.charging; i++) g.stepDog(d, 1 / 60);
  assert.deepEqual([d.x, g.boxes.length, d.pause], [3, 1, DOGS.greyhound.pause]);
});

test('the dachshund goes straight for Mimi and has each box in its way on the third go', () => {
  const [g, d] = board('dachshund', ['...........', 'D..oo.....M', '...........']), at = []; let t = 0;
  for (; t < 20 && g.gap(d, g.mimi) > .3; t += 1 / 60) { g.stepDog(d, 1 / 60); for (const e of g.events.splice(0)) if (['scratch', 'burst'].includes(e.type)) at.push([e.type, t]); }
  assert.deepEqual(at.map(e => e[0]), ['scratch', 'scratch', 'burst', 'scratch', 'scratch', 'burst']); assert.equal(d.y, 1);
  assert.ok(Math.abs(at[1][1] - at[0][1] - .5) < .04 && Math.abs(at[2][1] - at[1][1] - .5) < .04);
  assert.ok(Math.abs(t - 10 / (DOGS.dachshund.speed * MIMI) - 3) < .15, `${t} s`);
});

test('the shepherd smashes everything around it when it is shut off, and then needs a moment', () => {
  const [g, d] = board('shepherd', ['...oo......', 'D..oo.....M', '...oo......']);
  let held = 0, stood = 0, hit = 0; for (let i = 0; i < 1200 && g.gap(d, g.mimi) > .3; i++) { g.stepDog(d, 1 / 60); if (d.dig) held += 1 / 60; if (d.pause > 0) stood += 1 / 60; if (!hit && g.boxes.length < 6) { hit = 1; assert.equal(g.boxes.length, 3); } }
  const n = g.events.filter(e => e.type === 'smash').length; assert.ok(g.gap(d, g.mimi) <= .3);
  assert.equal(g.events.filter(e => e.type === 'warn').length, n); assert.equal(n, 2);
  assert.ok(Math.abs(held - n * DOGS.shepherd.tear) < .1 && Math.abs(stood - n * DOGS.shepherd.pause) < .1, `${held} ${stood}`);
  const [k, f] = board('shepherd', ['ooo........', 'oDo.......M', 'ooo........']); for (let i = 0; i < 90; i++) k.stepDog(f, 1 / 60); assert.equal(k.boxes.length, 0);
});

test('the collie goes straight for Mimi and destroys the whole row in its way, but not one that crosses it', () => {
  const [g, d] = board('collie', ['.....o.....', 'D....o....M', '.....o.....', '...........']);
  let held = 0, stood = 0; for (let i = 0; i < 600 && g.gap(d, g.mimi) > .3; i++) { g.stepDog(d, 1 / 60); if (d.dig) held += 1 / 60; if (d.pause > 0) stood += 1 / 60; }
  assert.deepEqual([g.boxes.length, g.events.filter(e => e.type === 'rip').length, d.y], [0, 1, 1]);
  assert.ok(Math.abs(held - DOGS.collie.tear) < .1 && Math.abs(stood - DOGS.collie.pause) < .1);
  const [h] = board('collie', ['..o........', '..o........', 'DoooooM....', '..o........', '..o........', '..o........']);
  assert.deepEqual(h.row(h.box(4, 2)).map(b => b.y), [2, 2, 2, 2, 2]); assert.equal(h.row(h.box(2, 0)).length, 6);
});

test('the poodle jumps over single boxes, quickly, and never touches them', () => {
  const [g, d] = board('poodle', ['D..o..o...M']); let air = 0;
  for (let i = 0; i < 1200 && g.gap(d, g.mimi) > .3; i++) { g.stepDog(d, 1 / 60); if (d.hop) air += 1 / 60; if (g.box(d.x, d.y)) assert.ok(d.hop); }
  assert.ok(g.gap(d, g.mimi) <= .3); assert.equal(g.boxes.length, 2);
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
    assert.ok(Math.abs(log[2][1] - log[1][1] - (sits ? 10 : 7) / (tunnel * MIMI)) < .1, 'speed below ground'); assert.equal(g.boxes.length, 4); assert.ok(g.clear(d.x, d.y));
  }
});

test('the terrier finds a Mimi who sits walled in, and once the floor shakes its spot is fixed', () => {
  const [g, d] = board('terrier', ['D........o..', '........oMo.', '.........o..']); g.mimi.still = 9; const m = g.mimi;
  for (let i = 0; i < 900 && d.under?.at !== 'up'; i++) g.stepDog(d, 1 / 60);
  assert.deepEqual([d.x, d.y], [9, 1]);
  g.boxes = []; Object.assign(m, { x: 6, still: 0 }); for (let i = 0; i < 60 && d.under; i++) g.stepDog(d, 1 / 60);
  assert.deepEqual([d.x, d.y, d.under], [9, 1, null]);
});

test('no box lands where the terrier is coming up, but it can lie over a running one, and a swish does not reach it', () => {
  const g = empty(0, 0, 5), d = dog(g, 'terrier', 3, 5);
  g.stepDog = () => {}; d.under = { at: 'up', t: 1 }; lay(g, right); assert.equal(g.boxes.length, 2);
  g.boxes = []; d.under = { at: 'run' }; lay(g, right); assert.equal(g.boxes.length, 12);
  Object.assign(d, { x: 1 }); g.update(1 / 60, { dirs: [], swish: true }); assert.equal(d.stun, 0);
  d.under = null; g.swish = 0; g.update(1 / 60, { dirs: [], swish: true }); assert.ok(d.stun > 0);
});

test('a swish stops a dog that is about to break a box or dig in', () => {
  for (const kind of ['shepherd', 'collie', 'dachshund', 'terrier']) {
    const [g, d] = board(kind, ['.....o.....', 'D....o....M', '.....o.....']);
    for (let i = 0; i < 300 && !d.dig && !d.under; i++) g.stepDog(d, 1 / 60);
    d.stun = 1.5; g.stepDog(d, 1 / 60);
    assert.deepEqual([d.dig, d.under, g.boxes.length], [null, null, 3], kind);
  }
});

// Random play in every room, with its own dogs and with every breed: nobody ends up standing in a box, except a poodle in mid-jump and a terrier below ground.
test('a box never lands on anyone, in any room', () => {
  const breeds = Object.keys(DOGS), rounds = [...LEVELS, ...SAMPLES].flatMap((L, i) => [[L, i], ...[0, 2, 4, 6, 8, 10].map(n => [swapDogs(L, breeds.slice(n, n + 2)), i])]);
  rounds.forEach(([L, i], k) => {
    const rnd = rng(21 + k), g = new Game(i, rnd, L); let dirs = [];
    for (let n = 0; n < 5000; n++) {
      if (rnd() < .06) dirs = [Object.values(DIRS)[Math.floor(rnd() * 4)]];
      if (n % 3000 === 0) { g.critters = []; g.startWave(n / 3000 % L.waves.length); }
      g.lives = 3; g.left = Math.max(g.left, 1); if (!g.critters.length && !STILL.includes(g.kind)) g.toSpawn = Math.max(g.toSpawn, 1);
      g.update(1 / 60, { dirs, box: rnd() < .04, swish: rnd() < .002 });
      assert.equal(new Set(g.boxes.map(b => b.y * W + b.x)).size, g.boxes.length);
      for (const e of [g.mimi, ...g.dogs, ...g.critters.filter(c => !c.gone && !(c.kind === 'pigeon' && (c.fly || c.due <= 0 && g.box(c.x, c.y))))]) if (!e.hop && e.under?.at !== 'run') assert.ok(!g.box(e.x, e.y) && !(e.mv && g.box(e.x + e.mv.x, e.y + e.mv.y)), `${L.name} ${e.kind} in a box`);
      for (const d of g.dogs) if (d.hop) assert.ok(!g.box(d.hop.x, d.hop.y), `${L.name}: a box where the poodle lands`);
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
  const promised = [[], ['swish', 'sneeze'], ['lay', 'wind'], ['near'], ['treat', 'pounce', 'win']];
  LESSONS.forEach((lesson, i) => {
    const l = new Lesson(i), seen = {}, first = l.game;
    const ways = new Set(); let turned = false;
    for (let n = 0; n < 60 * 20 && l.game === first; n++) { for (const e of l.step(1 / 60)) (seen[e.type] ??= []).push(e); if (l.game.dogs[0]?.why === 'sneeze') seen.sneeze = true; if (l.game.dogs[0] && l.game.gap(l.game.dogs[0], l.game.mimi) < 2) seen.near = true; if (l.game.mimi.mv) ways.add(l.game.mimi.dir.n); const d = l.game.dogs[0]; if (d && l.game.box(d.x, d.y + 1) && d.mv?.x) turned = true; }
    assert.notEqual(l.game, first, `${lesson.title} never ends`);
    assert.ok(!seen.hit, `${lesson.title} costs Mimi a heart`);
    assert.ok(lesson.text.length <= 70, `${lesson.title}: too many words`);
    for (const type of promised[i]) assert.ok(seen[type], `${lesson.title}: no ${type}`);
    if (i === 0) assert.equal(ways.size, 4);
    if (i === 2) assert.ok(seen.lay.length > 4 && turned, 'the bulldog does not turn at the boxes');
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

test('after a short press, boxes go the way Mimi has turned', () => {
  const g = empty(); g.mimi.dir = down;
  press(g, right, .05); g.update(1 / 60, { dirs: [], box: true }); run(g, .6);
  assert.deepEqual(spot(g), [4, 4, 'right']); assert.deepEqual(at(g)[0], [5, 4]);
  press(g, up, .05); g.update(1 / 60, { dirs: [down], tap: down, box: true }); run(g, .6);
  assert.deepEqual(spot(g), [4, 4, 'down']); assert.ok(g.box(4, 5), 'both keys at once');
});

// ---- Set pieces ----
// A bare room with set pieces on it: [kind, x, y] each, and Mimi at 4,4.
const set = (...pieces) => { const g = new Game(0, rng(7), { ...LEVELS[0], blocks: [], boxes: [], treats: [], dogs: [], max: 0, pieces: pieces.map(([kind, x, y]) => ({ kind, x, y, w: PIECES[kind].w, h: PIECES[kind].h })) }); Object.assign(g.mimi, { x: 4, y: 4 }); g.left = 9; g.spawnIn = 1e9; return g; };
const count = (g, type) => g.events.filter(e => e.type === type).length;

test('every set piece has a key of its own and the size it should have, and a map with only part of one is refused', () => {
  const keys = Object.values(PIECES).map(p => p.key), size = k => [PIECES[k].w, PIECES[k].h];
  assert.equal(new Set(keys).size, keys.length);
  for (const k of keys) assert.ok(k.length === 1 && !'#foM '.includes(k) && !Object.values(DOGS).some(d => d.key === k), k);
  for (const k of ['table', 'fountain', 'bed']) assert.deepEqual(size(k), [4, 4]);
  assert.deepEqual(['couch', 'tower', 'well', 'washer'].map(size), [[4, 2], [2, 3], [2, 2], [2, 2]]);
  assert.ok(Object.values(PIECES).every(p => p.rule === 'block' || (p.w === 1 && p.h === 1)));
  const room = map => ({ ...LEVELS[0], name: 'Test', map: [...map, '      M      '] });
  assert.deepEqual(build(room([' UUUU ', ' UUUU '])).pieces.map(p => p.x), [1, 3], 'two side by side');
  assert.throws(() => build(room([' UU ', ' U  '])), /well at 1,0 must be 2 x 2/); assert.throws(() => build(room([' UUU ', ' UUU '])), /must be 2 x 2/); assert.throws(() => build(room([' ? '])), /key \?/);
  assert.deepEqual(new Set(SAMPLES.flatMap(L => L.pieces.map(p => p.kind))).size, keys.length - 1, 'the sample rooms show them all, but for the arrow to the left');
});

test('nothing gets through a blocker, and no dog breaks it', () => {
  for (const [kind, p] of Object.entries(PIECES)) if (p.rule === 'block') {
    const g = set([kind, 5, 4]); for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) assert.ok(!g.open(5 + i, 4 + j) && !g.walk(5 + i, 4 + j) && !g.vacant(5 + i, 4 + j));
    assert.ok(g.open(5 + p.w, 4) && g.open(5, 4 + p.h)); run(g, .5, { dirs: [right] }); assert.equal(g.mimi.x, 4, kind);
  }
});

test('a burning campfire costs Mimi one heart and puts her back, and she can walk away', () => {
  const g = set(['campfire', 6, 4]);
  run(g, 1, { dirs: [right] }); assert.ok(g.caught); assert.equal(g.lives, 2);
  run(g, SCARE + GHOST + 1, { dirs: [right] }); assert.deepEqual([g.mimi.x, g.mimi.y, g.lives, g.caught], [5, 4, 2, null], 'it is a wall while she is safe');
  run(g, .5, { dirs: [up] }); run(g, 4); assert.equal(g.lives, 2);
  const h = set(['campfire', 6, 4]); Object.assign(h.mimi, { x: 6, y: 3 }); run(h, 5); assert.equal(h.lives, 3, 'right beside it she is safe');
});

test('dogs and prey go round a campfire, burning or not', () => {
  for (const state of ['burn', 'out', 'embers']) { const g = set(['campfire', 6, 4]); g.fires[0].state = state; assert.ok(!g.open(6, 4) && !g.clear(6, 4) && !g.plain(6, 4)); }
  const [g, d] = board('poodle', ['D..o......M', '###########']); g.fires.push({ x: 3, y: 0, state: 'out', t: 9 }); g.solid.add(3);
  for (let i = 0; i < 600; i++) { g.stepDog(d, 1 / 60); assert.ok(d.x < 3); }
});

test('a box left on a campfire puts it out, until it has burned that one box', () => {
  const g = set(['campfire', 6, 4]); lay(g, right);
  assert.equal(g.boxes.length, 8, 'the row rolls on past it'); assert.equal(g.fires[0].state, 'out');
  run(g, BURN - .8); assert.ok(g.box(6, 4));
  run(g, .4); assert.ok(!g.box(6, 4) && g.boxes.length === 7); assert.equal(g.fires[0].state, 'burn'); assert.deepEqual([count(g, 'hiss'), count(g, 'scorch'), count(g, 'crackle')], [1, 1, 0]);
});

test('a box taken off a campfire sooner, by Mimi or a dog, leaves only embers: time to cross, then it burns again', () => {
  for (const take of [g => lay(g, right), g => { g.wreck(g.row(g.box(6, 4)), 'rip', { x: 0, y: 0 }); run(g, .6); }]) {
    const g = set(['campfire', 6, 4]), v = g.fires[0]; lay(g, right); take(g); assert.deepEqual([v.state, g.boxes.length], ['embers', 0]);
    while (g.mimi.x < 8) g.update(1 / 60, { dirs: [right] });
    assert.deepEqual([g.lives, v.state], [3, 'embers'], 'across'); run(g, EMBERS); assert.equal(v.state, 'burn'); assert.equal(count(g, 'flare'), 1); assert.equal(g.lives, 3);
  }
  const g = set(['campfire', 6, 4]), v = g.fires[0]; lay(g, right); lay(g, right); run(g, 1); lay(g, right);
  assert.equal(v.state, 'out'); assert.ok(v.t > BURN - .7, 'a new box puts it out for the full time again');
});

test('Mimi must be off a campfire when its embers catch fire', () => {
  const g = set(['campfire', 4, 4]); Object.assign(g.fires[0], { state: 'embers', t: EMBERS });
  run(g, EMBERS - .1); assert.equal(g.lives, 3); run(g, .2); assert.equal(g.lives, 2);
  run(g, SCARE + GHOST); run(g, .5, { dirs: [left] }); assert.ok(g.mimi.x < 4); run(g, 4); assert.equal(g.lives, 2);
});

test('a vent blows away the box on it and leaves the rest of the row', () => {
  const g = set(['vent', 6, 4]); lay(g, right); assert.equal(g.boxes.length, 8);
  run(g, VENT - .7); assert.ok(g.box(6, 4)); run(g, .4);
  assert.ok(!g.box(6, 4)); assert.equal(g.boxes.length, 7); assert.equal(count(g, 'blast'), 1); run(g, 5); assert.equal(g.boxes.length, 7);
  const h = set(['vent', 5, 4]); run(h, 1, { dirs: [right] }); assert.ok(h.mimi.x > 5 && h.lives === 3);
});

test('an arrow carries Mimi, dogs and prey the way it points, and lets them off when that way is shut', () => {
  const arrows = [['arrowUp', 6, 4], ['arrowUp', 6, 3], ['arrowUp', 6, 2]], g = set(...arrows); let most = 0;
  for (let i = 0; i < 120; i++) { g.update(1 / 60, { dirs: g.mimi.y === 4 ? [right] : [down] }); most = Math.max(most, g.mimi.x); if (g.mimi.y === 1) break; }
  assert.deepEqual([g.mimi.x, g.mimi.y, most], [6, 1, 6], 'she can neither stop nor turn back on it');
  for (const kind of ['bulldog', 'pug', 'shepherd']) { const h = set(...arrows), d = dog(h, kind, 6, 4); Object.assign(h.mimi, { x: 6, y: 9 }); while (d.x === 6 && d.y > 1) { const was = d.y; h.stepDog(d, 1 / 60); assert.ok(d.y <= was, kind); } assert.deepEqual([d.x, d.y], [6, 1], kind); }
  const p = set(...arrows), c = prey(p, 'mouse', 6, 4, { rest: 9 }); for (let i = 0; i < 100; i++) p.stepCritter(c, 1 / 60); assert.deepEqual([c.x, c.y], [6, 1]);
  const s = set(['arrowUp', 4, 4]); put(s, [4, 3]); run(s, .5); assert.equal(s.mimi.y, 4); run(s, .5, { dirs: [right] }); assert.ok(s.mimi.x > 4);
  s.boxes = []; Object.assign(s.mimi, { x: 4, y: 4, mv: null }); run(s, .5); assert.equal(s.mimi.y, 3, 'carried on once the way is free');
});

test('dogs know which way arrows run, so they find a way round one that comes towards them', () => {
  for (const kind of ['pug', 'dalmatian', 'shepherd', 'dachshund', 'collie', 'poodle', 'terrier']) {
    const [g, d] = board(kind, ['..........', 'D........M', '..........']); g.safe = 1e9;
    for (const x of [4, 5]) for (const y of [0, 1]) g.arrows.set(y * W + x, left);
    assert.ok(chase(g, d, 12) < 12, kind);
  }
});

test('a puddle stops Mimi and her boxes, but no dog and no prey', () => {
  const g = set(['puddle', 7, 4]); lay(g, right); assert.deepEqual(at(g), [[5, 4], [6, 4]]); g.boxes = [];
  run(g, 2, { dirs: [right] }); assert.deepEqual([g.mimi.x, g.lives], [6, 3]); g.events = []; lay(g, right); assert.ok(!g.boxes.length && count(g, 'dud'));
  const [h, d] = board('pug', ['D....M...', '#########']); h.wet.add(3); assert.ok(chase(h, d) < 3);
  const wall = kind => { const g = empty(0, 12, 5), c = prey(g, kind, 2, 5, { rest: 0 }); for (let y = 0; y < H; y++) g.wet.add(y * W + 5); let over = false, sat = 0; for (let i = 0; i < 20000; i++) { g.stepCritter(c, 1 / 60); over ||= c.x > 5; if (!c.mv && g.wet.has(c.y * W + c.x)) sat++; else sat = 0; assert.ok(sat < 12, `${kind} rests in a puddle`); } return over; };
  for (const kind of ['chick', 'pigeon', 'frog', 'mouse']) assert.ok(wall(kind), kind);
  const s = set(['puddle', 7, 4]); assert.ok(!s.bare(7, 4) && !s.plain(7, 4) && !s.vacant(7, 4), 'nothing turns up in it');
});

test('a burning campfire hurts on its own tile only: Mimi can walk all the way round it', () => {
  const g = set(['campfire', 6, 5]);
  walk(g, [right, right, right, down, down, left, left, up, up, left]); assert.deepEqual([g.mimi.x, g.mimi.y, g.lives, g.fires[0].state], [4, 4, 3, 'burn']);
});

test('dogs get through a wall of boxes with a vent in it, but not through one with a campfire in it', () => {
  for (const [kind, want] of [['vent', true], ['campfire', false]]) {
    const g = set([kind, 6, 5]), d = dog(g, 'dalmatian', 6, 1); Object.assign(g.mimi, { x: 6, y: 9 }); put(g, ...Array.from({ length: W }, (_, x) => [x, 5]));
    for (let i = 0; i < 12 * 60 && g.lives === 3; i++) g.update(1 / 60, { dirs: [] });
    assert.equal(g.lives < 3, want, kind); assert.ok(!g.box(6, 5) && d);
  }
});
