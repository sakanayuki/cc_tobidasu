// The pop-up book in 3D, opened left and right like an ordinary picture book. The spine runs from the back to the
// front down the middle of the screen. On each page a background wall stands up along the far edge, and paper pieces
// (people, animals, things) stand on the pages in front of it, hinged at their base.
//
// Turning a page: everything folds flat, the right page sweeps over to the left (or back, for the page before), the
// pictures change, and the new spread rises again over about a second, the walls and back rows first.
import * as THREE from "three";
import { backgroundArt, pieceArt } from "../art";
import { floorColor } from "../art/placeholder";
import type { Page, Piece } from "../stories/types";

const PAGE_W = 4.5; // one page, from the spine to its outer edge
const PAGE_D = 4.5; // from the far edge (where the wall stands) to the near edge
const WALL_H = 4.5;
const TILT = THREE.MathUtils.degToRad(6); // the pages rise a little toward their outer edges
const RISE_MS = 1000;
const FOLD_MS = 320;
const TURN_MS = 480;

/** Story pieces are placed on a floor 8 wide (x -4..4) and 6 deep (z 0 at the wall .. 6 at the front). */
const X_SCALE = (PAGE_W * 2 - 0.8) / 8;
const Z_SCALE = (PAGE_D - 0.5) / 6;
const H_SCALE = 0.8;

const easeOutBack = (t: number) => {
  const c1 = 1.4, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeInCubic = (t: number) => t * t * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

interface Standing {
  pivot: THREE.Group;
  delay: number; // 0..1: when in the rise it starts
  closed: number; // angle about x when folded flat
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

/** One half of a background, cut to the walls' shape (2:1 for both walls together), keeping the lower part. */
function wallHalf(bg: HTMLCanvasElement, side: "left" | "right"): HTMLCanvasElement {
  const want = (PAGE_W * 2) / WALL_H;
  let sw = bg.width, sh = Math.round(bg.width / want);
  if (sh > bg.height) { sh = bg.height; sw = Math.round(sh * want); }
  const sx = (bg.width - sw) / 2;
  const sy = Math.round((bg.height - sh) * 0.6);
  const out = document.createElement("canvas");
  out.width = Math.round(sw / 2);
  out.height = sh;
  out.getContext("2d")!.drawImage(bg, sx + (side === "right" ? sw / 2 : 0), sy, sw / 2, sh, 0, 0, out.width, out.height);
  return out;
}

function paperCanvas(color: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fbf5e9";
  ctx.fillRect(0, 0, c.width, c.height);
  const g = ctx.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, color);
  g.addColorStop(1, "#fbf5e9");
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.globalAlpha = 0.05;
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? "#000" : "#fff";
    ctx.fillRect(Math.random() * c.width, Math.random() * c.height, 2, 2);
  }
  return c;
}

export class PopupBook {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  private pages: { group: THREE.Group; floor: THREE.MeshLambertMaterial }[] = [];
  private turning: THREE.Group;
  private piecesRoot = new THREE.Group();
  private standing: Standing[] = [];
  private openness = 0; // 0 folded flat, 1 standing
  private frame = 0;
  private resizeObserver: ResizeObserver;
  private disposed = false;
  private textures: THREE.Texture[] = [];
  private queue: Promise<void> = Promise.resolve();
  private shown = false;

  constructor(private container: HTMLElement, coverColor: string) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene.add(new THREE.HemisphereLight(0xfff8ee, 0xd8c8b0, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 1.5);
    sun.position.set(-5, 11, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const s = sun.shadow.camera as THREE.OrthographicCamera;
    s.left = -7; s.right = 7; s.top = 8; s.bottom = -4; s.near = 1; s.far = 30;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    const cover = new THREE.MeshLambertMaterial({ color: coverColor });
    const pageBlock = new THREE.MeshLambertMaterial({ color: 0xf3ead8 });

    // Two halves, each tilted a little about the spine: the cover board, the block of pages, the top page.
    for (const side of [-1, 1] as const) {
      const group = new THREE.Group();
      group.rotation.z = side * TILT;
      const board = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W + 0.25, 0.08, PAGE_D + 0.4), cover);
      board.position.set(side * (PAGE_W + 0.25) / 2, -0.2, PAGE_D / 2);
      const block = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W, 0.16, PAGE_D), pageBlock);
      block.position.set(side * PAGE_W / 2, -0.09, PAGE_D / 2);
      const floor = new THREE.MeshLambertMaterial({ color: 0xffffff });
      const top = new THREE.Mesh(new THREE.PlaneGeometry(PAGE_W, PAGE_D), floor);
      top.rotation.x = -Math.PI / 2;
      top.position.set(side * PAGE_W / 2, 0, PAGE_D / 2);
      for (const m of [board, block, top]) m.receiveShadow = true;
      board.castShadow = true;
      group.add(board, block, top);
      this.scene.add(group);
      this.pages.push({ group, floor });
    }

    // The sheet that sweeps across when a page is turned.
    const sheetGeometry = new THREE.PlaneGeometry(PAGE_W, PAGE_D);
    sheetGeometry.rotateX(-Math.PI / 2);
    sheetGeometry.translate(PAGE_W / 2, 0.02, PAGE_D / 2);
    const sheet = new THREE.Mesh(sheetGeometry, new THREE.MeshLambertMaterial({ color: 0xfbf5e9, side: THREE.DoubleSide }));
    sheet.castShadow = true;
    this.turning = new THREE.Group();
    this.turning.add(sheet);
    this.turning.visible = false;

    this.scene.add(this.piecesRoot, this.turning);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
  }

  /** Fits the spread in view, top to bottom; its outer edges may be cut off at the sides. */
  private resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const target = new THREE.Vector3(0, WALL_H * 0.42, PAGE_D * 0.45);
    const dir = new THREE.Vector3(0, 0.7, 1).normalize();
    const vfov = THREE.MathUtils.degToRad(this.camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * this.camera.aspect);
    // The outer edges of the pages may run off the sides, so the book can be shown larger.
    const byWidth = (PAGE_W * 0.8) / Math.tan(hfov / 2);
    const byHeight = (WALL_H * 0.5 + PAGE_D * 0.45 + 0.15) / Math.tan(vfov / 2);
    const distance = Math.max(byWidth, byHeight) + PAGE_D * 0.4;
    this.camera.position.copy(target).addScaledVector(dir, distance);
    this.camera.lookAt(target);
    this.camera.updateProjectionMatrix();
    this.render();
  }

  private render() {
    if (!this.disposed) this.renderer.render(this.scene, this.camera);
  }

  /** Sets every piece's angle from how far the spread has risen. */
  private apply() {
    for (const s of this.standing) {
      const t = clamp01((this.openness - s.delay * 0.4) / 0.6);
      s.pivot.rotation.x = s.closed * (1 - easeOutBack(t));
    }
  }

  /** Runs `step(t)` with t from 0 to 1 over `ms`, drawing each frame. */
  private tween(ms: number, step: (t: number) => void): Promise<void> {
    return new Promise((resolve) => {
      const start = performance.now();
      const tick = (now: number) => {
        if (this.disposed) return resolve();
        const t = clamp01((now - start) / ms);
        step(t);
        this.render();
        if (t < 1) this.frame = requestAnimationFrame(tick);
        else resolve();
      };
      cancelAnimationFrame(this.frame);
      this.frame = requestAnimationFrame(tick);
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
      s.pivot.parent?.remove(s.pivot);
    }
    this.standing = [];
    for (const t of this.textures) t.dispose();
    this.textures = [];
  }

  /** A paper card standing on its bottom edge, its picture facing the reader and plain paper behind. */
  private card(canvas: HTMLCanvasElement, w: number, h: number): THREE.Group {
    const geometry = new THREE.PlaneGeometry(w, h);
    const map = this.texture(canvas);
    const alphaMap = this.texture(maskOf(canvas));
    const front = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.FrontSide }));
    const back = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: 0xf4ede0, alphaMap, alphaTest: 0.5, side: THREE.BackSide }));
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.5 });
    const group = new THREE.Group();
    for (const m of [front, back]) {
      m.position.y = h / 2;
      m.castShadow = true;
      m.receiveShadow = true;
      m.customDepthMaterial = depth;
      group.add(m);
    }
    return group;
  }

  /** A background wall standing along the far edge of one page. It folds forward onto its page. */
  private wall(art: HTMLCanvasElement, side: -1 | 1): Standing {
    const pivot = this.card(art, PAGE_W, WALL_H);
    pivot.position.set(side * PAGE_W / 2, 0.005, 0.02);
    this.pages[side < 0 ? 0 : 1].group.add(pivot);
    return { pivot, delay: 0, closed: Math.PI / 2 };
  }

  /** A piece standing on the spread. It folds backward, toward the wall. */
  private piece(piece: Piece, art: HTMLCanvasElement, index: number): Standing {
    const canvas = piece.flip ? mirrored(art) : art;
    const h = piece.h * H_SCALE;
    const w = h * (canvas.width / canvas.height);
    const pivot = this.card(canvas, w, h);
    const x = piece.x * X_SCALE;
    const z = 0.35 + piece.z * Z_SCALE;
    // Stand on the tilted page under the piece's middle; a little higher for each piece so flat ones do not flicker.
    pivot.position.set(x, Math.abs(x) * Math.tan(TILT) + 0.012 + index * 0.004, z);
    this.piecesRoot.add(pivot);
    return { pivot, delay: 0.15 + 0.85 * clamp01(piece.z / 6), closed: -Math.PI / 2 };
  }

  /**
   * Shows a page. `direction` 1 turns forward (the right page sweeps to the left), -1 back, 0 just opens.
   */
  show(page: Page, hero: HTMLCanvasElement, direction: -1 | 0 | 1 = 0): Promise<void> {
    this.queue = this.queue.then(() => this.showNow(page, hero, direction)).catch((e) => console.error(e));
    return this.queue;
  }

  private async showNow(page: Page, hero: HTMLCanvasElement, direction: -1 | 0 | 1) {
    const arts = Promise.all([
      backgroundArt(page.background),
      ...page.pieces.map((p) => (p.art === "hero" ? Promise.resolve(hero) : pieceArt(p.art))),
    ]);
    if (this.shown) {
      const from = this.openness;
      await this.tween(FOLD_MS * from, (t) => { this.openness = from * (1 - easeInCubic(t)); this.apply(); });
      if (direction !== 0) {
        this.turning.visible = true;
        await this.tween(TURN_MS, (t) => {
          const e = easeInOut(t);
          // Forward: from lying on the right page over to the left; back: the other way.
          const sweep = TILT + e * (Math.PI - 2 * TILT);
          this.turning.rotation.z = direction > 0 ? sweep : Math.PI - sweep;
          this.turning.position.y = Math.sin(e * Math.PI) * 0.05;
        });
        this.turning.visible = false;
      }
    }
    const [bg, ...pieceCanvases] = await arts;
    if (this.disposed) return;
    this.clearPieces();
    const paper = paperCanvas(floorColor(page.background));
    for (const p of this.pages) {
      p.floor.map = this.texture(paper);
      p.floor.needsUpdate = true;
    }
    const walls = [this.wall(wallHalf(bg, "left"), -1), this.wall(wallHalf(bg, "right"), 1)];
    const order = page.pieces.map((p, i) => ({ p, c: pieceCanvases[i] })).sort((a, b) => a.p.z - b.p.z);
    this.standing = [...walls, ...order.map(({ p, c }, i) => this.piece(p, c, i))];
    this.openness = 0;
    this.apply();
    this.shown = true;
    await this.tween(RISE_MS, (t) => { this.openness = t; this.apply(); });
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
