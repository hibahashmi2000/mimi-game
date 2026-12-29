// The title picture: Mimi against the light, sitting on an upturned cardboard box and licking her paw.
// The one picture in the game that is not pixel art: smooth, round shapes in almost complete shadow, without outlines or details.
import { UI } from './tiles.js';

// Everything is measured from the middle of the box's top. BOUNDS is what has to fit in the space on the page: [left, top, width, height]
const BOUNDS = [-260, -304, 520, 480];
const TAU = Math.PI * 2, D = UI.dusk, WALL = 90; // WALL: where the wall ends behind the box
const path = d => new Path2D(d), both = d => [path(d), path(d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${-x} ${y}`))]; // both: a shape and its mirror image
const mix = (a, b, t) => a + (b - a) * t, fade = (hex, a) => hex + Math.round(a * 255).toString(16).padStart(2, '0');
const line = (g, p, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(p); }, fill = (g, p, c) => { g.fillStyle = c; g.fill(p); };

// ---- Mimi. Her head is drawn round its own middle, so that it can tilt ----
const BODY = path('M-54 -146C-84 -122 -122 -92 -123 -48C-124 -12 -92 13 -36 14C-12 14 12 14 36 14C92 13 124 -12 123 -48C122 -92 84 -122 54 -146Z');
const HEAD = path('M0 -68C56 -68 99 -42 101 6C102 46 60 70 0 70C-60 70 -102 46 -101 6C-99 -42 -56 -68 0 -68Z');
const EARS = both('M-94 -20C-97 -50 -95 -74 -90 -86C-87 -94 -79 -95 -73 -90C-58 -80 -46 -70 -34 -58Z');
const TONGUE = path('M-13 0C-5 -4 5 -4 13 0C16 14 11 26 0 26C-11 26 -16 14 -13 0Z');
const WHISKERS = both('M-88 10C-102 6 -114 5 -126 6M-86 26C-99 28 -110 31 -121 37');

// A plump limb along a curve: circles so close together that they make one smooth shape. at: [x, y, radius] for t from 0 to 1
function limb(at, n = 80) { const p = new Path2D(); for (let i = 0; i <= n; i++) { const [x, y, r] = at(i / n); p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); } return p; }
const curve = (p, t) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map(i => k.reduce((s, q, j) => s + q * p[j][i], 0)); };

const LICK = .8, LICKS = 3, REST = 2; // seconds: three licks, then a rest
export const HELD = LICK / 2; // the moment to show when nothing should move: her tongue on her paw
const lick = t => { const c = t % (LICK * LICKS + REST); return c < LICK * LICKS ? .5 - Math.cos(c / LICK * TAU) / 2 : 0; }; // 0: head up, 1: tongue on the paw

function mimi(g, t) {
  const on = lick(t), base = g.getTransform();
  const wag = Math.sin(t * 1.3) * 4, up = on * 4;
  const tail = limb(s => [...curve([[-88, -46], [-208, -108], [-232, 18], [-142, 8 - Math.max(0, wag)]], s), mix(20, 16, s)]); // it curls round beside her on the box
  const elbow = limb(s => [...curve([[-62, -112], [-86, -102], [-101, -88], [-101, -70]], s), 28]);
  const paw = limb(s => [...curve([[-92, -62], [-68, -44], [-46, -80], [-16, -104 - up]], s), mix(27, 18, s)]); // the forearm, and at its end the paw, bent over at the wrist, with three round toes
  for (const [x, y, r] of [[-2, -104, 22], [19, -112, 10], [25, -98, 10], [18, -85, 10]]) { paw.moveTo(x + r, y - up); paw.arc(x, y - up, r, 0, TAU); }
  const head = f => { g.save(); g.translate(0, -120); g.rotate(-.03 - on * .05); g.translate(0, on * 6 - 70); f(); g.restore(); };
  for (const p of [tail, BODY, elbow]) fill(g, p, D.cat);
  head(() => { for (const p of WHISKERS) line(g, p, 4.5, D.cat); for (const p of [...EARS, HEAD]) fill(g, p, D.cat); });
  // All that shows in the shadow: her tongue and the raised paw, a touch lighter, with soft edges and fading out towards her shoulder
  const faint = a => { const q = g.createLinearGradient(-84, -40, -14, -104); q.addColorStop(0, fade(D.paw, 0)); q.addColorStop(1, fade(D.paw, a)); return q; };
  const soft = () => { for (const w of [8, 5, 2]) line(g, paw, w, faint(.25)); };
  g.save(); g.clip(BODY); soft(); g.restore();
  head(() => { g.clip(HEAD); g.setTransform(base); soft(); });
  fill(g, paw, D.cat); fill(g, paw, faint(1));
  if (on > .05) head(() => { g.translate(2, 32); g.scale(.85, on); fill(g, TONGUE, D.tongue); });
}

// ---- The box, upside down: its closed bottom is on top, and its flaps lie open on the floor ----
const TOP = path('M-168 -24L168 -24L186 26L-186 26Z'), FRONT = path('M-186 26L186 26L180 134L-180 134Z');
const FLAPS = [path('M-181 129L-174 92C-198 86 -218 90 -240 82L-252 120C-230 130 -204 125 -181 129Z'), path('M181 129L174 92C196 85 220 87 238 78L252 114C230 127 204 125 181 129Z'), path('M-180 133L180 133C188 144 196 153 208 164C130 170 64 162 0 166C-64 170 -130 162 -202 168C-196 156 -188 144 -180 133Z')];

function box(g) {
  g.save(); g.translate(0, 152); g.scale(1, .15); const q = g.createRadialGradient(0, 0, 130, 0, 0, 320); q.addColorStop(0, fade(D.shade, .7)); q.addColorStop(1, fade(D.shade, 0)); g.fillStyle = q; g.fillRect(-320, -320, 640, 640); g.restore();
  for (const p of [...FLAPS, TOP]) { line(g, p, 3, D.box[0]); fill(g, p, D.box[0]); }
  line(g, FRONT, 3, D.box[1]); fill(g, FRONT, D.box[1]); // the lines only round the corners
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
