// The drawing surface: finger painting on a transparent canvas with a pen of three widths, an eraser and a fill
// bucket, with undo and redo of up to 30 steps. Each step is kept as a PNG blob rather than raw pixels, so 30 steps
// fit in a phone's memory.

export type Tool = "pen" | "eraser" | "bucket";
export const WIDTHS = [6, 14, 30] as const;
const HISTORY = 30;

export class Painter {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  tool: Tool = "pen";
  color = "#222222";
  width: number = WIDTHS[1];
  private undoStack: Promise<Blob>[] = [];
  private redoStack: Promise<Blob>[] = [];
  private current: Promise<Blob>;
  private drawing = false;
  private last: { x: number; y: number } | null = null;
  private lastMid: { x: number; y: number } | null = null;
  private dirty = false;
  onChange: () => void = () => {};

  constructor(size = 800) {
    this.canvas = document.createElement("canvas");
    this.canvas.width = this.canvas.height = size;
    this.canvas.className = "paint-canvas";
    this.canvas.setAttribute("role", "img");
    this.canvas.setAttribute("aria-label", "おえかき");
    this.ctx = this.canvas.getContext("2d", { willReadFrequently: true })!;
    this.ctx.lineCap = "round";
    this.ctx.lineJoin = "round";
    this.current = this.snapshot();
    this.canvas.addEventListener("pointerdown", (e) => this.down(e));
    this.canvas.addEventListener("pointermove", (e) => this.move(e));
    this.canvas.addEventListener("pointerup", (e) => this.up(e));
    this.canvas.addEventListener("pointercancel", (e) => this.up(e));
    this.canvas.style.touchAction = "none";
  }

  get canUndo() { return this.undoStack.length > 0; }
  get canRedo() { return this.redoStack.length > 0; }

  /** Whether anything at all has been drawn. */
  isEmpty(): boolean {
    const d = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height).data;
    for (let i = 3; i < d.length; i += 16) if (d[i] > 24) return false;
    return true;
  }

  private snapshot(): Promise<Blob> {
    return new Promise((resolve) => this.canvas.toBlob((b) => resolve(b!), "image/png"));
  }

  private commit() {
    this.undoStack.push(this.current);
    if (this.undoStack.length > HISTORY) this.undoStack.shift();
    this.redoStack = [];
    this.current = this.snapshot();
    this.onChange();
  }

  private async restore(blob: Promise<Blob>) {
    const bitmap = await createImageBitmap(await blob);
    this.ctx.save();
    this.ctx.globalCompositeOperation = "copy";
    this.ctx.drawImage(bitmap, 0, 0, this.canvas.width, this.canvas.height);
    this.ctx.restore();
    bitmap.close();
  }

  async undo() {
    const previous = this.undoStack.pop();
    if (!previous) return;
    this.redoStack.push(this.current);
    this.current = previous;
    await this.restore(previous);
    this.onChange();
  }

  async redo() {
    const next = this.redoStack.pop();
    if (!next) return;
    this.undoStack.push(this.current);
    this.current = next;
    await this.restore(next);
    this.onChange();
  }

  clear() {
    if (this.isEmpty()) return;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.commit();
  }

  /** Starts from an earlier drawing, as the first step (not undoable). */
  async load(source: CanvasImageSource) {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.ctx.drawImage(source, 0, 0, this.canvas.width, this.canvas.height);
    this.current = this.snapshot();
    this.undoStack = [];
    this.redoStack = [];
    this.onChange();
  }

  private point(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * this.canvas.width, y: ((e.clientY - r.top) / r.height) * this.canvas.height };
  }

  private down(e: PointerEvent) {
    if (!e.isPrimary) return;
    e.preventDefault();
    const p = this.point(e);
    if (this.tool === "bucket") {
      if (this.fill(Math.floor(p.x), Math.floor(p.y))) this.commit();
      return;
    }
    this.canvas.setPointerCapture(e.pointerId);
    this.drawing = true;
    this.dirty = false;
    this.last = p;
    this.lastMid = p;
    this.setStroke();
    // A dot for a tap.
    this.ctx.beginPath();
    this.ctx.arc(p.x, p.y, this.width / 2, 0, Math.PI * 2);
    this.ctx.fill();
    this.dirty = true;
  }

  private setStroke() {
    const c = this.ctx;
    c.globalCompositeOperation = this.tool === "eraser" ? "destination-out" : "source-over";
    c.strokeStyle = c.fillStyle = this.tool === "eraser" ? "#000" : this.color;
    c.lineWidth = this.tool === "eraser" ? this.width * 1.6 : this.width;
  }

  private move(e: PointerEvent) {
    if (!this.drawing || !e.isPrimary || !this.last || !this.lastMid) return;
    const events = e.getCoalescedEvents?.() ?? [e];
    for (const ev of events.length ? events : [e]) {
      const p = this.point(ev);
      const mid = { x: (this.last.x + p.x) / 2, y: (this.last.y + p.y) / 2 };
      this.ctx.beginPath();
      this.ctx.moveTo(this.lastMid.x, this.lastMid.y);
      this.ctx.quadraticCurveTo(this.last.x, this.last.y, mid.x, mid.y);
      this.ctx.stroke();
      this.last = p;
      this.lastMid = mid;
    }
    this.dirty = true;
  }

  private up(e: PointerEvent) {
    if (!this.drawing || !e.isPrimary) return;
    this.drawing = false;
    if (this.last && this.lastMid) {
      this.ctx.beginPath();
      this.ctx.moveTo(this.lastMid.x, this.lastMid.y);
      this.ctx.lineTo(this.last.x, this.last.y);
      this.ctx.stroke();
    }
    this.ctx.globalCompositeOperation = "source-over";
    this.last = this.lastMid = null;
    if (this.dirty) this.commit();
  }

  /** Fills the area of like color around (x, y) with the current color. False if nothing changed. */
  private fill(x: number, y: number): boolean {
    const w = this.canvas.width, h = this.canvas.height;
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    const image = this.ctx.getImageData(0, 0, w, h);
    const d = image.data;
    const [fr, fg, fb] = hexToRgb(this.color);
    const i0 = (y * w + x) * 4;
    const tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2], ta = d[i0 + 3];
    if (ta > 250 && Math.abs(tr - fr) + Math.abs(tg - fg) + Math.abs(tb - fb) < 6) return false;
    const TOL = 60;
    const like = (i: number) => {
      const a = d[i + 3];
      // Transparent pixels match one another whatever their color; the soft edges of pen strokes stop the fill.
      if (ta < 40) return a < 110;
      return Math.abs(a - ta) < TOL && Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) < TOL * 1.5;
    };
    const seen = new Uint8Array(w * h);
    const filled = new Uint8Array(w * h);
    const stack = [x, y];
    while (stack.length) {
      const sy = stack.pop()!, sx = stack.pop()!;
      let lx = sx;
      while (lx >= 0 && !seen[sy * w + lx] && like((sy * w + lx) * 4)) lx--;
      lx++;
      let rx = sx;
      while (rx < w && !seen[sy * w + rx] && like((sy * w + rx) * 4)) rx++;
      rx--;
      for (let px = lx; px <= rx; px++) {
        const k = sy * w + px;
        seen[k] = 1;
        filled[k] = 1;
        for (const ny of [sy - 1, sy + 1]) {
          if (ny < 0 || ny >= h) continue;
          const nk = ny * w + px;
          if (!seen[nk] && like(nk * 4)) stack.push(px, ny);
        }
      }
    }
    // Paint the filled area and a one-pixel ring around it, which covers the faint edge of the strokes it met.
    for (let py = 0; py < h; py++) {
      for (let px = 0; px < w; px++) {
        const k = py * w + px;
        const grow = filled[k] || (px > 0 && filled[k - 1]) || (px < w - 1 && filled[k + 1]) ||
          (py > 0 && filled[k - w]) || (py < h - 1 && filled[k + w]);
        if (!grow) continue;
        const i = k * 4;
        if (!filled[k]) {
          // Under a stroke's soft edge: put the fill color behind it.
          const a = d[i + 3] / 255;
          d[i] = d[i] * a + fr * (1 - a);
          d[i + 1] = d[i + 1] * a + fg * (1 - a);
          d[i + 2] = d[i + 2] * a + fb * (1 - a);
        } else {
          d[i] = fr; d[i + 1] = fg; d[i + 2] = fb;
        }
        d[i + 3] = 255;
      }
    }
    this.ctx.putImageData(image, 0, 0);
    return true;
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
