import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { screenFrag, screenVert } from './shaders';
import { makeGlyphAtlas, makeTileAtlas } from './atlas';
import { makePackCanvas } from './tilepacks';
import { sample, BEATS, SHOW_LEN } from './show';
import { SourceScene, SRC_SIZE } from './sources';

export type ColorMode = 0 | 1 | 2 | 3 | 4;
export interface Params {
  cols: number;
  density: number;
  brightness: number;
  contrast: number;
  glow: number;
  mode: ColorMode;
  invert: boolean;
  charset: string;
  animate: boolean;
  tilt: number;
  tileCount: number;
}
export const DEFAULTS: Params = {
  cols: 40, density: 0.55, brightness: 0.02, contrast: 1.35, glow: 0.8, mode: 3,
  invert: false, charset: '.|+□◎', animate: true, tilt: 1, tileCount: 4,
};

const SCREEN_PTS: [number, number][] = [
  [-1.22, 1.22], [-0.55, 1.22], [-0.45, 1.1], [0.45, 1.1], [0.55, 1.22], [1.22, 1.22],
  [1.22, -0.9], [0.9, -1.22], [-1.22, -1.22],
];
const D = 0.14;
const FRONT = D + 0.03 + 0.003;

function roundedRect(s: THREE.Shape | THREE.Path, hw: number, hh: number, r: number) {
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
}

function decalTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 1536;
  const x = c.getContext('2d')!;
  const k = c.width / 3;
  const P = (px: number, py: number) => [(px + 1.5) * k, (1.5 - py) * k];
  x.fillStyle = '#0a1636';
  x.strokeStyle = '#0a1636';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.font = `800 ${0.2 * k}px "Arial Black","Segoe UI",sans-serif`;
  let [px, py] = P(0, 1.36);
  x.fillText('ASCII', px, py);
  // ring logo, top-left
  [px, py] = P(-1.15, 1.3);
  x.lineWidth = 0.035 * k;
  x.beginPath();
  x.arc(px, py, 0.1 * k, 0, 7);
  x.stroke();
  x.beginPath();
  x.arc(px, py, 0.035 * k, 0, 7);
  x.fill();
  x.font = `700 ${0.075 * k}px "Consolas",monospace`;
  [px, py] = P(1.38, 0.55);
  x.save();
  x.translate(px, py);
  x.rotate(Math.PI / 2);
  x.fillText('LTM // 0P27', 0, 0);
  x.restore();
  [px, py] = P(0.92, -1.38);
  x.save();
  x.translate(px, py);
  x.rotate(0.12);
  x.fillText('PASSTHRU-002', 0, 0);
  x.restore();
  for (let i = 0; i < 6; i++) {
    [px, py] = P(-1.36, 0.1 - i * 0.07);
    x.beginPath();
    x.arc(px, py, 0.012 * k, 0, 7);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function triangleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = '#1b1e26';
  x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#f2f4f8';
  x.beginPath();
  x.moveTo(128, 56);
  x.lineTo(206, 190);
  x.lineTo(50, 190);
  x.closePath();
  x.fill();
  x.fillStyle = '#1b1e26';
  x.beginPath();
  x.moveTo(128, 100);
  x.lineTo(166, 168);
  x.lineTo(90, 168);
  x.closePath();
  x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type Hit = 'knob' | 'button' | 'tab' | null;

export class Engine {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  card = new THREE.Group();
  src = new SourceScene();
  params: Params = { ...DEFAULTS };
  onChange: (p: Partial<Params>) => void = () => {};
  onShow: (playing: boolean, caption?: string) => void = () => {};
  private show = false;
  private showT = 0;
  private beat = -1;
  private overlay!: HTMLDivElement;
  private flash = 0;

  private screenMat: THREE.ShaderMaterial;
  private atlas: { tex: THREE.Texture; count: number };
  private tileTex: THREE.Texture | null = null;
  private knob: THREE.Mesh;
  private button: THREE.Mesh;
  private tab: THREE.Mesh;
  private pickables: THREE.Object3D[];
  private ray = new THREE.Raycaster();
  private el: HTMLElement;
  private ro: ResizeObserver;
  private running = false;
  private raf = 0;
  private last = 0;
  private time = 0;
  private dprCap: number;
  private dpr: number;
  private frameAcc = 0;
  private frameN = 0;
  private visible = true;

  // pose state (spring)
  private rot = new THREE.Vector2(0, 0); // current x,y offset
  private rotV = new THREE.Vector2(0, 0);
  private hover = new THREE.Vector2(0, 0);
  private drag = new THREE.Vector2(0, 0);
  private dragging = false;
  private zoom = 1;
  private zoomT = 1;
  private closeup = 0;
  private closeupT = 0;
  private knobAngle = 0;
  private buttonPress = 0;
  private pointers = new Map<number, { x: number; y: number }>();
  private pinch = 0;
  private active: { kind: Hit; sx: number; sy: number; startCols: number; moved: number } | null = null;
  private disposers: (() => void)[] = [];

  constructor(el: HTMLElement) {
    this.el = el;
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none;outline:none';
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'ASCII card. Drag to tilt, scroll or pinch to zoom, double-click to inspect.');
    el.appendChild(canvas);
    this.overlay = document.createElement('div');
    this.overlay.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;pointer-events:none';
    el.appendChild(this.overlay);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.dprCap = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = this.dprCap;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(-3, 4, 5);
    this.scene.add(key);

    // --- card body
    const outline = new THREE.Shape();
    roundedRect(outline, 1.5, 1.5, 0.2);
    const hole = new THREE.Path();
    SCREEN_PTS.forEach(([x, y], i) => (i ? hole.lineTo(x, y) : hole.moveTo(x, y)));
    hole.closePath();
    outline.holes.push(hole);
    const body = new THREE.Mesh(
      new THREE.ExtrudeGeometry(outline, { depth: D, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 12 }),
      new THREE.MeshStandardMaterial({ color: 0x1d4db5, metalness: 0.5, roughness: 0.38, envMapIntensity: 1.25 }),
    );
    body.position.z = 0;
    this.card.add(body);
    // dark inner lip
    const back = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ color: 0x02040a }));
    back.position.z = -0.01;
    this.card.add(back);

    // --- ASCII screen
    const sg = new THREE.ShapeGeometry(new THREE.Shape(SCREEN_PTS.map(([x, y]) => new THREE.Vector2(x, y))));
    const uv = sg.attributes.uv as THREE.BufferAttribute;
    const pos = sg.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + 1.22) / 2.44, (pos.getY(i) + 1.22) / 2.44);
    this.atlas = makeGlyphAtlas(this.params.charset);
    this.screenMat = new THREE.ShaderMaterial({
      vertexShader: screenVert,
      fragmentShader: screenFrag,
      toneMapped: false,
      uniforms: {
        uSource: { value: this.src.rt.texture },
        uAtlas: { value: this.atlas.tex },
        uCols: { value: 40 }, uGlyphs: { value: this.atlas.count }, uSrcSize: { value: SRC_SIZE },
        uDensity: { value: 0.5 }, uBrightness: { value: 0 }, uContrast: { value: 1 }, uGlow: { value: 1 },
        uInvert: { value: 0 }, uMode: { value: 3 }, uTime: { value: 0 }, uTile: { value: 0 },
        uBg: { value: new THREE.Color(0.78, 0.8, 0.82) },
      },
    });
    const screen = new THREE.Mesh(sg, this.screenMat);
    screen.position.z = 0.012;
    this.card.add(screen);

    // --- printed decals
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: decalTexture(), transparent: true, toneMapped: false }));
    decal.position.z = FRONT;
    this.card.add(decal);

    // --- physical controls
    this.button = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.17, 0.07, 40),
      [new THREE.MeshStandardMaterial({ color: 0xd9dde6, metalness: 0.8, roughness: 0.25 }), new THREE.MeshBasicMaterial({ map: triangleTexture() }), new THREE.MeshStandardMaterial({ color: 0x20232b })],
    );
    this.button.rotation.x = Math.PI / 2;
    this.button.position.set(1.14, -1.14, FRONT + 0.035);
    this.card.add(this.button);

    this.tab = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.1), new THREE.MeshStandardMaterial({ color: 0xf0652a, roughness: 0.4, metalness: 0.2 }));
    this.tab.position.set(-1.5, -0.55, D / 2);
    this.card.add(this.tab);

    this.knob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.24, 0.16, 48),
      new THREE.MeshStandardMaterial({ color: 0xe0161c, roughness: 0.35, metalness: 0.1 }),
    );
    this.knob.rotation.x = Math.PI / 2;
    this.knob.position.set(1.5, -1.85, 0.12);
    // tick on the knob so rotation is visible
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.02), new THREE.MeshBasicMaterial({ color: 0xffd6d6 }));
    tick.position.set(0, 0.0, 0.0);
    tick.rotation.x = -Math.PI / 2;
    tick.position.y = 0.081;
    tick.position.z = -0.12;
    this.knob.add(tick);
    this.card.add(this.knob);
    this.pickables = [this.knob, this.button, this.tab];

    this.scene.add(this.card);
    this.camera.position.set(0, 0, 10);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(el);
    this.bind(canvas);
    this.setParams({});
    this.resize();
    this.wake();
  }

  playShow(on: boolean) {
    this.show = on;
    this.showT = 0;
    this.beat = -1;
    if (!on) { this.closeupT = 0; this.zoomT = 1; this.overlay.style.opacity = '0'; this.flash = 0; this.screenMat.uniforms.uGlow.value = this.params.glow; this.screenMat.uniforms.uCols.value = this.params.cols; this.src.animate = this.params.animate; }
    else { this.src.animate = true; this.closeupT = 0; this.zoomT = 1; }
    this.onShow(on);
    this.wake();
  }

  private stepShow(dt: number) {
    this.showT += dt;
    if (this.showT >= SHOW_LEN) { this.showT = 0; this.beat = -1; }
    const t = this.showT;
    let b = -1;
    BEATS.forEach((x, i) => { if (t >= x.t) b = i; });
    if (b !== this.beat) {
      this.beat = b;
      const x = BEATS[b];
      if (x.src) this.src.setKind(x.src);
      const { cols: _c, ...rest } = x.p as Partial<Params>;
      void _c;
      if (x.pack !== undefined) this.usePack(x.pack);
      this.setParams(rest);
      this.onChange(rest);
      this.onShow(true, x.caption ?? (undefined as unknown as string));
    }
    const u = this.screenMat.uniforms;
    const cols = sample('cols', t);
    u.uCols.value = cols;
    const rc = Math.round(cols);
    if (rc !== this.params.cols) { this.params = { ...this.params, cols: rc }; this.onChange({ cols: rc }); }
    u.uGlow.value = sample('glow', t);
    this.flash = sample('flash', t);
    this.overlay.style.opacity = String(sample('fade', t));
    this.zoomT = sample('zoom', t);
    this.closeupT = sample('close', t);
    this.zoom = this.zoomT;
    this.closeup = this.closeupT;
    this.knobAngle = cols * 0.18;
    this.src.dirty = true;
  }

  // ---------------------------------------------------------------- params
  setParams(p: Partial<Params>) {
    const prev = this.params;
    const n = (this.params = { ...prev, ...p });
    const u = this.screenMat.uniforms;
    u.uCols.value = n.cols;
    u.uDensity.value = n.density;
    u.uBrightness.value = n.brightness;
    u.uContrast.value = n.contrast;
    u.uGlow.value = n.glow;
    u.uMode.value = n.mode;
    u.uInvert.value = n.invert ? 1 : 0;
    if (n.charset !== prev.charset && !this.tileTex) {
      this.atlas.tex.dispose();
      this.atlas = makeGlyphAtlas(n.charset);
      u.uAtlas.value = this.atlas.tex;
      u.uGlyphs.value = this.atlas.count;
    }
    if (n.tileCount !== prev.tileCount && this.tileTex) u.uGlyphs.value = n.tileCount;
    this.src.animate = n.animate;
    this.src.dirty = true;
    this.wake();
  }

  setSource(kind: 'model' | 'lotus' | 'cells') {
    this.src.setKind(kind);
    this.wake();
  }
  async useCamera() {
    await this.src.setCamera();
    this.wake();
  }
  async importFile(f: File) {
    await this.src.setFile(f);
    this.wake();
  }
  usePack(id: string | null) {
    const u = this.screenMat.uniforms;
    if (!id) { this.tileTex?.dispose(); this.tileTex = null; u.uTile.value = 0; u.uAtlas.value = this.atlas.tex; u.uGlyphs.value = this.atlas.count; this.wake(); return; }
    const { canvas, count } = makePackCanvas(id);
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.colorSpace = THREE.NoColorSpace;
    this.tileTex?.dispose();
    this.tileTex = tex;
    u.uTile.value = 1;
    u.uAtlas.value = tex;
    u.uGlyphs.value = count;
    this.wake();
  }
  async importTile(f: File | null) {
    const u = this.screenMat.uniforms;
    if (!f) {
      this.tileTex?.dispose();
      this.tileTex = null;
      u.uTile.value = 0;
      u.uAtlas.value = this.atlas.tex;
      u.uGlyphs.value = this.atlas.count;
      this.wake();
      return;
    }
    const bmp = await createImageBitmap(f);
    this.tileTex?.dispose();
    this.tileTex = makeTileAtlas(bmp, this.params.tileCount);
    u.uTile.value = 1;
    u.uAtlas.value = this.tileTex;
    u.uGlyphs.value = this.params.tileCount;
    this.wake();
  }
  snapshot(): Promise<Blob | null> {
    return new Promise((res) => {
      this.draw(0, true);
      this.renderer.domElement.toBlob((b) => res(b), 'image/png');
    });
  }
  state() {
    return { ...this.params, dpr: this.dpr, zoom: this.zoomT, closeup: this.closeupT, running: this.running, knob: this.knobAngle, source: this.src.kind };
  }

  // ---------------------------------------------------------------- input
  private bind(c: HTMLCanvasElement) {
    const on = <K extends keyof HTMLElementEventMap>(t: HTMLElement | Window | Document, k: string, f: (e: any) => void, o?: AddEventListenerOptions) => {
      t.addEventListener(k, f, o);
      this.disposers.push(() => t.removeEventListener(k, f));
    };
    const pick = (e: PointerEvent): Hit => {
      const r = c.getBoundingClientRect();
      this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
      const h = this.ray.intersectObjects(this.pickables, false)[0];
      if (!h) return null;
      return h.object === this.knob ? 'knob' : h.object === this.button ? 'button' : 'tab';
    };
    on(c, 'pointerdown', (e: PointerEvent) => {
      if (this.show) this.playShow(false);
      c.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.pinch = Math.hypot(a.x - b.x, a.y - b.y);
        this.active = null;
        this.dragging = false;
        return;
      }
      this.camera.updateMatrixWorld();
      this.card.updateMatrixWorld(true);
      const kind = pick(e);
      this.active = { kind, sx: e.clientX, sy: e.clientY, startCols: this.params.cols, moved: 0 };
      this.dragging = !kind;
      this.wake();
    });
    on(c, 'pointermove', (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      if (!this.pointers.has(e.pointerId)) {
        if (e.pointerType === 'mouse') {
          this.hover.set(((e.clientY - r.top) / r.height - 0.5) * 0.35, ((e.clientX - r.left) / r.width - 0.5) * 0.5);
          c.style.cursor = pick(e) ? 'grab' : 'default';
          this.wake();
        }
        return;
      }
      const prev = this.pointers.get(e.pointerId)!;
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (this.pinch > 0) this.zoomT = THREE.MathUtils.clamp(this.zoomT * (d / this.pinch), 0.6, 3);
        this.pinch = d;
        this.wake();
        return;
      }
      const a = this.active;
      if (!a) return;
      a.moved += Math.abs(dx) + Math.abs(dy);
      if (a.kind === 'knob') {
        const k = Math.exp((e.clientX - a.sx - (e.clientY - a.sy)) * 0.0035);
        const cols = Math.round(THREE.MathUtils.clamp(a.startCols * k, 6, 110));
        this.knobAngle += (dx - dy) * 0.02;
        if (cols !== this.params.cols) this.onChange({ cols });
        this.setParams({ cols });
      } else if (this.dragging) {
        this.drag.y += dx * 0.008;
        this.drag.x += dy * 0.008;
        this.drag.x = THREE.MathUtils.clamp(this.drag.x, -0.9, 0.9);
        this.drag.y = THREE.MathUtils.clamp(this.drag.y, -1.3, 1.3);
      }
      this.wake();
    });
    const up = (e: PointerEvent) => {
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.pinch = 0;
      const a = this.active;
      if (a && a.moved < 6 && this.pointers.size === 0) {
        if (a.kind === 'button') {
          this.buttonPress = 1;
          const mode = (((this.params.mode + 1) % 5) as ColorMode);
          this.onChange({ mode });
          this.setParams({ mode });
        } else if (a.kind === 'tab') {
          this.onChange({ invert: !this.params.invert });
          this.setParams({ invert: !this.params.invert });
        }
      }
      if (this.pointers.size === 0) {
        this.active = null;
        this.dragging = false;
      }
      this.wake();
    };
    on(c, 'pointerup', up);
    on(c, 'pointercancel', up);
    on(c, 'pointerleave', (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && !this.pointers.size) {
        this.hover.set(0, 0);
        this.wake();
      }
    });
    on(c, 'wheel', (e: WheelEvent) => {
      e.preventDefault();
      this.zoomT = THREE.MathUtils.clamp(this.zoomT * Math.exp(-e.deltaY * 0.0015), 0.6, 3);
      this.wake();
    }, { passive: false });
    on(c, 'dblclick', () => {
      this.closeupT = this.closeupT ? 0 : 1;
      this.drag.set(0, 0);
      this.wake();
    });
    on(c, 'keydown', (e: KeyboardEvent) => {
      const k = e.key;
      if (k === 'ArrowUp' || k === 'ArrowRight') { const cols = Math.min(110, this.params.cols + 2); this.onChange({ cols }); this.setParams({ cols }); }
      else if (k === 'ArrowDown' || k === 'ArrowLeft') { const cols = Math.max(6, this.params.cols - 2); this.onChange({ cols }); this.setParams({ cols }); }
      else if (k === 'Enter') { this.closeupT = this.closeupT ? 0 : 1; this.wake(); }
    });
    on(document, 'visibilitychange', () => {
      this.visible = !document.hidden;
      if (this.visible) this.wake();
    });
  }

  // ---------------------------------------------------------------- loop
  private resize() {
    const w = Math.max(1, this.el.clientWidth), h = Math.max(1, this.el.clientHeight);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.wake();
  }

  private fit() {
    const a = this.camera.aspect;
    const t = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const dh = 3.9 / 2 / t;
    const dw = 4.2 / 2 / (t * a);
    const base = Math.max(dh, dw);
    const close = Math.max(2.5 / 2 / t, 2.5 / 2 / (t * a));
    const d = THREE.MathUtils.lerp(base, close, this.closeup) / this.zoom;
    this.camera.position.set(0, 0, d);
    this.camera.lookAt(0, 0, 0);
  }

  wake() {
    if (this.running || !this.visible) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const busy = this.draw(dt, false);
    // adaptive resolution
    this.frameAcc += dt * 1000;
    if (++this.frameN === 40) {
      const avg = this.frameAcc / 40;
      this.frameAcc = 0;
      this.frameN = 0;
      let d = this.dpr;
      if (avg > 26 && d > 0.75) d = Math.max(0.75, d - 0.25);
      else if (avg < 12 && d < this.dprCap) d = Math.min(this.dprCap, d + 0.25);
      if (d !== this.dpr) {
        this.dpr = d;
        this.resize();
      }
    }
    if (busy && this.visible) this.raf = requestAnimationFrame(this.tick);
    else this.running = false;
  };

  /** Returns true when another frame is needed. */
  private draw(dt: number, force: boolean): boolean {
    this.time += dt;
    if (this.show) this.stepShow(dt);
    const s = this.params.tilt;
    // spring toward the target pose
    const target = new THREE.Vector2(
      this.hover.x * s + (this.dragging || this.drag.lengthSq() ? this.drag.x : 0),
      this.hover.y * s + (this.dragging || this.drag.lengthSq() ? this.drag.y : 0),
    );
    if (!this.dragging) this.drag.multiplyScalar(Math.exp(-dt * 3.0));
    if (this.drag.lengthSq() < 1e-6) this.drag.set(0, 0);
    const k = 90, c = 14;
    const ax = (target.x - this.rot.x) * k - this.rotV.x * c;
    const ay = (target.y - this.rot.y) * k - this.rotV.y * c;
    this.rotV.x += ax * dt;
    this.rotV.y += ay * dt;
    this.rot.x += this.rotV.x * dt;
    this.rot.y += this.rotV.y * dt;
    this.zoom += (this.zoomT - this.zoom) * Math.min(1, dt * 10);
    this.closeup += (this.closeupT - this.closeup) * Math.min(1, dt * 7);
    this.buttonPress = Math.max(0, this.buttonPress - dt * 6);

    const flat = this.closeup;
    this.card.rotation.set(
      THREE.MathUtils.lerp(-0.32, -0.06, flat) + this.rot.x,
      THREE.MathUtils.lerp(0.28, 0.0, flat) + this.rot.y,
      THREE.MathUtils.lerp(0.14, 0.0, flat),
    );
    this.card.position.y = Math.sin(this.time * 0.8) * 0.03 * (1 - flat);
    if (this.show) {
      const t = this.showT;
      this.card.rotation.x += sample('rx', t);
      this.card.rotation.y += sample('ry', t);
      this.card.rotation.z += sample('rz', t);
      this.card.position.x = sample('px', t);
    } else this.card.position.x = 0;
    this.knob.rotation.y = this.knobAngle;
    this.button.position.z = FRONT + 0.035 - this.buttonPress * 0.03;
    this.fit();

    const rendered = this.src.render(this.renderer, this.time, dt);
    this.screenMat.uniforms.uTime.value = this.time;
    this.screenMat.uniforms.uBrightness.value = this.params.brightness + this.flash;
    this.renderer.render(this.scene, this.camera);
    void rendered;

    if (force) return false;
    const settling = this.rotV.lengthSq() > 1e-6 || Math.abs(target.x - this.rot.x) > 1e-4 || Math.abs(target.y - this.rot.y) > 1e-4 ||
      Math.abs(this.zoomT - this.zoom) > 1e-3 || Math.abs(this.closeupT - this.closeup) > 1e-3 || this.buttonPress > 0 || this.drag.lengthSq() > 0;
    return settling || this.src.isLive || this.dragging || this.show;
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.running = false;
    this.visible = false;
    this.ro.disconnect();
    this.disposers.forEach((d) => d());
    this.src.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
