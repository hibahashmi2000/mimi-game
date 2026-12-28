// What the level studio says about a room: how hard it is, and what is wrong with it. Only arithmetic, so it costs nothing to ask again after every change.
import { Game, DIRS } from './game.js';
import { DOGS, KINDS, STILL, W, H, ROW } from './levels.js';

const D4 = Object.values(DIRS), key = (x, y) => y * ROW + x, sum = l => l.reduce((a, b) => a + b, 0), cap = n => Math.max(0, Math.min(1, n));
const share = L => L.w * L.h / (W * H); // its size against the usual one
const tiles = (L, ok) => { const l = []; for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (ok(x, y)) l.push([x, y]); return l; };
const bare = L => { const g = new Game(0, () => .5, { ...L, waves: [{ kind: 'fish', n: 0, at: [] }], dogs: [], max: 0 }); return g; };

// ---- The difficulty score: an estimate from 1 to 100 ----
// Every weight is here. When a score feels wrong in play, this is the place to change it.
export const WEIGHTS = {
  most: { catches: 45, dogs: 35, layout: 20 }, // what each part can add at most
  half: { catches: 22, dogs: 2.4 }, // the effort or threat that brings half of that
  effort: { fish: .3, bell: .35, chick: 1.5, pigeon: 2.4, frog: 3, dot: 3.4, mouse: 4.5 }, // one catch of each kind
  hunts: { patrol: 1, wander: .9, spot: 1.4, moods: 1.6, chase: 2, barge: 2, leap: 2, burrow: 2 }, // by a dog's brain: 1 never looks for Mimi, 2 always comes for her
  yarn: { one: 1.15, jump: 1.2, around: 1.3, under: 1.35, row: 1.4 }, // a dog that gets past yarn, by how well
  more: 1.25, // each dog after the first counts for more, as Mimi has to watch both
  layout: { walk: .35, narrow: .25, near: .25, yarn: .15, tight: .4 }, // shares of the layout part
};
export function threat(kind) {
  const B = DOGS[kind], { hunts, yarn } = WEIGHTS, speeds = [B.speed, B.charge, B.chase, B.jump].filter(Boolean);
  return sum(speeds) / speeds.length * hunts[B.brain] * (B.tunnel ? yarn.under : B.jump ? yarn.jump : B.tear ? yarn[B.tears || 'one'] : 1);
}
export function score(L) {
  const { most, half, effort, more, layout: S } = WEIGHTS, part = (k, n) => most[k] * (1 - 2 ** (-n / half[k])); // rises with every piece, but never past the most
  const g = bare(L), far = g.distances(...L.mimi), floor = tiles(L, (x, y) => g.open(x, y)), steps = l => { const d = l.map(([x, y]) => far[key(x, y)]).filter(n => n >= 0); return d.length ? sum(d) / d.length : 0; };
  const waves = L.waves.filter(w => w.n > 0), dogs = L.dogs.map(([k]) => threat(k)).sort((a, b) => b - a);
  // walk: how far Mimi is from the catches. narrow: tiles with only two ways, where she is easily cut off. near: how close the nearest dog starts. yarn: how much is in her way. tight: a room smaller than usual, with less space to get away from a dog
  const shape = {
    walk: waves.length ? cap((sum(waves.map(w => steps(w.at || (STILL.includes(w.kind) ? L.treats : floor)))) / waves.length - 4) / 8) : 0,
    narrow: cap(floor.filter(([x, y]) => D4.filter(v => g.open(x + v.x, y + v.y)).length < 3).length / floor.length / .6),
    near: L.dogs.length ? cap(1 - (Math.min(...L.dogs.map(([, x, y]) => far[key(x, y)]).filter(n => n >= 0), 18) - 3) / 15) : 0,
    yarn: cap(L.yarn.length / 60 / share(L)), tight: L.dogs.length ? cap((1 - share(L)) * 1.5) : 0,
  };
  const parts = { catches: Math.round(part('catches', sum(waves.map(w => w.n * effort[w.kind])))), dogs: Math.round(part('dogs', sum(dogs.map((t, i) => i ? t * more : t)))), layout: Math.round(most.layout * cap(sum(Object.keys(S).map(k => S[k] * shape[k])))) };
  return { total: Math.max(1, sum(Object.values(parts))), parts };
}

// ---- What is wrong with a room ----
// Each finding is { bad, text, at }. bad: the room can't be played like this. Otherwise it breaks one of the design rules in CLAUDE.md, and that is allowed. at: the tiles it is about.
export function check(L, before) {
  const found = [], say = (at, text, bad = false) => { if (at === true || at.length) found.push({ bad, text, at: at === true ? [] : at }); };
  const g = bare(L), reach = g.distances(...L.mimi), wool = new Set(L.yarn.map(([x, y]) => key(x, y))), near = g.distances(...L.mimi, wool);
  const packed = L.yarn.length > 40 * share(L), most = Math.round(11 * share(L)), spots = L.waves.flatMap(w => w.at || (STILL.includes(w.kind) ? L.treats : []));
  const once = l => [...new Map(l.map(t => [key(...t), t])).values()], cut = ([x, y]) => reach[key(x, y)] < 0;
  const uneven = l => { const s = new Set(l.map(([x, y]) => key(x, y))); return l.filter(([x, y]) => !s.has(key(L.w - 1 - x, y))); };
  const ways = (x, y, yarn) => D4.filter(v => g.open(x + v.x, y + v.y) && !(yarn && wool.has(key(x + v.x, y + v.y)))).length;

  if (!L.waves.some(w => w.n > 0)) say(true, 'There is nothing to catch yet.', true);
  say(once(spots).filter(cut), 'Mimi can’t reach some of the catches.', true);

  L.waves.forEach((w, i) => { if (!w.n) say(true, `Wave ${i + 1} is empty, so it will be skipped.`); });
  const order = L.waves.map(w => KINDS.indexOf(w.kind));
  if (order.some((k, i) => i && k <= order[i - 1])) say(true, 'The waves don’t go from easy to hard, with a new kind each time.');
  if (order.length > 3) say(true, `${order.length} waves make a long room. The rule is three at most.`);
  const floor = tiles(L, (x, y) => g.open(x, y));
  say(floor.filter(cut), 'Part of the floor is cut off by furniture.');
  const ends = floor.filter(t => !cut(t) && ways(...t) < 2);
  say(ends, 'Dead end: a dog can trap Mimi here.');
  if (!packed) {
    say(floor.filter(([x, y]) => !cut([x, y]) && !wool.has(key(x, y)) && ways(x, y) > 1 && (near[key(x, y)] < 0 || ways(x, y, true) < 2)), 'The starting yarn makes a dead end here, until Mimi clears it.');
  } else if (L.dogs.length && !L.dogs.some(([k]) => DOGS[k].tear || DOGS[k].tunnel)) say(true, 'The room is packed with yarn, but no dog here gets through it, so none will reach Mimi.');
  say(once([...uneven(L.blocks), ...uneven(L.yarn), ...uneven(L.boxes), ...L.heroes.filter(h => Math.abs(h.x * 2 + 3 - L.w) > 1 && !L.heroes.some(o => o.kind === h.kind && o.y === h.y && o.x === L.w - 3 - h.x)).map(h => [h.x + 1, h.y + 1])]), 'The room is not the same on the left and the right.');
  say(once([...spots, ...L.yarn]).filter(([x, y]) => y + 1 < L.h && !g.open(x, y + 1)), 'Furniture below hides what lies here.');
  if (L.theme !== 'party' && L.blocks.length > most) say(true, `${L.blocks.length} blocks. The rule is ${most} at most${share(L) === 1 ? '' : ' at this size'}, so that yarn has room to roll.`);
  say(L.dogs.filter(([, x, y]) => reach[key(x, y)] >= 0 && reach[key(x, y)] < 6).map(([, x, y]) => [x, y]), 'A dog starts less than 6 steps from Mimi.');
  say(L.dogs.filter(([, x, y]) => cut([x, y])).map(([, x, y]) => [x, y]), 'A dog starts where it can never get to Mimi.');
  if (!L.dogs.length) say(true, 'There is no dog in this room.');
  if (L.dogs.length > 2) say(true, `${L.dogs.length} dogs. The rule is two at most.`);
  if (L.dogs.some(([k]) => k === 'bulldog') && !L.blocks.some(([x, y]) => !x || !y || x === L.w - 1 || y === L.h - 1)) say(true, 'With no block on the outer edge, a bulldog may circle it for ever.');
  if (L.w > 15) say(true, 'On a phone held upright, the tiles of such a wide room get very small.');
  if (before && score(L).total < score(before).total) say(true, `Easier than the room before it, ${before.name}.`);
  return found.sort((a, b) => b.bad - a.bad);
}
