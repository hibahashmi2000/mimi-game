// What the level studio says about a room: how hard it is, and what is wrong with it. Only arithmetic, so it costs nothing to ask again after every change.
import { Game, DIRS } from './game.js';
import { DOGS, KINDS, PIECES, STILL, W, H, ROW } from './levels.js';

const D4 = Object.values(DIRS), key = (x, y) => y * ROW + x, sum = l => l.reduce((a, b) => a + b, 0), cap = n => Math.max(0, Math.min(1, n));
const share = L => L.w * L.h / (W * H); // its size against the usual one
const tiles = (L, ok) => { const l = []; for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (ok(x, y)) l.push([x, y]); return l; };
const bare = L => { const g = new Game(0, () => .5, { ...L, waves: [{ kind: 'fish', n: 0, at: [] }], dogs: [], boxes: [], max: 0 }); return g; };
const rule = (L, ...rules) => L.pieces.filter(p => rules.includes(PIECES[p.kind].rule)).map(p => [p.x, p.y]);
export const small = L => L.pieces.filter(p => PIECES[p.kind].rule === 'block' && p.w * p.h === 1).map(p => [p.x, p.y]); // set pieces that do the same as a block
// Where Mimi can get, and how: not through puddles, over a campfire once she has put it out, and one way only from an arrow. shut: tiles she can't use, besides those.
function trips(g, L, shut = new Set()) {
  const ok = (x, y) => g.walk(x, y) && !shut.has(key(x, y)), all = tiles(L, ok), ways = (x, y) => D4.filter(v => ok(x + v.x, y + v.y));
  const next = new Map(all.map(([x, y]) => { const v = g.arrows.get(key(x, y)); return [key(x, y), (v && ok(x + v.x, y + v.y) ? [v] : ways(x, y)).map(v => key(x + v.x, y + v.y))]; })), back = new Map(all.map(t => [key(...t), []]));
  for (const [k, l] of next) for (const n of l) back.get(n).push(k);
  const flood = m => { const d = new Map([[key(...L.mimi), 0]]); for (const [k, n] of d) for (const q of m.get(k) || []) if (!d.has(q)) d.set(q, n + 1); return d; };
  return { all, ways, there: flood(next), home: flood(back) }; // there: steps from where she starts, home: the tiles she can get back from
}

// ---- The difficulty score: an estimate from 1 to 100 ----
// Every weight is here. When a score feels wrong in play, this is the place to change it.
export const WEIGHTS = {
  most: { catches: 45, dogs: 35, layout: 20 }, // what each part can add at most
  half: { catches: 22, dogs: 2.4 }, // the effort or threat that brings half of that
  effort: { fish: .3, bell: .35, chick: 1.5, pigeon: 2.4, frog: 3, dot: 3.4, mouse: 4.5 }, // one catch of each kind
  under: .5, // more for a catch that starts under a box, as Mimi has to clear it away first
  hunts: { patrol: 1, wander: .9, spot: 1.4, moods: 1.6, chase: 2, barge: 2, leap: 2, burrow: 2 }, // by a dog's brain: 1 never looks for Mimi, 2 always comes for her
  boxes: { one: 1.15, jump: 1.2, around: 1.3, under: 1.35, row: 1.4 }, // a dog that gets past boxes, by how well
  more: 1.25, // each dog after the first counts for more, as Mimi has to watch both
  layout: { walk: .35, narrow: .25, near: .25, boxes: .15, tight: .4, traps: .3 }, // shares of the layout part
};
export function threat(kind) {
  const B = DOGS[kind], { hunts, boxes } = WEIGHTS, speeds = [B.speed, B.charge, B.chase, B.jump].filter(Boolean);
  return sum(speeds) / speeds.length * hunts[B.brain] * (B.tunnel ? boxes.under : B.jump ? boxes.jump : B.tear ? boxes[B.tears || 'one'] : 1);
}
const hidden = (L, w) => (w.at || []).filter(([x, y]) => L.boxes.some(b => b[0] === x && b[1] === y)).length;
export function score(L) {
  const { most, half, effort, more, layout: S } = WEIGHTS, part = (k, n) => most[k] * (1 - 2 ** (-n / half[k])); // rises with every piece, but never past the most
  const g = bare(L), far = g.distances(...L.mimi), { all: floor, ways, there } = trips(g, L), steps = l => { const d = l.map(t => there.get(key(...t))).filter(n => n >= 0); return d.length ? sum(d) / d.length : 0; };
  const waves = L.waves.filter(w => w.n > 0), dogs = L.dogs.map(([k]) => threat(k)).sort((a, b) => b - a);
  // walk: how far Mimi is from the catches. narrow: tiles with only two ways, where she is easily cut off. near: how close the nearest dog starts. boxes: how many are in her way. tight: a room smaller than usual, with less space to get away from a dog.
  // traps: campfires, and puddles, which stop her but no dog
  const shape = {
    walk: waves.length ? cap((sum(waves.map(w => steps(w.at || (STILL.includes(w.kind) ? L.treats : floor)))) / waves.length - 4) / 8) : 0,
    narrow: cap(floor.filter(t => ways(...t).length < 3).length / floor.length / .6),
    near: L.dogs.length ? cap(1 - (Math.min(...L.dogs.map(([, x, y]) => far[key(x, y)]).filter(n => n >= 0), 18) - 3) / 15) : 0,
    boxes: cap(L.boxes.length / 60 / share(L)), traps: cap((rule(L, 'fire').length + rule(L, 'wet').length / 3) / 6 / share(L)), tight: L.dogs.length ? cap((1 - share(L)) * 1.5) : 0,
  };
  const parts = { catches: Math.round(part('catches', sum(waves.map(w => w.n * effort[w.kind] + WEIGHTS.under * hidden(L, w))))), dogs: Math.round(part('dogs', sum(dogs.map((t, i) => i ? t * more : t)))), layout: Math.round(most.layout * cap(sum(Object.keys(S).map(k => S[k] * shape[k])))) };
  return { total: Math.max(1, sum(Object.values(parts))), parts };
}

// ---- What is wrong with a room ----
// Each finding is { bad, text, at }. bad: the room can't be played like this. Otherwise it breaks one of the design rules in CLAUDE.md, and that is allowed. at: the tiles it is about.
const MIRROR = { arrowLeft: 'arrowRight', arrowRight: 'arrowLeft' };
export function check(L, before) {
  const found = [], say = (at, text, bad = false) => { if (at === true || at.length) found.push({ bad, text, at: at === true ? [] : at }); };
  const g = bare(L), reach = g.distances(...L.mimi), laid = new Set(L.boxes.map(t => key(...t))), fires = new Set(rule(L, 'fire').map(t => key(...t)));
  const { all: floor, ways, there, home } = trips(g, L), dry = trips(g, L, fires).there, near = trips(g, L, laid);
  const packed = L.boxes.length > 40 * share(L), most = Math.round(11 * share(L)), blocks = [...L.blocks, ...small(L)], spots = L.waves.flatMap(w => w.at || (STILL.includes(w.kind) ? L.treats : []));
  const once = l => [...new Map(l.map(t => [key(...t), t])).values()], cut = t => !there.has(key(...t));
  const uneven = l => { const s = new Set(l.map(([x, y]) => key(x, y))); return l.filter(([x, y]) => !s.has(key(L.w - 1 - x, y))); };
  // The middle column has no other side, and neither has a large piece that stands as near the middle as it can
  const alone = p => Math.abs(p.x * 2 + p.w - L.w) > (p.w * p.h > 1 ? 1 : 0) && !L.pieces.some(o => o.kind === (MIRROR[p.kind] || p.kind) && o.y === p.y && o.x === L.w - p.w - p.x);

  if (!L.waves.some(w => w.n > 0)) say(true, 'There is nothing to catch yet.', true);
  say(once(spots).filter(cut), 'Mimi can’t reach some of the catches.', true);

  L.waves.forEach((w, i) => { if (!w.n) say(true, `Wave ${i + 1} is empty, so it will be skipped.`); });
  const order = L.waves.map(w => KINDS.indexOf(w.kind));
  if (order.some((k, i) => i && k <= order[i - 1])) say(true, 'The waves don’t go from easy to hard, with a new kind each time.');
  if (order.length > 3) say(true, `${order.length} waves make a long room. The rule is three at most.`);
  say(floor.filter(cut), 'Mimi can’t get to part of the floor.');
  say(floor.filter(t => !cut(t) && !home.has(key(...t))), 'Arrows carry Mimi here, and she can’t get away again.');
  say(floor.filter(t => !cut(t) && !fires.has(key(...t)) && !dry.has(key(...t))), 'Mimi can only get here over a campfire, so she has to put it out first.');
  say(floor.filter(t => !cut(t) && ways(...t).length < 2), 'Dead end: a dog can trap Mimi here.');
  if (!packed) {
    say(floor.filter(t => !cut(t) && !laid.has(key(...t)) && ways(...t).length > 1 && (!near.there.has(key(...t)) || near.ways(...t).length < 2)), 'The boxes at the start make a dead end here, until Mimi clears them.');
  } else if (L.dogs.length && !L.dogs.some(([k, x, y]) => DOGS[k].tear || DOGS[k].tunnel || near.there.has(key(x, y)))) say(true, 'The room is packed with boxes, but no dog here gets through them, so none will reach Mimi.');
  say(once([...uneven(L.blocks), ...uneven(L.boxes), ...L.pieces.filter(alone).map(p => [p.x + (p.w - 1 >> 1), p.y + (p.h - 1 >> 1)])]), 'The room is not the same on the left and the right.');
  say(once([...spots, ...L.boxes]).filter(([x, y]) => g.solid.has(key(x, y + 1))), 'What stands below hides what lies here.');
  if (L.theme !== 'party' && blocks.length > most) say(true, `${blocks.length} blocks of one tile. The rule is ${most} at most${share(L) === 1 ? '' : ' at this size'}, so that there is space for long rows of boxes.`);
  say(L.dogs.filter(([, x, y]) => reach[key(x, y)] >= 0 && reach[key(x, y)] < 6).map(([, x, y]) => [x, y]), 'A dog starts less than 6 steps from Mimi.');
  say(L.dogs.filter(([, x, y]) => reach[key(x, y)] < 0).map(([, x, y]) => [x, y]), 'A dog starts where it can never get to Mimi.');
  if (!L.dogs.length) say(true, 'There is no dog in this room.');
  if (L.dogs.length > 2) say(true, `${L.dogs.length} dogs. The rule is two at most.`);
  if (L.dogs.some(([k]) => k === 'bulldog') && !tiles(L, (x, y) => !x || !y || x === L.w - 1 || y === L.h - 1).some(t => g.solid.has(key(...t)))) say(true, 'With no block on the outer edge, a bulldog may circle it for ever.');
  if (L.w > 15) say(true, 'On a phone held upright, the tiles of such a wide room get very small.');
  if (before && score(L).total < score(before).total) say(true, `Easier than the room before it, ${before.name}.`);
  return found.sort((a, b) => b.bad - a.bad);
}
