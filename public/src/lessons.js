// How to play, one step at a time. Each step is a tiny scene that runs on the real rules, so it can never teach something untrue.
// No drawing here, so the tests can play every scene through.
import { Game, DIRS } from './game.js';
import { LEVELS } from './levels.js';

// The part of the practice room that is shown, in tiles
export const SHOWN = { x: 2, y: 4, w: 9, h: 5 };
const PACE = .8; // a little slower than play, so it is easy to follow

const ROOM = { name: 'Practice', theme: 'bedroom', hero: { kind: 'bed', x: 5, y: 0, w: 3, h: 3 }, blocks: [[2, 4], [10, 4], [2, 8], [10, 8]], treats: [], boxes: [], dogs: [], mimi: [3, 6], max: 0, par: 99, nip: false, waves: [{ kind: 'fish', n: 99, }], pace: LEVELS[0].pace };
const awake = (g, more) => Object.assign(g.dogs[0], { wait: 0, dir: DIRS.right }, more);
// Prey that moves by script: mice pace up and down a row, the others arrive, settle and wait.
const prey = (g, kind, x, y, more) => g.critters.push(Object.assign(g.actor(x, y, kind), { tired: 0, balk: 0, rest: 9, hue: 0, age: 0 }, more));
const pacing = (g, from, to) => (c, dt) => g.move(c, dt, 1.4, () => { if (c.x <= from) c.dir = DIRS.right; if (c.x >= to) c.dir = DIRS.left; return c.dir; });
const arriving = (c, dt) => {
  c.age += dt; const t = (c.age - c.at) / c.takes;
  if (t >= 1 && c.from) { c.x += c.go.x; c.y += c.go.y; c.mv = null; c.p = 0; c.from = false; } else if (t > 0 && c.from) { c.mv = c.go; c.p = t; }
};

// script: u d l r and a number of tiles to walk, w and seconds to wait, Y and y to hold and let go of yarn, X to swish.
// still: the moment shown to anyone who has asked for less motion.
export const LESSONS = [
  { title: 'Grab the fish', still: 1.1, text: 'Move with the {move}. Walk into a bagged fish to grab it.',
    room: { mimi: [3, 7], treats: [[5, 7], [5, 5], [7, 5], [9, 5], [9, 7], [7, 7]] }, script: 'w.6 r2 w.2 u2 w.2 r4 w.2 d2 w.2 l2 w1.2' },
  { title: 'Lay some yarn', still: 2.1, text: '{hold} while you walk to leave a trail behind you. Let go to wind it back in. The yarn bar shows how much is left.',
    room: { mimi: [3, 7] }, script: 'w.6 Y r2 u2 r4 d2 l1 w.7 y w1' },
  { title: 'Close the loop', still: 2.9, text: "Step back onto your own trail and everything inside is caught. Catch more at once to score more. Mice won't cross your yarn, so fence them in.",
    room: { mimi: [4, 4] }, script: 'w.6 Y r4 d4 l4 u4 w.2 y w1.4',
    set(g) { prey(g, 'mouse', 5, 5); prey(g, 'mouse', 7, 7); g.stepCritter = pacing(g, 5, 7); } },
  { title: 'Mind the dogs', still: 2.8, text: "A dog's touch costs a heart. Lay yarn across its path and most dogs trip, but the yarn snaps. Close a loop round a dog to tangle it up.",
    room: { mimi: [5, 4], dogs: [['bulldog', 2, 6]] }, script: 'w.5 Y d4 r3 u2 w1.9 y w.6', set: g => awake(g, { wait: 1.3 }) },
  { title: 'Know the dogs', still: 1.5, list: [['bulldog', 'Bulldog: only walks straight.'], ['puppy', 'Puppy: charges when it sees you.'], ['dachshund', 'Dachshund: sniffs out your path.'], ['shepherd', 'Shepherd: takes the shortest way.'], ['collie', 'Collie: cuts you off, hops over yarn.']],
    room: { mimi: [8, 6], dogs: [['puppy', 2, 6]] }, script: 'w1.1 u2 w2.2', set: g => awake(g, { wait: .6 }) },
  { title: 'Swish your tail', still: 1.75, text: '{swish} when a dog gets close. It sneezes and loses your scent. Your tail needs a few seconds before the next one.',
    room: { mimi: [6, 6], dogs: [['bulldog', 1, 6]] }, script: 'w1.6 X w.4 r3 u2 w.9', set: g => awake(g) },
  { title: 'Catch quick prey', still: 1.2, list: [['pigeon', 'Pigeons fly. Loop them in the air, or walk into them once they land.'], ['frog', 'Frogs leap over yarn. Get them as they land.'], ['dot', 'Laser dots are too fast to chase. Pounce when they stop.']],
    room: { mimi: [3, 7] }, script: 'w1.5 r2 w1.4 u2 r2 w1.3 r2 d2 w1.2',
    set(g) {
      prey(g, 'pigeon', 9, 3, { at: .3, takes: 1.1, from: true, go: { x: -4, y: 4 }, dir: DIRS.left });
      prey(g, 'frog', 7, 8, { at: 2.6, takes: .5, from: true, go: { x: 0, y: -3 } });
      prey(g, 'dot', 12, 7, { at: 4.6, takes: .4, from: true, go: { x: -3, y: 0 }, dir: DIRS.left });
      g.stepCritter = arriving;
    } },
  { title: 'Use what you find', still: 1.5, list: [['bowl', 'A full food bowl gives back a lost heart.'], ['nip', 'Catnip lets you bowl dogs over.'], ['box', 'Sit still in a box to hide and lose your scent.'], ['clock', 'Beat the clock and lose no hearts for all three stars.']],
    room: { mimi: [3, 5], dogs: [['bulldog', 10, 5]], boxes: [[8, 7]] }, script: 'w.6 r2 w.4 r2 w.3 r3 w.3 l2 d2 w1.5',
    set(g) { awake(g, { dir: DIRS.left, wait: 1.3 }); g.lives = 2; g.bowl = { x: 5, y: 5, t: 99 }; g.nip = { x: 7, y: 5, t: 99 }; } },
];

export class Lesson {
  constructor(n) { this.lesson = LESSONS[n]; this.restart(); }
  restart() {
    const { room, script, set } = this.lesson, g = this.game = new Game(0, () => .5, { ...ROOM, ...room });
    g.bowlIn = g.nipIn = Infinity; g.left = 99; set?.(g);
    this.todo = script.split(' '); this.now = null; this.yarn = false; this.pawed = 0; this.t = 0; this.next();
  }
  next() {
    const s = this.todo.shift(), m = this.game.mimi, n = +s?.slice(1), v = { u: DIRS.up, d: DIRS.down, l: DIRS.left, r: DIRS.right }[s?.[0]];
    if (!s) this.now = null;
    else if (v) this.now = { v, x: m.x + v.x * n, y: m.y + v.y * n };
    else if (s[0] === 'w') this.now = { wait: n };
    else { if (s === 'X') this.swish = this.pawed = .5; else this.yarn = s === 'Y'; this.next(); }
  }
  // the direction "held" right now: asked for by the rules at every tile, so Mimi turns corners without a pause
  get dirs() {
    const m = this.game.mimi;
    while (this.now?.v && !m.mv && m.x === this.now.x && m.y === this.now.y) this.next();
    return this.now?.v ? [this.now.v] : [];
  }
  // Moves the scene on, starting over at its end. Returns what happened, as the game itself would report it.
  step(dt) {
    dt *= PACE; this.t += dt; this.pawed = Math.max(0, this.pawed - dt);
    if (this.now?.wait && (this.now.wait -= dt) <= 0) this.next();
    if (!this.now) { this.restart(); return []; }
    const me = this;
    this.game.update(dt, { get dirs() { return me.dirs; }, tap: null, yarn: this.yarn, swish: !!this.swish }); this.swish = 0;
    return this.game.events.splice(0);
  }
}
