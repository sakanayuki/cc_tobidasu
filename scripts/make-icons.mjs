// Draws the app icons as PNG files with no dependencies: an open pop-up book with a peach standing on it.
// Run once with `node scripts/make-icons.mjs`; the PNGs are committed.
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
};
function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const S = 4; // supersampling
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
        const [pr, pg, pb, pa] = pixel((x + (sx + 0.5) / S) / size, (y + (sy + 0.5) / S) / size);
        r += pr * pa; g += pg * pa; b += pb * pa; a += pa;
      }
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = a ? r / a : 0; raw[o + 1] = a ? g / a : 0; raw[o + 2] = a ? b / a : 0; raw[o + 3] = (a / (S * S)) * 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

const VERMILION = [235, 97, 1];
const CREAM = [255, 246, 232];
const PEACH = [255, 158, 170];
const LEAF = [92, 160, 80];
const SHADE = [236, 214, 190];

function scene(u, v, inset) {
  // u, v in 0..1 of the drawing area (inside the safe zone for maskable icons)
  const x = (u - inset) / (1 - 2 * inset), y = (v - inset) / (1 - 2 * inset);
  // book: back page (wall) and floor page as a trapezoid
  const inWall = x > 0.18 && x < 0.82 && y > 0.22 && y < 0.62;
  const floorTop = 0.62, floorBottom = 0.84;
  const t = (y - floorTop) / (floorBottom - floorTop);
  const half = 0.32 + t * 0.12;
  const inFloor = y >= floorTop && y < floorBottom && Math.abs(x - 0.5) < half;
  // peach standing on the floor
  const pd = Math.hypot((x - 0.5) / 0.16, (y - 0.5) / 0.17);
  const leaf = Math.hypot((x - 0.585) / 0.07, (y - 0.33) / 0.035) < 1;
  if (leaf) return LEAF;
  if (pd < 1) return PEACH;
  if (inFloor) return Math.abs(x - 0.5) < 0.006 ? SHADE : CREAM;
  if (inWall) return y > 0.6 ? SHADE : CREAM;
  return null;
}

function icon(size, { maskable }) {
  return png(size, (u, v) => {
    const inset = maskable ? 0.14 : 0.06;
    if (!maskable) {
      // rounded square
      const r = 0.22, dx = Math.max(Math.abs(u - 0.5) - (0.5 - r), 0), dy = Math.max(Math.abs(v - 0.5) - (0.5 - r), 0);
      if (Math.hypot(dx, dy) > r) return [0, 0, 0, 0];
    }
    const c = scene(u, v, inset) ?? VERMILION;
    return [...c, 1];
  });
}

writeFileSync("public/icons/icon-192.png", icon(192, { maskable: false }));
writeFileSync("public/icons/icon-512.png", icon(512, { maskable: false }));
writeFileSync("public/icons/icon-maskable-512.png", icon(512, { maskable: true }));
console.log("icons written");
