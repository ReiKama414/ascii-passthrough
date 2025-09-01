// Built-in fixed pattern tile packs. Every tile is a full-bleed pattern (no pictograms / icons):
// the pattern fills the whole cell edge to edge and gets denser/brighter from the first tile to the last,
// so the source luminance picks which tile a cell shows.
export const TILE = 128;
type Draw = (x: CanvasRenderingContext2D, i: number, n: number) => void;
const PACKS: Record<string, { label: string; n: number; draw: Draw }> = {};
const rnd = (s: number) => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const def = (id: string, label: string, n: number, draw: Draw) => { PACKS[id] = { label, n, draw }; };
const bg = (x: CanvasRenderingContext2D, c: string) => { x.fillStyle = c; x.fillRect(0, 0, TILE, TILE); };

def('halftone', 'Halftone', 7, (x, i, n) => {
  bg(x, '#05070f');
  const t = i / (n - 1), g = 16, r = t * g * 0.74;
  x.fillStyle = `hsl(${195 + t * 30},95%,${55 + t * 20}%)`;
  for (let a = 0; a < TILE / g; a++) for (let b = 0; b < TILE / g; b++) { x.beginPath(); x.arc(a * g + g / 2, b * g + g / 2, r, 0, 7); x.fill(); }
});

def('hatch', 'Hatching', 7, (x, i, n) => {
  bg(x, '#04060e');
  const t = i / (n - 1);
  x.strokeStyle = `hsl(${150 + t * 30},90%,${50 + t * 25}%)`; x.lineWidth = 2 + t * 9;
  const step = 28;
  for (let k = -TILE; k < TILE * 2; k += step) { x.beginPath(); x.moveTo(k, TILE); x.lineTo(k + TILE, 0); x.stroke(); }
  if (t > 0.6) for (let k = -TILE; k < TILE * 2; k += step) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + TILE, TILE); x.stroke(); }
});

def('truchet', 'Truchet', 7, (x, i, n) => {
  bg(x, '#080510');
  const t = i / (n - 1), c = TILE / 2;
  x.strokeStyle = `hsl(${290 - t * 60},90%,${52 + t * 22}%)`; x.lineWidth = 3 + t * 14; x.lineCap = 'butt';
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
    const f = rnd(a * 7 + b * 13 + 3) > 0.5;
    x.beginPath();
    if (f) { x.arc(a * c, b * c, c / 2, 0, Math.PI / 2); x.moveTo((a + 1) * c, (b + 1) * c - c / 2); x.arc((a + 1) * c, (b + 1) * c, c / 2, Math.PI, Math.PI * 1.5); }
    else { x.arc((a + 1) * c, b * c, c / 2, Math.PI / 2, Math.PI); x.moveTo(a * c + c / 2, (b + 1) * c); x.arc(a * c, (b + 1) * c, c / 2, Math.PI * 1.5, Math.PI * 2); }
    x.stroke();
  }
});

def('bricks', 'Bricks', 7, (x, i, n) => {
  const t = i / (n - 1);
  bg(x, `rgb(${10 + t * 40},${8 + t * 22},${8 + t * 18})`);
  const h = 32, w = 64;
  for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) {
    const off = r % 2 ? w / 2 : 0;
    const l = 14 + t * 62 + rnd(r * 5 + c + 2) * 8;
    x.fillStyle = `hsl(${14 + t * 10},${60 + t * 20}%,${l}%)`;
    x.fillRect(c * w + off + 3, r * h + 3, w - 6, h - 6);
  }
});

def('weave', 'Weave', 7, (x, i, n) => {
  const t = i / (n - 1);
  bg(x, '#06080d');
  const s = 32;
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
    const g = x.createLinearGradient((a % 2 ? 0 : 1) * s, 0, (a % 2 ? 1 : 0) * s, 0);
    void g;
    x.fillStyle = `hsl(215,${40 + t * 30}%,${12 + t * 60 - ((a + b) % 2) * 10}%)`;
    if ((a + b) % 2) x.fillRect(a * s + 2, b * s + 8, s - 4, s - 16); else x.fillRect(a * s + 8, b * s + 2, s - 16, s - 4);
  }
});

def('grid', 'Grid', 7, (x, i, n) => {
  bg(x, '#04070c');
  const t = i / (n - 1);
  x.strokeStyle = `hsl(190,90%,${45 + t * 30}%)`; x.lineWidth = 1 + t * 10;
  for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * 32, 0); x.lineTo(k * 32, TILE); x.moveTo(0, k * 32); x.lineTo(TILE, k * 32); x.stroke(); }
});

def('diamonds', 'Diamonds', 7, (x, i, n) => {
  bg(x, '#0a0608');
  const t = i / (n - 1), s = 32;
  x.fillStyle = `hsl(${350 + t * 25},90%,${48 + t * 22}%)`;
  for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) {
    const r = t * s * 0.62, cx = a * s + (b % 2 ? s / 2 : 0), cy = b * s;
    x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r, cy); x.closePath(); x.fill();
  }
});

def('waves', 'Waves', 7, (x, i, n) => {
  bg(x, '#040a10');
  const t = i / (n - 1);
  x.strokeStyle = `hsl(${180 + t * 20},90%,${50 + t * 25}%)`; x.lineWidth = 2 + t * 9;
  for (let y = 12; y < TILE + 20; y += 28) { x.beginPath(); for (let px = 0; px <= TILE; px += 4) { const py = y + Math.sin(px / 128 * Math.PI * 4) * 8; px ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
});

def('scales', 'Scales', 7, (x, i, n) => {
  const t = i / (n - 1);
  bg(x, '#050a08');
  x.lineWidth = 2 + t * 4;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 5; c++) {
    const cx = c * 32 + (r % 2 ? 16 : 0), cy = r * 16;
    x.fillStyle = `hsl(${150 - t * 30},70%,${6 + t * 50 + (r % 2) * 4}%)`;
    x.strokeStyle = `hsl(${150 - t * 30},90%,${30 + t * 40}%)`;
    x.beginPath(); x.arc(cx, cy, 16, 0, Math.PI); x.fill(); x.stroke();
  }
});

def('chevron', 'Chevron', 7, (x, i, n) => {
  bg(x, '#0a0804');
  const t = i / (n - 1);
  x.strokeStyle = `hsl(${40 - t * 10},100%,${48 + t * 25}%)`; x.lineWidth = 3 + t * 12; x.lineJoin = 'miter';
  for (let y = -16; y < TILE + 32; y += 32) { x.beginPath(); x.moveTo(0, y + 32); x.lineTo(64, y); x.lineTo(TILE, y + 32); x.stroke(); }
});

export const PACK_IDS = Object.keys(PACKS);
export const packLabel = (id: string) => PACKS[id].label;

const cache = new Map<string, { canvas: HTMLCanvasElement; count: number }>();
export function makePackCanvas(id: string): { canvas: HTMLCanvasElement; count: number } {
  const hit = cache.get(id);
  if (hit) return hit;
  const p = PACKS[id];
  const c = document.createElement('canvas');
  c.width = TILE * p.n; c.height = TILE;
  const x = c.getContext('2d')!;
  for (let i = 0; i < p.n; i++) {
    x.save();
    x.translate(i * TILE, 0);
    x.beginPath(); x.rect(0, 0, TILE, TILE); x.clip();
    p.draw(x, i, p.n);
    x.restore();
  }
  const res = { canvas: c, count: p.n };
  cache.set(id, res);
  return res;
}
