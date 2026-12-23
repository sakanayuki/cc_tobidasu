// Cuts a drawing out along its shape, as with scissors around a sticker: the shape with any holes inside it filled,
// grown by a white border, trimmed to its bounds. Used for the reader's character and for the placeholder art, so
// every piece in the book looks like the same kind of paper.

const ALPHA = 24;

/** A canvas of the drawing on a white paper shape `border` pixels wider than the drawing, or null if it is empty. */
export function cutout(source: HTMLCanvasElement, border = 14): HTMLCanvasElement | null {
  const w = source.width, h = source.height;
  const data = source.getContext("2d")!.getImageData(0, 0, w, h).data;

  // Bounds of what was drawn.
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > ALPHA) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;

  // The outside: transparent pixels reachable from the edge. Everything else (the drawing and the holes it encloses)
  // becomes paper.
  const outside = new Uint8Array(w * h);
  const stack: number[] = [];
  const push = (i: number) => {
    if (!outside[i] && data[i * 4 + 3] <= ALPHA) {
      outside[i] = 1;
      stack.push(i);
    }
  };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (stack.length) {
    const i = stack.pop()!;
    const x = i % w, y = (i / w) | 0;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (y > 0) push(i - w);
    if (y < h - 1) push(i + w);
  }
  const mask = document.createElement("canvas");
  mask.width = w; mask.height = h;
  const mctx = mask.getContext("2d")!;
  const mimg = mctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    if (!outside[i]) {
      mimg.data[i * 4] = mimg.data[i * 4 + 1] = mimg.data[i * 4 + 2] = 255;
      mimg.data[i * 4 + 3] = 255;
    }
  }
  mctx.putImageData(mimg, 0, 0);

  // Grow the paper shape by stamping the mask around a circle, then lay the drawing on top.
  const pad = border + 4;
  const out = document.createElement("canvas");
  out.width = maxX - minX + 1 + pad * 2;
  out.height = maxY - minY + 1 + pad * 2;
  const ctx = out.getContext("2d")!;
  const ox = pad - minX, oy = pad - minY;
  const steps = 32;
  for (const r of [border, border * 0.66, border * 0.33]) {
    for (let k = 0; k < steps; k++) {
      const a = (k / steps) * Math.PI * 2;
      ctx.drawImage(mask, ox + Math.cos(a) * r, oy + Math.sin(a) * r);
    }
  }
  ctx.drawImage(mask, ox, oy);
  ctx.globalCompositeOperation = "source-atop";
  ctx.drawImage(source, ox, oy);
  // A thin grey rim behind the paper, as the cut edge of thick paper reads against what is behind it.
  ctx.globalCompositeOperation = "destination-over";
  ctx.filter = "blur(1.2px) brightness(0.8)";
  for (let k = 0; k < steps; k++) {
    const a = (k / steps) * Math.PI * 2;
    ctx.drawImage(mask, ox + Math.cos(a) * (border + 1.5), oy + Math.sin(a) * (border + 1.5));
  }
  ctx.filter = "none";
  ctx.globalCompositeOperation = "source-over";
  return out;
}

/** A canvas as a PNG blob. */
export const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));

/** A blob of an image as a canvas. */
export async function blobToCanvas(blob: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas;
}
