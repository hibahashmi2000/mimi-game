import { Game, DIRS, YARN_MAX } from './game.js';
import { LEVELS, DOGS } from './levels.js';
import { View, drawTitle, VW, VH } from './render.js';
import { item, mouseSprite, pigeonSprite, frogSprite, dotSprite, bagSprite } from './sprites.js';
import { frame, blanket } from './tiles.js';
import { play, music, mute, unlock } from './audio.js';
import { upgrade, isOpen } from './save.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches;
const view = new View($('game')), menu = $('menu');
let game = null, mode = 'menu', last = 0, clock = 0, shownLives = -1, toastUntil = 0;

const KEY = 'mimi-yarn-chase';
const save = { stars: {}, best: {}, muted: false, rooms: 10 };
try { const old = localStorage.getItem(KEY); if (old) Object.assign(save, upgrade(JSON.parse(old))); } catch { /* storage is optional */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage is optional */ } };

// Interface art: wooden frames, a woven flower pattern behind everything, and icons
for (const [k, v] of [['btn', 'btn'], ['go', 'go'], ['gold9', 'gold'], ['tray9', 'tray']]) document.documentElement.style.setProperty('--' + k, `url(${frame(v)})`);
document.body.style.background = `url(${blanket()}) 0 0 / 96px`; document.body.style.imageRendering = 'pixelated';
const paint = (c, s) => { c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); return c; };
const copy = s => paint(document.createElement('canvas'), s);
const icon = rows => { const c = document.createElement('canvas'); c.width = c.height = 12; const g = c.getContext('2d'); g.fillStyle = '#2a1418'; rows.forEach((q, y) => [...q].forEach((v, x) => { if (v === 'x') g.fillRect(x, y, 1, 1); })); return c; };
const ON = ['....x.......', '...xx...x...', '..xxx.x..x..', 'xxxxx..x.x..', 'xxxxx..x.x..', 'xxxxx..x.x..', 'xxxxx..x.x..', '..xxx.x..x..', '...xx...x...', '....x.......'], OFF = ['....x.......', '...xx.......', '..xxx.x...x.', 'xxxxx..x.x..', 'xxxxx...x...', 'xxxxx...x...', 'xxxxx..x.x..', '..xxx.x...x.', '...xx.......', '....x.......'];
$('pause').append(icon(['', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...', '.xxx..xxx...']));
const ARROW = icon(['', '', '.....xx.....', '....xxxx....', '...xxxxxx...', '..xxxxxxxx..', '.xxxxxxxxxx.']);
[...$('pad').children].forEach((c, i) => { const a = copy(ARROW); a.style.transform = `rotate(${[0, 180, 270, 90][i]}deg)`; c.append(a); });
paint($('iYarn'), item('yarn')); paint($('iClock'), item('clock'));
for (let i = 0; i < 3; i++) $('lives').append(copy(item('heart')));

// Input
const held = [], input = { tap: null, swish: false, yarn: false };
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
const press = n => { const v = DIRS[n]; if (!held.includes(v)) { held.unshift(v); input.tap = v; } };
const release = n => { const i = held.indexOf(DIRS[n]); if (i >= 0) held.splice(i, 1); };
const letGo = () => { held.length = 0; Object.assign(input, { tap: null, swish: false, yarn: false }); };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyM') return setMute(!save.muted);
  if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'play') pause(); else if (mode === 'pause') resume(); return; }
  if (mode !== 'play') return;
  if (KEYS[e.code]) { e.preventDefault(); if (!e.repeat) press(KEYS[e.code]); }
  if (e.code === 'Space') { e.preventDefault(); input.yarn = true; }
  if ((e.code === 'KeyX' || e.key === 'Shift') && !e.repeat) input.swish = true;
});
addEventListener('keyup', e => { if (KEYS[e.code]) release(KEYS[e.code]); if (e.code === 'Space') { input.yarn = false; if (mode === 'play') e.preventDefault(); } });
addEventListener('blur', () => { letGo(); if (mode === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(); });

const pad = $('pad'), arrows = ['up', 'down', 'left', 'right'];
let padDir = null;
const steer = e => {
  const r = pad.getBoundingClientRect(), x = e.clientX - r.x - r.width / 2, y = e.clientY - r.y - r.height / 2;
  if (Math.hypot(x, y) < 14) return;
  const n = Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down');
  if (n !== padDir) { if (padDir) release(padDir); press(padDir = n); arrows.forEach((a, i) => pad.children[i].classList.toggle('on', a === n)); }
};
const padUp = () => { if (padDir) release(padDir); padDir = null; for (const i of pad.children) i.classList.remove('on'); };
pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); steer(e); });
pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) steer(e); });
pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp);
$('bYarn').addEventListener('pointerdown', e => { $('bYarn').setPointerCapture(e.pointerId); input.yarn = true; });
for (const t of ['pointerup', 'pointercancel']) $('bYarn').addEventListener(t, () => { input.yarn = false; });
$('bSwish').addEventListener('pointerdown', () => { input.swish = true; });
addEventListener('contextmenu', e => { if (touch) e.preventDefault(); });

// Screens
const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);
function show(html, home) { menu.className = home ? 'home' : ''; menu.innerHTML = `<div class="card">${html}</div>`; menu.querySelector('.go')?.focus({ preventScroll: true }); }
function home() {
  mode = 'menu'; game = null; music(false); $('hud').hidden = $('tray').hidden = $('touch').hidden = $('stage').hidden = true;
  const next = Math.min(LEVELS.length - 1, LEVELS.findIndex((_, i) => !save.stars[i]) < 0 ? 0 : LEVELS.findIndex((_, i) => !save.stars[i]));
  show(`<canvas class="scene" id="scene" width="300" height="170" role="img" aria-label="Mimi sitting on her yarn next to a bulldog"></canvas>
    <h1>Mimi's Yarn Chase</h1><p>Loop yarn round the mice. Don't let the dogs catch you.</p>
    <div class="row"><button class="go" data-level="${next}">Play</button><button data-do="help">How to play</button></div>
    <div class="rooms">${LEVELS.map((L, i) => `<button data-level="${i}" ${isOpen(save, i) ? '' : 'disabled'}>${L.name.replace(/ (\d)/, '\u00a0$1')}<span class="stars" aria-label="${save.stars[i] || 0} of 3 stars">${starText(save.stars[i] || 0)}</span></button>`).join('')}</div>`, true);
}
const HELP = () => `<h2>How to play</h2><div class="keys">${(touch
  ? [['Pad', 'Move'], ['Hold Yarn', 'Leave a trail'], ['Swish', 'Make nearby dogs sneeze']]
  : [['Arrows or WASD', 'Move'], ['Hold Space', 'Leave a yarn trail'], ['X or Shift', 'Tail swish: nearby dogs sneeze'], ['P and M', 'Pause and mute']]).map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join('')}</div>
  <p>Walk back onto your own trail to close the loop. Everything inside is caught, and dogs get tangled. More critters in one loop score far more.</p>
  <p>Mice won't cross your yarn, so you can fence them in. Most dogs trip over it, but that snaps it.</p>
  <p>You hunt one thing at a time, and each is harder than the last. Fish stay still and mice run. Pigeons need a loop in the air, but you can walk into them once they land.</p>
  <p>Every dog thinks differently. The bulldog just walks straight ahead, the puppy charges when it sees you, the dachshund sniffs out your path, the shepherd takes the shortest way, and the collie cuts you off.</p>
  <p>Later rooms add laser dots, to pounce on when they stop, and frogs, which leap over yarn but rest when they land.</p>
  <p>A full food bowl gives back a lost heart. Beat the clock for an extra star.</p>
  <p>Sit in a box to hide, and grab catnip to bowl dogs over. A box or a swish also wipes your scent.</p>`;
function begin(i) {
  game = new Game(i); view.start(game); letGo(); shownLives = -1; mode = 'play'; menu.innerHTML = '';
  $('hud').hidden = $('tray').hidden = $('stage').hidden = false; $('touch').hidden = !touch;
  unlock(); music(true); slots(); fit();
}
// The tray shows what this wave still needs: bagged fish as a number, prey as one picture each.
const CATCH = {
  fish: ['bagged fish', () => bagSprite(0)], mouse: ['mice', () => mouseSprite(false, 0, false)], pigeon: ['pigeons', n => pigeonSprite(n % 3, false, 'stand')],
  frog: ['frogs', () => frogSprite(false, 0)], dot: ['laser dots', () => dotSprite(1)],
};
function slots() {
  const { kind, n } = game.level.waves[game.wave], pic = CATCH[kind][1], text = (t, id) => Object.assign(document.createElement('b'), { textContent: t, id });
  $('slots').replaceChildren(text(`${game.wave + 1}/${game.level.waves.length}`, 'wave'), ...(kind === 'fish' ? [copy(pic(0)), text('', 'treats')]
    : Array.from({ length: n }, (_, i) => Object.assign(copy(pic(i)), { className: 'prey' }))));
  $('slots').dataset.n = '';
}
function pause() { mode = 'pause'; letGo(); music(false); show(`<h2>Paused</h2><div class="row"><button class="go" data-do="resume">Keep playing</button><button data-level="${game.index}">Restart</button><button data-do="home">All rooms</button></div>${HELP().replace('<h2>How to play</h2>', '')}`); }
function resume() { mode = 'play'; menu.innerHTML = ''; music(true); }
// Advice after a lost room, about its cleverest dog
const ADVICE = {
  bulldog: 'The bulldog only turns when it bumps into something, so step out of its line.', puppy: 'Step round a corner when the puppy barks. It charges straight on until it bumps into something.',
  dachshund: 'Swish your tail and the dachshund loses your scent.', shepherd: "Run across the shepherd's path with yarn out and it will trip.", collie: 'Double back when the collie runs ahead of you, or close a loop round it.',
};
function finish() {
  mode = 'over'; music(false); letGo();
  const i = game.index, won = game.state === 'won', more = i + 1 < LEVELS.length;
  if (won) { save.stars[i] = Math.max(save.stars[i] || 0, game.stars); save.best[i] = Math.max(save.best[i] || 0, game.score); store(); }
  setTimeout(() => { if (mode !== 'over') return; show(won
    ? `<h2>${more ? 'Room cleared!' : 'The house is yours!'}</h2><span class="stars big" aria-label="${game.stars} of 3 stars">${starText(game.stars)}</span>
       <p>${game.score} points, including ${game.bonus} for speed. Your best here is ${save.best[i]}.</p>
       <p>Stars: clear the room, lose no lives${game.hits ? ' (missed)' : ''}, finish within ${game.level.par} seconds${game.time > game.level.par ? ` (took ${Math.round(game.time)})` : ''}.</p>
       <div class="row">${more ? `<button class="go" data-level="${i + 1}">Next room</button>` : ''}<button data-level="${i}">Play again</button><button data-do="home">All rooms</button></div>`
    : `<h2>The dogs win this time</h2><p>${game.level.waves.length - game.wave === 1 ? 'You reached the last wave.' : `You reached wave ${game.wave + 1} of ${game.level.waves.length}.`} ${ADVICE[Object.keys(DOGS).findLast(k => game.dogs.some(d => d.kind === k))]}</p>
       <div class="row"><button class="go" data-level="${i}">Try again</button><button data-do="home">All rooms</button></div>`); }, 900);
}
menu.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.level) return begin(+b.dataset.level);
  ({ home, resume, help: () => show(HELP() + '<button class="go" data-do="home">Got it</button>', true) })[b.dataset.do]?.();
});
$('pause').addEventListener('click', () => { if (mode === 'play') pause(); });
function setMute(v) { save.muted = v; store(); mute(v); $('mute').replaceChildren(icon(v ? OFF : ON)); $('mute').setAttribute('aria-pressed', v); }
$('mute').addEventListener('click', () => { setMute(!save.muted); $('mute').blur(); });
function toast(t, s = 1.6) { $('toast').textContent = t; $('toast').classList.add('on'); toastUntil = clock + s; }

function fit() {
  if ($('stage').hidden) return;
  const seen = id => ($(id).hidden ? 0 : $(id).offsetHeight + 8), dpr = devicePixelRatio || 1;
  $('game').style.width = $('game').style.height = '0'; // measure without the board, which could widen a phone's page
  $('hud').style.maxWidth = $('tray').style.maxWidth = $('touch').style.maxWidth = '';
  const side = matchMedia('(max-height:480px) and (orientation:landscape)').matches; // panels sit beside the board
  const { clientWidth, clientHeight } = document.documentElement;
  const k = Math.max(.5, Math.min((clientWidth - (side ? 376 : 28)) / VW, (clientHeight - (side ? 32 : 40 + seen('hud') + seen('tray') + seen('touch'))) / VH));
  const whole = Math.floor(k * dpr) / dpr, s = whole / k > .88 ? whole : k; // prefer exact pixels when it costs little size
  view.size(Math.ceil(s * dpr));
  $('game').style.width = VW * s + 'px'; $('game').style.height = VH * s + 'px'; $('game').style.imageRendering = 'auto';
  if (!side) $('hud').style.maxWidth = $('tray').style.maxWidth = $('touch').style.maxWidth = VW * s + 20 + 'px';
}
addEventListener('resize', fit);

const SAY = { empty: 'Out of yarn! Let go to wind it back in.', bite: 'The puppy bit through your yarn!', trip: 'Tripped! But your yarn snapped.', nip: 'Catnip! Bowl the dogs over!', back: 'Back again! One heart lost. Run!', heal: 'A full bowl! One heart back.' };
function hud() {
  if (shownLives !== game.lives) { shownLives = game.lives; [...$('lives').children].forEach((c, i) => c.classList.toggle('off', i >= game.lives)); $('lives').setAttribute('aria-label', `${game.lives} lives`); }
  const { kind, n } = game.level.waves[game.wave], left = `${game.left}`;
  if ($('slots').dataset.n !== left) {
    $('slots').dataset.n = left;
    $('slots').setAttribute('aria-label', `Wave ${game.wave + 1} of ${game.level.waves.length}: ${left} ${CATCH[kind][0]} left`);
    if ($('treats')) $('treats').textContent = left;
    [...$('slots').querySelectorAll('.prey')].forEach((c, i) => c.classList.toggle('got', i < n - game.left));
  }
  $('score').textContent = String(game.score).padStart(5, '0');
  const t = Math.max(0, Math.ceil(game.level.par - game.time)); $('clock').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; $('time').className = t ? '' : 'late';
  $('yarn').style.width = game.yarn / YARN_MAX * 100 + '%'; $('yarn').className = game.yarn < 6 ? 'low' : '';
  $('bSwish').disabled = false; $('bSwish').style.opacity = game.swish ? .45 : 1;
}
function loop(t) {
  const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; clock += dt;
  if ($('scene')) drawTitle($('scene'), calm ? 0 : clock);
  if (game && mode !== 'menu') {
    if (mode === 'play') {
      const step = { dirs: held, tap: input.tap, yarn: input.yarn, swish: input.swish };
      game.update(dt, step); input.tap = game.mimi.mv && step.tap ? step.tap : null; input.swish = false;
      for (const e of game.events.splice(0)) {
        view.event(e); play(e);
        if (e.type === 'wave') { const { tip } = game.level.waves[e.n]; slots(); fit(); toast(touch ? tip.replace(/hold Space/i, m => m.replace('Space', 'Yarn')) : tip, touch && e.n ? 3 : 5); }
        if (e.type === 'hit') toastUntil = 0; // on a phone the message would cover the ghost
        if (SAY[e.type]) toast(SAY[e.type]);
        if (e.type === 'loop' && e.n > 1) toast(`${e.n} in one loop!`);
      }
      if (game.state !== 'play') finish();
    }
    if (mode !== 'pause') view.tick(dt);
    view.draw(clock); hud();
    if (clock > toastUntil) $('toast').classList.remove('on');
  }
  requestAnimationFrame(loop);
}
setMute(save.muted); home(); requestAnimationFrame(loop);
