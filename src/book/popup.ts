// The paper mechanics of a pop-up spread, worked out the way a real 180° pop-up book works.
//
// The book is one valley fold: the spine. Nothing on a page moves by itself; every standing piece is moved by the
// spine through what it is glued to, so its position follows from the angles of the two pages alone:
//
// • V-fold (V折り): a card with a mountain fold down its middle, the crease standing on the spine, one half glued
//   to each page along a line at angle α to the spine. For a rectangle (crease at right angles to the glue lines)
//   the crease must stay at right angles to both glue lines, so its direction is the cross product of the two.
//   With the book flat the crease stands straight up; as the book closes the halves fold flat onto their pages.
//   The background wall is a V-fold with α over 90°, a mountain fold whose middle points toward the reader. A piece
//   that stands across the spine is a V-fold of its own.
//
// • Parallel fold (平行折り): a piece on one page, in front of the wall. Its foot is glued to the page along a line
//   parallel to the wall's glue line, and a strip from its back to the wall keeps it parallel to the wall: page, wall,
//   strip and piece make a parallelogram. So the piece always leans exactly as the wall does: upright when the book
//   is open, folded flat under the wall when it closes.
//
// A page turn is one leaf moving across: it is the right page of the spread being left and the left page of the
// next one, so the first spread closes as the second opens, both driven by the angle of the leaf.
import * as THREE from "three";

export const PAGE_W = 4.5;
export const PAGE_D = 4.5;
export const WALL_H = 4.0;
// The glue angle decides how a V-fold rises: near 90° it stays flat until the book is almost open, and the further
// from 90° the more evenly it rises with the pages (at 115°: 23° standing at half open, 46° at three quarters).
const WALL_ALPHA = THREE.MathUtils.degToRad(115);
// Pieces across the spine use the wall's angle too, so on each page every layer stays parallel to the wall as it
// moves: front layers never cut through the ones behind, open or folding.
const GUTTER_ALPHA = WALL_ALPHA;
/** Length of each wall half along its glue line. */
const WALL_HALF = 4.0;
/** Width of the whole wall picture, both halves. */
export const WALL_W = WALL_HALF * 2;
/** Where the wall's crease stands on the spine (z from the back edge of the page): its halves run back from there. */
export const WALL_Z = 0.16 - WALL_HALF * Math.cos(WALL_ALPHA);
const EZ = new THREE.Vector3(0, 0, 1);

/** A page's outward direction from the spine. The left page lies flat at (-1,0,0), the right at (1,0,0). */
export interface Pages { uL: THREE.Vector3; uR: THREE.Vector3 }

export const flat: Pages = { uL: new THREE.Vector3(-1, 0, 0), uR: new THREE.Vector3(1, 0, 0) };

/** The two glue directions and the crease of a V-fold with glue angle α, for pages at `p`. */
export function vfold(p: Pages, alpha: number) {
  const s = Math.sin(alpha), c = Math.cos(alpha);
  const gL = p.uL.clone().multiplyScalar(s).addScaledVector(EZ, c);
  const gR = p.uR.clone().multiplyScalar(s).addScaledVector(EZ, c);
  const crease = new THREE.Vector3().crossVectors(gL, gR);
  if (crease.lengthSq() < 1e-10) crease.set(0, 1, 0);
  crease.normalize();
  // Of the two directions, the crease is the one rising into the open book.
  const nL = new THREE.Vector3().crossVectors(p.uL, EZ);
  const nR = new THREE.Vector3().crossVectors(EZ, p.uR);
  const into = nL.add(nR).add(p.uL).add(p.uR);
  if (crease.dot(into) < 0) crease.negate();
  return { gL, gR, crease };
}

/** Normal of a page's printed side. */
const pageNormal = (p: Pages, side: -1 | 1) =>
  side < 0 ? new THREE.Vector3().crossVectors(p.uL, EZ) : new THREE.Vector3().crossVectors(EZ, p.uR);

/** One flat piece of paper: a unit square, shown with `u0..u1` of its texture, placed by a matrix each frame. */
class Sheet {
  readonly front: THREE.Mesh;
  readonly back: THREE.Mesh;

  constructor(parent: THREE.Object3D, map: THREE.Texture | null, alphaMap: THREE.Texture | null, u0 = 0, u1 = 1, paper = 0xf4ede0,
              v0 = 0, v1 = 1) {
    const geometry = new THREE.PlaneGeometry(1, 1);
    geometry.translate(0.5, 0.5, 0);
    const uv = geometry.getAttribute("uv") as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, u0 + uv.getX(i) * (u1 - u0));
      uv.setY(i, v0 + uv.getY(i) * (v1 - v0));
    }
    uv.needsUpdate = true;
    const alphaTest = map || alphaMap ? 0.5 : 0;
    this.front = new THREE.Mesh(geometry, map
      ? new THREE.MeshLambertMaterial({ map, alphaTest, side: THREE.FrontSide })
      : new THREE.MeshLambertMaterial({ color: paper, side: THREE.FrontSide }));
    this.back = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: paper, alphaMap, alphaTest, side: THREE.BackSide }));
    const depth = map ? new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest }) : undefined;
    for (const m of [this.front, this.back]) {
      m.matrixAutoUpdate = false;
      m.castShadow = true;
      m.receiveShadow = true;
      if (depth) m.customDepthMaterial = depth;
      parent.add(m);
    }
  }

  /** Puts the square's corner (0,0) at `origin`, its sides along `x` and `y` (with their lengths). */
  place(origin: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3) {
    const n = new THREE.Vector3().crossVectors(x, y).normalize();
    for (const m of [this.front, this.back]) {
      m.matrix.makeBasis(x, y, n).setPosition(origin);
      m.matrixWorldNeedsUpdate = true;
    }
  }

  set visible(v: boolean) { this.front.visible = this.back.visible = v; }

  dispose() {
    for (const m of [this.front, this.back]) {
      m.parent?.remove(m);
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
      m.customDepthMaterial?.dispose();
    }
  }
}

interface Part { update(p: Pages): void; dispose(): void; set visible(v: boolean) }

/**
 * A V-fold standing on the spine at depth `z`, its picture centered at `x` (its crease falls where x = 0). `tab` is the
 * share of the picture's height at the bottom that is a glue tab: it lies flat on the pages behind the fold.
 */
export class VFold implements Part {
  private left: Sheet | null;
  private right: Sheet | null;
  private tabLeft: Sheet | null = null;
  private tabRight: Sheet | null = null;
  private wl: number;
  private wr: number;
  private stand: number;
  private tabDepth: number;

  constructor(parent: THREE.Object3D, map: THREE.Texture, alphaMap: THREE.Texture | null, w: number, h: number,
              x: number, private z: number, private alpha: number, private lift = 0, tab = 0) {
    this.wl = THREE.MathUtils.clamp(w / 2 - x, 0, w);
    this.wr = w - this.wl;
    this.stand = h * (1 - tab);
    this.tabDepth = h * tab;
    const split = this.wl / w;
    this.left = this.wl > 0.01 ? new Sheet(parent, map, alphaMap, 0, split, undefined, tab, 1) : null;
    this.right = this.wr > 0.01 ? new Sheet(parent, map, alphaMap, split, 1, undefined, tab, 1) : null;
    if (tab > 0) {
      // The tab's picture runs from the fold (v = tab) down to its edge (v = 0), lying away from the fold.
      if (this.left) this.tabLeft = new Sheet(parent, map, alphaMap, 0, split, undefined, tab, 0);
      if (this.right) this.tabRight = new Sheet(parent, map, alphaMap, split, 1, undefined, tab, 0);
    }
  }

  update(p: Pages) {
    const { gL, gR, crease } = vfold(p, this.alpha);
    const foot = new THREE.Vector3(0, this.lift, this.z);
    const up = crease.clone().multiplyScalar(this.stand);
    // Left half: from its outer edge in to the crease; right half: from the crease out.
    this.left?.place(foot.clone().addScaledVector(gL, this.wl), gL.clone().multiplyScalar(-this.wl), up);
    this.right?.place(foot, gR.clone().multiplyScalar(this.wr), up);
    if (this.tabLeft || this.tabRight) {
      const back = (u: THREE.Vector3) =>
        u.clone().multiplyScalar(Math.cos(this.alpha)).addScaledVector(EZ, -Math.sin(this.alpha)).multiplyScalar(this.tabDepth);
      const nL = pageNormal(p, -1).multiplyScalar(0.002), nR = pageNormal(p, 1).multiplyScalar(0.002);
      this.tabLeft?.place(foot.clone().addScaledVector(gL, this.wl).add(nL), gL.clone().multiplyScalar(-this.wl), back(p.uL));
      this.tabRight?.place(foot.clone().add(nR), gR.clone().multiplyScalar(this.wr), back(p.uR));
    }
  }

  set visible(v: boolean) {
    for (const sh of [this.left, this.right, this.tabLeft, this.tabRight]) if (sh) sh.visible = v;
  }

  dispose() { for (const sh of [this.left, this.right, this.tabLeft, this.tabRight]) sh?.dispose(); }
}

/** A piece on one page held parallel to that page's half of the wall by a strip: a parallel fold. */
export class ParallelFold implements Part {
  private card: Sheet;
  private strip: Sheet;
  private tab: Sheet | null = null;
  private stand: number;
  private tabDepth: number;

  /**
   * `s`: where along the wall's glue line the piece's middle is; `d`: how far in front of the wall its foot is glued;
   * `tab`: the share of the picture's height that is a glue tab, folded flat on the page behind the foot.
   */
  constructor(parent: THREE.Object3D, map: THREE.Texture, alphaMap: THREE.Texture, private side: -1 | 1,
              private w: number, h: number, private s: number, private d: number, private lift: number, tab = 0) {
    this.stand = h * (1 - tab);
    this.tabDepth = Math.min(h * tab, d * 0.9);
    this.card = new Sheet(parent, map, alphaMap, 0, 1, undefined, tab, 1);
    this.strip = new Sheet(parent, null, null);
    if (tab > 0) this.tab = new Sheet(parent, map, alphaMap, 0, 1, undefined, tab, 0);
  }

  update(p: Pages) {
    const { gL, gR, crease } = vfold(p, WALL_ALPHA);
    const g = this.side < 0 ? gL : gR;
    const u = this.side < 0 ? p.uL : p.uR;
    // In the page, at right angles to the wall's glue line, toward the reader.
    const m = u.clone().multiplyScalar(-Math.cos(WALL_ALPHA)).addScaledVector(EZ, Math.sin(WALL_ALPHA));
    const n = pageNormal(p, this.side);
    const foot = new THREE.Vector3(0, 0, WALL_Z).addScaledVector(g, this.s).addScaledVector(m, this.d).addScaledVector(n, this.lift);
    // The picture reads left to right for the reader on either page.
    const across = this.side < 0 ? g.clone().negate() : g.clone();
    const left = foot.clone().addScaledVector(across, -this.w / 2);
    this.card.place(left, across.clone().multiplyScalar(this.w), crease.clone().multiplyScalar(this.stand));
    this.tab?.place(left.clone().addScaledVector(n, -this.lift * 0.5), across.clone().multiplyScalar(this.w), m.clone().multiplyScalar(-this.tabDepth));
    // The strip, from the back of the piece at 55% of its height back to the wall: hidden behind the piece.
    const sw = Math.min(this.w * 0.45, 1.0);
    const k = this.stand * 0.55;
    const start = foot.clone().addScaledVector(crease, k).addScaledVector(across, -sw / 2).addScaledVector(n, -0.003);
    this.strip.place(start, across.clone().multiplyScalar(sw), m.clone().multiplyScalar(-this.d));
  }

  set visible(v: boolean) { this.card.visible = v; this.strip.visible = v; if (this.tab) this.tab.visible = v; }

  dispose() { this.card.dispose(); this.strip.dispose(); this.tab?.dispose(); }
}

export interface PieceSpec { canvas: HTMLCanvasElement; x: number; z: number; h: number; tab: number }

/** All the paper standing on one spread: the wall and the pieces. */
export class Spread {
  private parts: Part[] = [];
  private textures: THREE.Texture[] = [];
  readonly group = new THREE.Group();

  constructor(private makeTexture: (c: HTMLCanvasElement) => THREE.Texture, wall: HTMLCanvasElement, wallHeight: number,
              pieces: PieceSpec[], mask: (c: HTMLCanvasElement) => HTMLCanvasElement) {
    const tex = (c: HTMLCanvasElement) => {
      const t = this.makeTexture(c);
      this.textures.push(t);
      return t;
    };
    // The wall: both halves from one picture, the left half of the picture on the left page.
    const wallMap = tex(wall);
    this.parts.push(new VFold(this.group, wallMap, null, WALL_HALF * 2, wallHeight, 0, WALL_Z, WALL_ALPHA));

    pieces.forEach((piece, i) => {
      const w = piece.h * (piece.canvas.width / piece.canvas.height);
      const map = tex(piece.canvas);
      const alphaMap = tex(mask(piece.canvas));
      const lift = 0.004 * (i + 1);
      // Where it stands in front of the wall on each page: along the wall's glue line (s) and out from it (d).
      const rel = new THREE.Vector2(piece.x, piece.z - WALL_Z);
      const sinA = Math.sin(WALL_ALPHA), cosA = Math.cos(WALL_ALPHA);
      const sR = rel.x * sinA + rel.y * cosA, dR = -rel.x * cosA + rel.y * sinA;
      const sL = -rel.x * sinA + rel.y * cosA, dL = rel.x * cosA + rel.y * sinA;
      if (sR - w / 2 > 0.08 && dR > 0.2) {
        this.parts.push(new ParallelFold(this.group, map, alphaMap, 1, w, piece.h, sR, dR, lift, piece.tab));
      } else if (sL - w / 2 > 0.08 && dL > 0.2) {
        this.parts.push(new ParallelFold(this.group, map, alphaMap, -1, w, piece.h, sL, dL, lift, piece.tab));
      } else {
        // Across the spine: a V-fold of its own.
        this.parts.push(new VFold(this.group, map, alphaMap, w, piece.h, piece.x, piece.z, GUTTER_ALPHA, lift, piece.tab));
      }
    });
  }

  /** Sets every piece from the two pages. A spread almost shut is hidden, as it would be inside the closed book. */
  update(p: Pages) {
    const open = Math.acos(THREE.MathUtils.clamp(p.uL.dot(p.uR), -1, 1));
    const shown = open > 0.035;
    this.group.visible = shown;
    if (shown) for (const part of this.parts) part.update(p);
  }

  dispose() {
    for (const part of this.parts) part.dispose();
    for (const t of this.textures) t.dispose();
    this.group.parent?.remove(this.group);
  }
}
