// Authored showreel that mirrors the beats of the reference film.
// Every channel is a list of [time, value] keys; values are eased with smoothstep.
export const SHOW_LEN = 28;

type Keys = [number, number][];
const ch: Record<string, Keys> = {
  // camera dolly: tight on the glowing lotus, pull back, punch in on the screen, etc.
  zoom: [[0, 1.9], [3, 1.0], [4.5, 2.0], [6.2, 1.05], [11, 1.0], [15.5, 1.25], [17, 0.95], [21, 1.0], [25, 1.9], [27, 2.4], [28, 2.4]],
  close: [[0, 0], [4, 0], [5, 1], [6.3, 0], [22, 0], [23, 1], [28, 1]],
  rx: [[0, 0.25], [3, 0], [9, 0], [12, 0.25], [13.5, -0.3], [15, 0.1], [16, -0.6], [17, 0], [28, 0]],
  ry: [[0, -0.5], [3, 0], [6, 0.35], [8.5, -0.2], [11, 0], [12.5, 0.55], [14, -0.5], [15.5, 0.9], [16.4, 1.35], [17.3, -1.1], [18.5, 0], [21, 0.3], [24, -0.3], [28, 0]],
  rz: [[0, 0.1], [4, 0], [16, 0], [16.6, 0.25], [17.6, -0.2], [18.6, 0], [28, 0]],
  // card slides out left and the next card slides in from the right (carousel)
  px: [[0, 0], [8.6, 0], [9.6, -5], [9.61, 5], [10.6, 0], [28, 0]],
  cols: [[0, 16], [2, 30], [5, 24], [8, 14], [9.6, 44], [10.6, 44], [12, 78], [15, 78], [17, 36], [18, 70], [19.5, 9], [21, 22], [22, 46], [24, 12], [28, 12]],
  glow: [[0, 2.2], [3, 1.1], [4.6, 2.3], [6, 1.0], [15.8, 1.0], [16.4, 2.4], [17.3, 1.0], [25, 1.0], [27, 1.6]],
  // white flash used on the big transitions
  flash: [[4.3, 0], [4.7, 0.5], [5.3, 0], [16.2, 0], [16.5, 0.45], [17.1, 0]],
  fade: [[0, 1], [0.7, 0], [26.4, 0], [27.7, 1], [28, 1]],
};

export function sample(name: string, t: number): number {
  const k = ch[name];
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (t <= k[i][0]) {
      const [t0, v0] = k[i - 1], [t1, v1] = k[i];
      if (t1 - t0 < 0.02) return v1;
      const u = (t - t0) / (t1 - t0);
      const e = u * u * (3 - 2 * u);
      return v0 + (v1 - v0) * e;
    }
  }
  return k[k.length - 1][1];
}

export interface Beat { t: number; src?: 'model' | 'lotus' | 'cells'; p: Record<string, unknown>; caption?: string; pack?: string | null }
export const BEATS: Beat[] = [
  { t: 0, pack: null, src: 'lotus', p: { mode: 3, invert: false, charset: '.|+□◎', density: 0.6 }, caption: 'Compositor Effect as Collectible Card' },
  { t: 6.5, src: 'cells', p: { mode: 1, charset: '.|+□◎' }, caption: 'ASCII - the 2nd card of the PASSTHRU collection' },
  { t: 9.6, src: 'model', p: { mode: 2, charset: '·•●', density: 0.7 }, caption: "Interactive 'physical' controls" },
  { t: 16.5, src: 'model', p: { mode: 3, charset: '.|+□◎', density: 0.55 } },
  { t: 17.4, p: { mode: 3, charset: '.+×○□◇' }, caption: 'Change the resolution' },
  { t: 21, pack: 'bricks', src: 'model', p: { mode: 4, invert: false }, caption: 'Use any image as the ASCII tiles' },
  { t: 24, pack: 'truchet', src: 'lotus', p: { mode: 4, invert: false }, caption: 'Free download. Link in bio' },
];
