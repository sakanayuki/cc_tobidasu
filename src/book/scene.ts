// The pop-up book in 3D, opened left and right like an ordinary picture book: the spine runs from the back to the
// front down the middle of the screen. The paper mechanics are in popup.ts: every standing piece is moved by the
// spine alone. Turning a page swings one leaf across, so the spread being left closes, its pieces folding flat
// between the pages, while the next spread opens and its pieces rise, both at the pace of the leaf.
import * as THREE from "three";
import { backgroundArt, pieceArt, tabFraction, type Art } from "../art";
import { floorColor } from "../art/placeholder";
import type { Page } from "../stories/types";
import { PAGE_D, PAGE_W, Spread, WALL_H, WALL_W, WALL_Z, flat, type Pages, type PieceSpec } from "./popup";

const OPEN_MS = 1300;
const TURN_MS = 1500;

/** Story pieces are placed on a floor 8 wide (x -4..4) and 6 deep (z 0 at the wall .. 6 at the front). */
const X_SCALE = (PAGE_W * 2 - 1.4) / 8;
const Z_BASE = WALL_Z + 0.35;
const Z_SCALE = (PAGE_D - Z_BASE - 0.35) / 6;
const H_SCALE = 0.72;
/** The tallest a real background may stand; a taller picture keeps its lower part. */
const WALL_MAX = 4.4;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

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

/**
 * The wall's picture and height. Real art keeps its own outline: it spans the wall's width and stands as tall as its
 * shape makes it. Art too tall for that is shrunk to the tallest wall and centered, with clear paper on both sides,
 * so its whole shape (a roof, a mountain) still shows. The placeholder is cut to the wall's full shape.
 */
function wallOf(art: Art): { canvas: HTMLCanvasElement; height: number } {
  if (!art.real) return { canvas: wallCanvas(art.canvas), height: WALL_H };
  const bg = art.canvas;
  const height = WALL_W * (bg.height / bg.width);
  if (height <= WALL_MAX) return { canvas: bg, height };
  const out = document.createElement("canvas");
  out.width = Math.round(bg.height * (WALL_W / WALL_MAX));
  out.height = bg.height;
  out.getContext("2d")!.drawImage(bg, Math.round((out.width - bg.width) / 2), 0);
  return { canvas: out, height: WALL_MAX };
}

/** The background cut to the wall's shape (about 2.3:1 for both halves together), keeping its lower part. */
function wallCanvas(bg: HTMLCanvasElement): HTMLCanvasElement {
  const want = WALL_W / WALL_H;
  let sw = bg.width, sh = Math.round(bg.width / want);
  if (sh > bg.height) { sh = bg.height; sw = Math.round(sh * want); }
  const out = document.createElement("canvas");
  out.width = sw;
  out.height = sh;
  out.getContext("2d")!.drawImage(bg, (bg.width - sw) / 2, Math.round((bg.height - sh) * 0.6), sw, sh, 0, 0, sw, sh);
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

interface Shown { spread: Spread; paper: THREE.Texture }

const leftAt = (a: number) => new THREE.Vector3(-Math.cos(a), Math.sin(a), 0);
const rightAt = (a: number) => new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
/** The turning leaf's outward direction at angle ψ: 0 lying on the right, π on the left. */
const leafAt = (psi: number) => new THREE.Vector3(Math.cos(psi), Math.sin(psi), 0);

export class PopupBook {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  private halves: { group: THREE.Group; floor: THREE.MeshLambertMaterial }[] = [];
  private leaf = new THREE.Group();
  private leafFront: THREE.MeshLambertMaterial;
  private leafBack: THREE.MeshLambertMaterial;
  private current: Shown | null = null;
  private frame = 0;
  private resizeObserver: ResizeObserver;
  private disposed = false;
  private queue: Promise<void> = Promise.resolve();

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
    s.left = -7; s.right = 7; s.top = 9; s.bottom = -5; s.near = 1; s.far = 30;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    const cover = new THREE.MeshLambertMaterial({ color: coverColor });
    const pageBlock = new THREE.MeshLambertMaterial({ color: 0xf3ead8 });
    // The two halves of the book: cover board, block of pages, top page. They lie flat except when the book opens.
    for (const side of [-1, 1] as const) {
      const group = new THREE.Group();
      const board = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W + 0.25, 0.08, PAGE_D + 0.4), cover);
      board.position.set(side * (PAGE_W + 0.25) / 2, -0.2, PAGE_D / 2);
      const block = new THREE.Mesh(new THREE.BoxGeometry(PAGE_W, 0.155, PAGE_D), pageBlock);
      block.position.set(side * PAGE_W / 2, -0.0825, PAGE_D / 2);
      const floor = new THREE.MeshLambertMaterial({ color: 0xffffff });
      const top = new THREE.Mesh(new THREE.PlaneGeometry(PAGE_W, PAGE_D), floor);
      top.rotation.x = -Math.PI / 2;
      top.position.set(side * PAGE_W / 2, -0.004, PAGE_D / 2);
      for (const m of [board, block, top]) m.receiveShadow = true;
      board.castShadow = true;
      group.add(board, block, top);
      this.scene.add(group);
      this.halves.push({ group, floor });
    }

    // The leaf that swings across when a page is turned: two printed sides back to back.
    const leafGeometry = new THREE.PlaneGeometry(PAGE_W, PAGE_D);
    leafGeometry.rotateX(-Math.PI / 2);
    leafGeometry.translate(PAGE_W / 2, 0, PAGE_D / 2);
    this.leafFront = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.FrontSide });
    this.leafBack = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.BackSide });
    for (const mat of [this.leafFront, this.leafBack]) {
      const mesh = new THREE.Mesh(leafGeometry, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.leaf.add(mesh);
    }
    this.leaf.visible = false;
    this.scene.add(this.leaf);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
  }

  /** Fits the spread top to bottom; its outer edges may run off the sides so the book can be shown large. */
  private resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // A low view (about 18° above the pages), so the standing paper shows more than the page surface.
    const elevation = 0.32;
    const target = new THREE.Vector3(0, WALL_H * 0.38, PAGE_D * 0.55);
    const dir = new THREE.Vector3(0, elevation, 1).normalize();
    const vfov = THREE.MathUtils.degToRad(this.camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * this.camera.aspect);
    const byWidth = (PAGE_W * 0.68) / Math.tan(hfov / 2);
    const byHeight = (WALL_H * 0.55 + PAGE_D * 0.45 * elevation + 0.15) / Math.tan(vfov / 2);
    const distance = Math.max(byWidth, byHeight) + PAGE_D * 0.4;
    this.camera.position.copy(target).addScaledVector(dir, distance);
    this.camera.lookAt(target);
    this.camera.updateProjectionMatrix();
    this.render();
  }

  private render() {
    if (!this.disposed) this.renderer.render(this.scene, this.camera);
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
    return t;
  }

  private async build(page: Page, hero: HTMLCanvasElement): Promise<Shown> {
    const [bg, ...arts] = await Promise.all([
      backgroundArt(page.background),
      ...page.pieces.map((p) => (p.art === "hero" ? Promise.resolve({ canvas: hero, real: false }) : pieceArt(p.art))),
    ]);
    const pieces: PieceSpec[] = page.pieces
      .map((p, i) => ({
        canvas: p.flip ? mirrored(arts[i].canvas) : arts[i].canvas,
        x: p.x * X_SCALE,
        z: Z_BASE + p.z * Z_SCALE,
        h: p.h * H_SCALE,
        // The white base of a real piece is its glue tab, folded flat on the page.
        tab: arts[i].real ? tabFraction(arts[i].canvas) : 0,
      }))
      .sort((a, b) => a.z - b.z);
    const wall = wallOf(bg);
    const spread = new Spread((c) => this.texture(c), wall.canvas, wall.height, pieces, maskOf);
    this.scene.add(spread.group);
    return { spread, paper: this.texture(paperCanvas(floorColor(page.background))) };
  }

  private setFloor(side: -1 | 1, paper: THREE.Texture) {
    const m = this.halves[side < 0 ? 0 : 1].floor;
    m.map = paper;
    m.needsUpdate = true;
  }

  private setLeaf(front: THREE.Texture, back: THREE.Texture) {
    this.leafFront.map = front;
    this.leafBack.map = back;
    this.leafFront.needsUpdate = this.leafBack.needsUpdate = true;
  }

  private drop(shown: Shown) {
    shown.spread.dispose();
    shown.paper.dispose();
  }

  /**
   * Shows a page. `direction` 1 turns forward (a leaf swings from right to left), -1 back, 0 opens the book.
   */
  show(page: Page, hero: HTMLCanvasElement, direction: -1 | 0 | 1 = 0): Promise<void> {
    this.queue = this.queue.then(() => this.showNow(page, hero, direction)).catch((e) => console.error(e));
    return this.queue;
  }

  private async showNow(page: Page, hero: HTMLCanvasElement, direction: -1 | 0 | 1) {
    const next = await this.build(page, hero);
    if (this.disposed) return this.drop(next);
    const before = this.current;

    if (!before || direction === 0) {
      // The book opens: both halves swing down from closed to flat, carrying the spread with them.
      if (before) this.drop(before);
      this.setFloor(-1, next.paper);
      this.setFloor(1, next.paper);
      await this.tween(OPEN_MS, (t) => {
        const a = (1 - easeOut(t)) * (Math.PI / 2 - 0.02);
        this.halves[0].group.rotation.z = -a;
        this.halves[1].group.rotation.z = a;
        next.spread.update({ uL: leftAt(a), uR: rightAt(a) });
      });
      this.current = next;
      return;
    }

    // A turn. `closing` is the spread on the leaf's front (its right page), `opening` the one on its back.
    const forward = direction > 0;
    const closing = forward ? before : next; // spread between the fixed left page and the leaf's front
    const opening = forward ? next : before; // spread between the leaf's back and the fixed right page
    this.setLeaf(closing.paper, opening.paper);
    this.setFloor(-1, closing.paper);
    this.setFloor(1, opening.paper);
    this.leaf.visible = true;
    const fixedL = flat.uL, fixedR = flat.uR;
    const pose = (psi: number) => {
      this.leaf.rotation.z = psi;
      const u = leafAt(psi);
      const a: Pages = { uL: fixedL, uR: u };
      const b: Pages = { uL: u, uR: fixedR };
      closing.spread.update(a);
      opening.spread.update(b);
    };
    pose(forward ? 0 : Math.PI);
    await this.tween(TURN_MS, (t) => pose((forward ? easeInOut(t) : 1 - easeInOut(t)) * Math.PI));
    this.leaf.visible = false;
    this.setFloor(-1, next.paper);
    this.setFloor(1, next.paper);
    next.spread.update(flat);
    this.drop(before);
    this.current = next;
    this.render();
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    if (this.current) this.drop(this.current);
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
