import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type SourceKind = 'model' | 'lotus' | 'cells' | 'camera' | 'file';
export const SRC_SIZE = 512;

function rand(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function lotusCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = SRC_SIZE;
  const x = c.getContext('2d')!;
  x.fillStyle = '#02030a';
  x.fillRect(0, 0, 512, 512);
  for (const [px, py, rx, ry, rot] of [[150, 380, 160, 50, -0.25], [370, 385, 150, 46, 0.25], [260, 430, 200, 40, 0]] as number[][]) {
    x.save();
    x.translate(px, py);
    x.rotate(rot);
    const g = x.createRadialGradient(0, 0, 4, 0, 0, rx);
    g.addColorStop(0, '#2a6f9a');
    g.addColorStop(1, '#06182a');
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(0, 0, rx, ry, 0, 0, 7);
    x.fill();
    x.restore();
  }
  const rings = [
    { n: 7, len: 150, w: 34, y: 0, c: ['#7fb3ff', '#1c4f9c'] },
    { n: 7, len: 120, w: 36, y: 10, c: ['#d6ecff', '#4c8fe0'] },
    { n: 5, len: 85, w: 34, y: 16, c: ['#ffffff', '#9cc8ff'] },
  ];
  for (const r of rings) {
    for (let i = 0; i < r.n; i++) {
      const a = -Math.PI / 2 + ((i - (r.n - 1) / 2) / r.n) * Math.PI * 1.15;
      x.save();
      x.translate(256, 330 + r.y);
      x.rotate(a + Math.PI / 2);
      const g = x.createLinearGradient(0, 0, 0, -r.len);
      g.addColorStop(0, r.c[1]);
      g.addColorStop(1, r.c[0]);
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(0, 0);
      x.bezierCurveTo(r.w, -r.len * 0.3, r.w * 0.8, -r.len * 0.9, 0, -r.len);
      x.bezierCurveTo(-r.w * 0.8, -r.len * 0.9, -r.w, -r.len * 0.3, 0, 0);
      x.fill();
      x.restore();
    }
  }
  const g = x.createRadialGradient(256, 300, 2, 256, 300, 40);
  g.addColorStop(0, '#ffe9a0');
  g.addColorStop(1, 'rgba(255,200,80,0)');
  x.fillStyle = g;
  x.fillRect(200, 250, 110, 110);
  return c;
}

export function cellsCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = SRC_SIZE;
  const x = c.getContext('2d')!;
  const r = rand(7);
  x.fillStyle = '#010605';
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 34; i++) {
    const px = 40 + r() * 430, py = 40 + r() * 430, a = r() * 3.14, L = 30 + r() * 60, W = 12 + r() * 14;
    x.save();
    x.translate(px, py);
    x.rotate(a);
    x.lineWidth = 5;
    x.strokeStyle = `hsl(${120 + r() * 50},95%,${45 + r() * 25}%)`;
    x.fillStyle = 'rgba(30,230,110,0.28)';
    x.beginPath();
    x.roundRect(-L, -W, L * 2, W * 2, W);
    x.fill();
    x.stroke();
    x.restore();
  }
  return c;
}

export class SourceScene {
  rt = new THREE.WebGLRenderTarget(SRC_SIZE, SRC_SIZE, {
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
  });
  scene = new THREE.Scene();
  persp = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  ortho = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 10);
  kind: SourceKind = 'model';
  animate = true;
  dirty = true;
  private model = new THREE.Group();
  private plane: THREE.Mesh;
  private planeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  private tex: THREE.Texture | null = null;
  private video: HTMLVideoElement | null = null;
  private imported: THREE.Object3D | null = null;
  private stream: MediaStream | null = null;
  private objectUrls: string[] = [];
  private active: 'persp' | 'ortho' = 'persp';

  constructor() {
    this.persp.position.set(0, 0.1, 5.2);
    this.scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x302040, 1.4));
    const k = new THREE.DirectionalLight(0xffffff, 2.2);
    k.position.set(2, 3, 4);
    this.scene.add(k);
    const rim = new THREE.DirectionalLight(0xff40d0, 1.5);
    rim.position.set(-3, -2, 2);
    this.scene.add(rim);
    this.buildFigure();
    this.scene.add(this.model);
    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.planeMat);
    this.plane.position.z = -1;
    this.plane.visible = false;
    this.scene.add(this.plane);
  }

  private buildFigure() {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.05 });
    const top = new THREE.Color('#bcd8ff');
    const bot = new THREE.Color('#e00cd0');
    const add = (g: THREE.BufferGeometry, p: number[], s: number[], r = [0, 0, 0]) => {
      const pos = g.attributes.position;
      const col = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const t = THREE.MathUtils.smoothstep(pos.getY(i) * s[1] + p[1], -0.9, -0.3);
        const c = new THREE.Color().lerpColors(bot, top, t);
        col.set([c.r, c.g, c.b], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.Mesh(g, mat);
      m.position.set(p[0], p[1], p[2]);
      m.scale.set(s[0], s[1], s[2]);
      m.rotation.set(r[0], r[1], r[2]);
      this.model.add(m);
    };
    add(new THREE.SphereGeometry(1, 48, 32), [0, 0.15, 0], [1.1, 0.95, 0.95]);
    add(new THREE.SphereGeometry(1, 32, 24), [-1.2, 0.35, -0.1], [0.5, 0.55, 0.3], [0, 0, 0.5]);
    add(new THREE.SphereGeometry(1, 32, 24), [1.2, 0.35, -0.1], [0.5, 0.55, 0.3], [0, 0, -0.5]);
    add(new THREE.SphereGeometry(1, 32, 24), [0, -0.35, 0.8], [0.55, 0.38, 0.4]);
    add(new THREE.CylinderGeometry(0.25, 0.55, 1.1, 24), [0, -1.1, 0], [1, 1, 1]);
  }

  private clearFile() {
    if (this.video) {
      this.video.pause();
      this.video.removeAttribute('src');
      this.video.load();
      this.video = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.imported) {
      this.scene.remove(this.imported);
      this.imported = null;
    }
    this.tex?.dispose();
    this.tex = null;
    this.objectUrls.forEach((u) => URL.revokeObjectURL(u));
    this.objectUrls = [];
  }

  private show(kind: 'model' | 'plane' | 'imported') {
    this.model.visible = kind === 'model';
    this.plane.visible = kind === 'plane';
    if (this.imported) this.imported.visible = kind === 'imported';
    this.active = kind === 'plane' ? 'ortho' : 'persp';
    this.dirty = true;
  }

  private setPlane(tex: THREE.Texture, aspect: number) {
    this.tex = tex;
    tex.colorSpace = THREE.SRGBColorSpace;
    this.planeMat.map = tex;
    this.planeMat.needsUpdate = true;
    this.plane.scale.set(aspect >= 1 ? 1 : aspect, aspect >= 1 ? 1 / aspect : 1, 1);
    this.show('plane');
  }

  setKind(kind: 'model' | 'lotus' | 'cells') {
    this.clearFile();
    this.kind = kind;
    if (kind === 'model') this.show('model');
    else this.setPlane(new THREE.CanvasTexture(kind === 'lotus' ? lotusCanvas() : cellsCanvas()), 1);
  }

  async setCamera() {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 640 } });
    this.clearFile();
    this.stream = stream;
    const v = document.createElement('video');
    v.srcObject = stream;
    v.muted = true;
    v.playsInline = true;
    await v.play();
    this.video = v;
    this.kind = 'camera';
    this.setPlane(new THREE.VideoTexture(v), (v.videoWidth || 1) / (v.videoHeight || 1));
  }

  async setFile(file: File) {
    const url = URL.createObjectURL(file);
    const name = file.name.toLowerCase();
    if (/\.(glb|gltf)$/.test(name)) {
      const gltf = await new GLTFLoader().loadAsync(url);
      URL.revokeObjectURL(url);
      this.clearFile();
      const obj = gltf.scene;
      const box = new THREE.Box3().setFromObject(obj);
      const size = box.getSize(new THREE.Vector3());
      const ctr = box.getCenter(new THREE.Vector3());
      const wrap = new THREE.Group();
      obj.position.sub(ctr);
      wrap.add(obj);
      wrap.scale.setScalar(3 / Math.max(size.x, size.y, size.z, 1e-6));
      this.scene.add(wrap);
      this.imported = wrap;
      this.kind = 'file';
      this.show('imported');
    } else if (file.type.startsWith('video/')) {
      this.clearFile();
      this.objectUrls.push(url);
      const v = document.createElement('video');
      v.src = url;
      v.loop = true;
      v.muted = true;
      v.playsInline = true;
      await v.play();
      this.video = v;
      this.kind = 'file';
      this.setPlane(new THREE.VideoTexture(v), v.videoWidth / v.videoHeight);
    } else {
      const tex = await new THREE.TextureLoader().loadAsync(url);
      URL.revokeObjectURL(url);
      this.clearFile();
      this.kind = 'file';
      const im = tex.image as HTMLImageElement;
      this.setPlane(tex, im.width / im.height);
    }
  }

  get isLive() {
    return !!this.video || (this.animate && (this.model.visible || !!this.imported?.visible));
  }

  /** Renders into the RT only when the content changed or is live. */
  render(r: THREE.WebGLRenderer, t: number, dt: number): boolean {
    if (!this.isLive && !this.dirty) return false;
    if (this.video && this.video.paused) void this.video.play();
    if (this.model.visible && this.animate) {
      this.model.rotation.y = Math.sin(t * 0.6) * 0.7;
      this.model.rotation.x = Math.sin(t * 0.43) * 0.12;
      this.model.position.y = Math.sin(t * 0.9) * 0.08;
    }
    if (this.imported?.visible && this.animate) this.imported.rotation.y += dt * 0.6;
    r.setRenderTarget(this.rt);
    const ca = r.getClearAlpha();
    r.setClearColor(0x000000, 1);
    r.clear();
    r.render(this.scene, this.active === 'persp' ? this.persp : this.ortho);
    r.setRenderTarget(null);
    r.setClearColor(0x000000, ca);
    this.dirty = false;
    return true;
  }

  dispose() {
    this.clearFile();
    this.rt.dispose();
  }
}
