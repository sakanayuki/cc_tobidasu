import { app, escape, html, snackbar, type Screen } from "../app";
import { FlatBook } from "../book/flat";
import { PopupBook } from "../book/scene";
import { icon } from "../icons";
import { blobToCanvas } from "../paint/cutout";
import { loadCharacter } from "../storage";
import { spoken, storyById } from "../stories";
import { NAME } from "../stories/types";
import { readAloud, type Voice } from "../tts/reader";

const VOICES: { id: Voice; label: string }[] = [
  { id: "yamato", label: "やまと" },
  { id: "mio", label: "みお" },
];
const VOICE_KEY = "narikiri-ehon.voice";

export async function bookScreen(storyId: string): Promise<Screen> {
  const story = storyById(storyId)!;
  const character = await loadCharacter();
  if (!character) {
    // Nothing drawn yet (for example the storage was cleared): draw first.
    queueMicrotask(() => app.replace({ name: "paint", story: storyId }));
    return { el: html(`<section class="screen"></section>`) };
  }
  const hero = await blobToCanvas(character.cutout);
  let voice: Voice = (localStorage.getItem(VOICE_KEY) as Voice) === "mio" ? "mio" : "yamato";

  const el = html(`
    <section class="screen book">
      <div class="top-bar">
        <md-icon-button class="back" aria-label="もどる"><md-icon>${icon("back")}</md-icon></md-icon-button>
        <h1>${story.title}</h1>
        <div class="group voice-group" role="group" aria-label="こえ"></div>
      </div>
      <div class="stage">
        <md-filled-icon-button class="play" aria-label="よみあげる"><md-icon>${icon("play")}</md-icon></md-filled-icon-button>
      </div>
      <div class="controls">
        <md-filled-tonal-icon-button class="nav prev" aria-label="まえへ"><md-icon>${icon("back")}</md-icon></md-filled-tonal-icon-button>
        <span class="page-count"></span>
        <md-filled-tonal-icon-button class="nav next" aria-label="つぎへ"><md-icon>${icon("next")}</md-icon></md-filled-tonal-icon-button>
      </div>
      <div class="text-card" aria-live="polite"><div class="text"></div><div class="status" hidden></div></div>
    </section>`);

  const stage = el.querySelector<HTMLElement>(".stage")!;
  const textEl = el.querySelector<HTMLElement>(".text")!;
  const statusEl = el.querySelector<HTMLElement>(".status")!;
  const countEl = el.querySelector<HTMLElement>(".page-count")!;
  const prev = el.querySelector<HTMLElement & { disabled: boolean }>(".prev")!;
  const next = el.querySelector<HTMLElement & { disabled: boolean }>(".next")!;
  const play = el.querySelector<HTMLElement>(".play")!;

  const boardColor = getComputedStyle(document.documentElement).getPropertyValue("--md-sys-color-primary").trim() || "#eb6101";
  let book: PopupBook | FlatBook;
  try {
    book = new PopupBook(stage, boardColor);
  } catch (error) {
    console.warn("3D is not available here; showing a flat picture instead.", error);
    stage.querySelector("canvas")?.remove();
    book = new FlatBook(stage);
  }

  // Voices
  const voiceGroup = el.querySelector(".voice-group")!;
  const voiceButtons = VOICES.map((v) => {
    const b = html(`<button class="seg">${v.label}</button>`) as HTMLButtonElement;
    b.addEventListener("click", () => {
      voice = v.id;
      localStorage.setItem(VOICE_KEY, voice);
      voiceButtons.forEach((x, i) => x.setAttribute("aria-pressed", String(VOICES[i].id === voice)));
      if (reading) startReading();
    });
    voiceGroup.appendChild(b);
    return b;
  });
  voiceButtons.forEach((x, i) => x.setAttribute("aria-pressed", String(VOICES[i].id === voice)));

  let index = 0;
  let reading = false;

  const sentenceEls = () => [...textEl.querySelectorAll<HTMLElement>(".sentence")];

  // Phrases (文節) are kept whole on a line, with two half-width spaces between them, so a line only breaks between
  // phrases and never inside a word. A line may also break after a comma, with no extra space there.
  const phraseHtml = (ph: string) =>
    `<span class="phrase">${ph.split(NAME).map(escape).join(`<span class="hero-name-inline">${escape(character.name)}</span>`)}</span>`;
  const phrases = (sentence: string) =>
    sentence
      .split(/\s+/)
      .filter(Boolean)
      .map((chunk) => chunk.split(/(?<=、)/).map(phraseHtml).join("\u200b"))
      .join("  ");

  const renderText = () => {
    const page = story.pages[index];
    textEl.innerHTML = page.text.map((s) => `<span class="sentence">${phrases(s)}</span>`).join("\u200b");
    countEl.textContent = `${index + 1} / ${story.pages.length}`;
    prev.disabled = index === 0;
  };

  const setPlaying = (on: boolean) => {
    reading = on;
    play.classList.toggle("on", on);
    play.querySelector("md-icon")!.innerHTML = icon(on ? "stop" : "play");
    play.setAttribute("aria-label", on ? "とめる" : "よみあげる");
  };

  const stopReading = () => {
    readAloud.stop();
    setPlaying(false);
    sentenceEls().forEach((s) => s.classList.remove("reading"));
  };

  readAloud.onLoadState = (s) => {
    if (s.state === "loading") {
      const fraction = Math.min(s.fraction, 1);
      statusEl.hidden = false;
      statusEl.innerHTML = `<span>よみあげの じゅんびちゅう… ${Math.round(fraction * 100)}%</span><md-linear-progress value="${fraction}"></md-linear-progress>`;
    } else if (s.state === "error") {
      statusEl.hidden = false;
      statusEl.textContent = "よみあげの じゅんびが できませんでした。";
      console.error("read aloud:", s.message);
    } else {
      statusEl.hidden = true;
    }
  };

  const startReading = async () => {
    const page = story.pages[index];
    const sentences = page.text.map((s) => spoken(s, character.reading));
    setPlaying(true);
    try {
      await readAloud.read(sentences, voice, (i) => {
        sentenceEls().forEach((s, k) => s.classList.toggle("reading", k === i));
        if (i === -1) setPlaying(false);
      });
    } catch (error) {
      console.error(error);
      setPlaying(false);
      snackbar(el, "よみあげが うまく いきませんでした");
    }
  };

  play.addEventListener("click", () => (reading ? stopReading() : startReading()));

  const go = (to: number) => {
    if (to < 0) return;
    if (to >= story.pages.length) {
      stopReading();
      showEnd();
      return;
    }
    stopReading();
    const direction = to > index ? 1 : -1;
    index = to;
    renderText();
    void book.show(story.pages[index], hero, direction);
  };
  prev.addEventListener("click", () => go(index - 1));
  next.addEventListener("click", () => go(index + 1));

  // Swipe left for the next page, right for the one before.
  let startX = 0, startY = 0, tracking = false;
  stage.addEventListener("pointerdown", (e) => { startX = e.clientX; startY = e.clientY; tracking = true; });
  stage.addEventListener("pointerup", (e) => {
    if (!tracking) return;
    tracking = false;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) go(index + (dx < 0 ? 1 : -1));
  });
  stage.addEventListener("pointercancel", () => { tracking = false; });

  function showEnd() {
    const end = html(`
      <div class="end">
        <h2>おしまい</h2>
        <div class="stack">
          <md-filled-button class="others"><md-icon slot="icon">${icon("home")}</md-icon>ほかの おはなしを えらぶ</md-filled-button>
          <md-outlined-button class="again">もういちど よむ</md-outlined-button>
        </div>
      </div>`);
    end.querySelector(".others")!.addEventListener("click", () => app.home());
    end.querySelector(".again")!.addEventListener("click", () => { end.remove(); go(0); });
    el.appendChild(end);
  }

  el.querySelector(".back")!.addEventListener("click", () => app.back());

  renderText();
  // Raise the first page once the screen is in place.
  requestAnimationFrame(() => void book.show(story.pages[0], hero));
  // Start fetching the speech models early, so the first tap on play is quick. Sound still waits for a tap.
  setTimeout(() => readAloud.load().catch(() => {}), 1200);

  return {
    el,
    dispose: () => {
      stopReading();
      readAloud.onLoadState = () => {};
      book.dispose();
    },
  };
}

