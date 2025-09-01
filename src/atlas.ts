import * as THREE from 'three';

export const CHARSETS: Record<string, string> = {
  card: '.|+□◎',
  classic: ' .:-=+*#%@',
  blocks: ' ░▒▓█',
  binary: ' 01',
  symbols: '.+×○□◇',
  dots: ' ·•●',
  shapes: ' .+×○□△◇',
  solid: ' ·◆■▲●',
  lines: ' -=≡',
  slashes: ' ./\\X',
  arrows: ' ·‹›▲▼',
};

const CELL = 64;

function drawGlyph(ctx: CanvasRenderingContext2D, ch: string, x: number, size: number) {
  const cx = x + size / 2, cy = size / 2;
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = size * 0.1;
  ctx.lineCap = 'butt';
  const r = size * 0.3;
  switch (ch) {
    case '□': ctx.strokeRect(cx - r, cy - r, r * 2, r * 2); return;
    case '◎': ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, r * 0.35, 0, 7); ctx.fill(); return;
    case '○': ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); return;
    case '+': ctx.fillRect(cx - r, cy - size * 0.05, r * 2, size * 0.1); ctx.fillRect(cx - size * 0.05, cy - r, size * 0.1, r * 2); return;
    case '|': ctx.fillRect(cx - size * 0.05, cy - r * 1.2, size * 0.1, r * 2.4); return;
    case '.': ctx.beginPath(); ctx.arc(cx, cy, size * 0.07, 0, 7); ctx.fill(); return;
    case '·': ctx.beginPath(); ctx.arc(cx, cy, size * 0.09, 0, 7); ctx.fill(); return;
    case '•': ctx.beginPath(); ctx.arc(cx, cy, size * 0.2, 0, 7); ctx.fill(); return;
    case '●': ctx.beginPath(); ctx.arc(cx, cy, size * 0.36, 0, 7); ctx.fill(); return;
    case '◇': ctx.beginPath(); ctx.moveTo(cx, cy - r * 1.2); ctx.lineTo(cx + r * 1.2, cy); ctx.lineTo(cx, cy + r * 1.2); ctx.lineTo(cx - r * 1.2, cy); ctx.closePath(); ctx.stroke(); return;
    case '█': ctx.fillRect(x + size * 0.1, size * 0.1, size * 0.8, size * 0.8); return;
    case '▓': ctx.globalAlpha = 0.75; ctx.fillRect(x + size * 0.1, size * 0.1, size * 0.8, size * 0.8); ctx.globalAlpha = 1; return;
    case '▒': ctx.globalAlpha = 0.5; ctx.fillRect(x + size * 0.1, size * 0.1, size * 0.8, size * 0.8); ctx.globalAlpha = 1; return;
    case '░': ctx.globalAlpha = 0.25; ctx.fillRect(x + size * 0.1, size * 0.1, size * 0.8, size * 0.8); ctx.globalAlpha = 1; return;
    case '×': case 'X': ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4); ctx.fillRect(-r, -size * 0.05, r * 2, size * 0.1); ctx.fillRect(-size * 0.05, -r, size * 0.1, r * 2); ctx.restore(); return;
    case '◆': ctx.beginPath(); ctx.moveTo(cx, cy - r * 1.3); ctx.lineTo(cx + r * 1.1, cy); ctx.lineTo(cx, cy + r * 1.3); ctx.lineTo(cx - r * 1.1, cy); ctx.closePath(); ctx.fill(); return;
    case '■': ctx.fillRect(cx - r, cy - r, r * 2, r * 2); return;
    case '▲': case '△': case '▼': { const up = ch !== '▼'; const k = up ? -1 : 1; ctx.beginPath(); ctx.moveTo(cx, cy + k * r * 1.1); ctx.lineTo(cx + r * 1.15, cy - k * r * 0.9); ctx.lineTo(cx - r * 1.15, cy - k * r * 0.9); ctx.closePath(); if (ch === '△') ctx.stroke(); else ctx.fill(); return; }
    case '★': case '✦': { ctx.beginPath(); const sp = ch === '★' ? 5 : 4; for (let i = 0; i < sp * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / sp; const rr = i % 2 ? r * (ch === '★' ? 0.5 : 0.28) : r * 1.25; ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); return; }
    case '♥': ctx.beginPath(); ctx.moveTo(cx, cy + r * 1.1); ctx.bezierCurveTo(cx - r * 2, cy - r * 0.2, cx - r * 0.9, cy - r * 1.5, cx, cy - r * 0.5); ctx.bezierCurveTo(cx + r * 0.9, cy - r * 1.5, cx + r * 2, cy - r * 0.2, cx, cy + r * 1.1); ctx.fill(); return;
    case '⬡': case '⬢': ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + Math.PI / 6; ctx.lineTo(cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 1.2); } ctx.closePath(); if (ch === '⬡') ctx.stroke(); else ctx.fill(); return;
    case '≡': for (const o of [-0.22, 0, 0.22]) ctx.fillRect(cx - r, cy + o * size - size * 0.04, r * 2, size * 0.08); return;
    case '=': for (const o of [-0.1, 0.1]) ctx.fillRect(cx - r, cy + o * size - size * 0.04, r * 2, size * 0.08); return;
    case '-': ctx.fillRect(cx - r, cy - size * 0.04, r * 2, size * 0.08); return;
    case '/': case '\\': ctx.save(); ctx.translate(cx, cy); ctx.rotate(ch === '/' ? Math.PI / 4 : -Math.PI / 4); ctx.fillRect(-size * 0.05, -r * 1.3, size * 0.1, r * 2.6); ctx.restore(); return;
    case '‹': case '›': { const k = ch === '‹' ? 1 : -1; ctx.beginPath(); ctx.moveTo(cx - k * r * 0.6, cy - r); ctx.lineTo(cx + k * r * 0.6, cy); ctx.lineTo(cx - k * r * 0.6, cy + r); ctx.stroke(); return; }
    case ' ': return;
  }
  ctx.font = `700 ${size * 0.8}px "Consolas","Courier New",monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ch, cx, cy + size * 0.05);
}

export function makeGlyphAtlas(chars: string): { tex: THREE.CanvasTexture; count: number } {
  const list = Array.from(chars.length ? chars : ' .');
  const n = Math.min(list.length, 32);
  const c = document.createElement('canvas');
  c.width = CELL * n; c.height = CELL;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height);
  list.slice(0, n).forEach((ch, i) => drawGlyph(ctx, ch, i * CELL, CELL));
  const tex = new THREE.CanvasTexture(c);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  return { tex, count: n };
}

/** Sprite sheet / tile image: split horizontally into `n` tiles. */
export function makeTileAtlas(img: HTMLImageElement | ImageBitmap, n: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = Math.min(2048, img.width); c.height = Math.round(c.width * (img.height / img.width));
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.colorSpace = THREE.NoColorSpace;
  void n;
  return tex;
}
