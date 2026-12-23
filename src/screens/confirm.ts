import { app, html, type Screen } from "../app";
import { icon } from "../icons";
import { loadCharacter } from "../storage";
import { storyById } from "../stories";

export async function confirmScreen(storyId: string): Promise<Screen> {
  const story = storyById(storyId)!;
  const saved = await loadCharacter();
  const el = html(`
    <section class="screen">
      <div class="top-bar">
        <md-icon-button class="back" aria-label="もどる"><md-icon>${icon("back")}</md-icon></md-icon-button>
        <h1>${story.title}</h1>
      </div>
      <div class="confirm-body">
        <div class="hero-card"><img alt=""></div>
        <p class="hero-name"></p>
        <p class="hero-reading"></p>
        <div class="stack">
          <md-filled-button class="read"><md-icon slot="icon">${icon("book")}</md-icon>このキャラで よむ</md-filled-button>
          <md-outlined-button class="redraw"><md-icon slot="icon">${icon("edit")}</md-icon>かきなおす</md-outlined-button>
        </div>
      </div>
    </section>`);
  let url = "";
  if (saved) {
    url = URL.createObjectURL(saved.cutout);
    el.querySelector("img")!.src = url;
    el.querySelector(".hero-name")!.textContent = saved.name;
    el.querySelector(".hero-reading")!.textContent = saved.reading;
  }
  el.querySelector(".back")!.addEventListener("click", () => app.back());
  el.querySelector(".read")!.addEventListener("click", () => app.go({ name: "book", story: storyId }));
  el.querySelector(".redraw")!.addEventListener("click", () => app.go({ name: "paint", story: storyId }));
  return { el, dispose: () => url && URL.revokeObjectURL(url) };
}
