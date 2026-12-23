// Where the book's pictures come from: the real art where public/art has it (see manifest.ts), the placeholder
// otherwise. Pieces are cut out with a white border either way.
import { cutout } from "../paint/cutout";
import type { Background } from "../stories/types";
import { realArt } from "./manifest";
import { placeholderBackground, placeholderPiece } from "./placeholder";

const pieces = new Map<string, Promise<HTMLCanvasElement>>();
const backgrounds = new Map<string, Promise<HTMLCanvasElement>>();

async function image(id: string): Promise<HTMLCanvasElement> {
  const img = new Image();
  img.src = `${import.meta.env.BASE_URL}art/${id}.png`;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  canvas.getContext("2d")!.drawImage(img, 0, 0);
  return canvas;
}

/** A piece cut out as paper, ready to stand in the book. */
export function pieceArt(id: string): Promise<HTMLCanvasElement> {
  let found = pieces.get(id);
  if (!found) {
    found = (async () => {
      const source = realArt.has(id) ? await image(id).catch(() => placeholderPiece(id)) : placeholderPiece(id);
      return cutout(source, Math.max(8, Math.round(source.height * 0.025))) ?? source;
    })();
    pieces.set(id, found);
  }
  return found;
}

/** A background wall, 4:3. */
export function backgroundArt(bg: Background): Promise<HTMLCanvasElement> {
  let found = backgrounds.get(bg);
  if (!found) {
    const id = `bg-${bg}`;
    found = realArt.has(id) ? image(id).catch(() => placeholderBackground(bg)) : Promise.resolve(placeholderBackground(bg));
    backgrounds.set(bg, found);
  }
  return found;
}
