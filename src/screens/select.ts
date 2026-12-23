import { app, html, type Screen } from "../app";
import { placeholderBackground } from "../art/placeholder";
import { loadCharacter } from "../storage";
import { stories } from "../stories";

export function selectScreen(): Screen {
  const el = html(`
    <section class="screen select">
      <header>
        <h1 class="title"><small>なりきり</small>とびだすえほん</h1>
        <p class="lead">どの おはなしを よむ？</p>
      </header>
      <div class="story-list"></div>
    </section>`);
  const list = el.querySelector(".story-list")!;
  for (const story of stories) {
    const card = html(`
      <button class="story-card" type="button">
        <div class="label"><span class="name"></span><span class="role"></span></div>
      </button>`);
    card.prepend(placeholderBackground(story.pages[0].background));
    card.querySelector(".name")!.textContent = story.title;
    card.querySelector(".role")!.textContent = `あなたが ${story.heroRole}に なる`;
    card.addEventListener("click", async () => {
      const saved = await loadCharacter();
      app.go(saved ? { name: "confirm", story: story.id } : { name: "paint", story: story.id });
    });
    list.appendChild(card);
  }
  return { el };
}
