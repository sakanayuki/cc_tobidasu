import { app, html, snackbar, type Screen } from "../app";
import { icon } from "../icons";
import { blobToCanvas, cutout, toBlob } from "../paint/cutout";
import { Painter, WIDTHS, type Tool } from "../paint/painter";
import { loadCharacter, saveCharacter } from "../storage";
import { storyById } from "../stories";

const COLORS = [
  "#222222", "#ffffff", "#e8452c", "#f28a2e", "#f6c945", "#7cc06a",
  "#2f8f5b", "#4aa8e0", "#3a5bc7", "#9b6ad8", "#f4a6bd", "#8b5a3c",
];

const HIRAGANA = /^[ぁ-ゖゝゞー・\s]+$/;
const toHiragana = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

export async function paintScreen(storyId: string): Promise<Screen> {
  const story = storyById(storyId)!;
  const painter = new Painter(800);
  const saved = await loadCharacter();

  const el = html(`
    <section class="screen paint">
      <div class="top-bar">
        <md-icon-button class="back" aria-label="もどる"><md-icon>${icon("back")}</md-icon></md-icon-button>
        <h1>${story.heroRole}を かこう</h1>
        <md-filled-button class="done">できた</md-filled-button>
      </div>
      <div class="paint-area"><div class="paint-frame"></div></div>
      <div class="tools">
        <div class="group tool-group" role="group" aria-label="どうぐ">
          <button class="seg" data-tool="pen" aria-label="ペン">${icon("brush")}</button>
          <button class="seg" data-tool="eraser" aria-label="けしゴム">${icon("eraser")}</button>
          <button class="seg" data-tool="bucket" aria-label="ぬりつぶし">${icon("bucket")}</button>
        </div>
        <div class="group width-group" role="group" aria-label="ふとさ"></div>
        <div class="group">
          <button class="seg undo" aria-label="もとにもどす">${icon("undo")}</button>
          <button class="seg redo" aria-label="やりなおす">${icon("redo")}</button>
          <button class="seg clear" aria-label="ぜんぶけす">${icon("clear")}</button>
        </div>
      </div>
      <div class="palette" role="group" aria-label="いろ"></div>
    </section>`);

  el.querySelector(".paint-frame")!.appendChild(painter.canvas);
  if (saved) await painter.load(await blobToCanvas(saved.drawing));

  // Tools
  const toolButtons = [...el.querySelectorAll<HTMLButtonElement>("[data-tool]")];
  const setTool = (tool: Tool) => {
    painter.tool = tool;
    toolButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === tool)));
  };
  toolButtons.forEach((b) => b.addEventListener("click", () => setTool(b.dataset.tool as Tool)));
  setTool("pen");

  const widthGroup = el.querySelector(".width-group")!;
  const widthButtons = WIDTHS.map((w, i) => {
    const b = html(`<button class="seg" aria-label="ふとさ ${i + 1}"><span class="dot" style="width:${6 + i * 6}px;height:${6 + i * 6}px"></span></button>`) as HTMLButtonElement;
    b.addEventListener("click", () => {
      painter.width = w;
      widthButtons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (painter.tool === "bucket") setTool("pen");
    });
    widthGroup.appendChild(b);
    return b;
  });
  widthButtons[1].setAttribute("aria-pressed", "true");

  // Colors: twelve, and one of their own choosing.
  const palette = el.querySelector(".palette")!;
  const swatches: HTMLElement[] = [];
  const setColor = (color: string, chosen: HTMLElement) => {
    painter.color = color;
    swatches.forEach((s) => s.setAttribute("aria-pressed", String(s === chosen)));
    if (painter.tool === "eraser") setTool("pen");
  };
  for (const color of COLORS) {
    const s = html(`<button class="swatch" aria-label="${color}" style="background:${color}"></button>`);
    s.addEventListener("click", () => setColor(color, s));
    palette.appendChild(s);
    swatches.push(s);
  }
  const custom = html(`<label class="swatch custom" aria-label="すきな いろ"><input type="color" value="#ff7aa2"></label>`);
  const picker = custom.querySelector("input")!;
  picker.addEventListener("input", () => {
    custom.style.background = picker.value;
    setColor(picker.value, custom);
  });
  palette.appendChild(custom);
  swatches.push(custom);
  swatches[0].setAttribute("aria-pressed", "true");

  // Undo / redo / clear
  const undo = el.querySelector<HTMLButtonElement>(".undo")!;
  const redo = el.querySelector<HTMLButtonElement>(".redo")!;
  const update = () => {
    undo.disabled = !painter.canUndo;
    redo.disabled = !painter.canRedo;
  };
  painter.onChange = update;
  update();
  undo.addEventListener("click", () => painter.undo());
  redo.addEventListener("click", () => painter.redo());
  el.querySelector(".clear")!.addEventListener("click", () => painter.clear());

  el.querySelector(".back")!.addEventListener("click", () => app.back());
  el.querySelector(".done")!.addEventListener("click", () => {
    if (painter.isEmpty()) {
      snackbar(el, "まず キャラクターを かいてね");
      return;
    }
    openNameSheet(el, painter, storyId, saved?.name ?? "", saved?.reading ?? "");
  });

  return { el };
}

function openNameSheet(parent: HTMLElement, painter: Painter, storyId: string, name: string, reading: string) {
  const paper = cutout(painter.canvas, 18)!;
  const scrim = html(`<div class="scrim"></div>`);
  const sheet = html(`
    <div class="sheet" role="dialog" aria-label="なまえ">
      <div class="handle"></div>
      <h2>なまえを つけよう</h2>
      <div class="preview"><img alt=""></div>
      <md-outlined-text-field class="name" label="なまえ" maxlength="12"></md-outlined-text-field>
      <md-outlined-text-field class="reading" label="よみかた（ひらがな）" maxlength="20"
        supporting-text="よみあげで つかうよ"></md-outlined-text-field>
      <md-filled-button class="go"><md-icon slot="icon">${icon("book")}</md-icon>えほんを よむ</md-filled-button>
    </div>`);
  sheet.querySelector("img")!.src = paper.toDataURL();
  type Field = HTMLElement & { value: string; error: boolean; errorText: string; focus(): void };
  const nameField = sheet.querySelector<Field>(".name")!;
  const readingField = sheet.querySelector<Field>(".reading")!;
  nameField.value = name;
  readingField.value = reading;
  let readingTouched = Boolean(reading);
  // A name written in kana gives its own reading.
  nameField.addEventListener("input", () => {
    const kana = toHiragana(nameField.value.trim());
    if (!readingTouched && HIRAGANA.test(kana)) readingField.value = kana;
  });
  readingField.addEventListener("input", () => {
    readingTouched = true;
    readingField.error = false;
  });

  const close = () => { scrim.remove(); sheet.remove(); };
  scrim.addEventListener("click", close);

  sheet.querySelector(".go")!.addEventListener("click", async () => {
    const n = nameField.value.trim();
    const r = toHiragana(readingField.value.trim()).replace(/\s+/g, "");
    nameField.error = !n;
    nameField.errorText = n ? "" : "なまえを いれてね";
    const okReading = HIRAGANA.test(r);
    readingField.error = !okReading;
    readingField.errorText = okReading ? "" : "ひらがなで いれてね";
    if (!n || !okReading) return;
    const [drawing, paperBlob] = await Promise.all([toBlob(painter.canvas), toBlob(paper)]);
    await saveCharacter({ drawing, cutout: paperBlob, name: n, reading: r, updatedAt: Date.now() });
    close();
    app.replace({ name: "book", story: storyId });
  });

  parent.append(scrim, sheet);
  setTimeout(() => nameField.focus(), 400);
}
