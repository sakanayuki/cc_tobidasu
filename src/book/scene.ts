// The pop-up book in 3D. The book lies open at a right angle, like a Japanese 飛び出す絵本 of the 90-degree kind:
// the back page stands as the background wall and the front page is the floor. Paper pieces stand on the floor in
// rows, hinged at their base. Turning to a page folds everything flat, changes the pictures, and raises it again over
// about a second, back rows first.
import * as THREE from "three";
import { backgroundArt, pieceArt } from "../art";
import { floorColor } from "../art/placeholder";
import type { Page, Piece } from "../stories/types";

const WIDTH = 8; // across
const DEPTH = 6; // floor, from the wall to the front edge
const HEIGHT = 6; // wall
const RISE_MS = 1000;
const FOLD_MS = 380;

const easeOutBack = (t: number) => {
  const c1 = 1.5, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const easeInCubic = (t: number) => t * t * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

interface Standing {
  pivot: THREE.Group;
  delay: number; // 0..1 of the rise
  closed: number; // angle when folded flat
}

function mirrored(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = canvas.width;
  out.height = canvas.height;
  const ctx = out.getContext("2d")!;
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(canvas, 0, 0);
  return out;
}

/** White where the picture is, for the plain paper back of a piece. */
function maskOf(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = canvas.width;
  out.height = canvas.height;
  const ctx = out.getContext("2d")!;
  ctx.drawImage(canvas, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.globalCompositeOperation = "destination-over";
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, out.width, out.height);
  return out;
}

function floorCanvas(color: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 768;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fbf5e9";
  ctx.fillRect(0, 0, c.width, c.height);
  const g = ctx.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, color);
  g.addColorStop(1, "#fbf5e9");
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalAlpha = 0.05;
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? "#000" : "#fff";
    ctx.fillRect(Math.random() * c.width, Math.random() * c.height, 2, 2);
  }
  return c;
}

export class PopupBook {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  private wallPivot = new THREE.Group();
  private wallMaterial: THREE.MeshLambertMaterial;
  private floorMaterial: THREE.MeshLambertMaterial;
  private piecesRoot = new THREE.Group();
  private standing: Standing[] = [];
  private openness = 0; // 0 folded flat, 1 open
  private animation: { from: number; to: number; start: number; ms: number; resolve: () => void } | null = null;
  private frame = 0;
  private resizeObserver: ResizeObserver;
  private disposed = false;
  private textures: THREE.Texture[] = [];
  private queue: Promise<void> = Promise.resolve();

  constructor(private container: HTMLElement, boardColor: string) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene.add(new THREE.HemisphereLight(0xfff8ee, 0xd8c8b0, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(-4, 10, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = sun.shadow.camera as THREE.OrthographicCamera;
    s.left = -6; s.right = 6; s.top = 8; s.bottom = -4; s.near = 1; s.far = 30;
    sun.shadow.bias = -0.0005;
    sun.shadow.radius = 4;
    this.scene.add(sun);

    const board = new THREE.MeshLambertMaterial({ color: boardColor });
    // The cover boards under the floor and behind the wall.
    const base = new THREE.Mesh(new THREE.BoxGeometry(WIDTH + 0.5, 0.2, DEPTH + 0.3), board);
    base.position.set(0, -0.11, DEPTH / 2 + 0.05);
    base.receiveShadow = true;
    this.scene.add(base);

    this.floorMaterial = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(WIDTH, DEPTH), this.floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, DEPTH / 2);
    floor.receiveShadow = true;
    this.scene.add(floor);

    this.wallMaterial = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(WIDTH, HEIGHT), this.wallMaterial);
    wall.position.set(0, HEIGHT / 2, 0.02);
    wall.receiveShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(WIDTH + 0.5, HEIGHT + 0.3, 0.2), board);
    back.position.set(0, HEIGHT / 2 + 0.05, -0.1);
    back.castShadow = true;
    this.wallPivot.add(wall, back);
    this.scene.add(this.wallPivot, this.piecesRoot);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.apply();
  }

  /** Fits the whole book in view whatever the shape of the screen. */
  private resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const target = new THREE.Vector3(0, 2.5, 2.4);
    const dir = new THREE.Vector3(0, 0.42, 1).normalize();
    const vfov = THREE.MathUtils.degToRad(this.camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * this.camera.aspect);
    const byWidth = (WIDTH / 2 + 0.9) / Math.tan(hfov / 2);
    const byHeight = (HEIGHT / 2 + 1.6) / Math.tan(vfov / 2);
    const distance = Math.max(byWidth, byHeight) + DEPTH / 2;
    this.camera.position.copy(target).addScaledVector(dir, distance);
    this.camera.lookAt(target);
    this.camera.updateProjectionMatrix();
    this.render();
  }

  private render() {
    if (!this.disposed) this.renderer.render(this.scene, this.camera);
  }

  /** Sets every angle from how open the book is. */
  private apply() {
    const o = this.openness;
    this.wallPivot.rotation.x = (Math.PI / 2) * (1 - easeOutBack(clamp01(o)));
    for (const s of this.standing) {
      const t = clamp01((o - s.delay * 0.45) / 0.55);
      s.pivot.rotation.x = s.closed * (1 - easeOutBack(t));
    }
  }

  private animate(to: number, ms: number): Promise<void> {
    return new Promise((resolve) => {
      this.animation?.resolve();
      this.animation = { from: this.openness, to, start: performance.now(), ms, resolve };
      const step = (now: number) => {
        const a = this.animation;
        if (!a || this.disposed) return;
        const t = clamp01((now - a.start) / a.ms);
        // Folding uses its own ease; rising keeps the overshoot in apply().
        this.openness = a.from + (a.to - a.from) * (a.to < a.from ? easeInCubic(t) : t);
        this.apply();
        this.render();
        if (t < 1) {
          this.frame = requestAnimationFrame(step);
        } else {
          this.animation = null;
          a.resolve();
        }
      };
      cancelAnimationFrame(this.frame);
      this.frame = requestAnimationFrame(step);
    });
  }

  private texture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.textures.push(t);
    return t;
  }

  private clearPieces() {
    for (const s of this.standing) {
      s.pivot.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
          o.customDepthMaterial?.dispose();
        }
      });
      this.piecesRoot.remove(s.pivot);
    }
    this.standing = [];
    for (const t of this.textures) t.dispose();
    this.textures = [];
  }

  private makePiece(piece: Piece, art: HTMLCanvasElement, index: number): Standing {
    const canvas = piece.flip ? mirrored(art) : art;
    const h = piece.h;
    const w = h * (canvas.width / canvas.height);
    const geometry = new THREE.PlaneGeometry(w, h);
    const map = this.texture(canvas);
    const alphaMap = this.texture(maskOf(canvas));
    const front = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.FrontSide }));
    const back = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: 0xf4ede0, alphaMap, alphaTest: 0.5, side: THREE.BackSide }));
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
    for (const m of [front, back]) {
      m.position.y = h / 2;
      m.castShadow = true;
      m.customDepthMaterial = depth;
    }
    const pivot = new THREE.Group();
    // Slightly raised, a little more for each piece, so pieces folded flat do not flicker through one another.
    pivot.position.set(piece.x, 0.01 + index * 0.004, piece.z);
    pivot.add(front, back);
    this.piecesRoot.add(pivot);
    return { pivot, delay: clamp01(piece.z / DEPTH), closed: -Math.PI / 2 };
  }

  /** Shows a page: folds the current one flat, builds the new one, and raises it. */
  show(page: Page, hero: HTMLCanvasElement): Promise<void> {
    this.queue = this.queue.then(() => this.showNow(page, hero)).catch((e) => console.error(e));
    return this.queue;
  }

  private async showNow(page: Page, hero: HTMLCanvasElement) {
    const arts = Promise.all([
      backgroundArt(page.background),
      ...page.pieces.map((p) => (p.art === "hero" ? Promise.resolve(hero) : pieceArt(p.art))),
    ]);
    if (this.openness > 0) await this.animate(0, FOLD_MS);
    const [bg, ...pieceCanvases] = await arts;
    if (this.disposed) return;
    this.clearPieces();
    this.wallMaterial.map = this.texture(bg);
    this.wallMaterial.needsUpdate = true;
    this.floorMaterial.map = this.texture(floorCanvas(floorColor(page.background)));
    this.floorMaterial.needsUpdate = true;
    // Back rows first, so nearer pieces stand in front.
    const order = page.pieces.map((p, i) => ({ p, c: pieceCanvases[i] })).sort((a, b) => a.p.z - b.p.z);
    this.standing = order.map(({ p, c }, i) => this.makePiece(p, c, i));
    this.openness = 0;
    this.apply();
    await this.animate(1, RISE_MS);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.clearPieces();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
