// Moving between screens. Each screen is pushed onto the browser's history, so the phone's own back gesture works
// the same as the back button on every screen.
export interface Screen {
  el: HTMLElement;
  dispose?: () => void;
}

export type Route =
  | { name: "select" }
  | { name: "confirm"; story: string }
  | { name: "paint"; story: string }
  | { name: "book"; story: string };

type Render = (route: Route) => Screen | Promise<Screen>;

class App {
  private root!: HTMLElement;
  private render!: Render;
  private current: Screen | null = null;
  private stack: Route[] = [];
  private token = 0;

  start(root: HTMLElement, render: Render) {
    this.root = root;
    this.render = render;
    this.stack = [{ name: "select" }];
    history.replaceState({ depth: 0 }, "");
    window.addEventListener("popstate", (e) => {
      const depth = (e.state?.depth as number | undefined) ?? 0;
      this.stack = this.stack.slice(0, depth + 1);
      if (!this.stack.length) this.stack = [{ name: "select" }];
      void this.show();
    });
    void this.show();
  }

  private async show() {
    const token = ++this.token;
    const route = this.stack[this.stack.length - 1];
    let next: Screen;
    try {
      next = await this.render(route);
    } catch (error) {
      // Stay where we are and say so, rather than leaving a tap with no answer.
      console.error(error);
      if (token === this.token && this.current) {
        snackbar(this.current.el, `ひらけませんでした（${String((error as Error)?.message ?? error).slice(0, 80)}）`, 6000);
      }
      return;
    }
    if (token !== this.token) {
      next.dispose?.();
      return;
    }
    this.current?.dispose?.();
    this.current?.el.remove();
    this.current = next;
    this.root.appendChild(next.el);
  }

  go(route: Route) {
    this.stack.push(route);
    history.pushState({ depth: this.stack.length - 1 }, "");
    void this.show();
  }

  /** Replaces the current screen, so back skips it. */
  replace(route: Route) {
    this.stack[this.stack.length - 1] = route;
    void this.show();
  }

  back() {
    if (this.stack.length > 1) history.back();
  }

  /** Back to choosing a story. */
  home() {
    const depth = this.stack.length - 1;
    if (depth > 0) history.go(-depth);
  }
}

export const app = new App();

/** A small helper for building screens from HTML. */
export function html(markup: string): HTMLElement {
  const t = document.createElement("template");
  t.innerHTML = markup.trim();
  return t.content.firstElementChild as HTMLElement;
}

export function escape(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function snackbar(parent: HTMLElement, message: string, ms = 3500) {
  const el = html(`<div class="snackbar" role="status"></div>`);
  el.textContent = message;
  parent.appendChild(el);
  setTimeout(() => el.remove(), ms);
}
