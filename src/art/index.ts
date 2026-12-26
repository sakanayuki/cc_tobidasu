// Where the book's pictures come from: the real art where public/art has it (see manifest.ts), the placeholder
// otherwise. Placeholder pieces are cut out with a white border here; the real ones come cut out already.
import { cutout } from "../paint/cutout";
import type { Background } from "../stories/types";
import { ART_EXT, realArt } from "./manifest";
import { placeholderBackground, placeholderPiece } from "./placeholder";

export interface Art { canvas: HTMLCanvasElement; real: boolean }

/** The real background each kind of scene uses, where there is one. */
const BG_ART: Record<Background, string | null> = {
  "village-mountain": "bg-momotaro-house",
  "village-momotaro": "bg-momotaro-village",
  "house-inside": "bg-house-inside",
  "river": "bg-river",
  "road": "bg-road",
  "sea": "bg-sea",
  "oni-island": "bg-oni-island",
  "village": "bg-village",
  "field": "bg-field",
  "house-yard": "bg-hanasaka-house",
  "village-sakura": "bg-village-sakura",
  "road-sakura": "bg-road-sakura",
  "field-wind": "bg-outskirts",
};

const pieces = new Map<string, Promise<Art>>();
const backgrounds = new Map<string, Promise<Art>>();

async function image(id: string): Promise<HTMLCanvasElement> {
  const img = new Image();
  img.src = `${import.meta.env.BASE_URL}art/${id}.${ART_EXT}`;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  canvas.getContext("2d")!.drawImage(img, 0, 0);
  return canvas;
}

const placeholderCut = (id: string) => {
  const source = placeholderPiece(id);
  return cutout(source, Math.max(8, Math.round(source.height * 0.025))) ?? source;
};

/** A piece cut out as paper, ready to stand in the book. */
export function pieceArt(id: string): Promise<Art> {
  let found = pieces.get(id);
  if (!found) {
    found = realArt.has(id)
      ? image(id).then((canvas) => ({ canvas, real: true }), () => ({ canvas: placeholderCut(id), real: false }))
      : Promise.resolve({ canvas: placeholderCut(id), real: false });
    pieces.set(id, found);
  }
  return found;
}

/** A background wall: the real art, shaped and transparent around it, or the 4:3 placeholder. */
export function backgroundArt(bg: Background): Promise<Art> {
  let found = backgrounds.get(bg);
  if (!found) {
    const id = BG_ART[bg];
    const fallback = { canvas: placeholderBackground(bg), real: false };
    found = id && realArt.has(id) ? image(id).then((canvas) => ({ canvas, real: true }), () => fallback) : Promise.resolve(fallback);
    backgrounds.set(bg, found);
  }
  return found;
}

/** Of a cut-out piece, the share of its height at the bottom that is a plain white base (a glue tab), or 0. */
export function tabFraction(canvas: HTMLCanvasElement): number {
  const { width: w, height: h } = canvas;
  const d = canvas.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  let rows = 0;
  for (let y = h - 1; y > h * 0.6; y--) {
    let opaque = 0, colored = 0;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] < 128) continue;
      opaque++;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      if (max - min > 40 || max < 150) colored++;
    }
    // A row of the base is white paper with at most a thin dashed fold mark on it.
    if (opaque > 0 && colored / opaque > 0.04) break;
    rows++;
  }
  const frac = rows / h;
  return frac > 0.03 ? frac : 0;
}
