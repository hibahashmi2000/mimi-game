// The title picture: on the plain wallpaper falls the shadow of Mimi, who sits on an upturned cardboard box and licks her paw.
// The one picture in the game that is not pixel art: a smooth, flat shadow with soft edges, and the wall shows through it.
import { UI } from './tiles.js';

// Everything is measured from the middle of the box's top. BOUNDS is what has to fit in the space on the page: [left, top, width, height]
const BOUNDS = [-260, -304, 520, 480];
const TAU = Math.PI * 2, WALL = 134; // WALL: where the wall ends and the box stands
const path = d => new Path2D(d), both = d => [path(d), path(d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${-x} ${y}`))]; // both: a shape and its mirror image
const mix = (a, b, t) => a + (b - a) * t;

// ---- Mimi. Her head is drawn round its own middle, so that it can tilt ----
const BODY = path('M-54 -146C-84 -122 -122 -92 -123 -48C-124 -12 -92 13 -36 14C-12 14 12 14 36 14C92 13 124 -12 123 -48C122 -92 84 -122 54 -146Z');
const HEAD = path('M0 -68C56 -68 99 -42 101 6C102 46 60 70 0 70C-60 70 -102 46 -101 6C-99 -42 -56 -68 0 -68Z');
const EARS = both('M-94 -20C-97 -50 -95 -74 -90 -86C-87 -94 -79 -95 -73 -90C-58 -80 -46 -70 -34 -58Z');
const WHISKERS = both('M-88 10C-102 6 -114 5 -126 6M-86 26C-99 28 -110 31 -121 37');

// A plump limb along a curve: circles so close together that they make one smooth shape. at: [x, y, radius] for t from 0 to 1
function limb(at, n = 80) { const p = new Path2D(); for (let i = 0; i <= n; i++) { const [x, y, r] = at(i / n); p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); } return p; }
const curve = (p, t) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map(i => k.reduce((s, q, j) => s + q * p[j][i], 0)); };

const LICK = .8, LICKS = 3, REST = 2; // seconds: three licks, then a rest
export const HELD = LICK / 2; // the moment to show when nothing should move: her mouth on her paw
const lick = t => { const c = t % (LICK * LICKS + REST); return c < LICK * LICKS ? .5 - Math.cos(c / LICK * TAU) / 2 : 0; }; // 0: head up, 1: her mouth on the paw

function mimi(g, t) {
  const on = lick(t);
  const wag = Math.sin(t * 1.3) * 4, up = on * 4;
  const tail = limb(s => [...curve([[-88, -46], [-208, -108], [-232, 18], [-142, 8 - Math.max(0, wag)]], s), mix(20, 16, s)]); // it curls round beside her on the box
  const elbow = limb(s => [...curve([[-62, -112], [-86, -102], [-101, -88], [-101, -70]], s), 28]);
  const paw = limb(s => [...curve([[-92, -62], [-68, -44], [-46, -80], [-16, -104 - up]], s), mix(27, 18, s)]); // the forearm, and at its end the paw, bent over at the wrist, with three round toes
  for (const [x, y, r] of [[-2, -104, 22], [19, -112, 10], [25, -98, 10], [18, -85, 10]]) { paw.moveTo(x + r, y - up); paw.arc(x, y - up, r, 0, TAU); }
  const head = f => { g.save(); g.translate(0, -120); g.rotate(-.02 - on * .07); g.translate(0, on * 10 - 71); f(); g.restore(); };
  for (const p of [tail, BODY, elbow, paw]) g.fill(p);
  head(() => { g.lineWidth = 5; for (const p of WHISKERS) g.stroke(p); for (const p of [...EARS, HEAD]) g.fill(p); });
  // All that shows inside the shadow: the raised paw, where it is a little thinner. A tongue looked like a finger
  g.globalCompositeOperation = 'destination-out';
  const thin = g.createLinearGradient(-84, -40, -14, -104); thin.addColorStop(0, 'rgba(0,0,0,0)'); thin.addColorStop(1, 'rgba(0,0,0,.2)');
  g.fillStyle = thin; g.fill(paw);
  g.globalCompositeOperation = 'source-over';
}

// ---- The box, upside down, with its flaps splayed on the floor. The shadow runs on over the floor towards us and fades ----
const BOX = path(`M-172 10L172 10L180 ${WALL}L-180 ${WALL}Z`), FLAPS = both('M-172 88L-256 123L-251 134L-172 103Z');
function box(g) {
  g.fillStyle = '#000'; for (const p of [BOX, ...FLAPS]) g.fill(p);
  const q = g.createLinearGradient(0, WALL, 0, WALL + 46); q.addColorStop(0, 'rgba(0,0,0,.7)'); q.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = q; g.fill(path(`M-180 ${WALL}L180 ${WALL}L164 ${WALL + 46}L-164 ${WALL + 46}Z`));
}

// The room: the menus' blue stripes, a skirting board and a checked floor, evenly lit. l, t, r, b: the edges of the screen
function room(g, l, t, r, b) {
  const rect = (x, y, x2, y2, c) => { g.fillStyle = c; g.fillRect(x, y, x2 - x, y2 - y); };
  rect(l, t, r, WALL, UI.page[0]);
  for (let x = Math.floor((l + 30) / 120) * 120 - 30; x < r; x += 120) rect(x, t, x + 60, WALL, UI.page[1]);
  rect(l, WALL, r, b, UI.floor[1]);
  const far = -330, at = (x, y) => x * (y - far) / (WALL - far); // the floorboards' checks spread towards us
  for (let row = 0, y = WALL; y < b; row++) { const e = y + 38 + row * 16; for (let i = Math.floor(l / 90) - 1; i < r / 90 + 1; i++) if ((i + row) % 2) { g.beginPath(); g.moveTo(at(i * 90, y), y); g.lineTo(at(i * 90 + 90, y), y); g.lineTo(at(i * 90 + 90, e), e); g.lineTo(at(i * 90, e), e); g.fillStyle = UI.floor[0]; g.fill(); } y = e; }
  rect(l, WALL - 26, r, WALL, UI.paper); rect(l, WALL - 6, r, WALL, UI.edge[1]); rect(l, WALL - 28, r, WALL - 25, UI.edge[2]); rect(l, WALL - 1, r, WALL + 3, UI.soft);
}

// w, h: the canvas in screen pixels. spot: the space for Mimi and her box, in the same pixels. t: seconds
const [still, shape, soft] = [0, 1, 2].map(() => document.createElement('canvas')), EDGE = 3.5, FINE = 1.6; let drawn = ''; // EDGE: how soft the shadow is, in units. FINE: its pixels to a unit. It is blurred, so few will do
export function drawTitle(c, w, h, spot, t) {
  const s = Math.min(spot.width / BOUNDS[2], spot.height / BOUNDS[3]), x = spot.x + spot.width / 2, y = spot.y + spot.height - (BOUNDS[1] + BOUNDS[3]) * s, key = [w, h, s, x, y].join();
  if (key !== drawn) { drawn = key; still.width = w; still.height = h; const g = still.getContext('2d'); g.setTransform(s, 0, 0, s, x, y); room(g, -x / s, -y / s, (w - x) / s, (h - y) / s); }
  // the shape first, then its shadow alone: the shape itself is drawn outside the canvas
  const [l, u, a, d] = [BOUNDS[0] - 20, BOUNDS[1] - 20, BOUNDS[2] + 40, BOUNDS[3] + 40], W = shape.width = soft.width = Math.ceil(a * FINE); shape.height = soft.height = Math.ceil(d * FINE);
  const m = shape.getContext('2d'); m.setTransform(FINE, 0, 0, FINE, -l * FINE, -u * FINE); m.lineCap = 'round'; mimi(m, t); m.globalCompositeOperation = 'destination-over'; box(m);
  const f = soft.getContext('2d'); f.shadowColor = UI.shadow; f.shadowBlur = EDGE * FINE; f.shadowOffsetX = W * 2; f.drawImage(shape, -W * 2, 0);
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.drawImage(still, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.imageSmoothingQuality = 'high'; g.drawImage(soft, x + l * s, y + u * s, W / FINE * s, soft.height / FINE * s); // multiplied, so the stripes show through
}
