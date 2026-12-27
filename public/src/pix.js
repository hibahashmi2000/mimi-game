// A tiny pixel canvas with shaded shapes. A ramp is a list of colours from light to dark.
export class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); this.only = false; }
  px(x, y, c) { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; if (!this.only || this.d[i]) this.d[i] = c; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); }
  // rectangle with a lit top-left edge and a dark bottom-right edge
  bev(x, y, w, h, [l, m, d]) { this.rect(x, y, w, h, m); this.rect(x, y, w, 1, l); this.rect(x, y, 1, h, l); this.rect(x, y + h - 1, w, 1, d); this.rect(x + w - 1, y, 1, h, d); }
  // rectangle without its corner pixels
  rr(x, y, w, h, c) { this.rect(x + 1, y, w - 2, h, c); this.rect(x, y + 1, w, h - 2, c); }
  // outlined panel: dark rounded outline, light top edge, dark bottom edge
  box(x, y, w, h, [l, m, d], line) { this.rr(x, y, w, h, line); this.rect(x + 1, y + 1, w - 2, h - 2, m); this.rect(x + 1, y + 1, w - 2, 1, l); this.rect(x + 1, y + h - 2, w - 2, 1, d); }
  poly(p, c) {
    const ys = p.map(q => q[1]);
    for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
      const xs = [];
      p.forEach(([x0, y0], i) => { const [x1, y1] = p[(i + 1) % p.length]; if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) xs.push(x0 + (y - y0) / (y1 - y0) * (x1 - x0)); });
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) this.px(x, y, c);
    }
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
  line(x0, y0, x1, y1, c, t = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (t > 1) this.rect(Math.round(x - t / 2), Math.round(y - t / 2), t, t, c); else this.px(x, y, c); } }
  tri(a, b, c, col) {
    const s = (p, q, x, y) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const k = [s(a, b, x, y), s(b, c, x, y), s(c, a, x, y)]; if (k.every(v => v >= 0) || k.every(v => v <= 0)) this.px(x, y, col); }
  }
  paint(f) { this.only = true; f(); this.only = false; }
  art(x, y, rows, pal) { rows.forEach((r, j) => [...r].forEach((c, i) => { if (pal[c]) this.px(x + i, y + j, pal[c]); })); }
  outline(c) { const o = [...this.d]; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!o[y * this.w + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < this.w && y + b >= 0 && y + b < this.h && o[(y + b) * this.w + x + a])) this.d[y * this.w + x] = c; return this; }
  stamp(p, x, y) { p.d.forEach((v, i) => { if (v) this.px(x + i % p.w, y + Math.floor(i / p.w), v); }); }
  canvas(flip) { const c = document.createElement('canvas'); c.width = this.w; c.height = this.h; const g = c.getContext('2d'); this.d.forEach((v, i) => { if (v) { const x = i % this.w; g.fillStyle = v; g.fillRect(flip ? this.w - 1 - x : x, Math.floor(i / this.w), 1, 1); } }); return c; }
}
const cache = new Map();
export const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
