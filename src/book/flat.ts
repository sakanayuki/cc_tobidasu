// A flat picture of the spread, for a browser that cannot draw 3D (no WebGL): the background with the pieces laid
// over it, nearer pieces lower and larger. The book still reads and reads aloud.
import { backgroundArt, pieceArt } from "../art";
import type { Page } from "../stories/types";

export class FlatBook {
  private canvas = document.createElement("canvas");

  constructor(container: HTMLElement) {
    this.canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:contain";
    container.appendChild(this.canvas);
  }

  async show(page: Page, hero: HTMLCanvasElement, _direction: -1 | 0 | 1 = 0): Promise<void> {
    const [bgArt, ...pieceArts] = await Promise.all([
      backgroundArt(page.background),
      ...page.pieces.map((p) => (p.art === "hero" ? Promise.resolve({ canvas: hero, real: false }) : pieceArt(p.art))),
    ]);
    const bg = bgArt.canvas;
    const arts = pieceArts.map((a) => a.canvas);
    const W = 1200, H = 900;
    this.canvas.width = W;
    this.canvas.height = H;
    const ctx = this.canvas.getContext("2d")!;
    ctx.fillStyle = "#cfe3f2";
    ctx.fillRect(0, 0, W, H);
    const bh = Math.min(H * 0.75, W * (bg.height / bg.width));
    ctx.drawImage(bg, (W - bh * (bg.width / bg.height)) / 2, H * 0.75 - bh, bh * (bg.width / bg.height), bh);
    ctx.fillStyle = "#e9e2cf";
    ctx.fillRect(0, H * 0.75, W, H * 0.25);
    const order = page.pieces.map((p, i) => ({ p, a: arts[i] })).sort((a, b) => a.p.z - b.p.z);
    for (const { p, a } of order) {
      const scale = 0.7 + (p.z / 6) * 0.5;
      const h = p.h * 90 * scale;
      const w = h * (a.width / a.height);
      const x = W / 2 + p.x * 130 - w / 2;
      const baseY = H * 0.62 + (p.z / 6) * H * 0.34;
      ctx.save();
      if (p.flip) {
        ctx.translate(x + w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(a, 0, baseY - h, w, h);
      } else {
        ctx.drawImage(a, x, baseY - h, w, h);
      }
      ctx.restore();
    }
  }

  dispose() {
    this.canvas.remove();
  }
}
