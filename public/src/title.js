// The title picture: Mimi against the light, sitting on an upturned cardboard box and licking her paw.
// The one picture in the game that is not pixel art: smooth curves, dark silhouettes with a rim of light, and a few lighter strokes inside.
import { UI } from './tiles.js';

// Everything is measured from the middle of the box's top. BOUNDS is what has to fit in the space on the page: [left, top, width, height]
export const BOUNDS = [-240, -330, 480, 550];
const TAU = Math.PI * 2, D = UI.dusk, FLOOR = 176, WALL = 112; // FLOOR: where the front of the box stands. WALL: where the wall ends behind it
const path = d => new Path2D(d), both = d => [path(d), path(d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${-x} ${y}`))]; // both: a shape and its mirror image
const mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), fade = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');
const blend = (g, from, to, stops) => { const q = g.createLinearGradient(0, from, 0, to); stops.forEach((c, i) => q.addColorStop(i / (stops.length - 1), c)); return q; };
const line = (g, p, w, c = D.stroke) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(p); }, fill = (g, p, c) => { g.fillStyle = c; g.fill(p); };

// ---- Mimi. Her head is drawn round its own middle, so that it can tilt ----
const BODY = path('M-46 -176C-60 -140 -62 -112 -72 -84C-100 -62 -108 -18 -90 4C-60 12 60 12 90 4C108 -18 100 -62 72 -84C62 -112 60 -140 46 -176Z');
const HEAD = path('M0 -64C52 -64 84 -38 84 4C84 10 90 18 98 22C92 26 88 27 84 27C84 34 88 41 92 45C82 48 72 46 66 45C48 60 24 65 0 65C-24 65 -48 60 -66 45C-72 46 -82 48 -92 45C-88 41 -84 34 -84 27C-88 27 -92 26 -98 22C-90 18 -84 10 -84 4C-84 -38 -52 -64 0 -64Z');
const EARS = both('M-80 -14C-88 -52 -84 -88 -76 -106C-73 -112 -67 -112 -62 -107C-46 -92 -28 -74 -16 -56Z');
const INNER = both('M-70 -52C-72 -68 -71 -80 -69 -89C-60 -80 -51 -70 -44 -61');
const STRIPES = [path('M-27 -51C-27 -43 -26 -37 -24 -31'), path('M-5 -53C-5 -43 -5 -35 -5 -27'), path('M17 -51C16 -43 16 -37 14 -31')];
const LIDS = [path('M-56 4C-51 14 -36 15 -29 7'), path('M14 7C21 15 36 14 41 4')];
const NOSE = path('M-18 20C-14 18 -6 18 -2 20C-2 24 -7 28 -10 28C-13 28 -18 24 -18 20Z'), MOUTH = path('M-10 28C-10 34 -15 37 -23 35M-10 28C-10 34 -5 37 3 35');
const WHISKERS = [path('M-66 20C-84 15 -100 15 -118 20'), path('M-66 30C-84 31 -100 36 -114 45'), path('M50 20C76 15 98 15 118 20'), path('M50 30C74 31 96 36 114 45')];
const TUFTS = path('M4 -112C8 -104 14 -100 20 -100M14 -94C18 -86 24 -82 31 -82M-4 -90C-1 -84 3 -81 8 -80');

const FUR = path('M150 -152C157 -146 161 -138 162 -129M171 -132C176 -125 178 -117 178 -108M158 -112C163 -105 165 -97 165 -88');

// A plump limb along a curve: circles so close together that they make one smooth shape. at: [x, y, radius] for t from 0 to 1
function limb(at, n = 80) { const p = new Path2D(); for (let i = 0; i <= n; i++) { const [x, y, r] = at(i / n); p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); } return p; }
const curve = (p, t) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map(i => k.reduce((s, q, j) => s + q * p[j][i], 0)); };

const LICK = .8, LICKS = 3, REST = 2; // seconds: three licks, then a rest
export const HELD = LICK / 2; // the moment to show when nothing should move: her tongue on her paw
const lick = t => { const c = t % (LICK * LICKS + REST); return c < LICK * LICKS ? .5 - Math.cos(c / LICK * TAU) / 2 : 0; }; // 0: head up, 1: tongue on the paw

function mimi(g, t) {
  const on = lick(t), sway = Math.sin(t * 1.3) * 8, base = g.getTransform();
  const tail = limb(s => [...curve([[60, -16], [186, 14], [206, -120], [146 + sway, -190]], s), s < .68 ? mix(17, 33, ease(s / .68)) : mix(8, 33, Math.cos((s - .68) / .32 * Math.PI / 2) ** .8)]);
  const arm = limb(s => [...curve([[-46, -96], [-118, -62], [-116, -122], [-72, -150]], s), mix(24, 20, s)]);
  const paw = limb(s => [mix(-74, -58, s), mix(-150, -162, s), 23], 12);
  const dark = blend(g, -320, 10, D.cat), light = blend(g, -320, -10, [D.rim, D.rim, D.rim, fade(D.rim, .1)]);
  const faint = g.createLinearGradient(-86, 0, -54, 0); faint.addColorStop(0, D.stroke); faint.addColorStop(1, fade(D.stroke, 0)); // the arm's line ends softly at her shoulder
  const tilt = () => { g.translate(0, -160); g.rotate(.1 + on * .08); g.translate(0, on * 4 - 58); };
  const head = f => { g.save(); tilt(); f(); g.restore(); };
  const inside = (p, f) => { g.save(); g.clip(p); g.setTransform(base); f(); g.restore(); }; // f draws only where p is
  // The rim of light: every part is outlined first and filled later, so that only the outermost edge keeps it
  for (const p of [tail, BODY, arm, paw]) line(g, p, 7.5, light);
  head(() => { for (const p of [...EARS, HEAD]) line(g, p, 7.5, D.rim); });
  for (const p of [tail, BODY]) fill(g, p, dark);
  g.save(); g.translate(sway * .7, 0); line(g, FUR, 3.5); g.restore();
  inside(BODY, () => { line(g, TUFTS, 3.5); head(() => line(g, HEAD, 6)); });
  head(() => {
    for (const p of WHISKERS) line(g, p, 2.6, D.cat[0]);
    for (const p of [...EARS, HEAD]) fill(g, p, D.cat[0]);
    for (const p of INNER) line(g, p, 4); for (const p of STRIPES) line(g, p, 5);
    for (const p of LIDS) line(g, p, 5, D.face);
    if (on > .05) fill(g, limb(s => [mix(-14, -14 - 19 * on, s), mix(36, 36 + 11 * on, s), mix(6, 11, s * on)], 10), D.tongue);
    line(g, MOUTH, 4, D.face); fill(g, NOSE, D.face);
    g.save(); g.clip(HEAD); for (const p of WHISKERS) line(g, p, 2.6); g.restore();
  });
  // the raised paw lies over her, with a lighter line where it does
  const edge = () => { line(g, arm, 7, faint); line(g, paw, 7); };
  inside(BODY, edge); head(() => inside(HEAD, edge));
  fill(g, arm, dark); fill(g, paw, dark);
  line(g, path('M-84 -166C-80 -162 -77 -158 -76 -153M-68 -176C-64 -171 -62 -166 -62 -161'), 3.5); // toes
}

// ---- The box, upside down: its closed bottom is on top, and its flaps lie open on the floor ----
const TOP = path('M-146 -20L146 -20L162 16L-162 16Z'), FRONT = path('M-162 16L162 16L156 176L-156 176Z');
const FLAPS = [path('M-157 170L-150 128C-178 122 -200 126 -226 118L-238 158C-212 170 -184 166 -157 170Z'), path('M157 170L150 128C176 120 202 122 222 112L238 150C214 164 184 164 157 170Z'), path('M-156 175L156 175C164 188 172 198 184 210C120 216 60 208 0 212C-60 216 -120 208 -178 214C-172 200 -164 188 -156 175Z')];

function box(g) {
  const parts = [...FLAPS, FRONT, TOP], light = blend(g, -20, 215, [D.rim, fade(D.rim, .55), fade(D.rim, .25)]), dark = blend(g, 10, 180, D.box);
  g.save(); g.translate(0, 196); g.scale(1, .16); const q = g.createRadialGradient(0, 0, 120, 0, 0, 300); q.addColorStop(0, fade(D.shade, .7)); q.addColorStop(1, fade(D.shade, 0)); g.fillStyle = q; g.fillRect(-300, -300, 600, 600); g.restore();
  for (const p of parts) line(g, p, 7.5, light);
  for (const p of FLAPS) fill(g, p, D.box[0]);
  fill(g, FRONT, dark); fill(g, TOP, D.box[0]);
  line(g, path('M-160 16L160 16M-154 176L154 176M-156 168L-150 128M156 168L150 128'), 4);
  line(g, path('M0 -18L0 14'), 3.5); // where the two halves of the bottom meet
}

// The room: the menus' blue stripes, a skirting board and a checked floor, with light from behind Mimi and dusk in the corners. l, t, r, b: the edges of the screen
function room(g, l, t, r, b) {
  const rect = (x, y, x2, y2, c) => { g.fillStyle = c; g.fillRect(x, y, x2 - x, y2 - y); }, glow = (y, size, stops) => { const q = g.createRadialGradient(0, y, 0, 0, y, size); for (const [at, c] of stops) q.addColorStop(at, c); rect(l, t, r, b, q); };
  rect(l, t, r, WALL, UI.page[0]);
  for (let x = Math.floor((l + 30) / 120) * 120 - 30; x < r; x += 120) rect(x, t, x + 60, WALL, UI.page[1]);
  rect(l, WALL, r, b, UI.floor[1]);
  const far = -330, at = (x, y) => x * (y - far) / (WALL - far); // the floorboards' checks spread towards us
  for (let row = 0, y = WALL; y < b; row++) { const e = y + 38 + row * 16; for (let i = Math.floor(l / 90) - 1; i < r / 90 + 1; i++) if ((i + row) % 2) { g.beginPath(); g.moveTo(at(i * 90, y), y); g.lineTo(at(i * 90 + 90, y), y); g.lineTo(at(i * 90 + 90, e), e); g.lineTo(at(i * 90, e), e); g.fillStyle = UI.floor[0]; g.fill(); } y = e; }
  rect(l, WALL - 26, r, WALL, UI.paper); rect(l, WALL - 6, r, WALL, UI.edge[1]); rect(l, WALL - 28, r, WALL - 25, UI.edge[2]); rect(l, WALL - 1, r, WALL + 3, UI.soft);
  const wide = Math.hypot(Math.max(-l, r), Math.max(-t, b) + 150);
  glow(-150, wide, [[0, fade(D.shade, 0)], [.3, fade(D.shade, .1)], [.65, fade(D.shade, .38)], [1, fade(D.shade, .64)]]);
  glow(-170, 420, [[0, fade(D.glow[0], .95)], [.4, fade(D.glow[1], .86)], [.62, fade(D.glow[1], .55)], [.82, fade(D.glow[2], .2)], [1, fade(D.glow[2], 0)]]);
}

// w, h: the canvas in screen pixels. spot: the space for Mimi and her box, in the same pixels. t: seconds
const still = document.createElement('canvas'); let drawn = '';
export function drawTitle(c, w, h, spot, t) {
  const s = Math.min(spot.width / BOUNDS[2], spot.height / BOUNDS[3]), x = spot.x + spot.width / 2, y = spot.y + spot.height - (BOUNDS[1] + BOUNDS[3]) * s;
  const place = g => { g.setTransform(s, 0, 0, s, x, y); g.lineCap = g.lineJoin = 'round'; }, key = [w, h, s, x, y].join();
  if (key !== drawn) { drawn = key; still.width = w; still.height = h; const g = still.getContext('2d'); place(g); room(g, -x / s, -y / s, (w - x) / s, (h - y) / s); box(g); }
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(still, 0, 0); place(g); mimi(g, t);
}
