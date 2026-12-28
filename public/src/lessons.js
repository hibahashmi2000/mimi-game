// How to play, one step at a time. Each step is a tiny scene that runs on the real rules, so it can never teach something untrue.
// No drawing here, so the tests can play every scene through.
import { Game, DIRS } from './game.js';
import { LEVELS } from './levels.js';

// The part of the practice room that is shown, in tiles
export const SHOWN = { x: 2, y: 4, w: 9, h: 6 };
const PACE = .8; // a little slower than play, so it is easy to follow

const ROOM = { name: 'Practice', theme: 'bedroom', hero: { kind: 'bed', x: 5, y: 0, w: 3, h: 3 }, blocks: [[2, 4], [10, 4], [2, 9], [10, 9]], treats: [], boxes: [], dogs: [], mimi: [3, 6], max: 0, par: 99, nip: false, waves: [{ kind: 'fish', n: 99 }], pace: LEVELS[0].pace };
const awake = (g, more) => Object.assign(g.dogs[0], { wait: 0, dir: DIRS.right }, more);
const prey = (g, kind, x, y) => g.critters.push(Object.assign(g.actor(x, y, kind), { tired: 0, balk: 0, rest: 9, hue: 0, age: 0 }));

// Only what a player needs to start, in one or two short sentences a step.
// script: u d l r and a number of tiles to walk, w and seconds to wait, Y to tap yarn, X to swish.
// still: the moment shown to anyone who has asked for less motion.
export const LESSONS = [
  { title: 'Move', still: 1.2, text: 'Use the {move} to move Mimi.',
    room: { mimi: [3, 8] }, script: 'w.5 r3 w.2 u3 w.2 r3 w.2 d3 w.2 l6' },
  { title: 'Swish your tail', still: 1.75, text: '{swish} to make nearby dogs sneeze.',
    room: { mimi: [6, 7], dogs: [['bulldog', 1, 7]] }, script: 'w1.6 X w.4 r3 u2 w.9', set: g => awake(g, { wait: .9 }) },
  { title: 'Roll out yarn', still: 2.9, text: '{yarn} to block the way. Face the yarn and repeat to roll it back.',
    room: { mimi: [10, 7], dogs: [['bulldog', 6, 4]], blocks: [[2, 4], [10, 4], [2, 9], [10, 9], [2, 7]] }, script: 'w.5 l1 w.3 Y w2.6 Y w.6 l4 w.8', set: g => awake(g, { wait: 1.5, dir: DIRS.down }) },
  { title: 'Avoid the dogs', still: 2, text: 'If a dog touches Mimi, you lose a heart.',
    room: { mimi: [8, 7], dogs: [['dachshund', 2, 7]] }, script: 'w1.9 u2 r2 d3 w.3', set: g => awake(g, { wait: .5 }) },
  { title: 'Catch them all', still: 1.2, text: 'Catch all the prey to win the room.',
    room: { mimi: [3, 8], treats: [[5, 8], [7, 5]] }, script: 'w.6 r2 w.2 u3 w.2 r2 w.2 d3 w.2 r2 w1.6',
    set(g) { prey(g, 'mouse', 5, 5); prey(g, 'pigeon', 7, 8); prey(g, 'frog', 9, 8); g.stepCritter = () => {}; g.left = 5; } },
];

export class Lesson {
  constructor(n) { this.lesson = LESSONS[n]; this.restart(); }
  restart() {
    const { room, script, set } = this.lesson, g = this.game = new Game(0, () => .5, { ...ROOM, ...room });
    g.bowlIn = g.nipIn = Infinity; g.left = 99; set?.(g);
    this.todo = script.split(' '); this.now = null; this.yarn = false; this.t = 0; this.next();
  }
  next() {
    const s = this.todo.shift(), m = this.game.mimi, n = +s?.slice(1), v = { u: DIRS.up, d: DIRS.down, l: DIRS.left, r: DIRS.right }[s?.[0]];
    if (!s) this.now = null;
    else if (v) this.now = { v, x: m.x + v.x * n, y: m.y + v.y * n };
    else if (s[0] === 'w') this.now = { wait: n };
    else { if (s === 'X') this.swish = true; else this.yarn = true; this.next(); }
  }
  // the direction "held" right now: asked for by the rules at every tile, so Mimi turns corners without a pause
  get dirs() {
    const m = this.game.mimi;
    while (this.now?.v && !m.mv && m.x === this.now.x && m.y === this.now.y) this.next();
    return this.now?.v ? [this.now.v] : [];
  }
  // Moves the scene on, starting over at its end. Returns what happened, as the game itself would report it.
  step(dt) {
    dt *= PACE; this.t += dt;
    if (this.now?.wait && (this.now.wait -= dt) <= 0) this.next();
    if (this.game.state === 'won' && this.now?.v) this.next(); // the room is won: stand still and enjoy it
    if (!this.now) { this.restart(); return []; }
    const me = this;
    this.game.update(dt, { get dirs() { return me.dirs; }, tap: null, yarn: this.yarn, swish: !!this.swish }); this.swish = this.yarn = false;
    return this.game.events.splice(0);
  }
}
