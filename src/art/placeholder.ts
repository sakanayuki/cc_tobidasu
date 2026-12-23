// Placeholder art, drawn with code so the whole book works before the real watercolor art exists. Each piece is a
// simple shape in a soft watercolor-like style with its name on it; each background is a scene sketch. All of it is
// marked as provisional ("かりのえ").
import type { Background } from "../stories/types";

type Ctx = CanvasRenderingContext2D;

const LABELS: Record<string, string> = {
  ojiisan: "おじいさん", obaasan: "おばあさん", peach: "もも", "peach-open": "われた もも", house: "いえ",
  tree: "き", wave: "かわ", kibidango: "きびだんご", dog: "いぬ", monkey: "さる", pheasant: "きじ", boat: "ふね",
  oni: "あかおに", "oni-blue": "あおおに", treasure: "たからもの", shiro: "シロ", neighbor: "いじわるじいさん",
  coins: "こばん", junk: "ガラクタ", sapling: "なえぎ", bigtree: "おおきな き", usu: "うす", fire: "ひ",
  sakura: "さくら", tono: "とのさま",
};

/** Paints a shape several times, slightly offset and faint, for the uneven edge of watercolor. */
function wash(ctx: Ctx, color: string, path: (c: Ctx) => void, passes = 4) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < passes; i++) {
    ctx.globalAlpha = i === 0 ? 0.85 : 0.18;
    ctx.save();
    ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
    ctx.beginPath();
    path(ctx);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

const ellipse = (x: number, y: number, rx: number, ry: number) => (c: Ctx) => c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
const rect = (x: number, y: number, w: number, h: number, r = 12) => (c: Ctx) => c.roundRect(x, y, w, h, r);

function face(ctx: Ctx, x: number, y: number, s: number, cheeks = true) {
  ctx.save();
  ctx.fillStyle = "#3a2a20";
  ctx.beginPath(); ctx.arc(x - s * 0.35, y, s * 0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + s * 0.35, y, s * 0.08, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#3a2a20"; ctx.lineWidth = s * 0.06; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(x, y + s * 0.15, s * 0.18, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  if (cheeks) {
    ctx.fillStyle = "rgba(240,120,120,0.45)";
    ctx.beginPath(); ctx.arc(x - s * 0.55, y + s * 0.22, s * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + s * 0.55, y + s * 0.22, s * 0.12, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function person(ctx: Ctx, W: number, H: number, kimono: string, hair: string, opts: { horns?: string; skin?: string; hat?: boolean } = {}) {
  const cx = W / 2;
  const skin = opts.skin ?? "#f6d7bd";
  wash(ctx, kimono, (c) => { c.moveTo(cx - W * 0.18, H * 0.42); c.lineTo(cx + W * 0.18, H * 0.42); c.lineTo(cx + W * 0.36, H * 0.86); c.lineTo(cx - W * 0.36, H * 0.86); c.closePath(); });
  wash(ctx, skin, ellipse(cx, H * 0.27, W * 0.22, H * 0.15));
  wash(ctx, hair, (c) => c.ellipse(cx, H * 0.18, W * 0.22, H * 0.07, 0, Math.PI, Math.PI * 2));
  if (opts.horns) {
    wash(ctx, opts.horns, (c) => { c.moveTo(cx - W * 0.16, H * 0.15); c.lineTo(cx - W * 0.1, H * 0.03); c.lineTo(cx - W * 0.04, H * 0.15); c.closePath(); });
    wash(ctx, opts.horns, (c) => { c.moveTo(cx + W * 0.04, H * 0.15); c.lineTo(cx + W * 0.1, H * 0.03); c.lineTo(cx + W * 0.16, H * 0.15); c.closePath(); });
  }
  if (opts.hat) wash(ctx, "#2b2b44", rect(cx - W * 0.1, H * 0.04, W * 0.2, H * 0.08, 8));
  face(ctx, cx, H * 0.28, W * 0.16);
}

function animal(ctx: Ctx, W: number, H: number, body: string, kind: "dog" | "monkey" | "bird") {
  const cx = W / 2;
  if (kind === "bird") {
    wash(ctx, "#7a4a2a", (c) => { c.moveTo(cx + W * 0.1, H * 0.55); c.lineTo(cx + W * 0.46, H * 0.4); c.lineTo(cx + W * 0.2, H * 0.68); c.closePath(); });
    wash(ctx, body, ellipse(cx, H * 0.58, W * 0.24, H * 0.18));
    wash(ctx, "#2f7a5a", ellipse(cx - W * 0.16, H * 0.34, W * 0.12, H * 0.12));
    wash(ctx, "#d63b2f", ellipse(cx - W * 0.2, H * 0.34, W * 0.05, H * 0.05));
    wash(ctx, "#e9b33b", (c) => { c.moveTo(cx - W * 0.27, H * 0.33); c.lineTo(cx - W * 0.38, H * 0.36); c.lineTo(cx - W * 0.27, H * 0.38); c.closePath(); });
    wash(ctx, "#7a4a2a", rect(cx - W * 0.06, H * 0.74, W * 0.03, H * 0.12, 2));
    wash(ctx, "#7a4a2a", rect(cx + W * 0.04, H * 0.74, W * 0.03, H * 0.12, 2));
    return;
  }
  wash(ctx, body, ellipse(cx + W * 0.06, H * 0.62, W * 0.3, H * 0.18));
  for (const lx of [-0.16, 0.0, 0.14, 0.28]) wash(ctx, body, rect(cx + W * lx - W * 0.04, H * 0.66, W * 0.08, H * 0.2, 8));
  wash(ctx, body, ellipse(cx - W * 0.2, H * 0.38, W * 0.2, H * 0.18));
  if (kind === "dog") {
    wash(ctx, body === "#f5f1e8" ? "#d9cdb8" : "#8a5a3a", ellipse(cx - W * 0.36, H * 0.3, W * 0.07, H * 0.11));
    wash(ctx, body === "#f5f1e8" ? "#d9cdb8" : "#8a5a3a", ellipse(cx - W * 0.04, H * 0.3, W * 0.07, H * 0.11));
  } else {
    wash(ctx, "#f2c9a6", ellipse(cx - W * 0.2, H * 0.4, W * 0.13, H * 0.12));
    wash(ctx, body, ellipse(cx - W * 0.42, H * 0.38, W * 0.05, H * 0.06));
    wash(ctx, body, ellipse(cx + W * 0.02, H * 0.38, W * 0.05, H * 0.06));
  }
  face(ctx, cx - W * 0.2, H * 0.38, W * 0.13, false);
}

function tree(ctx: Ctx, W: number, H: number, leaves: string, blossoms = false) {
  const cx = W / 2;
  wash(ctx, "#7b5434", rect(cx - W * 0.07, H * 0.45, W * 0.14, H * 0.45, 10));
  for (const [dx, dy, r] of [[0, 0.3, 0.3], [-0.2, 0.42, 0.22], [0.2, 0.42, 0.22], [0, 0.16, 0.2]] as const) {
    wash(ctx, leaves, ellipse(cx + W * dx, H * dy, W * r, H * r * 0.8));
  }
  if (blossoms) {
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    for (let i = 0; i < 40; i++) {
      ctx.beginPath();
      ctx.arc(cx + (Math.random() - 0.5) * W * 0.8, H * (0.1 + Math.random() * 0.45), 4 + Math.random() * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawPiece(ctx: Ctx, id: string, W: number, H: number) {
  switch (id) {
    case "ojiisan": return person(ctx, W, H, "#8a9a6a", "#e8e8e8");
    case "obaasan": return person(ctx, W, H, "#b07a9a", "#dcdcdc");
    case "neighbor": return person(ctx, W, H, "#6a5a7a", "#9a9a9a");
    case "tono": return person(ctx, W, H, "#4a6aa8", "#222", { hat: true });
    case "oni": return person(ctx, W, H, "#e9c13b", "#2a2a2a", { horns: "#f4ecd8", skin: "#e0584a" });
    case "oni-blue": return person(ctx, W, H, "#e9c13b", "#2a2a2a", { horns: "#f4ecd8", skin: "#5a8ad8" });
    case "dog": return animal(ctx, W, H, "#d9a066", "dog");
    case "shiro": return animal(ctx, W, H, "#f5f1e8", "dog");
    case "monkey": return animal(ctx, W, H, "#a0704a", "monkey");
    case "pheasant": return animal(ctx, W, H, "#7a8a4a", "bird");
    case "tree": return tree(ctx, W, H, "#6aa85a");
    case "bigtree": return tree(ctx, W, H, "#4f9a52");
    case "sapling": {
      wash(ctx, "#7b5434", rect(W * 0.47, H * 0.4, W * 0.06, H * 0.5, 4));
      wash(ctx, "#7cc06a", ellipse(W * 0.4, H * 0.38, W * 0.12, H * 0.08));
      wash(ctx, "#7cc06a", ellipse(W * 0.6, H * 0.3, W * 0.12, H * 0.08));
      return;
    }
    case "sakura": return tree(ctx, W, H, "#f4a6bd", true);
    case "peach":
    case "peach-open": {
      const open = id === "peach-open";
      wash(ctx, "#ffb3b8", open ? ellipse(W * 0.3, H * 0.55, W * 0.2, H * 0.3) : ellipse(W * 0.5, H * 0.55, W * 0.38, H * 0.36));
      if (open) wash(ctx, "#ffb3b8", ellipse(W * 0.7, H * 0.55, W * 0.2, H * 0.3));
      wash(ctx, "#ff8a95", open ? ellipse(W * 0.3, H * 0.68, W * 0.14, H * 0.14) : ellipse(W * 0.6, H * 0.68, W * 0.16, H * 0.14));
      wash(ctx, "#6aa85a", ellipse(W * 0.6, H * 0.18, W * 0.14, H * 0.07));
      return;
    }
    case "house": {
      wash(ctx, "#a27a52", (c) => { c.moveTo(W * 0.05, H * 0.45); c.lineTo(W * 0.5, H * 0.08); c.lineTo(W * 0.95, H * 0.45); c.closePath(); });
      wash(ctx, "#f2e4c8", rect(W * 0.14, H * 0.44, W * 0.72, H * 0.46, 6));
      wash(ctx, "#6b4a2e", rect(W * 0.42, H * 0.6, W * 0.16, H * 0.3, 4));
      return;
    }
    case "wave": {
      for (let i = 0; i < 3; i++) wash(ctx, "#6fb5e0", ellipse(W * (0.2 + i * 0.3), H * 0.6, W * 0.2, H * 0.3));
      return;
    }
    case "kibidango": {
      wash(ctx, "#9a7a4a", rect(W * 0.47, H * 0.1, W * 0.06, H * 0.8, 4));
      for (const y of [0.25, 0.5, 0.75]) wash(ctx, "#f2d58a", ellipse(W * 0.5, H * y, W * 0.22, H * 0.12));
      return;
    }
    case "boat": {
      wash(ctx, "#a2683a", (c) => { c.moveTo(W * 0.02, H * 0.3); c.lineTo(W * 0.98, H * 0.3); c.lineTo(W * 0.8, H * 0.85); c.lineTo(W * 0.2, H * 0.85); c.closePath(); });
      return;
    }
    case "treasure": {
      wash(ctx, "#b5452f", rect(W * 0.1, H * 0.35, W * 0.8, H * 0.55, 10));
      wash(ctx, "#e9b33b", rect(W * 0.1, H * 0.35, W * 0.8, H * 0.1, 6));
      for (const x of [0.3, 0.5, 0.7]) wash(ctx, "#f4d35e", ellipse(W * x, H * 0.3, W * 0.1, H * 0.1));
      return;
    }
    case "coins": {
      for (const [x, y] of [[0.25, 0.6], [0.5, 0.5], [0.75, 0.62], [0.4, 0.75], [0.62, 0.78]] as const) wash(ctx, "#e9b33b", ellipse(W * x, H * y, W * 0.12, H * 0.16));
      return;
    }
    case "junk": {
      wash(ctx, "#8a8a7a", rect(W * 0.1, H * 0.5, W * 0.3, H * 0.35, 6));
      wash(ctx, "#6a6a5a", ellipse(W * 0.6, H * 0.65, W * 0.2, H * 0.22));
      wash(ctx, "#9a8a6a", rect(W * 0.7, H * 0.35, W * 0.08, H * 0.5, 3));
      return;
    }
    case "usu": {
      wash(ctx, "#8b6236", rect(W * 0.15, H * 0.35, W * 0.7, H * 0.55, 18));
      wash(ctx, "#f7f3ea", ellipse(W * 0.5, H * 0.38, W * 0.28, H * 0.08));
      return;
    }
    case "fire": {
      wash(ctx, "#f28a2e", (c) => { c.moveTo(W * 0.5, H * 0.05); c.quadraticCurveTo(W * 0.95, H * 0.6, W * 0.5, H * 0.92); c.quadraticCurveTo(W * 0.05, H * 0.6, W * 0.5, H * 0.05); });
      wash(ctx, "#f9d34a", ellipse(W * 0.5, H * 0.68, W * 0.15, H * 0.2));
      return;
    }
    default:
      wash(ctx, "#cccccc", ellipse(W / 2, H / 2, W * 0.4, H * 0.4));
  }
}

/** Aspect (width / height) of each piece's placeholder. */
const ASPECT: Record<string, number> = {
  house: 1.3, tree: 0.85, bigtree: 0.9, sakura: 0.95, wave: 2.6, boat: 2.4, treasure: 1.3, coins: 1.5, junk: 1.4,
  usu: 1.1, kibidango: 0.5, dog: 1.2, shiro: 1.2, monkey: 1.0, pheasant: 1.1, peach: 1.0, "peach-open": 1.4,
  sapling: 0.7, fire: 0.8,
};

export const placeholderLabel = (id: string) => LABELS[id] ?? id;

/** A piece's placeholder on a transparent canvas, with its name, before it is cut out. */
export function placeholderPiece(id: string): HTMLCanvasElement {
  const H = 512;
  const W = Math.round(H * (ASPECT[id] ?? 0.62));
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  drawPiece(ctx, id, W, H);
  // The name on a small paper tag at the bottom, so it is plain this is a stand-in.
  const label = placeholderLabel(id);
  ctx.font = "bold 34px 'Hiragino Maru Gothic ProN', 'M PLUS Rounded 1c', sans-serif";
  const tw = Math.min(ctx.measureText(label).width + 28, W - 8);
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath();
  ctx.roundRect((W - tw) / 2, H - 58, tw, 48, 24);
  ctx.fill();
  ctx.fillStyle = "#5a4636";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, W / 2, H - 33, W - 30);
  return canvas;
}

interface Palette { skyTop: string; skyBottom: string; floor: string }

const PALETTES: Record<Background, Palette> = {
  "village": { skyTop: "#9fd0f0", skyBottom: "#f3f0dc", floor: "#cfe3a8" },
  "village-mountain": { skyTop: "#a9d6f2", skyBottom: "#f6f1dc", floor: "#cfe3a8" },
  "river": { skyTop: "#a9d6f2", skyBottom: "#eef5e0", floor: "#a8d4ea" },
  "house-inside": { skyTop: "#e8d4b0", skyBottom: "#f3e6cc", floor: "#e2c99a" },
  "road": { skyTop: "#a9d6f2", skyBottom: "#f6f1dc", floor: "#e6d6a8" },
  "sea": { skyTop: "#8fc8f0", skyBottom: "#e6f3f6", floor: "#86c0e4" },
  "oni-island": { skyTop: "#7c6a9a", skyBottom: "#e8b98a", floor: "#b8a68a" },
  "field": { skyTop: "#a9d6f2", skyBottom: "#f6f1dc", floor: "#d8c48e" },
  "house-yard": { skyTop: "#a9d6f2", skyBottom: "#f6f1dc", floor: "#d9cba0" },
  "village-sakura": { skyTop: "#bfe0f6", skyBottom: "#fbeef0", floor: "#d6e8b0" },
  "road-sakura": { skyTop: "#bfe0f6", skyBottom: "#fbeef0", floor: "#e8dcb4" },
  "field-wind": { skyTop: "#b4dcf4", skyBottom: "#f6f0e4", floor: "#d2dfa8" },
};

export const floorColor = (bg: Background) => PALETTES[bg].floor;

/** A background wall's placeholder, 4:3. */
export function placeholderBackground(bg: Background): HTMLCanvasElement {
  const W = 1024, H = 768;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const p = PALETTES[bg];
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, p.skyTop);
  sky.addColorStop(1, p.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  const mountains = (color: string, base: number, peaks: number[]) =>
    wash(ctx, color, (c) => {
      c.moveTo(0, H);
      c.lineTo(0, base);
      peaks.forEach((py, i) => c.lineTo(((i + 0.5) / peaks.length) * W, base - py));
      c.lineTo(W, base);
      c.lineTo(W, H);
      c.closePath();
    }, 3);
  const cloud = (x: number, y: number, s: number) => {
    for (const [dx, dy, r] of [[0, 0, 1], [0.9, 0.1, 0.8], [-0.9, 0.15, 0.7]] as const) wash(ctx, "rgba(255,255,255,0.9)", ellipse(x + dx * 50 * s, y + dy * 50 * s, 60 * r * s, 38 * r * s), 3);
  };
  const ground = (color: string, top: number) => wash(ctx, color, rect(-10, top, W + 20, H - top + 10, 0), 3);
  const smallHouse = (x: number, y: number, s: number) => {
    wash(ctx, "#b08a62", (c) => { c.moveTo(x - 70 * s, y); c.lineTo(x, y - 55 * s); c.lineTo(x + 70 * s, y); c.closePath(); }, 2);
    wash(ctx, "#f4e8d0", rect(x - 55 * s, y, 110 * s, 60 * s, 4), 2);
  };
  const sakuraTree = (x: number, y: number, s: number) => {
    wash(ctx, "#8a6040", rect(x - 10 * s, y - 80 * s, 20 * s, 80 * s, 4), 2);
    wash(ctx, "#f7b6c8", ellipse(x, y - 110 * s, 90 * s, 60 * s), 3);
  };

  switch (bg) {
    case "house-inside": {
      wash(ctx, "#cfae7e", rect(0, 0, W, H, 0), 1);
      for (let i = 0; i < 4; i++) {
        wash(ctx, "#f7f0dc", rect(70 + i * 230, 120, 190, 420, 4), 2);
        ctx.strokeStyle = "rgba(120,90,60,0.5)";
        ctx.lineWidth = 4;
        for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(70 + i * 230, 120 + k * 105); ctx.lineTo(260 + i * 230, 120 + k * 105); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(165 + i * 230, 120); ctx.lineTo(165 + i * 230, 540); ctx.stroke();
      }
      ground("#b98e58", 600);
      break;
    }
    case "sea": {
      cloud(220, 140, 1.1); cloud(780, 110, 0.9);
      wash(ctx, "#8a9a6a", ellipse(800, 470, 160, 70), 3);
      wash(ctx, "#5a90c8", rect(-10, 450, W + 20, H, 0), 3);
      for (let i = 0; i < 8; i++) wash(ctx, "rgba(255,255,255,0.5)", ellipse(80 + i * 130, 540 + (i % 2) * 60, 40, 8), 2);
      break;
    }
    case "oni-island": {
      wash(ctx, "#f2a66a", ellipse(820, 160, 70, 70), 2);
      mountains("#5a4a6a", 520, [260, 360, 200, 300]);
      wash(ctx, "#3a3046", rect(380, 260, 260, 260, 20), 2);
      wash(ctx, "#1e1a24", (c) => c.ellipse(510, 520, 70, 110, 0, Math.PI, Math.PI * 2), 2);
      ground("#8a7a64", 560);
      break;
    }
    case "river": {
      mountains("#9cc79a", 430, [170, 230, 150, 200]);
      cloud(240, 140, 1);
      ground("#a8d088", 460);
      wash(ctx, "#6fb5e0", (c) => { c.moveTo(-10, 560); c.bezierCurveTo(300, 500, 700, 620, W + 10, 540); c.lineTo(W + 10, H); c.lineTo(-10, H); c.closePath(); }, 3);
      break;
    }
    default: {
      const sakura = bg.includes("sakura");
      if (bg === "village-mountain" || bg === "field" || bg === "field-wind") {
        mountains("#b5d3b0", 420, [200, 290, 170, 240]);
        mountains("#8fbf88", 470, [120, 80, 150, 100, 130]);
      } else {
        mountains("#bcd8b6", 440, [120, 170, 110, 150]);
      }
      wash(ctx, "#ffd56a", ellipse(840, 140, 54, 54), 2);
      cloud(240, 130, 1); cloud(620, 90, 0.8);
      ground(bg.startsWith("road") || bg === "house-yard" ? "#e2d2a0" : bg === "field" ? "#d4be84" : "#b8d890", 520);
      if (bg.startsWith("village")) { smallHouse(180, 520, 1); smallHouse(420, 520, 0.8); smallHouse(830, 520, 0.9); }
      if (bg === "house-yard") { smallHouse(760, 520, 1.6); }
      if (bg.startsWith("road")) wash(ctx, "#cdb67e", (c) => { c.moveTo(440, 520); c.lineTo(584, 520); c.lineTo(760, H); c.lineTo(264, H); c.closePath(); }, 2);
      if (bg === "field") for (let i = 0; i < 6; i++) wash(ctx, "#a88e56", rect(40 + i * 170, 600, 120, 22, 10), 2);
      if (bg === "field-wind") for (let i = 0; i < 5; i++) { ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(120 + i * 160, 250 + (i % 2) * 60); ctx.bezierCurveTo(180 + i * 160, 220, 220 + i * 160, 290, 280 + i * 160, 250 + (i % 2) * 60); ctx.stroke(); }
      if (sakura) { sakuraTree(110, 540, 1); sakuraTree(560, 530, 0.8); sakuraTree(940, 545, 1.1); }
    }
  }
  // Paper grain.
  ctx.save();
  ctx.globalAlpha = 0.05;
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? "#000" : "#fff";
    ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2);
  }
  ctx.restore();
  // Provisional stamp.
  ctx.save();
  ctx.font = "bold 26px 'Hiragino Maru Gothic ProN', sans-serif";
  ctx.fillStyle = "rgba(90,70,54,0.55)";
  ctx.textAlign = "right";
  ctx.fillText("かりのえ", W - 24, 44);
  ctx.restore();
  return canvas;
}
