// A tiny pixel canvas with shaded shapes. A ramp is a list of colours from light to dark.
export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); this.only = false; }
  px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; if (!this.only || this.d[i]) this.d[i] = c; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); }
  // rectangle without its corner pixels
  rr(x, y, w, h, c) { this.rect(x + 1, y, w - 2, h, c); this.rect(x, y + 1, w, h - 2, c); }
  // outlined panel: dark rounded outline, light top edge, dark bottom edge
  box(x, y, w, h, [l, m, d], line) { this.rr(x, y, w, h, line); this.rect(x + 1, y + 1, w - 2, h - 2, m); this.rect(x + 1, y + 1, w - 2, 1, l); this.rect(x + 1, y + h - 2, w - 2, 1, d); }
  // any outlined shape, given by a test for what is inside it: the light rim follows its top left edge, the dark rim its bottom right
  form(inside, [l, m, d], line) {
    const at = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && inside(x, y);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (at(x, y))
      this.px(x, y, !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1) ? line : !at(x + 1, y + 2) || !at(x + 2, y) ? d : !at(x - 1, y - 2) || !at(x - 2, y) ? l : m);
  }
  // cushion: an outlined panel with round corners of radius k
  soft(x, y, w, h, k, ramp, line) {
    const over = (p, n) => Math.max(k - p - .5, p + .5 - (n - k), 0);
    this.form((i, j) => i >= x && j >= y && i < x + w && j < y + h && Math.hypot(over(i - x, w), over(j - y, h)) <= k, ramp, line);
  }
  // the left half of a symmetrical picture, drawn with its mirror image
  half(x, y, rows, pal) { this.art(x, y, rows.map(r => r + [...r].reverse().join('')), pal); }
  ell(cx, cy, rx, ry, c) { this.blob(cx, cy, rx, ry, [c]); }
  // ellipse in three clean tones: light rim at the top left, dark rim at the bottom right
  orb(cx, cy, rx, ry, [l, m, d], k = 1) {
    const inside = (x, y) => ((x - cx) / (rx + .3)) ** 2 + ((y - cy) / (ry + .3)) ** 2 <= 1;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (inside(x, y)) this.px(x, y, !inside(x + k, y + k * 1.6) ? d : !inside(x - k, y - k) ? l : m);
  }
  // ellipse shaded in bands, lit from the top left
  blob(cx, cy, rx, ry, ramp) {
    const n = ramp.length;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const a = (x - cx) / (rx + .3), b = (y - cy) / (ry + .3), r = a * a + b * b;
      if (r > 1) continue;
      const t = .42 + a * .28 + b * .42 + (r > .8 ? .1 : 0);
      this.px(x, y, ramp[Math.max(0, Math.min(n - 1, Math.floor(t * n)))]);
    }
  }
  paint(f) { this.only = true; f(); this.only = false; }
  art(x, y, rows, pal) { rows.forEach((r, j) => [...r].forEach((c, i) => { if (pal[c]) this.px(x + i, y + j, pal[c]); })); }
  canvas(flip) { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; const g = c.getContext('2d'); this.d.forEach((v, i) => { if (v) { const x = i % this.w; g.fillStyle = v; g.fillRect(flip ? this.w - 1 - x : x, Math.floor(i / this.w), 1, 1); } }); return c; }
}
// a drawing shown at double size (or k times), so its pixels stay chunky
export const big = (r, flip, k = 2) => { const s = r.canvas(flip), c = document.createElement('canvas'); c.width = r.w * k; c.height = r.h * k; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, c.width, c.height); return c; };
const cache = new Map();
export const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
